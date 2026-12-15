<<<<<<< HEAD
const DEFAULT_TARGETS = {
  admin: "https://admin.fattakse.in/admin/master-product/list",
  google: "https://www.google.com/search?tbm=isch",
  gemini: "https://gemini.google.com/app"
};
const FIXED_TARGETS = {
  geminiDirect: "https://gemini.google.com/app",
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
    const host = u.hostname === "google.com" || u.hostname === "images.google.com" || /^www\.google\.[a-z.]+$/.test(u.hostname);
    return host && (u.hostname === "images.google.com" ||
      (u.pathname === "/search" && (u.searchParams.get("tbm") === "isch" || u.searchParams.get("udm") === "2")));
  } catch { return false; }
}
=======
const TARGETS = {
  admin: (url) => {
    try {
      const u = new URL(url);
      return u.hostname === "admin.fattakse.in" &&
        /^\/admin\/master-product(?:\/|$)/.test(u.pathname);
    } catch { return false; }
  },
  google: (url) => {
    try {
      const u = new URL(url);
      const hostOk = u.hostname === "google.com" || u.hostname === "images.google.com" || /^www\.google\.[a-z.]+$/.test(u.hostname);
      const imageSearch = u.pathname === "/search" &&
        (u.searchParams.get("tbm") === "isch" || u.searchParams.get("udm") === "2");
      return hostOk && (imageSearch || u.hostname === "images.google.com");
    } catch { return false; }
  },
  gemini: (url) => {
    try {
      const u = new URL(url);
      return u.hostname === "gemini.google.com";
    } catch { return false; }
  },
  chatgpt: (url) => {
    try {
      const u = new URL(url);
      return u.hostname === "chatgpt.com" || u.hostname === "chat.openai.com";
    } catch { return false; }
  }
};
>>>>>>> bcffb95 (chore: sync local SnapFlow updates)

