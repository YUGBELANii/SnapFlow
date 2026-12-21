const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const { indexedDB } = require("fake-indexeddb");
const { randomUUID } = require("node:crypto");

const root = path.resolve(__dirname, "..");
const binSource = fs.readFileSync(path.join(root, "clipboard-bin.js"), "utf8");
const backgroundSource = fs.readFileSync(path.join(root, "background.js"), "utf8");

async function resetDatabase() {
  await new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase("snapflow-clipboard-bin");
    request.onsuccess = resolve;
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Database deletion was blocked"));
  });
}

function createBinHarness() {
  let listener;
  const context = vm.createContext({
    indexedDB,
    crypto: { randomUUID },
    Date: { now: (() => { let timestamp = 1000; return () => timestamp++; })() },
    console,
    chrome: {
      runtime: {
        onMessage: { addListener(fn) { listener = fn; } }
      }
    }
  });
  vm.runInContext(binSource, context, { filename: "clipboard-bin.js" });
  assert.equal(typeof listener, "function", "Clipboard Bin message listener should register");
  return {
    send(message) {
      return new Promise((resolve, reject) => {
        let returned;
        try {
          returned = listener(message, {}, resolve);
        } catch (error) { reject(error); return; }
        if (returned !== true) reject(new Error("Async message listener did not keep the channel open"));
      });
    }
  };
}

test("Clipboard Bin validates input, enforces ten-image capacity, and supports selection/removal/clear", async () => {
  await resetDatabase();
  const bin = createBinHarness();

  const invalid = await bin.send({ type: "SNAPFLOW_BIN_ADD", dataUrl: "not-an-image" });
  assert.equal(invalid.ok, false);
  assert.match(invalid.error, /Invalid image data/);

  const ids = [];
  for (let i = 0; i < 10; i++) {
    const added = await bin.send({
      type: "SNAPFLOW_BIN_ADD",
      dataUrl: "data:image/png;base64,aGVsbG8=",
      name: "image-" + i
    });
    assert.equal(added.ok, true);
    ids.push(added.image.id);
  }
  const overflow = await bin.send({
    type: "SNAPFLOW_BIN_ADD",
    dataUrl: "data:image/png;base64,aGVsbG8="
  });
  assert.equal(overflow.ok, false);
  assert.match(overflow.error, /full \(10 images\)/);

  const selected = await bin.send({ type: "SNAPFLOW_BIN_SELECT", id: ids[3] });
  assert.equal(selected.ok, true);
  const next = await bin.send({ type: "SNAPFLOW_BIN_NEXT" });
  assert.equal(next.ok, true);
  assert.equal(next.id, ids[3], "selected image should take priority over newest image");

  await bin.send({ type: "SNAPFLOW_BIN_REMOVE", id: ids[3] });
  const state = await bin.send({ type: "SNAPFLOW_BIN_STATUS" });
  assert.equal(state.selectedId, "", "removing selected image should clear selection");

  await bin.send({ type: "SNAPFLOW_BIN_CLEAR" });
  const list = await bin.send({ type: "SNAPFLOW_BIN_LIST" });
  assert.equal(list.images.length, 0);
  const emptyStart = await bin.send({ type: "SNAPFLOW_BIN_START" });
  assert.equal(emptyStart.ok, false);
  assert.match(emptyStart.error, /Clipboard Bin is empty/);
});

