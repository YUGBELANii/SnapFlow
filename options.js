const EMPTY_SHORTCUTS = {
  "1": { name: "", url: "" },
  "2": { name: "", url: "" },
  "3": { name: "", url: "" },
  "4": { name: "", url: "" }
};
const DEFAULT_PROMPT = "Regenerate this image in clear resolution and change the background to white and fix the product positioning!";
const form = document.getElementById("settings");
const status = document.getElementById("status");

function normalizeUrl(raw) {
  if (!raw.trim()) return "";
  const url = new URL(raw.trim());
  if (url.protocol !== "https:") throw new Error("HTTPS required");
  return url.href;
}

function showSettings(data = {}) {
  const shortcuts = data.snapflowWebsiteShortcuts || {};
  for (const number of ["1", "2", "3", "4"]) {
    const item = shortcuts[number] || EMPTY_SHORTCUTS[number];
    form.elements["name" + number].value = item.name || "";
    form.elements["url" + number].value = item.url || "";
  }
  form.elements.promptText.value = typeof data.snapflowPromptText === "string" ? data.snapflowPromptText : DEFAULT_PROMPT;
  form.elements.promptEnabled.checked = data.snapflowPromptEnabled !== false;
}

function setStatus(message, isError = false) {
  status.textContent = message;
  status.style.color = isError ? "#ff9a9a" : "#8fe2bd";
}

async function loadSettings() {
  const data = await chrome.storage.sync.get([
    "snapflowWebsiteShortcuts",
    "snapflowTabTargets",
    "snapflowPromptText",
    "snapflowPromptEnabled"
  ]);
  if (!data.snapflowWebsiteShortcuts) {
    const old = data.snapflowTabTargets || {};
    data.snapflowWebsiteShortcuts = {
      "1": { name: old.admin ? "Previous primary work tab" : "", url: old.admin || "" },
      "2": { name: old.google ? "Previous image-search tab" : "", url: old.google || "" },
      "3": { name: old.gemini ? "Previous AI workspace tab" : "", url: old.gemini || "" },
      "4": { name: "", url: "" }
    };
    await chrome.storage.sync.set({ snapflowWebsiteShortcuts: data.snapflowWebsiteShortcuts });
  }
  showSettings(data);
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  const shortcuts = {};
  for (const number of ["1", "2", "3", "4"]) {
    try {
      shortcuts[number] = {
        name: form.elements["name" + number].value.trim().slice(0, 40),
        url: normalizeUrl(form.elements["url" + number].value)
      };
    } catch {
      setStatus("Enter a valid HTTPS URL for shortcut " + number + ", or leave it blank.", true);
      form.elements["url" + number].focus();
      return;
    }
  }

  const promptText = form.elements.promptText.value;
  if (promptText.length > 4000) {
    setStatus("Your prompt is too long. Keep it under 4,000 characters.", true);
    return;
  }
  try {
    await chrome.storage.sync.set({
      snapflowWebsiteShortcuts: shortcuts,
      snapflowPromptText: promptText,
      snapflowPromptEnabled: form.elements.promptEnabled.checked
    });
    setStatus("Settings saved. Your new shortcuts are ready.");
  } catch (error) {
    setStatus(error.message || "Couldn't save settings.", true);
  }
});

document.getElementById("reset").addEventListener("click", async () => {
  const cleared = {
    snapflowWebsiteShortcuts: EMPTY_SHORTCUTS,
    snapflowPromptText: DEFAULT_PROMPT,
    snapflowPromptEnabled: true
  };
  try {
    await chrome.storage.sync.set(cleared);
    showSettings(cleared);
    setStatus("Website shortcuts cleared and the default prompt restored.");
  } catch (error) {
    setStatus(error.message || "Couldn't reset settings.", true);
  }
});

loadSettings().catch(error => setStatus(error.message || "Couldn't load settings.", true));
