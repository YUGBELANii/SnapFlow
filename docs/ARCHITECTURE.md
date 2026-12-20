# SnapFlow Architecture

This document describes the implementation present in Manifest version 1.9.0 on the inspected `main` branch.

## 1. System overview

SnapFlow is a Manifest V3 extension built with browser-native APIs and plain JavaScript, HTML, and CSS. It has no build step or application server in the inspected repository.

```text
                         Chromium / Brave
                               |
              +----------------+----------------+
              |                |                |
        Service worker     Content script    Extension UI
        background.js       content.js       bin.html/js
              |                |              options.html/js
              |                |                |
              +-------- chrome.runtime --------+
                               |
                       clipboard-bin.js
                               |
                   IndexedDB: snapflow-clipboard-bin
                       images + meta stores

Settings UI and runtime read/write:
chrome.storage.sync
```

## 2. Main components

### Service worker — `background.js`

Responsibilities:
- Imports `clipboard-bin.js` so the service worker owns the Clipboard Bin message listener.
- Migrates legacy website destinations into the current four-slot settings object.
- Validates navigation targets as HTTPS.
- Finds and focuses a tab matching a configured origin/path.
- Finds, reuses, or creates Google Search tabs.
- Handles registered browser command events.
- Reads the active selection using `chrome.scripting.executeScript` when a global Search command is invoked.
- Sends user feedback to content scripts where possible.

The worker is event-driven and should not rely on in-memory state surviving suspension. Durable sequence state is held in IndexedDB.

### Content script — `content.js`

Injected at `document_idle` on the host patterns declared in `manifest.json`.

Responsibilities:
- Tracks hovered and clicked image elements.
- Handles page-side keyboard shortcuts.
- Reads selection from text controls or `window.getSelection()`.
- Requests Search navigation from the service worker.
- Fetches and converts images to PNG.
- Writes and reads clipboard image data.
- Requests Clipboard Bin operations.
- Inserts the configured prompt into a supported editor.
- Observes native paste events to advance bulk mode.
- Renders transient toast feedback in a Shadow DOM host.

A document-level guard (`window.__snapFlowLoaded`) prevents duplicate initialization in the same page.

### Clipboard Bin — `clipboard-bin.js`

The file is loaded by the service worker with `importScripts`. It registers one runtime message listener for message names beginning with `SNAPFLOW_BIN_`.

IndexedDB database:
- Name: `snapflow-clipboard-bin`
- Version: `1`
- Object store `images`: key path `id`
- Object store `meta`: key path `key`

An image record has `id`, `dataUrl`, `createdAt`, and `name`. Metadata keys include `selectedId`, `sequenceActive`, `sequenceIds`, `sequenceCursor`, and `sequencePendingId`.

The configured maximum is 10 images.

### Popup — `bin.html`, `bin.js`, `bin.css`

The toolbar popup:
- Lists images newest-first.
- Displays image preview, creation time, and selected state.
- Selects an image for one-off paste.
- Removes one image or clears the entire bin.
- Displays capacity as 0/10.
- Enables/disables sequence mode and refreshes state.

### Settings — `options.html`, `options.js`, `options.css`

The options page manages:
- Four optional destination labels and HTTPS URLs.
- Custom prompt text (maximum 4,000 characters).
- Prompt shortcut enable/disable state.
- Reset to empty destinations and default prompt.
- Shortcut reference and configuration guidance.

Settings use `chrome.storage.sync`, so Chrome may synchronize them with the user's browser profile.

## 3. Core workflows

### 3.1 Configurable website navigation

1. User saves a label and HTTPS URL in a website slot.
2. Browser command `website-N` fires.
3. Service worker loads `snapflowWebsiteShortcuts`.
4. Target URL is normalized and rejected unless its protocol is HTTPS.
5. Existing tabs are queried.
6. A tab matches when origin is equal and pathname is equal or within the configured path prefix.
7. A matching tab is focused and activated; otherwise a tab is created.

The label is for the settings UI; tab matching uses the URL.

### 3.2 Selected-text Search

There are two entry points:
- The content script handles Alt+S and Alt+Shift+S on pages where it is injected.
- The browser command handler handles `search-reuse` and `search-new` and obtains the active selection using the temporary active-tab scripting path.

The query is URL-encoded into `https://www.google.com/search?q=...`. Reuse mode identifies a normal Google Search `/search` page and prefers a match in the sender's window. New mode creates a separate tab.

### 3.3 Copy image into the Clipboard Bin

1. Pointer events track a valid hovered image; click selects an image.
2. Alt+C chooses the currently hovered image if it is still under the pointer, otherwise the selected image.
3. The content script fetches the image with CORS mode and same-origin credentials.
4. Image bytes are decoded into an ImageBitmap and drawn to canvas.
5. Canvas encodes PNG.
6. PNG is written to the native clipboard.
7. PNG is converted to a data URL and sent using `SNAPFLOW_BIN_ADD`.
8. IndexedDB stores the image if capacity remains.

Clipboard success and bin persistence are separate outcomes. A copied image may be on the clipboard even if saving to the bin fails.

