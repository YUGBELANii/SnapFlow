const DEFAULTS = {
  admin: "",
  google: "",
  gemini: ""
};
const form = document.getElementById("settings");
const status = document.getElementById("status");

function show(values = {}) {
  for (const key of Object.keys(DEFAULTS)) {
    form.elements[key].value = values[key] ?? DEFAULTS[key];
  }
}

function setStatus(message, isError = false) {
  status.textContent = message;
  status.style.color = isError ? "#ff9a9a" : "#8fe2bd";
}

chrome.storage.sync.get("snapflowTabTargets", data => {
  show(data.snapflowTabTargets || {});
});

form.addEventListener("submit", event => {
  event.preventDefault();
  const values = {};

  for (const key of Object.keys(DEFAULTS)) {
    const raw = form.elements[key].value.trim();
    if (!raw) {
      values[key] = "";
      continue;
    }

    try {
      const url = new URL(raw);
      if (url.protocol !== "https:") throw new Error("HTTPS required");
      values[key] = url.href;
    } catch {
      setStatus("Enter a valid HTTPS URL, or leave the destination blank.", true);
      form.elements[key].focus();
      return;
    }
  }

  chrome.storage.sync.set({ snapflowTabTargets: values }, () => {
    if (chrome.runtime.lastError) setStatus(chrome.runtime.lastError.message, true);
    else setStatus("Saved. Only configured shortcuts will open a tab.");
  });
});

document.getElementById("reset").addEventListener("click", () => {
  show(DEFAULTS);
  chrome.storage.sync.set({ snapflowTabTargets: DEFAULTS }, () => {
    if (chrome.runtime.lastError) setStatus(chrome.runtime.lastError.message, true);
    else setStatus("All tab destinations cleared.");
  });
});