function focusTab(tab, sendResponse) {
  chrome.windows.update(tab.windowId, { focused: true }, () => {
    chrome.tabs.update(tab.id, { active: true }, () => {
<<<<<<< HEAD
      if (chrome.runtime.lastError) sendResponse({ok:false,error:chrome.runtime.lastError.message});
      else sendResponse({ok:true});
=======
      if (chrome.runtime.lastError) {
        sendResponse({ ok: false, error: chrome.runtime.lastError.message });
      } else {
        sendResponse({ ok: true });
      }
>>>>>>> bcffb95 (chore: sync local SnapFlow updates)
    });
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
<<<<<<< HEAD
  if (message?.type === "SNAPFLOW_SEARCH") {
    const query = String(message.query || "").trim();
    if (!query) { sendResponse({ok:false,error:"Select a product name first."}); return; }
    const url = "https://www.google.com/search?tbm=isch&q=" + encodeURIComponent(query);
    chrome.tabs.query({}).then(tabs => {
      const matches = tabs.filter(t => t.url && isGoogleImages(t.url));
      const tab = matches.find(t => t.windowId === sender.tab?.windowId) || matches[0];
      if (tab) {
        chrome.tabs.update(tab.id, {url,active:true}, () => {
          if (chrome.runtime.lastError) sendResponse({ok:false,error:chrome.runtime.lastError.message});
          else chrome.windows.update(tab.windowId,{focused:true},()=>sendResponse({ok:true}));
        });
      } else {
        chrome.tabs.create({url,active:true,windowId:sender.tab?.windowId}, created => {
          if (chrome.runtime.lastError) sendResponse({ok:false,error:chrome.runtime.lastError.message});
          else sendResponse({ok:true});
        });
      }
    }).catch(e=>sendResponse({ok:false,error:e.message}));
    return true;
  }

  if (message?.type !== "SNAPFLOW_SWITCH") return;
  const allowed = ["admin","google","gemini","geminiDirect","chatgpt"];
  if (!allowed.includes(message.target)) { sendResponse({ok:false,error:"Unknown shortcut target."}); return; }

  (async () => {
    const targetUrl = await getTargetUrl(message.target === "geminiDirect" ? "geminiDirect" : message.target);
    const tabs = await chrome.tabs.query({});
    const matches = tabs.filter(t => t.url && (message.target === "admin" && new URL(targetUrl).hostname === "admin.fattakse.in" ? (() => { try { const a=new URL(t.url), b=new URL(targetUrl); return a.origin===b.origin && a.pathname.startsWith("/admin/master-product/"); } catch { return false; } })() : sameTargetTab(t.url,targetUrl)));
    if (message.target === "admin" && matches.length > 1) {
      sendResponse({ok:false,error:"Multiple tabs match your configured primary tab. Please switch manually."});
      return;
    }
    const tab = matches.find(t=>t.windowId===sender.tab?.windowId) || matches[0];
    if (tab) { focusTab(tab,sendResponse); return; }
    chrome.tabs.create({url:targetUrl,active:true,windowId:sender.tab?.windowId},created=>{
      if(chrome.runtime.lastError) sendResponse({ok:false,error:chrome.runtime.lastError.message});
      else sendResponse({ok:true});
    });
  })().catch(e=>sendResponse({ok:false,error:e.message}));
=======
  if (message?.type === "QIC_SEARCH_GOOGLE_IMAGES") {
    const query = String(message.query || "").trim();
    if (!query) {
      sendResponse({ ok: false, error: "No selected product name was received." });
      return;
    }

    const searchUrl = "https://www.google.com/search?tbm=isch&q=" + encodeURIComponent(query);
    chrome.tabs.query({}).then((tabs) => {
      const currentWindowId = sender.tab?.windowId;
      const candidates = tabs.filter(tab => tab.url && TARGETS.google(tab.url));
      const targetTab = candidates.find(tab => tab.windowId === currentWindowId) || candidates[0];

      if (targetTab) {
        chrome.tabs.update(targetTab.id, { url: searchUrl, active: true }, () => {
          if (chrome.runtime.lastError) {
            sendResponse({ ok: false, error: chrome.runtime.lastError.message });
            return;
          }
          chrome.windows.update(targetTab.windowId, { focused: true }, () => sendResponse({ ok: true }));
        });
      } else {
        chrome.tabs.create({ url: searchUrl, active: true }, (tab) => {
          if (chrome.runtime.lastError) {
            sendResponse({ ok: false, error: chrome.runtime.lastError.message });
            return;
          }
          if (tab?.windowId !== undefined) {
            chrome.windows.update(tab.windowId, { focused: true }, () => sendResponse({ ok: true }));
          } else {
            sendResponse({ ok: true });
          }
        });
      }
    }).catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message?.type !== "QIC_SWITCH_TAB") return;

  const matcher = TARGETS[message.target];
  if (!matcher) {
    sendResponse({ ok: false, error: "Unknown tab shortcut." });
    return;
  }

  chrome.tabs.query({}).then((tabs) => {
    const currentWindowId = sender.tab?.windowId;
    const candidates = tabs.filter(tab => tab.url && matcher(tab.url));

    // Admin has multiple valid product pages (list/view/edit). Never guess
    // which product tab the user intends to return to.
    if (message.target === "admin" && candidates.length > 1) {
      sendResponse({
        ok: false,
        error: "Too many Fattakse tabs are open. Please switch to the correct tab manually."
      });
      return;
    }

    const targetTab = candidates.find(tab => tab.windowId === currentWindowId) || candidates[0];

    if (!targetTab) {
      const fallbackUrls = {
        google: "https://www.google.com/search?tbm=isch",
        gemini: "https://gemini.google.com/app",
        chatgpt: "https://chatgpt.com/"
      };
      if (fallbackUrls[message.target]) {
        chrome.tabs.create({
          url: fallbackUrls[message.target],
          active: true,
          windowId: currentWindowId
        }, (newTab) => {
          if (chrome.runtime.lastError) {
            sendResponse({ ok: false, error: chrome.runtime.lastError.message });
            return;
          }
          if (newTab?.windowId !== undefined) {
            chrome.windows.update(newTab.windowId, { focused: true }, () => sendResponse({ ok: true }));
          } else {
            sendResponse({ ok: true });
          }
        });
        return;
      }

      sendResponse({
        ok: false,
        error: message.target === "admin"
          ? "Fattakse Master Product tab not found."
          : "Target tab not found."
      });
      return;
    }

    focusTab(targetTab, sendResponse);
  }).catch((error) => sendResponse({ ok: false, error: error.message }));

>>>>>>> bcffb95 (chore: sync local SnapFlow updates)
  return true;
});
