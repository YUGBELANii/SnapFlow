# SnapFlow Privacy Policy

**Effective date:** 19 December 2026

SnapFlow is a browser extension that supports user-controlled website navigation, selected-text search, image copying and pasting, and custom prompt insertion.

## Data collection

SnapFlow does not operate analytics, advertising, account, or remote backend services. It does not intentionally collect, transmit, or sell personal information. It does not send browsing history or stored settings to the developer.

## Data processed locally

When you invoke a shortcut, SnapFlow may process:
- Selected text, to build a Google Search URL.
- The image you hover over or click, to copy image data to the browser clipboard.
- Image data already on your clipboard, to attempt pasting into the current page.
- Images you copy with Alt + C, which SnapFlow stores locally in its extension-owned IndexedDB Clipboard Bin until you remove them or clear the bin.
- Open tab URLs, to find and focus a website you configured.
- Your saved website URLs and custom prompt, stored in Chrome synced extension storage.

Selected search text is included in the Google Search URL only when you invoke a search shortcut; Google receives that search request under Google's own privacy terms. When you insert a custom prompt into a third-party website, that website receives the text only if you subsequently submit it. SnapFlow does not submit prompts automatically.

## Permissions

- `tabs`: locate, focus, or open configured website and Google Search tabs.
- `storage`: save your website shortcuts and custom prompt in browser extension storage.
- Clipboard Bin storage: keep copied image data locally in IndexedDB. Images are not uploaded to a server; the bin supports up to **10 images** and can be cleared from the toolbar popup.
- `activeTab` and `scripting`: read the current selection only after you invoke a global search shortcut, avoiding persistent access to every website.
- `clipboardRead`: read an image from the clipboard when you invoke Alt + V.
- `clipboardWrite`: write the selected image to the clipboard when you invoke Alt + C.
- Configured host permissions: support page-side image and prompt helpers on Fattakse Admin, Google, Gemini, ChatGPT, and WhatsApp Web. Global search commands use the temporary `activeTab` permission to read selected text only after the user invokes a search shortcut.

## Third-party services

A search shortcut sends the selected query to Google. If you choose to submit an inserted prompt or paste an image into another service, that service handles the content under its own privacy policy.

## User control

Users can edit or clear saved destinations and prompts in SnapFlow settings, disable the prompt shortcut, or disable/uninstall SnapFlow through the browser extensions manager. Clearing settings does not clear the Clipboard Bin; images can be removed individually or by using Clear all in the popup.

## Children's privacy

SnapFlow is a general-purpose productivity tool and is not designed to collect information from children.

## Contact

For privacy questions or support, open an issue at https://github.com/YUGBELANii/SnapFlow/issues.
