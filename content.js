(() => {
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
