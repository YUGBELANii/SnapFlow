# SnapFlow Engineering Review & Execution Plan

**Review date:** 21 December 2026  
**Scope:** Current `feature/global-paste-detection` branch, PR #5, and the merged `main` baseline.  
**Purpose:** Record verified implementation facts, risks, decisions, and the work order. This document is the source of truth for the next SnapFlow hardening cycle.

## 1. Repository state at review

- Default branch: `main` at `5777696542067ed8323e1808fc915701798bd5ee`.
- Working branch: `feature/global-paste-detection`, **3 commits ahead and 0 behind** `main`.
- PR: [#5 — Add global paste environment detection](https://github.com/YUGBELANii/SnapFlow/pull/5), open and draft.
- Latest PR validation run at review start: [Validate SnapFlow #44](https://github.com/YUGBELANii/SnapFlow/actions/runs/50684748971) — **success**. After this review's code and documentation updates, [Validate SnapFlow #52](https://github.com/YUGBELANii/SnapFlow/actions/runs/50775711095) also completed successfully. Functional tests, JavaScript syntax checks, and manifest/shortcut checks all passed.
- PR #5 has no submitted reviews or inline review threads.
- PR #5 has not been merged. Do not describe its changes as released or present in `main`.

## 2. Verified current behaviour

### Global paste detection

- Manifest version is 3; extension version is 1.9.0.
- `<all_urls>` is present in both `host_permissions` and `content_scripts.matches`.
- The content script is injected at `document_idle`; `all_frames` is omitted, so the default is top-frame-only.
- `detectPasteEnvironment(event)` records event trust, target tag, input type, editability, contenteditable state, role, clipboard MIME types, and default-prevention state.
- The detector does not read editor values or clipboard payload bytes.
- Synthetic paste events are ignored for bulk-sequence advancement.
- Diagnostics are stored in `window.__snapFlowLastPasteDiagnostic` in the content script's isolated world. Ordinary page-console JavaScript cannot assume this property is visible in the page's main world.
- The diagnostic is not currently presented in the extension UI or sent to a user-visible log.

### Clipboard Bin and bulk paste

- The bin stores up to 10 images in extension-owned IndexedDB.
- Bulk mode snapshots image IDs in chronological order and tracks a cursor and pending image.
- Resume uses the saved sequence and cursor. A pending image is prepared before the user performs native Ctrl+V.
- The code blocks Ctrl+V while the next image is preparing, avoiding accidental reuse of the prior clipboard image; it asks the user to wait for the ready message.
- A trusted document-level paste event currently advances the sequence whenever the sequence is active and armed. It does **not** verify that the event contains an image, that it corresponds to the prepared image, or that the target accepted the attachment.
- The final completion message correctly tells users to verify destination attachments.
- Removing an image while a sequence snapshot is active can leave a missing queued ID; the current code pauses with an error rather than silently skipping it.
- The Clear All action still uses the browser-native `confirm()` dialog.

### Other workflows

- Search commands are browser commands without suggested default keys; users assign them in extension shortcut settings.
- Four suggested defaults are reserved for configurable website slots.
- Search reads the active selection when invoked and sends it to Google Search.
- Website shortcuts accept HTTPS destinations and focus an existing matching tab or open one.
- Prompt insertion is content-script based and can be rejected by some third-party editors.
- Image copy depends on CORS and clipboard permission; a successful clipboard write does not guarantee a site upload.

## 3. Findings and risks

### P0 — Bulk sequence can advance on an unrelated paste

**Evidence:** The trusted `paste` listener commits the pending image based on `bulkPasteActive`, `bulkPasteArmed`, and `bulkAdvanceRunning`; it does not inspect whether the paste event carries image data or is directed at an appropriate target.

**Impact:** A user can copy/paste text or another item while bulk mode is armed and advance the queue without attaching the prepared image. A trusted event only proves a user-initiated paste action, not acceptance by the target.

**Decision:** Add deterministic tests for text paste, image paste, empty clipboard types, prevented events, and unrelated paste targets before changing the commit rule. Do not claim reliable destination acceptance; the web platform does not provide a universal confirmation that a third-party editor accepted or uploaded an image.

### P1 — Global access is a meaningful permission/trust change

**Evidence:** `<all_urls>` is requested for host permissions and static content-script matches.

**Impact:** Broad site access produces a stronger browser permission warning and may reduce user trust. It also means SnapFlow's content script is present on sites beyond its original allowlist, even though the current listener is mostly passive until shortcuts or paste events occur.

**Decision:** Keep global detection only if cross-site paste compatibility is a core requirement. Review whether both declarations are necessary, whether optional host permissions or user-granted per-site access can meet the product requirement, and whether the UI/privacy copy clearly explains scope. Do not silently remove global behaviour before choosing the product trade-off.

### P1 — Detection coverage is not truly universal

**Evidence:** The manifest omits `all_frames: true`; Chrome defaults to injecting only into the top frame. Browser-internal/protected pages are restricted. The current detector uses DOM `closest()` and the current document's active element.

**Impact:** Editors inside cross-origin iframes, nested frames, shadow DOM boundaries, and protected browser pages may not be observed or classified correctly.

**Decision:** Test frame and shadow-DOM cases. Add frame support only where a concrete supported use case exists; avoid broadening access further without a demonstrated need.

### P1 — Documentation contradicts the current manifest

**Evidence:** README, options page explanatory copy, and PRIVACY.md still describe content-script features as limited to the original host allowlist. The manifest now includes `<all_urls>`.

**Impact:** Users and testers receive inaccurate explanations of where the extension runs and what access it requests.

**Decision:** Update all affected documentation together and explicitly distinguish navigation destinations, static content-script injection, browser-protected pages, and actual feature compatibility.

### P2 — Diagnostics are not accessible enough for debugging

**Evidence:** Detector output is kept in an isolated-world window property and is not surfaced in the UI.

**Impact:** Testers may not know whether an event was observed, what target was classified, or whether the page prevented default handling.

**Decision:** Provide a deliberate, opt-in diagnostic path that exposes metadata only. Never record pasted text, image bytes, or full clipboard payloads. Do not move the content script into the page's main world just to make a variable visible.

### P2 — Clear All confirmation and UI feedback

**Evidence:** `bin.js` uses `window.confirm()`; the popup has a custom dark interface already.

**Impact:** Native confirmation looks inconsistent and can be awkward for keyboard/screen-reader users.

**Decision:** Replace it with an accessible in-popup confirmation state, including cancel and confirm actions, and test keyboard navigation.

### P2 — Test coverage is primarily mocked/static

**Evidence:** Current Node tests use mocked Chrome APIs and fake IndexedDB. The global detector test asserts manifest strings and source-code patterns; it does not dispatch realistic browser events or run real editors.

**Impact:** CI success is useful but cannot establish real Chrome/Brave paste behaviour, clipboard permissions, editor acceptance, iframe coverage, or permission prompts.

**Decision:** Keep fast deterministic CI tests and add a documented manual browser matrix. Do not label manual checks as automated or claim browser compatibility without running them.

### P2 — Minor state and compatibility edges

- Test cancellation while an image is preparing and while a paste event is being processed.
- Test remove/clear during an active sequence and verify there is no stale pending state.
- Test empty-bin native clipboard fallback.
- Test file-input insertion separately from rich-text paste; programmatic file-input assignment is not equivalent to a native user upload on every site.
- Test prompt insertion in text inputs, textareas, contenteditable editors, and framework-controlled editors.
- Check whether the global content script's broad injection and repeated DOM listeners affect page performance; preserve the existing one-time guard.
- Revisit the README claim that all HTTPS websites can use content-script features; navigation to any HTTPS site does not imply every editor is compatible.

## 4. Execution order

### Phase A — Correct the source of truth

- [x] Inspect current branch, PR state, manifest, core scripts, UI, privacy copy, and CI result.
- [x] Keep this review document updated as work proceeds.
- [x] Align README, PRIVACY.md, and options-page copy with the current permission and injection behaviour.
- [x] Explain the broad site-access trade-off in user-facing language.

### Phase B — Fix and test bulk-paste correctness

- [x] Add a runtime guard so unrelated/non-image paste events and non-editable targets do not advance the image sequence.
- [x] Recognize image MIME types from clipboard types, file items, or clipboard files.
- [ ] Add behaviour-level tests proving the guard against text paste, file/image paste, and browser variations; current CI assertion is static and is not sufficient proof.
- [ ] Add tests for prevented paste events and non-editable targets.
- [ ] Choose a conservative advancement rule based on test evidence; retain a safe manual recovery path.
- [ ] Ensure errors preserve sequence progress and do not silently skip or duplicate images.

### Phase C — Make diagnostics usable and privacy-safe

- [ ] Define a user-triggered diagnostic mode or explicit debug view.
- [ ] Surface only event metadata and a clear statement that event observation is not upload confirmation.
- [ ] Verify no editor text, pasted text, image bytes, or clipboard payload is logged or transmitted.

### Phase D — Improve Clipboard Bin UX

- [x] Replace native Clear All confirmation with an in-popup confirmation panel, cancel/confirm actions, and focus return.
- [ ] Test cancel, confirm, focus management, keyboard activation, and screen-reader status in Chrome and Brave.
- [ ] Re-test bin capacity, selection, removal, clear, and empty state.

### Phase E — Browser validation and release decision

- [ ] Chrome: fresh install/update permission prompt, reload, image copy, single paste, bulk paste, cancellation, restart persistence.
- [ ] Brave: repeat the same core tests.
- [ ] Test at least one simple contenteditable editor, one framework-driven rich-text editor, WhatsApp Web if available, and a file input.
- [ ] Test iframe and shadow-DOM limitations and document unsupported cases.
- [ ] Confirm no console errors and no regressions in Alt+C, Alt+V, search, website slots, or Alt+P.
- [ ] Re-run CI after every code change.
- [ ] Review PR diff and docs; only then decide whether PR #5 is ready to merge.

## 5. Manual test matrix

| Area | Scenario | Expected result | Evidence |
|---|---|---|---|
| Global injection | Normal HTTPS page | Detector is installed where permission is granted | Browser/version + page |
| Paste metadata | Textarea paste | Trusted event and editable target metadata | Diagnostic record |
| Paste metadata | Contenteditable paste | Editable target is identified | Diagnostic record |
| Bulk guard | Text paste while image is armed | Queue must not advance | Before/after progress |
| Bulk guard | Image paste while image is armed | Queue advances only under the chosen safe rule | Before/after progress |
| Bulk guard | Page calls preventDefault | Diagnostic records prevention; no false success claim | Diagnostic record |
| Frames | Editor in iframe | Supported or clearly reported unsupported | Frame origin + result |
| Shadow DOM | Editor inside shadow root | Supported or clearly reported unsupported | Page + result |
| Destination | Rich editor accepts image | Attachment preview appears | Screenshot |
| Destination | Editor rejects image | Queue state remains recoverable; user is warned | Screenshot + progress |
| Persistence | Browser restart | Clipboard Bin data remains available | Before/after count |
| UI | Clear All cancel/confirm | Cancel preserves data; confirm clears it | Screen recording |
| Sequential tabs | Alt+Right / Alt+Left with several tabs | Move one tab at a time within current window; boundaries do not wrap | Browser/version + observed command registration and hold behaviour |\n| Regression | Alt+C, Alt+V, search, shortcuts, prompt | Existing workflows remain functional | Checklist |

### Sequential tab navigation (added 21 December 2026)

**User workflow:** The existing browser shortcut Alt+1–9 jumps directly to a numbered tab. SnapFlow's proposed workflow is different: move one tab at a time in the current browser window, allowing the user to continue until the destination tab is reached.

**Implementation added to version 1.9.1:**
- `Alt+Right` — activate the next tab in the current window.
- `Alt+Left` — activate the previous tab in the current window.
- Navigation is bounded: at the first/last tab, the command does nothing rather than wrapping.
- The implementation uses the active tab's window and tab indices; it does not switch between browser windows.

**Unverified browser constraints:**
- Chrome/Brave may reserve Alt+Left and Alt+Right for browser Back/Forward and may reject, override, or not dispatch these extension commands. The manifest's suggested keys are requests, not proof that the browser registered them.
- Holding a key may or may not produce repeated extension command events. Continuous/held-key navigation is not yet established.
- If the browser reserves either shortcut, test an alternative binding rather than weakening browser navigation or claiming the feature works.

**Manual verification required:** Check `chrome://extensions/shortcuts` (and Brave's equivalent) to see whether both commands are registered and whether the browser allows reassignment. Test one press and key-hold behaviour with 2, 10, and more tabs; verify boundaries, current-window isolation, and no interference with browser Back/Forward. Record browser/version and observed behaviour before marking this feature verified.

## 6. Technical constraints and non-goals

- A trusted paste event is not proof that an image was inserted, uploaded, or accepted by a third-party site.
- A browser extension cannot reliably inspect every site's private editor state or upload lifecycle.
- Do not read clipboard payload bytes merely to improve diagnostics.
- Do not inject into the page's main JavaScript world solely to expose diagnostics.
- Do not claim universal support for all websites, frames, or protected browser pages.
- Do not merge PR #5 or change `main` until the review and validation gates are satisfied.

## 7. External references

- [Chrome: Content scripts and frame injection](https://developer.chrome.com/docs/extensions/reference/manifest/content-scripts) — match patterns, isolated worlds, and the default top-frame-only behaviour.
- [Chrome: Declare permissions](https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions) — host permission and content-script match warnings; optional permissions and least-privilege considerations.
- [MDN: paste event](https://developer.mozilla.org/en-US/docs/Web/API/Element/paste_event) — user-initiated paste event semantics, clipboard data, and default action behaviour.

---

## 8. Work completed in this review cycle

- Added this engineering review and execution plan to the working branch.
- Updated README.md, PRIVACY.md, and options.html to disclose global site access, top-frame-only injection, browser-protected-page limits, and the difference between injection and editor compatibility.
- Added a bulk-paste guard: unrelated/non-image paste events and non-editable targets no longer consume the pending image. The user is asked to re-prepare the image with Ctrl + Shift + V.
- Added static regression assertions for the new guard. These assertions check that the guard remains present; they do not replace behaviour-level or browser testing.
- Latest GitHub Actions run #52 passed after the earlier hardening implementation commits, including the updated Node functional suite, syntax checks, and manifest validation. The sequential-tab-navigation changes were added after that run and still require fresh CI.
- Replaced the native Clear All confirm dialog with an in-popup confirmation panel and focus handling.
- Added sequential tab navigation commands in version 1.9.1: Alt+Right (next) and Alt+Left (previous), scoped to the current window and without wrapping. Browser registration, reserved-shortcut conflicts, and key-hold repeat behaviour remain unverified.\n- Manual browser verification remains outstanding. Do not mark the browser validation items complete until tested in Chrome and Brave.

**Working rule:** Update this file as findings are confirmed. Mark a task complete only after the relevant code change and its stated verification have both been completed. CI success alone does not complete browser-level test items.
