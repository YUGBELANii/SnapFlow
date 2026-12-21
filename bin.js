const grid = document.getElementById("grid");
const statusNode = document.getElementById("status");
const countNode = document.getElementById("count");
const sequenceInput = document.getElementById("sequence");
const clearConfirmation = document.getElementById("clear-confirmation");
const clearButton = document.getElementById("clear");
const MAX_IMAGES = 10;

function send(type, extra = {}) {
  return new Promise((resolve, reject) => chrome.runtime.sendMessage({ type, ...extra }, result => {
    if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
    else if (!result?.ok) reject(new Error(result?.error || "Clipboard Bin request failed."));
    else resolve(result);
  }));
}
function status(message, error = false) {
  statusNode.textContent = message;
  statusNode.style.color = error ? "#f08d98" : "#a3e635";
}
async function load() {
  try {
    const [result, state] = await Promise.all([send("SNAPFLOW_BIN_LIST"), send("SNAPFLOW_BIN_STATUS")]);
    grid.replaceChildren();
    countNode.textContent = result.images.length + " / " + MAX_IMAGES;
    sequenceInput.checked = state.sequence;
    if (!result.images.length) {
      const empty = document.createElement("div");
      empty.className = "empty";
      const title = document.createElement("strong");
      title.textContent = "Your bin is clear";
      empty.append(title, document.createTextNode("Copy an image with Alt + C and it will appear here."));
      grid.append(empty);
      return;
    }
    for (const image of result.images) {
      const card = document.createElement("article");
      const isSelected = state.selectedId === image.id;
      card.className = "item" + (isSelected ? " selected" : "");
      card.tabIndex = 0;
      card.setAttribute("aria-label", (isSelected ? "Selected: " : "") + image.name);
      const preview = document.createElement("img");
      preview.src = image.dataUrl;
      preview.alt = image.name;
      const meta = document.createElement("div");
      meta.className = "item-meta";
      const label = document.createElement("p");
      label.textContent = new Date(image.createdAt).toLocaleString();
      const selected = document.createElement("span");
      selected.className = "selected-label";
      selected.textContent = isSelected ? "SELECTED" : "";
      meta.append(label, selected);
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Remove image";
      card.addEventListener("click", async event => {
        if (event.target === remove) return;
        try {
          await send("SNAPFLOW_BIN_SELECT", { id: image.id });
          await load();
          status("Image selected · ready for Alt + V.");
        } catch (error) { status(error.message, true); }
      });
      card.addEventListener("keydown", event => {
        if ((event.key === "Enter" || event.key === " ") && event.target === card) {
          event.preventDefault();
          card.click();
        }
      });
      remove.addEventListener("click", async () => {
        try {
          await send("SNAPFLOW_BIN_REMOVE", { id: image.id });
          await load();
          status("Image removed from the bin.");
        } catch (error) { status(error.message, true); }
      });
      card.append(preview, meta, remove);
      grid.append(card);
    }
  } catch (error) { status(error.message, true); }
}
document.getElementById("refresh").addEventListener("click", load);
clearButton.addEventListener("click", () => {
  clearConfirmation.hidden = false;
  document.getElementById("cancel-clear").focus();
});
document.getElementById("cancel-clear").addEventListener("click", () => {
  clearConfirmation.hidden = true;
  clearButton.focus();
});
document.getElementById("confirm-clear").addEventListener("click", async () => {
  try {
    await send("SNAPFLOW_BIN_CLEAR");
    await chrome.storage.local.remove("snapflowBinSelectedCache");
    sequenceInput.checked = false;
    clearConfirmation.hidden = true;
    await load();
    status("Clipboard Bin cleared.");
    clearButton.focus();
  } catch (error) { status(error.message, true); }
});
sequenceInput.addEventListener("change", async () => {
  try {
    await send("SNAPFLOW_BIN_SEQUENCE", { enabled: sequenceInput.checked });
    status(sequenceInput.checked ? "Bulk sequence enabled. Focus a supported page to paste." : "Bulk paste mode stopped.");
  } catch (error) {
    sequenceInput.checked = false;
    status(error.message, true);
  }
});
load();