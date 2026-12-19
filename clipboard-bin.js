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
        case "SNAPFLOW_BIN_STATUS": {
          const ids = await getMeta("sequenceIds") || [];
          const cursor = Number(await getMeta("sequenceCursor")) || 0;
          return {
            ok: true,
            sequence: Boolean(await getMeta("sequenceActive")),
            selectedId: await getMeta("selectedId") || "",
            progress: cursor,
            total: ids.length,
            pending: await getMeta("sequencePendingId") || ""
          };
        }
        case "SNAPFLOW_BIN_SELECT":
          await setMeta("selectedId", message.id || "");
          return { ok: true };
        case "SNAPFLOW_BIN_REMOVE": {
          await deleteImage(message.id);
          if (await getMeta("selectedId") === message.id) await setMeta("selectedId", "");
          // An active sequence is an immutable snapshot. Removing an item from
          // the bin does not silently reorder or skip its queued image.
          return { ok: true };
        }
        case "SNAPFLOW_BIN_CLEAR":
          await clearImages();
          await setMeta("selectedId", "");
          await setMeta("sequenceActive", false);
          await setMeta("sequenceIds", []);
          await setMeta("sequenceCursor", 0);
          await setMeta("sequencePendingId", "");
          return { ok: true };
        case "SNAPFLOW_BIN_SEQUENCE":
        case "SNAPFLOW_BIN_START": {
          const requestedEnabled = message.type === "SNAPFLOW_BIN_START" || Boolean(message.enabled);
          if (!requestedEnabled) {
            await setMeta("sequenceActive", false);
            await setMeta("sequencePendingId", "");
            return { ok: true, sequence: false };
          }
          let ids = await getMeta("sequenceIds") || [];
          let cursor = Number(await getMeta("sequenceCursor")) || 0;
          const active = Boolean(await getMeta("sequenceActive"));
          // START is resume-safe: keep the existing snapshot and cursor when
          // a sequence is already active. A completed/cancelled sequence starts fresh.
          if (!active || cursor >= ids.length) {
            const images = (await listImages()).sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
            ids = images.map(image => image.id);
            cursor = 0;
            if (!ids.length) return { ok: false, error: "Clipboard Bin is empty. Copy images with Alt+C first." };
            await setMeta("sequenceIds", ids);
            await setMeta("sequenceCursor", 0);
            await setMeta("sequencePendingId", "");
          }
          await setMeta("sequenceActive", true);
          return { ok: true, sequence: true, progress: cursor, total: ids.length, resumed: active && cursor < ids.length };
        }
        case "SNAPFLOW_BIN_COMMIT": {
          if (!await getMeta("sequenceActive")) return { ok: false, error: "Bulk paste is not active." };
          const ids = await getMeta("sequenceIds") || [];
          const cursor = Number(await getMeta("sequenceCursor")) || 0;
          const pendingId = await getMeta("sequencePendingId") || "";
          if (!pendingId || pendingId !== ids[cursor]) {
            return { ok: false, error: "No matching prepared image is waiting for a paste event." };
          }
          const nextCursor = cursor + 1;
          await setMeta("sequencePendingId", "");
          await setMeta("sequenceCursor", nextCursor);
          if (nextCursor >= ids.length) {
            await setMeta("sequenceActive", false);
            return { ok: true, done: true, progress: nextCursor, total: ids.length };
          }
          return { ok: true, progress: nextCursor, total: ids.length };
        }
        case "SNAPFLOW_BIN_CANCEL":
          await setMeta("sequenceActive", false);
          await setMeta("sequencePendingId", "");
          return { ok: true };
        case "SNAPFLOW_BIN_NEXT": {
          const images = await listImages();
          if (!images.length) return { ok: false, error: "Clipboard Bin is empty. Copy an image with Alt+C first." };
          if (await getMeta("sequenceActive")) {
            const ids = await getMeta("sequenceIds") || [];
            const cursor = Number(await getMeta("sequenceCursor")) || 0;
            if (cursor >= ids.length) {
              await setMeta("sequenceActive", false);
              await setMeta("sequencePendingId", "");
              return { ok: false, done: true, error: "Bulk paste complete. All sequence images have been used." };
            }
            const id = ids[cursor];
            const image = images.find(item => item.id === id);
            if (!image) return { ok: false, error: "A queued image is missing from the Clipboard Bin. Bulk mode paused." };
            const pendingId = await getMeta("sequencePendingId") || "";
            if (pendingId && pendingId !== id) return { ok: false, error: "Another image is already pending. Retry after it is prepared." };
            await setMeta("sequencePendingId", id);
            return { ok: true, dataUrl: image.dataUrl, id: image.id, sequence: true, progress: cursor, total: ids.length };
          }
          const selectedId = await getMeta("selectedId");
          const image = images.find(item => item.id === selectedId) || images.sort((a, b) => b.createdAt - a.createdAt)[0];
          return { ok: true, dataUrl: image.dataUrl, id: image.id, sequence: false };
        }
        default: return { ok: false, error: "Unknown Clipboard Bin action." };
      }
    })().then(sendResponse).catch(error => sendResponse({ ok: false, error: error.message || "Clipboard Bin error." }));
    return true;
  });
})();