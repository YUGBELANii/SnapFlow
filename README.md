<<<<<<< HEAD
# SnapFlow

**Product Image Workflow Assistant**  
Select. Search. Refine. Paste.

SnapFlow is a Chromium/Brave extension for a human-reviewed product-image workflow. It speeds up image copying, product-name image search, and movement between Fattakse Admin, Google Images and Gemini. It does not approve products, send Gemini prompts, or save admin forms for you.

![SnapFlow logo](logo.svg)

## Shortcuts

| Shortcut | Action |
|---|---|
| Alt+1 | Switch to your configured primary tab (default: Fattakse Master Product) |
| Alt+2 | Switch to your configured image-search tab (default: Google Images) |
| Alt+3 | Switch to your configured AI workspace tab (default: Gemini) |
| Alt+Shift+P | Open or focus Gemini |
| Alt+Shift+G | Open or focus ChatGPT |
| Alt+Shift+C | Search selected text in Google Images |
| Alt+C | Copy hovered or clicked image pixels |
| Alt+V | Paste clipboard image into a compatible editor/file input |
| Alt+P | Insert the saved Gemini prompt (does not send) |
| Esc | Clear selected image |

## Tab matching

- Fattakse: `admin.fattakse.in/admin/master-product/` and any route beneath it.
- Google Images: Google image-search URLs (`tbm=isch` or `udm=2`) and `images.google.com`.
- Gemini: `gemini.google.com`.
- ChatGPT: `chatgpt.com` or `chat.openai.com`.

Alt+Shift+P and Alt+Shift+G reuse an existing matching tab or open one if missing.

If multiple Fattakse Master Product tabs are open, Alt+1 warns instead of guessing. Alt+Shift+C reuses a matching Google Images tab or opens one with the selected product name.

## Install in Brave

1. Download or clone this repository.
2. Open `brave://extensions`.
3. Enable Developer mode.
4. Select **Load unpacked** and choose the repository folder.
5. Reload already-open Admin, Google Images and Gemini tabs.

## Limitations

- Image copying depends on source-site CORS and browser clipboard permissions.
- Some admin upload controls reject scripted file insertion; native Ctrl+V or the site's upload control may be required.
- Gemini's page structure can change. Alt+P inserts the prompt only; review and send it manually.
- Shortcuts require the webpage to have focus, not the browser address bar.
- Always inspect the image and save the product manually.

## Version history

See [HISTORY.md](HISTORY.md) for the v1.0–v1.6 milestone commits.


## Privacy

See [PRIVACY.md](PRIVACY.md) for the extension's data handling and permission explanations.

## Configure your quick-switch tabs

Open the extension's **Details → Extension options** page to configure the destinations for Alt+1, Alt+2 and Alt+3. Enter HTTPS URLs. SnapFlow reuses an open tab on the same website and path, or opens the saved URL when no matching tab exists. Alt+Shift+P remains the direct Gemini shortcut and Alt+Shift+G remains the direct ChatGPT shortcut.
=======
# SnapFlow — Product Image Workflow Assistant

**Select. Search. Refine. Paste.**

SnapFlow helps you move through a product-image workflow using keyboard shortcuts. It does not choose images, submit prompts, or save product records for you.

## Install in Chrome or Brave
1. Download and extract `SnapFlow-v1.7.0-source.zip` (or use the Chrome Web Store after approval).
2. Open `chrome://extensions` or `brave://extensions`.
3. Enable **Developer mode**.
4. Choose **Load unpacked** and select the extracted folder containing `manifest.json`.
5. Reload the Admin, Google Images, and Gemini tabs.

## Shortcuts
- **Alt + 1** — switch to Fattakse Admin master-product tab.
- **Alt + 2** — switch to Google Images; opens a tab if none exists.
- **Alt + 3** — switch to Gemini.
- **Alt + Shift + P** — open or switch to Gemini.
- **Alt + Shift + G** — open or switch to ChatGPT.
- **Alt + Shift + C** — search selected text in Google Images.
- **Alt + C** — copy the hovered or clicked image as image data.
- **Alt + V** — attempt to paste clipboard image data into a compatible editor or file input.
- **Alt + P** — insert the saved Gemini enhancement prompt. It does not send it.
- **Esc** — clear selected image.

## Gemini prompt
> Regenerate this image in clear resolution and change the background to white and fix the product positioning!

Review the prompt and the generated image yourself before sending or saving anything.

## Privacy and permissions
SnapFlow does not send browsing data or clipboard contents to its developer. It processes selected text, image bytes, clipboard data, and tab URLs locally when you invoke a shortcut. A Google Images query is sent to Google when you explicitly use the search shortcut. See [PRIVACY.md](PRIVACY.md).

The extension currently requests `tabs`, `clipboardRead`, `clipboardWrite`, and `<all_urls>` host access. Broad host access is required by the current all-sites image-copy behavior.

## Limitations
- Some websites block image-byte access because of CORS.
- Scripted paste is not accepted by every editor or file-upload widget. Native **Ctrl + V** may work better.
- Gemini's page structure may change, which can require updating the prompt-box selector.
- Alt + P inserts the prompt only; you press Send yourself.
- Alt + V does not submit or save the product form.

## Support
Report bugs or ask questions at https://github.com/YUGBELANii/SnapFlow/issues.
>>>>>>> bcffb95 (chore: sync local SnapFlow updates)
