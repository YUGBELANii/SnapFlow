# SnapFlow — Customizable Browser Workflow Assistant

**Select. Search. Copy. Paste. Switch.**

SnapFlow is a Chromium/Brave extension for user-controlled browser workflows. It combines selected-text Google Search, configurable website shortcuts, image copy/paste helpers, a local multi-image Clipboard Bin, and customizable prompt insertion. SnapFlow does not submit prompts or save product records for you.

![SnapFlow logo](logo.svg)

## Install in Chrome or Brave

1. Download or clone this repository.
2. Open `chrome://extensions` or `brave://extensions`.
3. Enable **Developer mode**.
4. Select **Load unpacked** and choose the repository folder containing `manifest.json`.
5. Review the requested site-access permission, reload the extension, and reload already-open pages.

## Keyboard shortcuts

| Shortcut | Action |
|---|---|
| Alt + S | Search selected text in an existing Google Search tab; opens one if none exists. |
| Alt + Shift + S | Search selected text in a new Google Search tab. |
| Alt + Shift + 1 | Open or focus configured website shortcut 1. |
| Alt + Shift + 2 | Open or focus configured website shortcut 2. |
| Alt + Shift + 3 | Open or focus configured website shortcut 3. |
| Alt + Shift + 4 | Open or focus configured website shortcut 4. |
| Alt + B | Open or focus the Clipboard Bin in a browser tab. |
| Alt + Shift + B | Open SnapFlow settings (the panel) in a browser tab. |
| Alt + C | Copy the hovered or clicked image as PNG data and save it to the Clipboard Bin. |
| Alt + V | Put the selected Clipboard Bin image (or newest image) on the native clipboard for a subsequent Ctrl + V. |
| Alt + P | Insert your saved custom prompt into an editor on a supported page, if enabled. |
| Esc | Clear the selected image and cancel sequential paste. |

Search commands and the Bin/Panel commands do not have suggested default keys. Assign Alt + S, Alt + Shift + S, Alt + B, and Alt + Shift + B manually at `brave://extensions/shortcuts` or `chrome://extensions/shortcuts`. The four suggested default keys are reserved for website shortcuts.

## Clipboard Bin

| Shortcut | Action |
|---|---|
| Ctrl + Shift + V | Start or resume bulk paste mode and prepare the next unadvanced image. |
| Ctrl + V | Paste the prepared image; the next image is prepared after an eligible browser paste event is observed. |

- Press Alt + C on a hovered or clicked image to copy it and save a local copy in the Clipboard Bin.
- Open the SnapFlow toolbar button to preview saved images, select the image Alt + V should paste, remove individual images, or clear the bin.
- The bin stores up to **10 images** in extension-owned IndexedDB. When full, remove an image before adding another. Images stay in this browser profile until removed or cleared.
- If no image is selected, Alt + V uses the newest saved image.
- For rich-text editors (including WhatsApp Web), press Ctrl + V after SnapFlow confirms the image is on the clipboard. Browser extensions cannot synthesize a trusted paste keystroke.
- Bulk paste uses a chronological snapshot of the bin. Ctrl + Shift + V starts or resumes the sequence; Ctrl + V advances only when SnapFlow observes a trusted paste event that meets its image/target checks. If the next image is still preparing, wait for the ready message before pressing Ctrl + V again. Press Esc to cancel.
- A browser paste event does not prove that the destination accepted or uploaded the attachment. Verify the images in the destination before sending.
- If the bin is empty, Alt + V retains the original system-clipboard paste behaviour.

## Configure website shortcuts

Open the extension's **Details → Extension options** page.

- Configure up to four HTTPS website URLs and optional labels.
- Leave a URL empty to disable that slot.
- A shortcut reuses an open tab on the same website and path, or opens the saved URL if no matching tab exists.
- Any HTTPS website can be assigned as a navigation destination.
- The current manifest also requests broad site access and injects the content script on matching URLs across the web for paste-event detection. This is a significant permission: review the browser's site-access warning before enabling it.
- Global injection does **not** mean every website's editor is compatible. Browser-internal/protected pages are restricted, and the current manifest injects into the top frame by default; editors inside iframes may not be observed.
- Gemini, ChatGPT, Claude, GitHub, an admin panel, or another HTTPS website can be assigned to any slot. Assigning a website does not guarantee that SnapFlow's image or prompt features will work there.
- Existing saved Alt + 1/2/3 destinations are migrated into new slots 1/2/3 on upgrade. The fourth slot starts empty.
- The old dedicated Alt + Shift + P (Gemini) and Alt + Shift + G (ChatGPT) shortcuts are removed; assign those websites to any custom slot instead.

## Search behaviour

Both search shortcuts use Google Search's normal **All** results, not Google Images.

- Alt + S reuses an existing Google Search results tab (preferring one in the current window), or opens a new tab if none exists.
- Alt + Shift + S always opens a new tab.
- Search uses selected page text. If text is selected inside an input or textarea, SnapFlow uses that selection.
- Search commands are global browser commands. They read the current selection only when invoked, using the temporary `activeTab` permission. They can be assigned in browser shortcut settings and do not require the page to be one of SnapFlow's content-script hosts.
- Alt + P is different: prompt insertion is handled by the content script. Although the current content script is injected broadly, successful insertion depends on the target editor and browser restrictions.

## Custom prompt

Open settings to edit the prompt and enable or disable Alt + P.

- The existing image-refinement prompt is supplied as the initial default.
- Alt + P inserts your saved prompt into the focused editor, or the first visible text editor if none is focused.
- The prompt is never submitted automatically.
- Prompt insertion depends on the target website's editor implementation; some rich editors may reject scripted text insertion.

## Image workflow

- Alt + C copies the hovered or clicked image as PNG data to the clipboard and saves it in the Clipboard Bin.
- Alt + V uses the selected Clipboard Bin image (or newest image) and places it on the native clipboard for a subsequent Ctrl + V. If the bin is empty, it attempts to read an image from the system clipboard.
- File-input insertion is attempted when a file input is focused; compatibility depends on the target website.
- Esc clears the selected image and can cancel an active sequential paste flow.

## Limitations

- Image copying depends on source-site CORS and browser clipboard permissions.
- Some admin upload controls reject scripted file insertion; native Ctrl + V or the site's upload control may be required.
- Browser-internal and protected pages do not allow extension content scripts.
- The current global content script runs in the top frame by default. Cross-origin iframe editors, shadow-DOM editors, and unusual custom paste pipelines may behave differently and require separate testing.
- A paste event being observed is not proof that a destination inserted, accepted, or uploaded an image. Always inspect the destination before sending.
- Keyboard shortcuts can conflict with browser or operating-system shortcuts. Review or change them at `chrome://extensions/shortcuts`.
- Chrome accepts at most four suggested default shortcuts per extension. SnapFlow uses those four defaults for configurable website slots. Search commands are global but have no suggested default key; assign them manually in browser shortcut settings.
- Always inspect images and review prompts before submitting or saving anything.

## Privacy and permissions

The current build requests broad site access for global paste-event detection. Its detector records event metadata only; it does not read pasted text or clipboard payload bytes for diagnostics. Website URLs and the custom prompt are stored in Chrome synced extension storage. Clipboard Bin image data is stored in extension-owned IndexedDB in the browser profile. Selected text is sent to Google only when you invoke a search. SnapFlow does not send data to a SnapFlow-operated server. See [PRIVACY.md](PRIVACY.md) for details.

## Support

Report bugs or ask questions at https://github.com/YUGBELANii/SnapFlow/issues.
