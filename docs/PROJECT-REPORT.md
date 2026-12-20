# SnapFlow — Codebase Inspection Report

**Repository:** [YUGBELANii/SnapFlow](https://github.com/YUGBELANii/SnapFlow)  
**Inspected ref:** `main`  
**Inspected commit:** `df393ff5b4f2589aa3e1b9b7958be15e9c3c6ab5`  
**Manifest version:** `1.9.0`  
**Report date:** 20 December 2026

## 1. Executive summary

SnapFlow is a Manifest V3 Chromium/Brave extension focused on reducing repetitive browser actions in product-image workflows. Its current implementation combines:

- Selected-text Google Search, with either reuse of an existing Search tab or opening a new tab.
- Four configurable HTTPS website shortcuts.
- Hover/click image selection and PNG clipboard copying.
- A local IndexedDB Clipboard Bin with image selection, removal, clearing, and sequential bulk-paste preparation.
- A customizable prompt insertion shortcut.
- A settings page, popup, migration logic, and GitHub Actions syntax/manifest validation.

The implementation is deliberately browser-local: it has no application backend in the inspected source. Search queries are sent to Google when the user invokes search. Website destinations and prompt settings are stored using `chrome.storage.sync`; copied images are stored in extension-owned IndexedDB.

**Overall assessment:** the codebase is compact and understandable, with a sensible separation between service-worker coordination, page interaction, settings, and Clipboard Bin persistence. The most important documentation defect found is a privacy-policy capacity statement that says 50 images while the implementation and UI enforce 10. There are also behavior and compatibility caveats around browser paste events, synthetic file-input assignment, CORS, and content-script page coverage that should remain explicit.

This is a static source inspection. No extension was installed or executed, and no runtime, browser compatibility, end-to-end, or security penetration tests were performed.

## 2. Product behavior

### 2.1 Keyboard shortcut reference

| Shortcut | Implemented behavior |
|---|---|
| Alt + S | Search selected text in an existing Google Search tab, preferring the current window; create one if none exists. |
| Alt + Shift + S | Search selected text in a newly created Google Search tab. |
| Alt + Shift + 1–4 | Open or focus the configured website slot. |
| Alt + C | Copy the hovered image (if still hovered), otherwise the clicked/selected image; also save it to the Clipboard Bin. |
| Alt + V | Prepare the selected Clipboard Bin image, or newest image if none is selected, on the native clipboard. If the bin is empty, attempt to use the existing system clipboard image. |
| Ctrl + Shift + V | Start or resume a chronological bulk-paste sequence and prepare its next image. |
| Ctrl + V | Native user paste; during bulk mode the observed page paste event advances the sequence. |
| Alt + P | Insert the configured prompt into the focused or first visible supported editor, if enabled. |
| Esc | Clear image selection and cancel the page-side bulk-paste sequence. |

Search commands have no suggested default key in the manifest and must be assigned in browser shortcut settings. The four suggested default command keys are reserved for website slots.

### 2.2 Search and navigation

The service worker builds a Google Search URL from selected text. Reuse mode searches all tabs for a Google `/search` page, preferring one in the active window, then updates and focuses it. New mode creates a tab. Search detection excludes Google Images-style query modes.

Website slots are read from synced storage. A destination must parse as HTTPS. Existing tabs are matched by origin and path-prefix boundary; a matching tab is focused, otherwise a new tab is created. This is URL/path matching, not semantic matching of the destination website.

### 2.3 Image copy and Clipboard Bin

The content script tracks a hovered image and a clicked image. Copying fetches the image with CORS mode, converts it to PNG through an ImageBitmap/canvas pipeline, writes it to the clipboard, and sends a data URL to the service worker for persistence.

The Clipboard Bin uses IndexedDB database `snapflow-clipboard-bin`, version 1, with `images` and `meta` object stores. Image records contain an ID, data URL, creation timestamp, and display name. Metadata tracks the selected image and bulk-sequence cursor/state.

The hard capacity is **10 images** (`MAX_IMAGES = 10` in both the storage implementation and popup). The popup supports preview, selection, per-image removal, refresh, and clear-all.

Bulk mode snapshots the current image IDs in chronological order. The service worker prepares the current item and records it as pending. The page-side content script advances only after observing a browser `paste` event. This is evidence that the browser dispatched a paste event, **not** evidence that the destination accepted, uploaded, or sent the attachment.

### 2.4 Prompt insertion

The options page stores a prompt and enabled flag. Alt + P reads the latest synced values, locates the active editable field or first visible contenteditable/input/textarea, and inserts text. It does not submit the prompt. Text inputs use `setRangeText` and dispatch an input event; contenteditable elements use `document.execCommand("insertText")`.

Rich editors can reject scripted insertion or require framework-specific events. Users must inspect the inserted prompt and submit it themselves.

## 3. Architecture and source map

| File | Responsibility |
|---|---|
| `manifest.json` | Manifest V3 metadata, permissions, host permissions, commands, content-script matches, toolbar popup, options page, and icons. |
| `background.js` | Service worker; settings migration, tab matching/focusing, Google Search navigation, global command handling, and active selection retrieval. |
| `content.js` | Page-side keyboard handling, image tracking/copy, clipboard paste preparation, prompt insertion, bulk-sequence event handling, and toast UI. |
| `clipboard-bin.js` | IndexedDB schema and all Clipboard Bin message operations. Imported into the service worker with `importScripts`. |
| `bin.html`, `bin.css`, `bin.js` | Toolbar popup for listing, selecting, removing, clearing, and managing saved images and sequence mode. |
| `options.html`, `options.css`, `options.js` | Four website destinations, custom prompt, enable toggle, validation, save/reset, and shortcut reference. |
| `styles.css` | Content-script styling. |
| `icons/`, `logo.svg` | Extension identity assets. |
| `HISTORY.md`, `RELEASE-NOTES.md`, `PRIVACY.md`, `STORE-LISTING.md` | Product history, release notes, privacy explanation, and store copy. |
| `.github/workflows/validate.yml` | CI checks for JavaScript syntax and manifest shortcut constraints. |

### 3.1 Runtime flow

1. Chrome loads the Manifest V3 service worker and registers the content script on the declared URL patterns.
2. The service worker imports `clipboard-bin.js`, which registers the `SNAPFLOW_BIN_*` runtime message listener and opens IndexedDB on demand.
3. The popup and content script communicate with the service worker using named runtime messages.
4. The options page reads and writes synced settings directly through `chrome.storage.sync`.
5. The service worker handles browser command events and tab operations; page-specific interactions remain in `content.js`.

### 3.2 Runtime message contract

| Message | Direction / purpose |
|---|---|
| `SNAPFLOW_SEARCH` | Content script → service worker; execute selected-text search. |
| `SNAPFLOW_TOAST` | Service worker → content script; show navigation/configuration feedback. |
| `SNAPFLOW_BIN_ADD` | Content script → Clipboard Bin; persist a copied image data URL. |
| `SNAPFLOW_BIN_LIST` | Popup → Clipboard Bin; return saved images. |
| `SNAPFLOW_BIN_STATUS` | Popup/content script → Clipboard Bin; return selection and sequence metadata. |
| `SNAPFLOW_BIN_SELECT` | Popup → Clipboard Bin; choose the image for one-off paste. |
| `SNAPFLOW_BIN_REMOVE` | Popup → Clipboard Bin; remove one image. |
| `SNAPFLOW_BIN_CLEAR` | Popup → Clipboard Bin; clear images and reset sequence metadata. |
| `SNAPFLOW_BIN_SEQUENCE` | Popup → Clipboard Bin; enable/disable sequence mode. |
| `SNAPFLOW_BIN_START` | Content script → Clipboard Bin; start or resume bulk sequence. |
| `SNAPFLOW_BIN_NEXT` | Content script → Clipboard Bin; prepare the next image. |
| `SNAPFLOW_BIN_COMMIT` | Content script → Clipboard Bin; advance after an observed paste event. |
| `SNAPFLOW_BIN_CANCEL` | Clipboard Bin supports cancellation/reset of active sequence state. |

Message handlers generally return `{ ok: true, ... }` or `{ ok: false, error }`. The UI converts failures into status text or toast messages.

## 4. Data and persistence

| Data | Storage | Lifetime/control |
|---|---|---|
| Website shortcut names and HTTPS URLs | `chrome.storage.sync` | Synced by Chrome; editable/resettable in settings. |
| Custom prompt and enabled flag | `chrome.storage.sync` | Synced by Chrome; editable/resettable in settings. |
| Clipboard Bin image data | IndexedDB `snapflow-clipboard-bin` | Local to the browser profile; removed individually or with Clear all. |
| Selected image and bulk-sequence metadata | IndexedDB `meta` store | Local; reset by relevant bin actions. |
| Search query | Google Search URL | Sent to Google only when a search shortcut is invoked. |
| Open tab URLs | Browser tab metadata read by extension | Used to match configured destinations and Search tabs; not persisted by SnapFlow in the inspected implementation. |

## 5. Permissions and trust boundaries

| Permission | Observed purpose |
|---|---|
| `tabs` | Query, focus, update, and create tabs/windows for website shortcuts and Search. |
| `storage` | Store synced settings and prompt configuration. |
| `activeTab` | Temporary access associated with user-invoked global commands. |
| `scripting` | Read selected text in the active tab for global Search commands. |
| `clipboardRead` | Read an image from the system clipboard for the empty-bin fallback. |
| `clipboardWrite` | Write copied/prepared image data to the clipboard. |
| Host permissions | Enable declared content-script matches on Fattakse Admin, Google, Gemini, ChatGPT, and WhatsApp Web. |

Trust boundaries:
- Google receives selected text when a Search action is invoked.
- A configured third-party website receives inserted prompt/image content only through user interaction with that website; SnapFlow does not submit prompts automatically.
- Clipboard contents and saved images are sensitive user-controlled data on the local browser profile.
- Website content and editor implementations are outside SnapFlow's control.

The manifest's host patterns are narrower than the set of destinations accepted by the settings page. Custom website shortcuts can navigate to arbitrary HTTPS URLs, but page-side image and prompt helpers only run on declared content-script matches unless the manifest is changed.

## 6. Findings and recommendations

### F-01 — Privacy policy capacity is inconsistent

**Severity: Low (documentation accuracy).**  
`PRIVACY.md` says the Clipboard Bin supports 50 items. `clipboard-bin.js`, `bin.js`, `bin.html`, and `options.html` enforce/display 10. This can mislead users about capacity. Update the privacy policy to 10 or derive the value from one shared source if the architecture later changes.

### F-02 — Clipboard Bin copy can succeed while persistence fails

**Severity: Low / UX.**  
The PNG is written to the native clipboard before the `SNAPFLOW_BIN_ADD` response is handled. If the bin is full or IndexedDB fails, the user may have a usable clipboard image but no saved bin entry. The code reports this distinction, which is good; retain it in user-facing documentation.

### F-03 — Paste-event acknowledgement is not upload acknowledgement

**Severity: Medium / operational correctness.**  
Bulk progression is driven by the page's native `paste` event. A destination may cancel, reject, or fail to upload the attachment after that event. The README correctly warns users to verify destination attachments before sending. This limitation is fundamental to the current event-observation design.

### F-04 — Clipboard and image behavior is browser/site dependent

**Severity: Medium / compatibility.**  
Image fetching can fail due to CORS, authentication, or source restrictions. Clipboard API writes/reads can be denied by browser policy or focus/gesture constraints. Some file inputs and rich editors may reject scripted assignment or insertion. Test on supported browsers and target sites rather than assuming universal behavior.

### F-05 — Content-script coverage and shortcut navigation are different

**Severity: Low / expectation management.**  
Any valid HTTPS destination can be configured and opened/focused. However, `content.js` is injected only on manifest match patterns. A user can assign a custom site to a slot without receiving SnapFlow's Alt+C, Alt+V, or Alt+P page helpers there. Current docs should make this distinction clear.

### F-06 — Search selection retrieval has two paths

**Severity: Informational.**  
On supported content-script pages, Alt+S handlers read the current selection and message the service worker. The global command listener also reads selection using `chrome.scripting.executeScript` and `activeTab`. Browser shortcut assignment and content-script event handling should be tested together to catch platform-specific conflicts.

### F-07 — Settings migration is duplicated

**Severity: Low / maintainability.**  
Legacy `snapflowTabTargets` migration logic exists in both `background.js` and `options.js`. The logic is similar but not identical in labels/normalization. A future change could make the two paths diverge. Consider a shared pure migration helper or a single authoritative migration path.

### F-08 — IndexedDB writes are simple but not coordinated across operations

**Severity: Low / robustness.**  
Capacity checking reads all images before a separate write. Concurrent add requests could theoretically both observe available capacity and exceed the limit. Current user interaction makes this unlikely, but a transaction that checks count and inserts atomically would be more robust if concurrent additions become possible.

### F-09 — CI is static validation, not behavioral testing

**Severity: Informational.**  
The workflow runs Node syntax checks and validates Manifest V3 plus four suggested default shortcuts and two unbound global Search commands. It does not test IndexedDB behavior, clipboard permissions, tab matching, migration, editor insertion, or end-to-end bulk paste.

## 7. Testing and verification status

Inspected CI workflow: `.github/workflows/validate.yml`.

Checks present:
- `node --check background.js`
- `node --check clipboard-bin.js`
- `node --check content.js`
- `node --check options.js`
- `node --check bin.js`
- Parse `manifest.json`.
- Assert Manifest V3.
- Assert exactly four suggested default shortcut bindings for `website-1` through `website-4`.
- Assert `search-reuse` and `search-new` exist and have no suggested defaults.

No CI execution was triggered during this report. Source inspection confirms the workflow definitions, not a successful run.

## 8. Suggested manual regression matrix

| Area | Test | Expected result |
|---|---|---|
| Website slots | Configure each slot with a distinct HTTPS destination; invoke each shortcut. | Matching tab focuses or destination opens. |
| URL validation | Save HTTP, malformed, and blank values. | HTTP/malformed rejected; blank disables slot. |
| Search reuse | Select text and invoke Alt+S with an existing Google Search tab. | Existing Search tab is updated/focused. |
| Search new | Invoke Alt+Shift+S. | A new Search tab opens. |
| Search empty selection | Invoke either Search shortcut without selection. | No query navigation; user receives feedback where supported. |
| Image copy | Hover/click an accessible image and press Alt+C. | PNG copied and bin entry created. |
| CORS failure | Copy a cross-origin image that blocks fetch. | Friendly failure; no false success. |
| Bin capacity | Add 10 images, then attempt an 11th. | 11th rejected; existing images retained. |
| Bin management | Select, remove, refresh, and clear entries. | Popup and IndexedDB state remain consistent. |
| One-off paste | Select an image and press Alt+V, then native Ctrl+V. | Prepared image is pasted by user's native action. |
| Bulk paste | Start with Ctrl+Shift+V; native Ctrl+V each item. | Cursor advances on observed paste events; sequence can resume. |
| Destination rejection | Paste into a site that rejects image upload. | UI does not claim upload success; user verifies destination. |
| Prompt | Insert into input, textarea, and contenteditable editor. | Prompt inserted where supported; never auto-submitted. |
| Migration | Upgrade with legacy `snapflowTabTargets` but no new slots. | First three destinations migrate; fourth remains empty. |
| Reset | Clear settings. | Website slots empty and default prompt restored. |

## 9. Conclusion

SnapFlow's current codebase is a small, dependency-light browser extension with clear boundaries and a useful local-first workflow. The main engineering risks are not a large architectural flaw; they are browser API variability, editor-specific behavior, asynchronous clipboard sequencing, and a few documentation/maintenance inconsistencies. The immediate documentation correction is the 10-versus-50 Clipboard Bin capacity mismatch. The next meaningful quality improvement would be automated tests around IndexedDB sequence transitions and migration logic, followed by browser-level regression tests for clipboard and destination acceptance.

## 10. Scope and evidence

This report is based on the repository's `main` tree at the inspected commit and the source files listed above. It describes observed implementation, not guarantees about all browser versions or third-party websites. No source code, manifest, workflow, product behavior, or runtime configuration was changed as part of the documentation work.
