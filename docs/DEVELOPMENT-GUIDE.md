# SnapFlow Developer Guide

This guide is for contributors working on the current plain-JavaScript Manifest V3 extension.

## 1. Requirements

- Google Chrome or a Chromium-based browser such as Brave.
- Node.js 22 for the repository's GitHub Actions validation workflow.
- Git for cloning, branching, and committing changes.

There is no package manager manifest or bundler in the inspected project. The extension is loaded directly from the repository folder.

## 2. Local installation

1. Clone or download the repository.
2. Open `chrome://extensions` in Chrome or `brave://extensions` in Brave.
3. Enable Developer mode.
4. Choose **Load unpacked**.
5. Select the folder containing `manifest.json`.
6. After editing extension source, use the extension's reload control. Reload already-open target pages when content-script code or match patterns change.

For global command assignment, open `chrome://extensions/shortcuts` or `brave://extensions/shortcuts`.

## 3. Repository map

- `manifest.json`: extension entry points, permissions, host matches, and command definitions.
- `background.js`: service-worker behavior and browser-level operations.
- `content.js`: page-level interactions and shortcuts.
- `clipboard-bin.js`: IndexedDB persistence and Clipboard Bin message API.
- `bin.*`: toolbar popup.
- `options.*`: settings page.
- `styles.css`: content-script styling.
- `docs/`: technical documentation and inspection report.

## 4. Configuration and settings

The options page writes these values to `chrome.storage.sync`:

- `snapflowWebsiteShortcuts`: object with slots `"1"` through `"4"`, each containing `name` and `url`.
- `snapflowPromptText`: prompt string, limited to 4,000 characters by the settings UI.
- `snapflowPromptEnabled`: boolean; missing value defaults to enabled.

Website URLs must be HTTPS. Empty URLs disable a slot. The settings reset button clears website destinations and restores the default prompt; it does not delete saved images.

### Legacy migration

Older versions stored destinations under `snapflowTabTargets`. Current code migrates the legacy admin, Google, and Gemini values to slots 1, 2, and 3, leaving slot 4 empty. Migration logic is present in both the service worker and options page; coordinate changes carefully to avoid divergent behavior.

## 5. Keyboard commands

Four commands have suggested defaults:
- `website-1` → Alt+Shift+1
- `website-2` → Alt+Shift+2
- `website-3` → Alt+Shift+3
- `website-4` → Alt+Shift+4

Two Search commands are registered without suggested defaults:
- `search-reuse`
- `search-new`

Users assign the Search keys manually in browser shortcut settings. The CI workflow enforces exactly four suggested default bindings and requires both Search commands to exist without suggested keys.

Page-side shortcuts (including Alt+C, Alt+V, Alt+P, and page-side Search handling) are implemented in `content.js`, not as manifest command entries.

## 6. Clipboard Bin development

Database:
- `snapflow-clipboard-bin`
- Version 1
- `images` object store keyed by `id`
- `meta` object store keyed by `key`

Capacity:
- `MAX_IMAGES = 10` in `clipboard-bin.js`.
- `MAX_IMAGES = 10` in `bin.js`.
- UI labels also display 10.

If capacity changes, update all three sources and the user-facing documentation, including `PRIVACY.md`. Prefer one shared source of truth where practical.

Important sequence metadata:
- `sequenceActive`
- `sequenceIds`
- `sequenceCursor`
- `sequencePendingId`

Bulk-paste behavior must preserve the invariant that only the expected pending ID can be committed. The page observes a native paste event; it cannot confirm that the target site uploaded or accepted the attachment. Avoid changing this messaging to imply destination success.

When changing database structure, increment the IndexedDB version and add an `onupgradeneeded` migration that preserves existing records.

## 7. Runtime message conventions

Clipboard Bin messages use the `SNAPFLOW_BIN_*` prefix. The service worker listener returns an asynchronous response and must return `true` from the listener so the response channel remains open.

When adding a message:
1. Define its exact name and payload.
2. Validate untrusted fields before storage or use.
3. Return a consistent `{ ok: true, ... }` or `{ ok: false, error }` response.
4. Handle `chrome.runtime.lastError` at callback call sites.
5. Update [ARCHITECTURE.md](ARCHITECTURE.md)'s message table.
6. Add regression coverage where possible.

## 8. Permissions and host access

Request only permissions needed by a user-visible feature. The current manifest includes `tabs`, `storage`, `activeTab`, `scripting`, `clipboardRead`, and `clipboardWrite`.

The host permission and content-script match lists currently include Fattakse Admin, Google, Gemini, ChatGPT, and WhatsApp Web. A configured website slot can open any HTTPS site, but that does not automatically grant content-script access to that site. If a new site must receive page helpers, update the match patterns intentionally and document the reason.

Do not broaden host permissions merely because a user can configure an arbitrary navigation destination.

## 9. Validation

Run the same syntax checks used by CI from the repository root:

```bash
node --check background.js
node --check clipboard-bin.js
node --check content.js
node --check options.js
node --check bin.js
```

Validate the manifest parses:

```bash
node -e "JSON.parse(require('node:fs').readFileSync('manifest.json', 'utf8')); console.log('manifest valid')"
```

The GitHub Actions workflow at `.github/workflows/validate.yml` runs these syntax checks and validates Manifest V3 and the command-default constraints on pushes to `main` and `feature/customizable-workflows`, and on pull requests.

These checks do not exercise browser APIs. Perform manual regression tests for:
- Website URL validation, tab matching, and focusing across windows.
- Search selection in regular page text and input/textarea selections.
- Cross-origin image copy failures and clipboard permission denial.
- Clipboard Bin capacity, persistence, removal, clear, and reload behavior.
- Bulk sequence start, pause/error, resume, completion, and destination rejection.
- Prompt insertion in each supported editor type.
- Legacy settings migration and reset behavior.

## 10. Contribution checklist

Before opening a pull request:
- [ ] Keep the change scoped to the intended feature.
- [ ] Update the relevant README/release notes/docs.
- [ ] Update privacy documentation if data handling, storage, permissions, or third-party communication changes.
- [ ] Update all capacity labels/constants if Clipboard Bin capacity changes.
- [ ] Check manifest permissions and host patterns for least privilege.
- [ ] Run Node syntax and manifest validation.
- [ ] Manually test browser-dependent behavior.
- [ ] Do not claim a paste/upload succeeded based only on a browser paste event.
- [ ] Confirm that generated build artifacts, local test data, and unrelated files are not included.

## 11. Known caveats

- Clipboard APIs can behave differently across browsers and focus/gesture contexts.
- CORS restrictions can prevent image copying even when the image is visible.
- Some rich editors reject `execCommand` or scripted input events.
- Some file inputs reject synthetic FileList assignment.
- Browser-internal and protected pages cannot host the content script.
- The current CI workflow is static validation, not a browser automation suite.

## 12. Useful links

- [Repository](https://github.com/YUGBELANii/SnapFlow)
- [Issues](https://github.com/YUGBELANii/SnapFlow/issues)
- [Project report](PROJECT-REPORT.md)
- [Architecture](ARCHITECTURE.md)
- [README](../README.md)
