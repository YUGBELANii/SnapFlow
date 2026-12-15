# SnapFlow — Product Image Workflow Assistant

**Select. Search. Refine. Paste.**

SnapFlow is a Chromium/Brave extension for a human-reviewed product-image workflow. It helps search for product images, copy image data, move between work tabs, and insert a refinement prompt. It does not choose images, submit AI prompts, or save product records for you.

![SnapFlow logo](logo.svg)

## Install in Chrome or Brave

1. Download or clone this repository.
2. Open `chrome://extensions` or `brave://extensions`.
3. Enable **Developer mode**.
4. Select **Load unpacked** and choose the repository folder containing `manifest.json`.
5. Reload already-open Admin, Google Images, and AI workspace tabs.

## Keyboard shortcuts

| Shortcut | Action |
|---|---|
| Alt + 1 | Open or focus the configured primary work tab (default: Fattakse Admin master-product page). |
| Alt + 2 | Open or focus the configured image-search tab. Optional; blank by default. |
| Alt + 3 | Open or focus the configured AI workspace tab. Optional; blank by default. |
| Alt + Shift + P | Open or focus Gemini. |
| Alt + Shift + G | Open or focus ChatGPT. |
| Alt + Shift + C | Search selected text in Google Images. |
| Alt + C | Copy the hovered or clicked image as PNG data. |
| Alt + V | Paste clipboard image data into a compatible editor or file input. |
| Alt + P | Insert the Gemini refinement prompt; does not send it. |
| Esc | Clear the selected image. |

## Configure destinations

Open the extension's **Details → Extension options** page.

- Alt + 1 starts with the Fattakse Admin master-product URL. You can change it.
- Alt + 2 and Alt + 3 are optional and start empty. Add an HTTPS URL before using either shortcut.
- **Restore defaults** restores the Admin destination and clears the two optional destinations.
- When a configurable destination is empty, SnapFlow displays a message explaining how to configure it instead of silently opening an unexpected site.
- Alt + Shift + P and Alt + Shift + G are fixed direct shortcuts and work independently of Alt + 3.

SnapFlow reuses an open tab on the same website and path, or opens the saved URL when no matching tab exists. Alt + Shift + C always searches Google Images and is independent of the Alt + 2 destination.

## Gemini refinement prompt

> Regenerate this image in clear resolution and change the background to white and fix the product positioning!

Alt + P inserts this prompt into Gemini but does not send it. Review the prompt and generated image yourself before saving anything.

## Limitations

- Image copying depends on source-site CORS and browser clipboard permissions.
- Some admin upload controls reject scripted file insertion; native Ctrl + V or the site's upload control may be required.
- Gemini's page structure may change, which can require updating the prompt-box selector.
- Shortcuts require a supported page to have focus, not the browser address bar.
- Always inspect the image and save the product manually.

## Privacy and permissions

SnapFlow processes selected text, image bytes, clipboard data, and tab URLs locally when you invoke a shortcut. A Google Images query is sent to Google when you explicitly use the search shortcut. See [PRIVACY.md](PRIVACY.md) for data handling and permission explanations.

## Support

Report bugs or ask questions at https://github.com/YUGBELANii/SnapFlow/issues.
