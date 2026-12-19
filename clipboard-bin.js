(() => {
  const DB_NAME = "snapflow-clipboard-bin";
  const DB_VERSION = 1;
  const STORE = "images";
  const META = "meta";
  function openDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id" });
        if (!db.objectStoreNames.contains(META)) db.createObjectStore(META, { keyPath: "key" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  async function transact(store, mode, operation) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, mode);
      const objectStore = tx.objectStore(store);
      let request;
      try { request = operation(objectStore); } catch (error) { reject(error); db.close(); return; }
      tx.oncomplete = () => { resolve(request?.result); db.close(); };
      tx.onerror = () => { reject(tx.error); db.close(); };
      tx.onabort = () => { reject(tx.error); db.close(); };
    });
  }
  const getMeta = async key => (await transact(META, "readonly", s => s.get(key)))?.value;
  const setMeta = (key, value) => transact(META, "readwrite", s => s.put({ key, value }));
  const listImages = () => transact(STORE, "readonly", s => s.getAll());
  const getImage = id => transact(STORE, "readonly", s => s.get(id));
  const putImage = image => transact(STORE, "readwrite", s => s.put(image));
  const deleteImage = id => transact(STORE, "readwrite", s => s.delete(id));
  const clearImages = () => transact(STORE, "readwrite", s => s.clear());

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!message?.type?.startsWith("SNAPFLOW_BIN_")) return;
    (async () => {
      switch (message.type) {
        case "SNAPFLOW_BIN_ADD": {
          if (typeof message.dataUrl !== "string" || !message.dataUrl.startsWith("data:image/")) throw new Error("Invalid image data.");
          const images = await listImages();
          if (images.length >= 50) throw new Error("Bin is full (50 images). Remove an image before adding another.");
          const image = { id: crypto.randomUUID(), dataUrl: message.dataUrl, createdAt: Date.now(), name: message.name || "Copied image" };
          await putImage(image);
          return { ok: true, image: { id: image.id, createdAt: image.createdAt, name: image.name } };
        }
        case "SNAPFLOW_BIN_LIST": {
          const images = await listImages();
          return { ok: true, images: images.sort((a, b) => b.createdAt - a.createdAt).map(({ id, dataUrl, createdAt, name }) => ({ id, dataUrl, createdAt, name })) };
        }
        case "SNAPFLOW_BIN_STATUS":
          return { ok: true, sequence: Boolean(await getMeta("sequence")), selectedId: await getMeta("selectedId") || "" };
        case "SNAPFLOW_BIN_SELECT":
          await setMeta("selectedId", message.id || "");
          return { ok: true };
        case "SNAPFLOW_BIN_REMOVE": {
          await deleteImage(message.id);
          if (await getMeta("selectedId") === message.id) await setMeta("selectedId", "");
          return { ok: true };
        }
        case "SNAPFLOW_BIN_CLEAR":
          await clearImages();
          await setMeta("selectedId", "");
          await setMeta("sequence", false);
          await setMeta("sequenceIndex", 0);
          return { ok: true };
        case "SNAPFLOW_BIN_SEQUENCE":
        case "SNAPFLOW_BIN_START":
          await setMeta("sequence", message.type === "SNAPFLOW_BIN_START" || Boolean(message.enabled));
          await setMeta("sequenceIndex", 0);
          await setMeta("sequencePending", false);
          return { ok: true };
        case "SNAPFLOW_BIN_COMMIT": {
          if (!await getMeta("sequence") || !await getMeta("sequencePending")) return { ok: false, error: "No prepared bulk image is waiting to be pasted." };
          const images = await listImages();
          const index = Number(await getMeta("sequenceIndex")) || 0;
          await setMeta("sequencePending", false);
          if (index + 1 >= images.length) {
            await setMeta("sequence", false);
            await setMeta("sequenceIndex", 0);
            return { ok: true, done: true, progress: images.length, total: images.length };
          }
          await setMeta("sequenceIndex", index + 1);
          return { ok: true, progress: index + 1, total: images.length };
        }
        case "SNAPFLOW_BIN_CANCEL":
          await setMeta("sequence", false);
          await setMeta("sequenceIndex", 0);
          return { ok: true };
        case "SNAPFLOW_BIN_NEXT": {
          const images = (await listImages()).sort((a, b) => a.createdAt - b.createdAt);
          if (!images.length) return { ok: false, error: "Clipboard Bin is empty. Copy an image with Alt+C first." };
          const sequencing = Boolean(await getMeta("sequence"));
          let image;
          if (sequencing) {
            const index = Number(await getMeta("sequenceIndex")) || 0;
            if (index >= images.length) {
              await setMeta("sequence", false);
              await setMeta("sequenceIndex", 0);
              await setMeta("sequencePending", false);
              return { ok: false, done: true, error: "Bulk paste complete. All bin images have been used." };
            }
            image = images[index];
            await setMeta("sequencePending", true);
          } else {
            const selectedId = await getMeta("selectedId");
            image = images.find(item => item.id === selectedId) || images[images.length - 1];
          }
          return { ok: true, dataUrl: image.dataUrl, id: image.id, sequence: sequencing };
        }
        default: return { ok: false, error: "Unknown Clipboard Bin action." };
      }
    })().then(sendResponse).catch(error => sendResponse({ ok: false, error: error.message || "Clipboard Bin error." }));
    return true;
  });
})();