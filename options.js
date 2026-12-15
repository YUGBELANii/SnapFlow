const DEFAULTS = {
  admin: "https://admin.fattakse.in/admin/master-product/list",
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
      if (key === "admin") {
        setStatus("Alt + 1 needs a primary work-tab URL.", true);
        form.elements[key].focus();
        return;
      }
      values[key] = "";
      continue;
    }

    try {
      const url = new URL(raw);
      if (url.protocol !== "https:") throw new Error("HTTPS required");
      values[key] = url.href;
    } catch {
      setStatus("Enter a valid HTTPS URL, or leave an optional destination blank.", true);
      form.elements[key].focus();
      return;
    }
  }

  chrome.storage.sync.set({ snapflowTabTargets: values }, () => {
    if (chrome.runtime.lastError) setStatus(chrome.runtime.lastError.message, true);
    else setStatus("Saved. Your configured shortcuts are ready.");
  });
});

document.getElementById("reset").addEventListener("click", () => {
  show(DEFAULTS);
  chrome.storage.sync.set({ snapflowTabTargets: DEFAULTS }, () => {
    if (chrome.runtime.lastError) setStatus(chrome.runtime.lastError.message, true);
    else setStatus("Defaults restored. Optional destinations are blank.");
  });
});
