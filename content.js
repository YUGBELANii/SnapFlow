(() => {
  if (window.__snapFlowLoaded) return;
  window.__snapFlowLoaded = true;
  let hovered = null, selected = null, toastTimer;

  const validImage = el => el instanceof HTMLImageElement && el.complete && el.naturalWidth > 0;
  document.addEventListener("pointerover", e => {
    const img = e.target.closest?.("img");
    if (validImage(img)) hovered = img;
  }, true);
  document.addEventListener("pointerout", e => {
    const img = e.target.closest?.("img");
    if (img === hovered && !img.matches(":hover")) hovered = null;
  }, true);
  document.addEventListener("click", e => {
    const img = e.target.closest?.("img");
    if (!validImage(img)) return;
    selected?.classList.remove("snapflow-selected");
    selected = img;
    selected.classList.add("snapflow-selected");
    toast("Image selected · Alt+C to copy");
  }, true);

  document.addEventListener("keydown", async e => {
    const key = e.key.toLowerCase();
    if (e.altKey && !e.ctrlKey && !e.metaKey && key === "c") {
      e.preventDefault();
      e.stopImmediatePropagation();
      const img = hovered?.matches(":hover") ? hovered : selected;
      if (!validImage(img)) {
        toast("Hover over or click an image first", true);
        return;
      }
      await copyImage(img);
      return;
    }
    if (e.altKey && !e.ctrlKey && !e.metaKey && key === "v") {
      e.preventDefault();
      e.stopImmediatePropagation();
      await pasteImage();
      return;
    }
    if (e.key === "Escape" && selected) {
      selected.classList.remove("snapflow-selected");
      selected = null;
      toast("Selection cleared");
    }
  }, true);

  chrome.runtime.onMessage.addListener(message => {
    if (message?.type === "SNAPFLOW_TOAST") toast(message.message || "SnapFlow", Boolean(message.error));
  });

  async function copyImage(img) {
    try {
      const res = await fetch(img.currentSrc || img.src, { mode: "cors", credentials: "same-origin" });
      if (!res.ok) throw new Error("Image request failed");
      const blob = await res.blob();
      const bitmap = await createImageBitmap(blob);
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      canvas.getContext("2d").drawImage(bitmap, 0, 0);
      bitmap.close();
      const png = await new Promise((resolve, reject) =>
        canvas.toBlob(blobResult => blobResult ? resolve(blobResult) : reject(new Error("PNG conversion failed")), "image/png")
      );
      await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
      toast("Image copied to clipboard");
    } catch (err) {
      console.warn("[SnapFlow]", err);
      toast("Couldn't copy image · source may block access", true);
    }
  }

  async function pasteImage() {
    try {
      const items = await navigator.clipboard.read();
      let blob = null;
      for (const item of items) {
        const type = item.types.find(value => value.startsWith("image/"));
        if (type) {
          blob = await item.getType(type);
          break;
        }
      }
      if (!blob) {
        toast("Clipboard has no image", true);
        return;
      }
      const file = new File([blob], "snapflow-image.png", { type: blob.type || "image/png" });
      const active = document.activeElement;
      if (active instanceof HTMLInputElement && active.type === "file") {
        const data = new DataTransfer();
        Array.from(active.files || []).forEach(existing => data.items.add(existing));
        data.items.add(file);
        active.files = data.files;
        active.dispatchEvent(new Event("input", { bubbles: true }));
        active.dispatchEvent(new Event("change", { bubbles: true }));
        toast("Image added to file input");
        return;
      }
      const editor = active?.isContentEditable ? active : active?.closest?.('[contenteditable="true"]');
      if (editor) {
        const reader = new FileReader();
        reader.onload = () => {
          editor.focus();
          if (document.execCommand("insertImage", false, reader.result)) toast("Image pasted");
          else toast("Try native Ctrl+V", true);
        };
        reader.readAsDataURL(blob);
        return;
      }
      toast("Use native Ctrl+V in this editor", true);
    } catch (err) {
      console.warn("[SnapFlow]", err);
      toast("Clipboard access failed · check permission", true);
    }
  }

  function toast(message, error = false) {
    let host = document.getElementById("snapflow-toast");
    if (!host) {
      host = document.createElement("div");
      host.id = "snapflow-toast";
      host.attachShadow({ mode: "open" });
      document.documentElement.appendChild(host);
      const style = document.createElement("style");
      style.textContent = ".toast{position:fixed;z-index:2147483647;right:22px;bottom:22px;padding:11px 16px;border-radius:10px;background:#17172b;color:white;font:13px system-ui;box-shadow:0 5px 24px #0005;opacity:0;transition:opacity .15s;pointer-events:none}.show{opacity:1}.error{background:#7f1d1d}";
      host.shadowRoot.append(style);
      const node = document.createElement("div");
      node.className = "toast";
      host.shadowRoot.append(node);
    }
    const node = host.shadowRoot.querySelector(".toast");
    node.textContent = message;
    node.classList.toggle("error", error);
    node.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove("show"), 2800);
  }
})();
