const DEFAULT_TARGETS = {
  admin: "https://admin.fattakse.in/admin/master-product/list",
  google: "https://www.google.com/search?tbm=isch",
  gemini: "https://gemini.google.com/app"
};
const FIXED_TARGETS = {
  gemini: "https://gemini.google.com/app",
  chatgpt: "https://chatgpt.com/"
};
function normalizeTargetUrl(value) {
  try { const u = new URL(value); return u.protocol === "https:" ? u : null; }
  catch { return null; }
}
async function getTargetUrl(name) {
  if (FIXED_TARGETS[name]) return FIXED_TARGETS[name];
  const data = await chrome.storage.sync.get("snapflowTabTargets");
  const saved = data.snapflowTabTargets?.[name];
  return normalizeTargetUrl(saved || DEFAULT_TARGETS[name])?.href || DEFAULT_TARGETS[name];
}
function sameTargetTab(tabUrl, targetUrl) {
  try {
    const tab = new URL(tabUrl), target = new URL(targetUrl);
    return tab.origin === target.origin &&
      (tab.pathname === target.pathname || tab.pathname.startsWith(target.pathname.endsWith("/") ? target.pathname : target.pathname + "/"));
  } catch { return false; }
}
function isGoogleImages(url) {
  try {
    const u = new URL(url);
    const host = u.hostname === "google.com" || u.hostname === "images.google.com" || /^www\\.google\\.[a-z.]+$/.test(u.hostname);
    return host && (u.hostname === "images.google.com" ||
      (u.pathname === "/search" && (u.searchParams.get("tbm") === "isch" || u.searchParams.get("udm") === "2")));
  } catch { return false; }
}

function focusTab(tab, sendResponse) {
  chrome.windows.update(tab.windowId, { focused: true }, () => {
    chrome.tabs.update(tab.id, { active: true }, () => {
      if (chrome.runtime.lastError) sendResponse({ok:false,error:chrome.runtime.lastError.message});
      else sendResponse({ok:true});
    });
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "SNAPFLOW_SEARCH") {
    const query = String(message.query || "").trim();
    if (!query) { sendResponse({ok:false,error:"Select a product name first."}); return; }
    const url = "https://www.google.com/search?tbm=isch&q=" + encodeURIComponent(query);
    chrome.tabs.query({}).then(tabs => {
      const matches = tabs.filter(t => t.url && TARGETS.google(t.url));
      const tab = matches.find(t => t.windowId === sender.tab?.windowId) || matches[0];
      if (tab) {
        chrome.tabs.update(tab.id, {url,active:true}, () => {
          if (chrome.runtime.lastError) sendResponse({ok:false,error:chrome.runtime.lastError.message});
          else chrome.windows.update(tab.windowId,{focused:true},()=>sendResponse({ok:true}));
        });
      } else {
        chrome.tabs.create({url,active:true,windowId:sender.tab?.windowId}, tab => {
          if (chrome.runtime.lastError) sendResponse({ok:false,error:chrome.runtime.lastError.message});
          else sendResponse({ok:true});
        });
      }
    }).catch(e=>sendResponse({ok:false,error:e.message}));
    return true;
  }

  if (message?.type !== "SNAPFLOW_SWITCH") return;
  const matcher = TARGETS[message.target];
  if (!matcher) { sendResponse({ok:false,error:"Unknown shortcut target."}); return; }

  chrome.tabs.query({}).then(tabs => {
    const matches = tabs.filter(t=>t.url && matcher(t.url));
    if (message.target === "admin" && matches.length > 1) {
      sendResponse({ok:false,error:"Too many Fattakse tabs are open. Please switch manually."});
      return;
    }
    const tab = matches.find(t=>t.windowId===sender.tab?.windowId) || matches[0];
    if (tab) { focusTab(tab,sendResponse); return; }
    if (["google", "gemini", "chatgpt"].includes(message.target)) {
      const urls = {
        google: "https://www.google.com/search?tbm=isch",
        gemini: "https://gemini.google.com/app",
        chatgpt: "https://chatgpt.com/"
      };
      chrome.tabs.create({
        url: urls[message.target],
        active:true,
        windowId:sender.tab?.windowId
      }, created => {
        if (chrome.runtime.lastError) sendResponse({ok:false,error:chrome.runtime.lastError.message});
        else sendResponse({ok:true});
      });
      return;
    }
    sendResponse({ok:false,error:message.target==="admin" ?
      "Fattakse Master Product tab not found." : "Target tab could not be opened."});
  }).catch(e=>sendResponse({ok:false,error:e.message}));
  return true;
});