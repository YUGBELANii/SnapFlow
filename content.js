(() => {
<<<<<<< HEAD
  if (window.__snapFlowLoaded) return;
  window.__snapFlowLoaded = true;
  const GEMINI_PROMPT = "Regenerate this image in clear resolution and change the background to white and fix the product positioning!";
  let hovered = null, selected = null, toastTimer;

  const validImage = el => el instanceof HTMLImageElement && el.complete && el.naturalWidth > 0;
  document.addEventListener("pointerover", e => {
    const img=e.target.closest?.("img"); if(validImage(img)) hovered=img;
  }, true);
  document.addEventListener("pointerout", e => {
    const img=e.target.closest?.("img"); if(img===hovered && !img.matches(":hover")) hovered=null;
  }, true);
  document.addEventListener("click", e => {
    const img=e.target.closest?.("img"); if(!validImage(img)) return;
    selected?.classList.remove("snapflow-selected"); selected=img;
    selected.classList.add("snapflow-selected"); toast("Image selected · Alt+C to copy");
  }, true);

  document.addEventListener("keydown", async e => {
    const key=e.key.toLowerCase();
    // Alt+Shift+P opens Gemini; Alt+Shift+G opens ChatGPT.
    if(e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && ["p","g"].includes(key)) {
      e.preventDefault(); e.stopImmediatePropagation();
      const target = key === "p" ? "geminiDirect" : "chatgpt";
      chrome.runtime.sendMessage({type:"SNAPFLOW_SWITCH",target},r=>{
        if(chrome.runtime.lastError || !r?.ok) toast(r?.error || "Could not open target tab",true);
      });
      return;
    }
    if(e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && key==="c") {
      const query=window.getSelection()?.toString().trim();
      e.preventDefault(); e.stopImmediatePropagation();
      if(!query) { toast("Select a product name first",true); return; }
      chrome.runtime.sendMessage({type:"SNAPFLOW_SEARCH",query}, r => {
        if(chrome.runtime.lastError || !r?.ok) toast(r?.error || "Google Images search failed",true);
        else toast("Searching: "+query);
      }); return;
    }
    if(e.altKey && !e.ctrlKey && !e.metaKey && ["1","2","3"].includes(key)) {
      e.preventDefault(); e.stopImmediatePropagation();
      const target={"1":"admin","2":"google","3":"gemini"}[key];
      chrome.runtime.sendMessage({type:"SNAPFLOW_SWITCH",target},r=>{
        if(chrome.runtime.lastError || !r?.ok) toast(r?.error || "Tab switch failed",true);
      }); return;
    }
    if(e.altKey && !e.ctrlKey && !e.metaKey && key==="c") {
      e.preventDefault(); e.stopImmediatePropagation();
      const img=hovered?.matches(":hover")?hovered:selected;
      if(!validImage(img)) {toast("Hover over or click an image first",true);return;}
      await copyImage(img); return;
    }
    if(e.altKey && !e.ctrlKey && !e.metaKey && key==="v") {
      e.preventDefault(); e.stopImmediatePropagation(); await pasteImage(); return;
    }
    if(e.altKey && !e.ctrlKey && !e.metaKey && key==="p") {
      e.preventDefault(); e.stopImmediatePropagation(); insertPrompt(); return;
    }
    if(e.key==="Escape" && selected) {
      selected.classList.remove("snapflow-selected"); selected=null; toast("Selection cleared");
    }
  },true);

  async function copyImage(img) {
    try {
      const res=await fetch(img.currentSrc||img.src,{mode:"cors",credentials:"same-origin"});
      if(!res.ok) throw new Error("Image request failed");
      const blob=await res.blob();
      const bitmap=await createImageBitmap(blob);
      const canvas=document.createElement("canvas"); canvas.width=bitmap.width; canvas.height=bitmap.height;
      canvas.getContext("2d").drawImage(bitmap,0,0); bitmap.close();
      const png=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("PNG conversion failed")),"image/png"));
      await navigator.clipboard.write([new ClipboardItem({"image/png":png})]);
      toast("Image copied to clipboard");
    } catch(err) { console.warn("[SnapFlow]",err); toast("Couldn't copy image · source may block access",true); }
  }

  async function pasteImage() {
    try {
      const items=await navigator.clipboard.read(); let blob=null;
      for(const item of items) { const type=item.types.find(t=>t.startsWith("image/")); if(type){blob=await item.getType(type);break;} }
      if(!blob){toast("Clipboard has no image",true);return;}
      const file=new File([blob],"snapflow-image.png",{type:blob.type||"image/png"});
      const active=document.activeElement;
      if(active instanceof HTMLInputElement && active.type==="file") {
        const dt=new DataTransfer(); Array.from(active.files||[]).forEach(f=>dt.items.add(f)); dt.items.add(file);
        active.files=dt.files; active.dispatchEvent(new Event("input",{bubbles:true})); active.dispatchEvent(new Event("change",{bubbles:true}));
        toast("Image added to file input"); return;
      }
      const editor=active?.isContentEditable?active:active?.closest?.('[contenteditable="true"]');
      if(editor) {
        const reader=new FileReader();
        reader.onload=()=>{editor.focus(); if(document.execCommand("insertImage",false,reader.result)) toast("Image pasted"); else toast("Try native Ctrl+V",true);};
        reader.readAsDataURL(blob); return;
      }
      toast("Use native Ctrl+V in this editor",true);
    } catch(err) { console.warn("[SnapFlow]",err); toast("Clipboard access failed · check permission",true); }
  }

  function insertPrompt() {
    if(location.hostname!=="gemini.google.com"){toast("Open Gemini first",true);return;}
    const active=document.activeElement;
    const editor=active?.isContentEditable?active:active?.closest?.('[contenteditable="true"]')||
      Array.from(document.querySelectorAll('[contenteditable="true"],textarea')).find(el=>{const r=el.getBoundingClientRect();return r.width>0&&r.height>0;});
    if(!editor){toast("Click Gemini's prompt box, then retry",true);return;}
    editor.focus(); if(document.execCommand("insertText",false,GEMINI_PROMPT)) toast("Prompt inserted · review before sending");
    else toast("Couldn't insert prompt",true);
  }

  function toast(message,error=false) {
    let host=document.getElementById("snapflow-toast");
    if(!host){host=document.createElement("div");host.id="snapflow-toast";host.attachShadow({mode:"open"});document.documentElement.appendChild(host);
      const style=document.createElement("style");style.textContent=".toast{position:fixed;z-index:2147483647;right:22px;bottom:22px;padding:11px 16px;border-radius:10px;background:#17172b;color:white;font:13px system-ui;box-shadow:0 5px 24px #0005;opacity:0;transition:opacity .15s;pointer-events:none}.show{opacity:1}.error{background:#7f1d1d}";
      host.shadowRoot.append(style);const node=document.createElement("div");node.className="toast";host.shadowRoot.append(node);}
    const node=host.shadowRoot.querySelector(".toast");node.textContent=message;node.classList.toggle("error",error);node.classList.add("show");
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.classList.remove("show"),2800);
  }
})();
=======
  if (window.__quickImageCopyLoadedV12) return;
  window.__quickImageCopyLoadedV12 = true;

  const GEMINI_PROMPT =
    "Regenerate this image in clear resolution and change the background to white " +
    "and fix the product positioning!";

  let hoveredImage = null;
  let selectedImage = null;
  let toastTimer = null;

  const isImage = (node) =>
    node instanceof HTMLImageElement && node.complete && node.naturalWidth > 0;

  document.addEventListener("pointerover", (event) => {
    const image = event.target.closest?.("img");
    if (isImage(image)) hoveredImage = image;
  }, true);

  document.addEventListener("pointerout", (event) => {
    const image = event.target.closest?.("img");
    if (image && hoveredImage === image && !image.matches(":hover")) hoveredImage = null;
  }, true);

  document.addEventListener("click", (event) => {
    const image = event.target.closest?.("img");
    if (!isImage(image)) return;
    if (selectedImage) selectedImage.classList.remove("qic-selected");
    selectedImage = image;
    selectedImage.classList.add("qic-selected");
    showToast("Image selected · Alt + C to copy");
  }, true);

  document.addEventListener("keydown", async (event) => {
    const key = event.key.toLowerCase();

    // Open Gemini or ChatGPT in the current window, reusing an existing tab.
    if (event.altKey && event.shiftKey && !event.ctrlKey && !event.metaKey && ["p", "g"].includes(key)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const target = key === "p" ? "gemini" : "chatgpt";
      chrome.runtime.sendMessage({ type: "QIC_SWITCH_TAB", target }, (response) => {
        if (chrome.runtime.lastError) {
          showToast("Couldn't open " + (target === "gemini" ? "Gemini" : "ChatGPT") + ": " + chrome.runtime.lastError.message, true);
        } else if (!response?.ok) {
          showToast(response?.error || "Couldn't open target tab", true);
        }
      });
      return;
    }

    // Select a product name anywhere (usually in the Admin tab), then
    // Alt + Shift + C opens Google Images with that text as the query.
    if (event.altKey && event.shiftKey && !event.ctrlKey && !event.metaKey && key === "c") {
      const selectedText = window.getSelection()?.toString().trim();
      if (!selectedText) {
        event.preventDefault();
        event.stopImmediatePropagation();
        showToast("Select a product name first, then press Alt + Shift + C", true);
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      chrome.runtime.sendMessage(
        { type: "QIC_SEARCH_GOOGLE_IMAGES", query: selectedText },
        (response) => {
          if (chrome.runtime.lastError) {
            showToast("Couldn't open Google Images: " + chrome.runtime.lastError.message, true);
          } else if (!response?.ok) {
            showToast(response?.error || "Couldn't start image search", true);
          } else {
            showToast("Searching Google Images: " + selectedText);
          }
        }
      );
      return;
    }

    if (event.altKey && !event.ctrlKey && !event.metaKey && ["1", "2", "3"].includes(key)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const target = ({ "1": "admin", "2": "google", "3": "gemini" })[key];
      chrome.runtime.sendMessage({ type: "QIC_SWITCH_TAB", target }, (response) => {
        if (chrome.runtime.lastError) {
          showToast("Couldn't switch tabs: " + chrome.runtime.lastError.message, true);
        } else if (!response?.ok) {
          showToast(response?.error || "Target tab not found", true);
        }
      });
      return;
    }

    if (event.altKey && !event.ctrlKey && !event.metaKey && key === "c") {
      event.preventDefault();
      event.stopImmediatePropagation();
      const target = hoveredImage && hoveredImage.matches(":hover")
        ? hoveredImage
        : selectedImage;
      if (!isImage(target)) {
        showToast("Hover over or click an image first", true);
        return;
      }
      await copyActualImage(target);
      return;
    }

    if (event.altKey && !event.ctrlKey && !event.metaKey && key === "v") {
      event.preventDefault();
      event.stopImmediatePropagation();
      await pasteClipboardImage();
      return;
    }

    if (event.altKey && !event.ctrlKey && !event.metaKey && key === "p") {
      event.preventDefault();
      event.stopImmediatePropagation();
      insertGeminiPrompt();
      return;
    }

    if (event.key === "Escape" && selectedImage) {
      selectedImage.classList.remove("qic-selected");
      selectedImage = null;
      showToast("Image selection cleared");
    }
  }, true);

  async function copyActualImage(img) {
    try {
      const response = await fetch(img.currentSrc || img.src, {
        mode: "cors",
        credentials: "same-origin",
        cache: "force-cache"
      });
      if (!response.ok) throw new Error(`Image request failed (${response.status})`);

      const sourceBlob = await response.blob();
      if (!sourceBlob.type.startsWith("image/")) throw new Error("Not a supported image");

      let outputBlob = sourceBlob;
      if (sourceBlob.type !== "image/png") {
        const bitmap = await createImageBitmap(sourceBlob);
        const canvas = document.createElement("canvas");
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const context = canvas.getContext("2d");
        context.drawImage(bitmap, 0, 0);
        outputBlob = await new Promise((resolve, reject) =>
          canvas.toBlob(blob => blob
            ? resolve(blob)
            : reject(new Error("Image conversion failed")), "image/png")
        );
        bitmap.close();
      }

      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": outputBlob })
      ]);
      showToast("Image copied · Alt + V to paste");
    } catch (error) {
      console.warn("[Quick Image Copy]", error);
      showToast("Couldn't copy: site may block image access", true);
    }
  }

  async function pasteClipboardImage() {
    try {
      const items = await navigator.clipboard.read();
      let imageBlob = null;
      for (const item of items) {
        const type = item.types.find(value => value.startsWith("image/"));
        if (type) {
          imageBlob = await item.getType(type);
          break;
        }
      }
      if (!imageBlob) {
        showToast("Clipboard doesn't contain an image", true);
        return;
      }

      const file = new File([imageBlob], "pasted-image.png", {
        type: imageBlob.type || "image/png",
        lastModified: Date.now()
      });
      const active = document.activeElement;

      if (active instanceof HTMLInputElement && active.type === "file") {
        const transfer = new DataTransfer();
        for (const existing of Array.from(active.files || [])) transfer.items.add(existing);
        transfer.items.add(file);
        active.files = transfer.files;
        active.dispatchEvent(new Event("input", { bubbles: true }));
        active.dispatchEvent(new Event("change", { bubbles: true }));
        showToast("Image added to file input");
        return;
      }

      const editable = findEditable(active);
      if (editable) {
        const dataUrl = await blobToDataUrl(imageBlob);
        editable.focus();
        const inserted = document.execCommand("insertImage", false, dataUrl);
        if (inserted) {
          showToast("Image pasted");
          return;
        }
      }

      showToast("This field may not support scripted image paste · try Ctrl + V", true);
    } catch (error) {
      console.warn("[Quick Image Copy] Paste failed", error);
      showToast("Couldn't read clipboard image · allow clipboard access", true);
    }
  }

  function findEditable(active) {
    if (active?.isContentEditable) return active;
    const focusedEditable = active?.closest?.('[contenteditable="true"]');
    if (focusedEditable) return focusedEditable;

    // Gemini's composer is a contenteditable region inside rich-textarea.
    const candidates = Array.from(document.querySelectorAll(
      'rich-textarea [contenteditable="true"], [contenteditable="true"], textarea'
    ));
    return candidates.find(el => {
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && !el.disabled && !el.readOnly;
    }) || null;
  }

  function insertGeminiPrompt() {
    if (location.hostname !== "gemini.google.com") {
      showToast("Open Gemini first, then press Alt + P", true);
      return;
    }

    const editor = findEditable(document.activeElement);
    if (!editor) {
      showToast("Gemini prompt box not found. Click it once, then press Alt + P.", true);
      return;
    }

    editor.focus();
    const inserted = document.execCommand("insertText", false, GEMINI_PROMPT);
    if (inserted) {
      editor.dispatchEvent(new InputEvent("input", {
        bubbles: true,
        inputType: "insertText",
        data: GEMINI_PROMPT
      }));
      showToast("Gemini prompt inserted · review before sending");
      return;
    }

    showToast("Couldn't insert prompt. Click Gemini's text box and retry.", true);
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error || new Error("Could not read image"));
      reader.readAsDataURL(blob);
    });
  }

  function showToast(message, error = false) {
    let host = document.getElementById("qic-toast-host");
    if (!host) {
      host = document.createElement("div");
      host.id = "qic-toast-host";
      host.attachShadow({ mode: "open" });
      document.documentElement.appendChild(host);
      const style = document.createElement("style");
      style.textContent = `
        .toast {
          position: fixed; z-index: 2147483647; right: 22px; bottom: 22px;
          padding: 11px 16px; border-radius: 10px; background: #171717;
          color: #fff; font: 13px/1.4 system-ui, sans-serif;
          box-shadow: 0 5px 24px #0005; opacity: 0; transform: translateY(8px);
          transition: opacity .16s ease, transform .16s ease;
          pointer-events: none; max-width: 360px;
        }
        .toast.show { opacity: 1; transform: translateY(0); }
        .toast.error { background: #7f1d1d; }
      `;
      host.shadowRoot.appendChild(style);
      const node = document.createElement("div");
      node.className = "toast";
      host.shadowRoot.appendChild(node);
    }
    const toast = host.shadowRoot.querySelector(".toast");
    toast.textContent = message;
    toast.classList.toggle("error", error);
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
  }
})();
>>>>>>> bcffb95 (chore: sync local SnapFlow updates)