test("bulk sequence advances only after a matching prepared image is committed and can resume", async () => {
  await resetDatabase();
  const bin = createBinHarness();
  const ids = [];
  for (let i = 0; i < 3; i++) {
    const result = await bin.send({
      type: "SNAPFLOW_BIN_ADD",
      dataUrl: "data:image/png;base64,aGVsbG8=",
      name: "sequence-" + i
    });
    ids.push(result.image.id);
  }

  const started = await bin.send({ type: "SNAPFLOW_BIN_START" });
  assert.equal(started.ok, true);
  assert.equal(started.total, 3);
  assert.equal(started.progress, 0);

  const prematureCommit = await bin.send({ type: "SNAPFLOW_BIN_COMMIT" });
  assert.equal(prematureCommit.ok, false);
  assert.match(prematureCommit.error, /No matching prepared image/);

  const first = await bin.send({ type: "SNAPFLOW_BIN_NEXT" });
  assert.equal(first.id, ids[0]);
  const repeatedNext = await bin.send({ type: "SNAPFLOW_BIN_NEXT" });
  assert.equal(repeatedNext.ok, true);
  assert.equal(repeatedNext.id, ids[0], "retries should return the same pending image without advancing the cursor");
  const pendingState = await bin.send({ type: "SNAPFLOW_BIN_STATUS" });
  assert.equal(pendingState.progress, 0);

  const firstCommit = await bin.send({ type: "SNAPFLOW_BIN_COMMIT" });
  assert.equal(firstCommit.progress, 1);
  const resumed = await bin.send({ type: "SNAPFLOW_BIN_START" });
  assert.equal(resumed.resumed, true);
  assert.equal(resumed.progress, 1);

  const second = await bin.send({ type: "SNAPFLOW_BIN_NEXT" });
  assert.equal(second.id, ids[1]);
  await bin.send({ type: "SNAPFLOW_BIN_COMMIT" });
  const third = await bin.send({ type: "SNAPFLOW_BIN_NEXT" });
  assert.equal(third.id, ids[2]);
  const completed = await bin.send({ type: "SNAPFLOW_BIN_COMMIT" });
  assert.equal(completed.done, true);
  assert.equal(completed.progress, 3);

  const finalState = await bin.send({ type: "SNAPFLOW_BIN_STATUS" });
  assert.equal(finalState.sequence, false);
  assert.equal(finalState.progress, 3);
});

function createBackgroundHarness() {
  const listeners = { installed: [], startup: [], message: [], command: [] };
  const storage = {};
  const tabs = [];
  const calls = { created: [], updated: [], windows: [] };
  let selection = "  selected product text  ";
  const chrome = {
    storage: {
      sync: {
        async get(keys) {
          if (Array.isArray(keys)) return Object.fromEntries(keys.map(key => [key, storage[key]]).filter(([, value]) => value !== undefined));
          if (typeof keys === "string") return { [keys]: storage[keys] };
          return { ...storage };
        },
        async set(values) { Object.assign(storage, values); }
      }
    },
    runtime: {
      onInstalled: { addListener(fn) { listeners.installed.push(fn); } },
      onStartup: { addListener(fn) { listeners.startup.push(fn); } },
      onMessage: { addListener(fn) { listeners.message.push(fn); } },
      getURL(file) { return "chrome-extension://snapflow/" + file; },
      async openOptionsPage() { calls.optionsOpened = true; }
    },
    commands: { onCommand: { addListener(fn) { listeners.command.push(fn); } } },
    tabs: {
      async query() { return tabs.map(tab => ({ ...tab })); },
      async create(options) {
        const tab = { id: 100 + tabs.length, windowId: options.windowId ?? 1, url: options.url, active: true };
        tabs.push(tab); calls.created.push(options); return tab;
      },
      async update(id, options) {
        calls.updated.push({ id, options });
        const tab = tabs.find(item => item.id === id);
        if (tab) Object.assign(tab, options);
        return tab || { id, ...options };
      },
      async sendMessage() {}
    },
    windows: { async update(id, options) { calls.windows.push({ id, options }); } },
    scripting: { async executeScript() { return [{ result: selection }]; } }
  };
  const context = vm.createContext({ chrome, URL, console, importScripts() {} });
  vm.runInContext(backgroundSource, context, { filename: "background.js" });
  return { listeners, storage, tabs, calls, setSelection(value) { selection = value; } };
}

test("background migration keeps only valid HTTPS legacy shortcut targets", async () => {
  const h = createBackgroundHarness();
  h.storage.snapflowTabTargets = {
    admin: "https://admin.example.com/dashboard",
    google: "http://insecure.example.com",
    gemini: "https://gemini.example.com/"
  };
  h.tabs.push({ id: 1, windowId: 1, url: "https://example.com/", active: true });
  await h.listeners.command[0]("website-1");
  assert.deepEqual(
    JSON.parse(JSON.stringify(h.storage.snapflowWebsiteShortcuts)),
    {
      "1": { name: "Previous primary work tab", url: "https://admin.example.com/dashboard" },
      "2": { name: "Previous image-search tab", url: "" },
      "3": { name: "Previous AI workspace tab", url: "https://gemini.example.com/" },
      "4": { name: "", url: "" }
    }
  );
});

