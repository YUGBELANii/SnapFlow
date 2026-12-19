const grid = document.getElementById("grid");
const statusNode = document.getElementById("status");
const countNode = document.getElementById("count");
const sequenceInput = document.getElementById("sequence");
function send(type, extra = {}) {
  return new Promise((resolve, reject) => chrome.runtime.sendMessage({ type, ...extra }, result => {
    if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
    else if (!result?.ok) reject(new Error(result?.error || "Clipboard Bin request failed."));
    else resolve(result);
  }));
}
function status(message, error = false) { statusNode.textContent = message; statusNode.style.color = error ? "#ff9a9a" : "#8fe2bd"; }
async function load() {
  try {
    const result = await send("SNAPFLOW_BIN_LIST");
    grid.replaceChildren();
    countNode.textContent = result.images.length + " / 50";
    if (!result.images.length) {
      const empty = document.createElement("div"); empty.className = "empty"; empty.textContent = "Your bin is empty. Hover over or click an image and press Alt + C."; grid.append(empty);
      return;
    }
    const selected = await chrome.storage.local.get("snapflowBinSelectedCache");
    for (const image of result.images) {
      const card = document.createElement("article");
      card.className = "item" + (selected.snapflowBinSelectedCache === image.id ? " selected" : "");
      card.tabIndex = 0;
      const preview = document.createElement("img"); preview.src = image.dataUrl; preview.alt = image.name;
      const label = document.createElement("p"); label.textContent = new Date(image.createdAt).toLocaleString();
      const remove = document.createElement("button"); remove.type = "button"; remove.textContent = "Remove";
      card.addEventListener("click", async event => {
        if (event.target === remove) return;
        try { await send("SNAPFLOW_BIN_SELECT", { id: image.id }); await chrome.storage.local.set({ snapflowBinSelectedCache: image.id }); await load(); status("Selected image for Alt + V."); } catch (error) { status(error.message, true); }
      });
      card.addEventListener("keydown", event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); card.click(); } });
      remove.addEventListener("click", async () => { try { await send("SNAPFLOW_BIN_REMOVE", { id: image.id }); const saved = await chrome.storage.local.get("snapflowBinSelectedCache"); if (saved.snapflowBinSelectedCache === image.id) await chrome.storage.local.remove("snapflowBinSelectedCache"); await load(); status("Image removed."); } catch (error) { status(error.message, true); } });
      card.append(preview, label, remove); grid.append(card);
    }
  } catch (error) { status(error.message, true); }
}
document.getElementById("refresh").addEventListener("click", load);
document.getElementById("clear").addEventListener("click", async () => {
  if (!confirm("Remove every image from the Clipboard Bin?")) return;
  try { await send("SNAPFLOW_BIN_CLEAR"); await chrome.storage.local.remove("snapflowBinSelectedCache"); sequenceInput.checked = false; await load(); status("Clipboard Bin cleared."); } catch (error) { status(error.message, true); }
});
sequenceInput.addEventListener("change", async () => {
  try { await send("SNAPFLOW_BIN_SEQUENCE", { enabled: sequenceInput.checked }); status(sequenceInput.checked ? "Sequence started. Focus a supported page and press Alt + V for each image." : "Sequential paste stopped."); }
  catch (error) { sequenceInput.checked = false; status(error.message, true); }
});
load();