### 3.4 One-off image paste

1. Alt+V requests `SNAPFLOW_BIN_NEXT`.
2. The bin returns the selected image, or newest image if no explicit selection exists.
3. If the bin is empty, content.js attempts to read an image from the native clipboard.
4. The image is placed on the native clipboard as PNG.
5. User performs native Ctrl+V in the destination editor.

If the focused element is a file input, the implementation attempts to add a File through DataTransfer and dispatch input/change events. Sites may reject or ignore this scripted assignment.

### 3.5 Sequential bulk paste

1. Ctrl+Shift+V sends `SNAPFLOW_BIN_START`.
2. The bin snapshots image IDs in chronological order if a sequence is not already active.
3. `SNAPFLOW_BIN_NEXT` prepares the current item and marks its ID pending.
4. The user presses native Ctrl+V.
5. Content script observes the page paste event and sends `SNAPFLOW_BIN_COMMIT`.
6. The cursor advances; the next image is prepared.
7. User repeats until the snapshot is consumed.

The sequence advances on an observed browser paste event, not on destination upload confirmation. The user must inspect the destination before sending/submitting.

### 3.6 Prompt insertion

1. Alt+P is handled by the content script if the setting is enabled.
2. Current prompt and enable flag are read from synced storage.
3. The active visible editor is preferred; otherwise the first visible matching editor is selected.
4. Text input/textarea uses `setRangeText` and an input event.
5. Contenteditable uses `document.execCommand("insertText")`.
6. The extension displays a review reminder. It never submits the prompt.

## 4. Storage model

| Key / store | Contents |
|---|---|
| `chrome.storage.sync.snapflowWebsiteShortcuts` | Slots 1–4, each with `name` and `url`. |
| `chrome.storage.sync.snapflowPromptText` | User's prompt string. |
| `chrome.storage.sync.snapflowPromptEnabled` | Boolean enable flag; missing means enabled. |
| `chrome.storage.sync.snapflowTabTargets` | Legacy migration source for older releases. |
| IndexedDB `images` | Saved image data URLs and metadata. |
| IndexedDB `meta` | Selected image and bulk-sequence state. |

The settings reset action clears the four destination slots and restores the default prompt; it does not clear the Clipboard Bin.

## 5. Runtime message API

| Message | Expected fields | Result / effect |
|---|---|---|
| `SNAPFLOW_SEARCH` | `query`, `newTab` | Service worker performs Google Search. |
| `SNAPFLOW_TOAST` | `message`, `error` | Content script displays feedback. |
| `SNAPFLOW_BIN_ADD` | `dataUrl`, `name` | Validates image data URL and persists if below capacity. |
| `SNAPFLOW_BIN_LIST` | — | Returns saved images newest-first. |
| `SNAPFLOW_BIN_STATUS` | — | Returns selection and sequence state. |
| `SNAPFLOW_BIN_SELECT` | `id` | Sets selected image ID. |
| `SNAPFLOW_BIN_REMOVE` | `id` | Deletes image and clears selection if it was selected. |
| `SNAPFLOW_BIN_CLEAR` | — | Clears images and sequence metadata. |
| `SNAPFLOW_BIN_SEQUENCE` | `enabled` | Enables or disables sequence mode. |
| `SNAPFLOW_BIN_START` | — | Starts or resumes sequence. |
| `SNAPFLOW_BIN_NEXT` | — | Returns next prepared image or selected/latest image. |
| `SNAPFLOW_BIN_COMMIT` | — | Advances sequence if expected image is pending. |
| `SNAPFLOW_BIN_CANCEL` | — | Disables sequence and clears pending ID. |

The implementation uses callback-style `chrome.runtime.sendMessage` wrapped in Promises where asynchronous sequencing is required.

## 6. Manifest and supported pages

Manifest version: 3.  
Background service worker: `background.js`.  
Toolbar popup: `bin.html`.  
Options page: `options.html`.

Content script matches:
- `https://admin.fattakse.in/*`
- `https://*.google.com/*`
- `https://*.google.co.in/*`
- `https://gemini.google.com/*`
- `https://chatgpt.com/*`
- `https://chat.openai.com/*`
- `https://web.whatsapp.com/*`

Configurable website shortcuts may point to any HTTPS URL, but page-side content-script features only exist on the declared matches.

## 7. Design constraints

- Chrome/Brave internal pages and protected browser surfaces do not allow ordinary extension content scripts.
- Image fetch and canvas conversion depend on source-site CORS behavior.
- Clipboard access is subject to browser permission and user-gesture rules.
- Rich-text editors may not accept scripted insertion.
- A paste event cannot prove that a third-party destination accepted an attachment.
- Synced storage is controlled by Chrome's account/profile sync behavior.
- The extension is intentionally not an order-management system and does not submit prompts or product records.

## 8. Related files

- [Project report](PROJECT-REPORT.md)
- [Developer guide](DEVELOPMENT-GUIDE.md)
- [Repository README](../README.md)
- [Manifest](../manifest.json)
