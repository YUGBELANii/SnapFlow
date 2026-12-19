# SnapFlow — Customizable Browser Workflow Assistant

**Select. Search. Copy. Paste. Switch.**

SnapFlow is a Chromium/Brave extension for user-controlled browser workflows. It provides selected-text search, configurable website shortcuts, image copy/paste helpers, and a customizable prompt insertion shortcut. It does not submit prompts or save product records for you.

![SnapFlow logo](logo.svg)

## Install in Chrome or Brave

1. Download or clone this repository.
2. Open `chrome://extensions` or `brave://extensions`.
3. Enable **Developer mode**.
4. Select **Load unpacked** and choose the repository folder containing `manifest.json`.
5. Reload the extension and any already-open pages where you use image-copy/paste features.

## Keyboard shortcuts

| Shortcut | Action |
|---|---|
| Alt + S | Search selected text in an existing Google Search tab; opens one if none exists. |
| Alt + Shift + S | Search selected text in a new Google Search tab. |
| Alt + Shift + 1 | Open or focus your configured website shortcut 1. |
| Alt + Shift + 2 | Open or focus your configured website shortcut 2. |
| Alt + Shift + 3 | Open or focus your configured website shortcut 3. |
| Alt + Shift + 4 | Open or focus your configured website shortcut 4. |
| Alt + C | Copy the hovered or clicked image as PNG data. |
| Alt + V | Put the selected Clipboard Bin image on the native clipboard for one Ctrl + V paste. |
| Alt + P | Insert your saved custom prompt into the active page editor, if enabled. |
| Esc | Clear the selected image and cancel sequential paste. |

## Clipboard Bin

| Shortcut | Action |
|---|---|
| Ctrl + Shift + V | Start or resume bulk paste mode and prepare the next unadvanced image. |
| Ctrl + V | Paste the prepared image; the next image is prepared after the browser paste event is observed. |

- Press Alt + C on a hovered or clicked image to copy it and save a local copy in the Clipboard Bin.
- Open the SnapFlow toolbar button to preview saved images, select the image Alt + V should paste, remove individual images, or clear the bin. SnapFlow's image shortcuts are available on supported pages including WhatsApp Web.
- The bin stores up to **10 images** in extension-owned IndexedDB. When full, remove an image before adding another. Images stay in this browser until removed or cleared.
- If no image is selected, Alt + V uses the newest saved image. For rich-text editors (including WhatsApp Web), press Ctrl + V after SnapFlow confirms the image is on the clipboard; browser extensions cannot synthesize a trusted paste keystroke.
- Bulk paste uses a chronological snapshot of the bin. Ctrl + Shift + V starts or resumes the sequence; Ctrl + V advances after a browser paste event is observed. If the next image is still preparing, wait for the ready message before pressing Ctrl + V again. Press Esc to cancel.
- A browser paste event does not prove that the destination accepted or uploaded the attachment. Verify the images in the destination before sending.
- If the bin is empty, Alt + V retains the original system-clipboard paste behaviour.

## Configure website shortcuts

Open the extension's **Details → Extension options** page.

- Configure up to four HTTPS website URLs and optional labels.
- Leave a URL empty to disable that slot.
- A shortcut reuses an open tab on the same website and path, or opens the saved URL if no matching tab exists.
- Gemini, ChatGPT, Claude, GitHub, an admin panel, or any other HTTPS website can be assigned to any slot. SnapFlow does not assign a special purpose to a slot.
- Existing saved Alt + 1/2/3 destinations are migrated into new slots 1/2/3 on upgrade. The fourth slot starts empty.
- The old dedicated Alt + Shift + P (Gemini) and Alt + Shift + G (ChatGPT) shortcuts are removed; assign those websites to any custom slot instead.

## Search behaviour

Both search shortcuts use Google Search's normal **All** results, not Google Images.

- Alt + S reuses an existing Google Search results tab (preferring one in the current window), or opens a new tab if none exists.
- Alt + Shift + S always opens a new tab.
- Search uses selected page text. If text is selected inside an input or textarea, SnapFlow uses that selection.
- Search commands are global browser commands. They read the current selection only when invoked, using the temporary `activeTab` permission. Assign Alt + S and Alt + Shift + S manually at `brave://extensions/shortcuts` (or `chrome://extensions/shortcuts`); the four default shortcut slots are reserved for website shortcuts. Alt + P remains a content-script shortcut on SnapFlow-supported websites.

## Custom prompt

Open settings to edit the prompt and enable or disable Alt + P.

- The existing image-refinement prompt is supplied as the initial default.
- Alt + P inserts your saved prompt into the focused editor, or the first visible text editor if none is focused.
- The prompt is never submitted automatically.
- Prompt insertion depends on the target website's editor implementation; some rich editors may reject scripted text insertion.

## Image workflow

- Alt + C copies the hovered or clicked image as PNG data to the clipboard.
- Alt + V reads an image from the clipboard and attempts to insert it into a compatible content editor or file input.
- Esc clears the selected image.

## Limitations

- Image copying depends on source-site CORS and browser clipboard permissions.
- Some admin upload controls reject scripted file insertion; native Ctrl + V or the site's upload control may be required.
- Browser-internal and protected pages do not allow extension content scripts.
- Keyboard shortcuts can conflict with browser or operating-system shortcuts. Review or change them at `chrome://extensions/shortcuts`.
- Chrome accepts at most four suggested default shortcuts per extension. SnapFlow uses those four defaults for configurable website slots. Search commands are global but have no suggested default key; assign them manually in browser shortcut settings.
- Always inspect images and review prompts before submitting or saving anything.

## Privacy and permissions

Website URLs and the custom prompt are stored in Chrome synced extension storage. Selected text is sent to Google only when you invoke a search shortcut. SnapFlow does not send data to a SnapFlow-operated server. See [PRIVACY.md](PRIVACY.md) for details.

## Support

Report bugs or ask questions at https://github.com/YUGBELANii/SnapFlow/issues.
