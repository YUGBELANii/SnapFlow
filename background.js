const DEFAULT_WEBSITE_SHORTCUTS = {
  "1": { name: "", url: "" },
  "2": { name: "", url: "" },
  "3": { name: "", url: "" },
  "4": { name: "", url: "" }
};
const DEFAULT_PROMPT = "Regenerate this image in clear resolution and change the background to white and fix the product positioning!";

function normalizeTargetUrl(value) {
  try {
    const url = new URL(String(value || "").trim());
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

async function ensureSettingsMigration() {
  const data = await chrome.storage.sync.get([
    "snapflowWebsiteShortcuts",
    "snapflowTabTargets",
    "snapflowPromptText",
    "snapflowPromptEnabled"
  ]);

  const updates = {};
  if (!data.snapflowWebsiteShortcuts) {
    const old = data.snapflowTabTargets || {};
    updates.snapflowWebsiteShortcuts = {
      "1": { name: old.admin ? "Previous primary work tab" : "", url: normalizeTargetUrl(old.admin) || "" },
      "2": { name: old.google ? "Previous image-search tab" : "", url: normalizeTargetUrl(old.google) || "" },
      "3": { name: old.gemini ? "Previous AI workspace tab" : "", url: normalizeTargetUrl(old.gemini) || "" },
      "4": { name: "", url: "" }
    };
  }
  if (typeof data.snapflowPromptText !== "string") updates.snapflowPromptText = DEFAULT_PROMPT;
  if (typeof data.snapflowPromptEnabled !== "boolean") updates.snapflowPromptEnabled = true;
  if (Object.keys(updates).length) await chrome.storage.sync.set(updates);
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

async function showToast(tabId, message, error = false) {
  try {
    await chrome.tabs.sendMessage(tabId, { type: "SNAPFLOW_TOAST", message, error });
  } catch {
    // The current page may not have SnapFlow's content script. The shortcut still
    // works where possible; avoid injecting a permanent script just for a toast.
  }
}

async function getSelectedText(tabId) {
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
  return String(results?.[0]?.result || "").trim();
}

async function runSearch(command, tab) {
  let query;
  try {
    query = await getSelectedText(tab.id);
  } catch (error) {
    await showToast(tab.id, "SnapFlow couldn't read the selected text on this page.", true);
    return;
  }
  if (!query) {
    await showToast(tab.id, "Select some text before using the search shortcut.", true);
    return;
  }

  const url = "https://www.google.com/search?q=" + encodeURIComponent(query);
  if (command === "search-new") {
    await chrome.tabs.create({ url, active: true, windowId: tab.windowId });
    return;
  }

  const tabs = await chrome.tabs.query({});
  const matches = tabs.filter(item => item.url && isGoogleSearchTab(item.url));
  const existing = matches.find(item => item.windowId === tab.windowId) || matches[0];
  if (existing) {
    await chrome.tabs.update(existing.id, { url, active: true });
    await chrome.windows.update(existing.windowId, { focused: true });
  } else {
    await chrome.tabs.create({ url, active: true, windowId: tab.windowId });
  }
}

async function openWebsiteShortcut(number, activeTab) {
  const data = await chrome.storage.sync.get("snapflowWebsiteShortcuts");
  const item = data.snapflowWebsiteShortcuts?.[String(number)] || DEFAULT_WEBSITE_SHORTCUTS[String(number)];
  const url = normalizeTargetUrl(item?.url);
  if (!url) {
    await showToast(activeTab.id, "Website shortcut " + number + " isn't configured. Set it in SnapFlow settings.", true);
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

async function insertCustomPrompt(tab) {
  const data = await chrome.storage.sync.get(["snapflowPromptText", "snapflowPromptEnabled"]);
  if (data.snapflowPromptEnabled === false) return;
  const prompt = String(data.snapflowPromptText || "").trim();
  if (!prompt) {
    await showToast(tab.id, "Your custom prompt is empty. Add one in SnapFlow settings.", true);
    return;
  }

  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      args: [prompt],
      func: text => {
        const isVisible = element => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 &&
            getComputedStyle(element).visibility !== "hidden";
        };
        const active = document.activeElement;
        const editor = (active && (
          active.isContentEditable ||
          active instanceof HTMLTextAreaElement ||
          (active instanceof HTMLInputElement && !["button", "submit", "checkbox", "radio", "file"].includes(active.type))
        ) && isVisible(active))
          ? active
          : Array.from(document.querySelectorAll('[contenteditable="true"],textarea,input:not([type="hidden"])'))
              .find(isVisible);
        if (!editor) return { ok: false, reason: "No visible text editor was found." };

        editor.focus();
        if (editor instanceof HTMLInputElement || editor instanceof HTMLTextAreaElement) {
          const start = typeof editor.selectionStart === "number" ? editor.selectionStart : editor.value.length;
          const end = typeof editor.selectionEnd === "number" ? editor.selectionEnd : start;
          editor.setRangeText(text, start, end, "end");
          editor.dispatchEvent(new Event("input", { bubbles: true }));
          return { ok: true };
        }
        const inserted = document.execCommand("insertText", false, text);
        return { ok: inserted, reason: inserted ? "" : "This editor rejected text insertion." };
      }
    });
    const result = results?.[0]?.result;
    if (result?.ok) await showToast(tab.id, "Custom prompt inserted. Review it before sending.");
    else await showToast(tab.id, result?.reason || "Couldn't insert the prompt in this editor.", true);
  } catch (error) {
    await showToast(tab.id, "Prompt insertion was blocked on this page. Check browser permissions.", true);
  }
}

chrome.runtime.onInstalled.addListener(() => {
  ensureSettingsMigration().catch(error => console.warn("[SnapFlow] Settings migration failed:", error));
});
chrome.runtime.onStartup.addListener(() => {
  ensureSettingsMigration().catch(error => console.warn("[SnapFlow] Settings migration failed:", error));
});

chrome.commands.onCommand.addListener(async command => {
  try {
    await ensureSettingsMigration();
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return;

    if (command === "search-reuse" || command === "search-new") {
      await runSearch(command, tab);
      return;
    }
    if (command.startsWith("website-")) {
      await openWebsiteShortcut(command.slice("website-".length), tab);
      return;
    }
    if (command === "insert-prompt") {
      await insertCustomPrompt(tab);
    }
  } catch (error) {
    console.warn("[SnapFlow] Shortcut failed:", command, error);
  }
});