test("background search reuses a normal Google Search tab and creates a new tab when requested", async () => {
  const h = createBackgroundHarness();
  h.tabs.push(
    { id: 1, windowId: 1, url: "https://www.google.com/search?q=old", active: false },
    { id: 2, windowId: 1, url: "https://www.google.com/search?tbm=isch&q=images", active: false }
  );
  const listener = h.listeners.message[0];
  const reuse = await new Promise(resolve => {
    const keepOpen = listener({ type: "SNAPFLOW_SEARCH", query: "new product", newTab: false }, { tab: { id: 9, windowId: 1 } }, resolve);
    assert.equal(keepOpen, true);
  });
  assert.equal(reuse.ok, true);
  assert.equal(h.calls.updated.length, 1);
  assert.match(h.calls.updated[0].options.url, /q=new%20product/);
  assert.equal(h.calls.created.length, 0);

  const fresh = await new Promise(resolve => {
    listener({ type: "SNAPFLOW_SEARCH", query: "second query", newTab: true }, { tab: { id: 9, windowId: 1 } }, resolve);
  });
  assert.equal(fresh.ok, true);
  assert.equal(h.calls.created.length, 1);
  assert.match(h.calls.created[0].url, /q=second%20query/);
});

test("background search rejects blank queries and website shortcuts focus an existing matching target", async () => {
  const h = createBackgroundHarness();
  const listener = h.listeners.message[0];
  const blank = await new Promise(resolve => {
    listener({ type: "SNAPFLOW_SEARCH", query: "   " }, { tab: { id: 9, windowId: 1 } }, resolve);
  });
  assert.equal(blank.ok, false);
  assert.match(blank.error, /Select some text/);

  h.storage.snapflowWebsiteShortcuts = {
    "1": { name: "Admin", url: "https://admin.example.com/" }
  };
  h.tabs.push({ id: 7, windowId: 2, url: "https://admin.example.com/products/42", active: false });
  await h.listeners.command[0]("website-1");
  assert.equal(h.calls.created.length, 0);
  assert.ok(h.calls.updated.some(call => call.id === 7));
  assert.ok(h.calls.windows.some(call => call.id === 2));
});


test("Bin and panel commands open their pages and reuse an existing Bin tab", async () => {
  const h = createBackgroundHarness();
  await h.listeners.command[0]("open-bin");
  assert.equal(h.calls.created.length, 1);
  assert.equal(h.calls.created[0].url, "chrome-extension://snapflow/bin.html");

  await h.listeners.command[0]("open-bin");
  assert.equal(h.calls.created.length, 1, "second Bin command should focus the existing Bin tab");
  assert.ok(h.calls.updated.some(call => call.id === h.tabs[0].id));

  await h.listeners.command[0]("open-panel");
  assert.equal(h.calls.optionsOpened, true, "panel command should open extension settings");
});

test("manifest and script entry points remain aligned", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.background.service_worker, "background.js");
  assert.equal(manifest.action.default_popup, "bin.html");
  for (const file of ["background.js", "clipboard-bin.js", "content.js", "options.js", "bin.js"]) {
    assert.ok(fs.existsSync(path.join(root, file)), file + " should exist");
  }
  assert.equal(manifest.commands["search-reuse"].suggested_key, undefined);
  assert.equal(manifest.commands["search-new"].suggested_key, undefined);
  assert.equal(manifest.commands["open-bin"].suggested_key, undefined);
  assert.equal(manifest.commands["open-panel"].suggested_key, undefined);
});


test("global content script includes all URLs and exposes metadata-only paste detection", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  const content = fs.readFileSync(path.join(root, "content.js"), "utf8");
  assert.ok(manifest.host_permissions.includes("<all_urls>"), "global host permission should be declared");
  assert.ok(manifest.content_scripts.some(script => script.matches.includes("<all_urls>")),
    "content script should be injected on all supported URL schemes");
  assert.match(content, /function detectPasteEnvironment\(event\)/);
  assert.match(content, /clipboardTypes: event\?\.clipboardData/);
  assert.match(content, /window\.snapFlowDetectPasteEnvironment = detectPasteEnvironment/);
  assert.match(content, /function hasImagePastePayload\(event\)/);
  assert.match(content, /function isEligibleImagePasteTarget\(diagnostic\)/);
  assert.match(content, /ignored-unrelated-paste/);
  assert.match(content, /hasImagePastePayload\(event\) \|\| !isEligibleImagePasteTarget\(diagnostic\)/);
  assert.doesNotMatch(content, /editable\.value/);
  assert.doesNotMatch(content, /clipboardData\.getData/);
});
