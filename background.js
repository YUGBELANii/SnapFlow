importScripts("clipboard-bin.js");

const DEFAULT_WEBSITE_SHORTCUTS = {
  "1": { name: "", url: "" },
  "2": { name: "", url: "" },
  "3": { name: "", url: "" },
  "4": { name: "", url: "" }
};

function normalizeTargetUrl(value) {
  try {
    const url = new URL(String(value || "").trim());
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

async function ensureSettingsMigration() {
  const data = await chrome.storage.sync.get(["snapflowWebsiteShortcuts", "snapflowTabTargets"]);
  if (data.snapflowWebsiteShortcuts) return;

  const old = data.snapflowTabTargets || {};
  await chrome.storage.sync.set({
    snapflowWebsiteShortcuts: {
      "1": { name: old.admin ? "Previous primary work tab" : "", url: normalizeTargetUrl(old.admin) || "" },
      "2": { name: old.google ? "Previous image-search tab" : "", url: normalizeTargetUrl(old.google) || "" },
      "3": { name: old.gemini ? "Previous AI workspace tab" : "", url: normalizeTargetUrl(old.gemini) || "" },
      "4": { name: "", url: "" }
    }
  });
}

function sameTargetTab(tabUrl, targetUrl) {
  try {
    const tab = new URL(tabUrl);
    const target = new URL(targetUrl);
    return tab.origin === target.origin &&
      (tab.pathname === target.pathname ||
       tab.pathname.startsWith(target.pathname.endsWith("/") ? target.pathname : target.pathname + "/"));
  } catch {
    return false;
  }
}

function isGoogleSearchTab(value) {
  try {
    const url = new URL(value);
    const host = url.hostname === "google.com" ||
      url.hostname.endsWith(".google.com") ||
      url.hostname === "google.co.in" ||
      url.hostname.endsWith(".google.co.in");
    return host && url.pathname === "/search" &&
      !url.searchParams.has("tbm") && url.searchParams.get("udm") !== "2";
  } catch {
    return false;
  }
}

async function runSearch(query, createNewTab, senderTab) {
  const cleanQuery = String(query || "").trim();
  if (!cleanQuery) return { ok: false, error: "Select some text before searching." };

  const url = "https://www.google.com/search?q=" + encodeURIComponent(cleanQuery);
  if (createNewTab) {
    await chrome.tabs.create({ url, active: true, windowId: senderTab?.windowId });
    return { ok: true };
  }

  const tabs = await chrome.tabs.query({});
  const matches = tabs.filter(tab => tab.url && isGoogleSearchTab(tab.url));
  const existing = matches.find(tab => tab.windowId === senderTab?.windowId) || matches[0];
  if (existing) {
    await chrome.tabs.update(existing.id, { url, active: true });
    await chrome.windows.update(existing.windowId, { focused: true });
  } else {
    await chrome.tabs.create({ url, active: true, windowId: senderTab?.windowId });
  }
  return { ok: true };
}

async function openWebsiteShortcut(number, activeTab) {
  const data = await chrome.storage.sync.get("snapflowWebsiteShortcuts");
  const item = data.snapflowWebsiteShortcuts?.[String(number)] || DEFAULT_WEBSITE_SHORTCUTS[String(number)];
  const url = normalizeTargetUrl(item?.url);
  if (!url) {
    try {
      await chrome.tabs.sendMessage(activeTab.id, {
        type: "SNAPFLOW_TOAST",
        message: "Website shortcut " + number + " isn't configured. Set it in SnapFlow settings.",
        error: true
      });
    } catch {}
    return;
  }

  const tabs = await chrome.tabs.query({});
  const matches = tabs.filter(tab => tab.url && sameTargetTab(tab.url, url));
  const existing = matches.find(tab => tab.windowId === activeTab.windowId) || matches[0];
  if (existing) {
    await chrome.windows.update(existing.windowId, { focused: true });
    await chrome.tabs.update(existing.id, { active: true });
  } else {
    await chrome.tabs.create({ url, active: true, windowId: activeTab.windowId });
  }
}

chrome.runtime.onInstalled.addListener(() => {
  ensureSettingsMigration().catch(error => console.warn("[SnapFlow] Settings migration failed:", error));
});
chrome.runtime.onStartup.addListener(() => {
  ensureSettingsMigration().catch(error => console.warn("[SnapFlow] Settings migration failed:", error));
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== "SNAPFLOW_SEARCH") return;
  runSearch(message.query, Boolean(message.newTab), sender.tab)
    .then(sendResponse)
    .catch(error => sendResponse({ ok: false, error: error.message || "Google Search failed." }));
  return true;
});

async function readActiveSelection(tabId) {
  const results = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => {
      const active = document.activeElement;
      if (active && typeof active.selectionStart === "number" &&
          typeof active.selectionEnd === "number" &&
          active.selectionEnd > active.selectionStart) {
        return String(active.value || "").slice(active.selectionStart, active.selectionEnd).trim();
      }
      return window.getSelection()?.toString().trim() || "";
    }
  });
  return results?.[0]?.result || "";
}

async function moveTab(direction, activeTab) {
  const tabs = await chrome.tabs.query({ windowId: activeTab.windowId });
  const ordered = tabs.filter(tab => Number.isInteger(tab.index)).sort((a, b) => a.index - b.index);
  const currentIndex = ordered.findIndex(tab => tab.id === activeTab.id);
  if (currentIndex < 0) return;
  const destinationIndex = currentIndex + direction;
  if (destinationIndex < 0 || destinationIndex >= ordered.length) return;
  await chrome.tabs.update(ordered[destinationIndex].id, { active: true });
}


async function openExtensionPage(path) {
  const url = chrome.runtime.getURL(path);
  const tabs = await chrome.tabs.query({});
  const existing = tabs.find(tab => tab.url === url);
  if (existing) {
    await chrome.windows.update(existing.windowId, { focused: true });
    await chrome.tabs.update(existing.id, { active: true });
    return;
  }
  await chrome.tabs.create({ url, active: true });
}

chrome.commands.onCommand.addListener(async command => {
  try {
    if (command === "open-bin") {
      await openExtensionPage("bin.html");
      return;
    }

    if (command === "open-panel") {
      await chrome.runtime.openOptionsPage();
      return;
    }

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return;

    if (command === "tab-next" || command === "tab-previous") {
      await moveTab(command === "tab-next" ? 1 : -1, tab);
      return;
    }

    if (command === "search-reuse" || command === "search-new") {
      const query = await readActiveSelection(tab.id);
      if (!query) return;
      await runSearch(query, command === "search-new", tab);
      return;
    }

    if (!command.startsWith("website-")) return;
    await ensureSettingsMigration();
    await openWebsiteShortcut(command.slice("website-".length), tab);
  } catch (error) {
    console.warn("[SnapFlow] Shortcut failed:", command, error);
  }
});
