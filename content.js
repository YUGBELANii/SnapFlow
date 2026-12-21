(() => {
  if (window.__snapFlowLoaded) return;
  window.__snapFlowLoaded = true;
  const DEFAULT_PROMPT = "Regenerate this image in clear resolution and change the background to white and fix the product positioning!";
  let hovered = null, selected = null, toastTimer, bulkPasteArmed = false, bulkPasteActive = false, bulkAdvanceRunning = false;
  let promptShortcutEnabled = true;
  chrome.storage.sync.get("snapflowPromptEnabled", data => {
    promptShortcutEnabled = data.snapflowPromptEnabled !== false;
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "sync" && changes.snapflowPromptEnabled) {
      promptShortcutEnabled = changes.snapflowPromptEnabled.newValue !== false;
    }
  });

  const validImage = el => el instanceof HTMLImageElement && el.complete && el.naturalWidth > 0;

  // Return metadata only. Never read editor values or clipboard payload bytes.
  function detectPasteEnvironment(event) {
    const target = event?.target instanceof Element ? event.target : document.activeElement;
    const editable = target?.closest?.('input, textarea, [contenteditable=""], [contenteditable="true"], [role="textbox"]') || target;
    const tag = editable?.tagName?.toLowerCase() || "unknown";
    const inputType = tag === "input" ? String(editable.type || "text").toLowerCase() : null;
    const isEditable = Boolean(editable && (
      editable.isContentEditable ||
      tag === "textarea" ||
      (tag === "input" && !["button", "submit", "checkbox", "radio", "file", "hidden"].includes(inputType)) ||
      editable.getAttribute?.("role") === "textbox"
    ));
    return {
      eventSeen: Boolean(event),
      trusted: Boolean(event?.isTrusted),
      targetTag: tag,
      inputType,
      isEditable,
      contentEditable: Boolean(editable?.isContentEditable),
      role: editable?.getAttribute?.("role") || null,
      clipboardTypes: event?.clipboardData ? Array.from(event.clipboardData.types || []) : [],
      defaultPreventedAtCapture: Boolean(event?.defaultPrevented)
    };
  }

  window.snapFlowDetectPasteEnvironment = detectPasteEnvironment;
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

    if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && key === "s") {
      e.preventDefault();
      e.stopImmediatePropagation();
      searchSelectedText(true);
      return;
    }
    if (e.altKey && !e.shiftKey && !e.ctrlKey && !e.metaKey && key === "s") {
      e.preventDefault();
      e.stopImmediatePropagation();
      searchSelectedText(false);
      return;
    }
    if (e.altKey && !e.shiftKey && !e.ctrlKey && !e.metaKey && key === "p" && promptShortcutEnabled) {
      e.preventDefault();
      e.stopImmediatePropagation();
      await insertCustomPrompt();
      return;
    }
    if (e.altKey && !e.shiftKey && !e.ctrlKey && !e.metaKey && key === "c") {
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
    if (e.ctrlKey && e.shiftKey && !e.altKey && !e.metaKey && key === "v") {
      e.preventDefault();
      e.stopImmediatePropagation();
      try {
        const started = await new Promise((resolve, reject) => chrome.runtime.sendMessage({ type: "SNAPFLOW_BIN_START" }, result => {
          if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
          else if (!result?.ok) reject(new Error(result?.error || "Could not start bulk paste."));
          else resolve(result);
        }));
        bulkPasteActive = true;
        bulkPasteArmed = false;
        await pasteImage();
        toast((started.resumed ? "Bulk paste resumed" : "Bulk paste started") + " · image " + (started.progress + 1) + " of " + started.total);
      } catch (error) {
        toast(error.message, true);
      }
      return;
    }
    // While the next image is being prepared, block Ctrl+V rather than
    // allowing the OS clipboard's previous image to be pasted a second time.
    // The user can press Ctrl+V again once the ready toast appears.
    if (e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey && key === "v" && bulkPasteActive && !bulkPasteArmed) {
      e.preventDefault();
      e.stopImmediatePropagation();
      toast("Next image is preparing · press Ctrl+V when ready", true);
      return;
    }
    if (e.altKey && !e.shiftKey && !e.ctrlKey && !e.metaKey && key === "v") {
      e.preventDefault();
      e.stopImmediatePropagation();
      await pasteImage();
      return;
    }
    if (e.key === "Escape") {
      bulkPasteArmed = false;
      bulkPasteActive = false;
      if (selected) {
        selected.classList.remove("snapflow-selected");
        selected = null;
        toast("Selection cleared · sequence cancelled");
      }
    }
  }, true);

  function hasImagePastePayload(event) {
    const data = event?.clipboardData;
    if (!data) return false;
    const types = Array.from(data.types || []).map(type => String(type).toLowerCase());
    if (types.some(type => type.startsWith("image/"))) return true;
    const items = Array.from(data.items || []);
    if (items.some(item => item.kind === "file" && /^image\//i.test(item.type || ""))) return true;
    const files = Array.from(data.files || []);
    return files.some(file => /^image\//i.test(file.type || ""));
  }

  function isEligibleImagePasteTarget(diagnostic) {
    return diagnostic.isEditable ||
      (diagnostic.targetTag === "input" && diagnostic.inputType === "file");
  }

  document.addEventListener("paste", event => {
    const diagnostic = detectPasteEnvironment(event);
    // Synthetic events are diagnostic-only; never advance the real queue.
    if (!diagnostic.trusted) return;
    queueMicrotask(() => {
      diagnostic.defaultPreventedAfterDispatch = Boolean(event.defaultPrevented);
      if (diagnostic.disposition !== "ignored-unrelated-paste") {
        diagnostic.disposition = diagnostic.defaultPreventedAfterDispatch
          ? "page-prevented-default"
          : diagnostic.isEditable ? "editable-target-native-paste" : "non-editable-target-native-paste";
      }
      window.__snapFlowLastPasteDiagnostic = diagnostic;
    });

    if (!bulkPasteActive || !bulkPasteArmed || bulkAdvanceRunning) return;
    // A text paste or paste into an unrelated page element must not consume
    // the pending image from the chronological queue.
    if (!hasImagePastePayload(event) || !isEligibleImagePasteTarget(diagnostic)) {
      bulkPasteArmed = false;
      diagnostic.disposition = "ignored-unrelated-paste";
      window.__snapFlowLastPasteDiagnostic = diagnostic;
      toast("Unrelated paste ignored · press Ctrl+Shift+V to prepare the image again", true);
      return;
    }
    bulkPasteArmed = false;
    bulkAdvanceRunning = true;
    (async () => {
      try {
        const result = await new Promise((resolve, reject) => chrome.runtime.sendMessage({ type: "SNAPFLOW_BIN_COMMIT" }, response => {
          if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
          else if (!response?.ok) reject(new Error(response?.error || "Bulk paste could not advance."));
          else resolve(response);
        }));
        if (result.done) {
          bulkPasteActive = false;
          toast("All " + result.total + " paste events observed · verify destination attachments before sending");
          return;
        }
        await pasteImage();
        toast("Paste event observed · " + result.progress + " of " + result.total + " advanced");
      } catch (error) {
        toast(error.message + " · sequence preserved; retry Ctrl+Shift+V", true);
      } finally {
        bulkAdvanceRunning = false;
      }
    })();
  }, true);

  chrome.runtime.onMessage.addListener(message => {
    if (message?.type === "SNAPFLOW_TOAST") toast(message.message || "SnapFlow", Boolean(message.error));
  });

  function searchSelectedText(newTab) {
    const active = document.activeElement;
    let query = "";
    if (active && typeof active.selectionStart === "number" &&
        typeof active.selectionEnd === "number" && active.selectionEnd > active.selectionStart) {
      query = String(active.value || "").slice(active.selectionStart, active.selectionEnd).trim();
    }
    if (!query) query = window.getSelection()?.toString().trim() || "";
    if (!query) {
      toast("Select some text before searching", true);
      return;
    }
    chrome.runtime.sendMessage({ type: "SNAPFLOW_SEARCH", query, newTab }, result => {
      if (chrome.runtime.lastError || !result?.ok) {
        toast(result?.error || "Google Search failed", true);
      } else {
        toast("Searching: " + query);
      }
    });
  }

  async function insertCustomPrompt() {
    try {
      const data = await chrome.storage.sync.get(["snapflowPromptText", "snapflowPromptEnabled"]);
      if (data.snapflowPromptEnabled === false) return;
      const prompt = String(data.snapflowPromptText ?? DEFAULT_PROMPT).trim();
      if (!prompt) {
        toast("Your custom prompt is empty. Add one in SnapFlow settings.", true);
        return;
      }
      const isVisible = element => {
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && getComputedStyle(element).visibility !== "hidden";
      };
      const active = document.activeElement;
      const isTextInput = element => element instanceof HTMLTextAreaElement ||
        (element instanceof HTMLInputElement && !["button", "submit", "checkbox", "radio", "file", "hidden"].includes(element.type));
      const editor = active && (active.isContentEditable || isTextInput(active)) && isVisible(active)
        ? active
        : Array.from(document.querySelectorAll('[contenteditable="true"],textarea,input:not([type="hidden"])')).find(isVisible);
      if (!editor) {
        toast("No visible text editor found. Focus an editor and retry.", true);
        return;
      }
      editor.focus();
      if (editor instanceof HTMLInputElement || editor instanceof HTMLTextAreaElement) {
        const start = typeof editor.selectionStart === "number" ? editor.selectionStart : editor.value.length;
        const end = typeof editor.selectionEnd === "number" ? editor.selectionEnd : start;
        editor.setRangeText(prompt, start, end, "end");
        editor.dispatchEvent(new Event("input", { bubbles: true }));
        toast("Custom prompt inserted · review before sending");
        return;
      }
      if (document.execCommand("insertText", false, prompt)) toast("Custom prompt inserted · review before sending");
      else toast("This editor rejected prompt insertion", true);
    } catch (error) {
      console.warn("[SnapFlow]", error);
      toast("Couldn't access your saved prompt", true);
    }
  }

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
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Could not prepare image for Clipboard Bin."));
        reader.readAsDataURL(png);
      });
      chrome.runtime.sendMessage({ type: "SNAPFLOW_BIN_ADD", dataUrl, name: img.alt || "Copied image" }, result => {
        if (chrome.runtime.lastError || !result?.ok) {
          toast(result?.error || "Copied, but couldn't save to Clipboard Bin", true);
        } else {
          toast("Image copied · saved to Clipboard Bin");
        }
      });
    } catch (err) {
      console.warn("[SnapFlow]", err);
      toast("Couldn't copy image · source may block access", true);
    }
  }

  async function pasteImage() {
    try {
      const result = await new Promise((resolve, reject) => chrome.runtime.sendMessage({ type: "SNAPFLOW_BIN_NEXT" }, response => {
        if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else resolve(response);
      }));
      if (result?.ok && result.dataUrl) {
        const response = await fetch(result.dataUrl);
        const blob = await response.blob();
        await pasteBlob(blob);
        return;
      }
      if (result?.done) {
        toast(result.error || "Sequence complete");
        return;
      }
      // Preserve the original clipboard workflow when the bin has no saved images.
      if (result?.error?.includes("Clipboard Bin is empty")) {
        const items = await navigator.clipboard.read();
        let blob = null;
        for (const item of items) {
          const type = item.types.find(value => value.startsWith("image/"));
          if (type) { blob = await item.getType(type); break; }
        }
        if (!blob) { toast("Clipboard has no image", true); return; }
        await pasteBlob(blob);
        return;
      }
      toast(result?.error || "Clipboard Bin unavailable", true);
    } catch (err) {
      console.warn("[SnapFlow]", err);
      toast("Image preparation failed · sequence preserved; retry Ctrl+Shift+V", true);
    }
  }

  async function pasteBlob(blob) {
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

    // Browsers do not allow extensions to synthesize a trusted Ctrl+V.
    // Put the selected image on the real OS/browser clipboard so the user's
    // next native Ctrl+V is handled by the target editor (WhatsApp included).
    try {
      const png = blob.type === "image/png" ? blob : await createImageBitmap(blob).then(bitmap => {
        const canvas = document.createElement("canvas");
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        canvas.getContext("2d").drawImage(bitmap, 0, 0);
        bitmap.close();
        return new Promise((resolve, reject) => canvas.toBlob(result => result ? resolve(result) : reject(new Error("Image conversion failed")), "image/png"));
      });
      await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
      const state = await new Promise(resolve => chrome.runtime.sendMessage({ type: "SNAPFLOW_BIN_STATUS" }, resolve));
      bulkPasteArmed = Boolean(state?.sequence);
      toast(bulkPasteArmed ? "Bulk image ready · press Ctrl+V to paste" : "Image ready on clipboard · press Ctrl+V to paste");
    } catch (error) {
      console.warn("[SnapFlow] Clipboard write failed", error);
      bulkPasteArmed = false;
      toast("Couldn't write image to clipboard · sequence preserved; retry Ctrl+Shift+V", true);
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
