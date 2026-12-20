# Chrome Web Store listing draft — SnapFlow v1.9.0

## Product name

SnapFlow — Product Image Workflow Assistant

## Short description

Custom website shortcuts, selected-text search, image copying, and a multi-image Clipboard Bin.

## Detailed description

SnapFlow helps reduce repetitive browser work across product catalog and everyday multi-tab workflows. Use keyboard shortcuts to search selected text, switch to your own saved websites, copy images, manage a local Clipboard Bin, and insert a reusable prompt into a supported page editor.

For e-commerce and catalog work, SnapFlow can help move between an admin page and image or AI tools, collect product images, and prepare images for pasting. For general productivity, users can configure up to four HTTPS destinations and search selected text without manually opening a new search tab each time.

SnapFlow keeps the user in control: it does not automatically submit prompts, send messages, choose images, or save product records.

## Main features

- **Four configurable website shortcuts:** assign any HTTPS destination to Alt + Shift + 1, 2, 3, or 4.
- **Selected-text Google Search:** Alt + S reuses an existing Google Search results tab; Alt + Shift + S opens a new one. Both use Google's normal All results, not Google Images.
- **Image copying:** hover over or click an image and press Alt + C to copy it as PNG data and save it to the Clipboard Bin.
- **Local Clipboard Bin:** keep up to 10 copied images, preview them, select one, remove individual images, or clear the bin.
- **Image paste helper:** Alt + V places the selected or newest saved image on the native clipboard for a subsequent Ctrl + V. Bulk mode can prepare images in sequence.
- **Custom prompt insertion:** edit the prompt in settings and use Alt + P to insert it into a supported page editor. SnapFlow never submits it automatically.

## Keyboard shortcuts

| Shortcut | Action |
|---|---|
| Alt + S | Search selected text in an existing Google Search tab, or open one if none exists. |
| Alt + Shift + S | Search selected text in a new Google Search tab. |
| Alt + Shift + 1–4 | Open or focus the four configured website destinations. |
| Alt + C | Copy the hovered or clicked image and save it to the Clipboard Bin. |
| Alt + V | Put the selected or newest Clipboard Bin image on the native clipboard. |
| Ctrl + Shift + V | Start or resume sequential bulk-paste preparation. |
| Ctrl + V | Paste the prepared image; in bulk mode, the next image is prepared after a paste event is observed. |
| Alt + P | Insert the saved custom prompt into a supported page editor. |
| Esc | Clear image selection and cancel sequential paste. |

Alt + S and Alt + Shift + S have no suggested default key assignment. Users assign them manually in Chrome or Brave's extension shortcut settings.

## Supported websites and compatibility

Website shortcuts can navigate to any HTTPS destination. Image-copy, image-paste, and prompt-insertion features are content-script features and currently run only on the host patterns declared in the extension manifest: Fattakse Admin, Google domains, Gemini, ChatGPT, and WhatsApp Web. Browser-internal and protected pages do not allow extension content scripts.

Image copying may fail when a source website blocks cross-origin access. Some editors and upload controls do not accept scripted insertion. For rich-text editors, SnapFlow places the image on the native clipboard and the user completes the paste with Ctrl + V. A browser paste event does not prove that the destination accepted an attachment; users should verify it before sending.

## Chrome Web Store category

Productivity

## Single purpose statement

SnapFlow provides user-controlled browser workflow shortcuts for website navigation, selected-text search, image clipboard management, and prompt insertion on supported websites.

## Permission justifications

- **tabs:** find and focus configured website and Google Search tabs, and open tabs when required.
- **storage:** save website shortcut settings and the custom prompt in Chrome extension storage.
- **activeTab:** temporarily access the active page when the user invokes a global selected-text search command.
- **scripting:** read the selected text after a search command is invoked and support extension operations on permitted pages.
- **clipboardRead:** read image data from the system clipboard when the user invokes Alt + V and the Clipboard Bin is empty.
- **clipboardWrite:** write image data to the clipboard when the user invokes image-copy or paste preparation.
- **Host permissions:** inject content-script functionality only on the declared Fattakse Admin, Google, Gemini, ChatGPT, and WhatsApp Web host patterns. Configuring another website shortcut does not expand host access.

## Remote code

No. SnapFlow executes packaged extension JavaScript and does not load remote executable code.

## Data use disclosure guidance

SnapFlow does not operate an analytics, advertising, account, or remote backend service and does not send data to a SnapFlow-operated server. It locally processes selected text, page images, clipboard image data, and open-tab URLs when the user invokes relevant features. Website shortcut URLs and the custom prompt are saved in Chrome synced extension storage. A selected-text query is sent to Google only when the user invokes a search shortcut. Third-party websites receive content only when the user chooses to paste or submit it there.

## Publication checklist

Before submitting this listing, confirm icon redistribution rights, capture genuine screenshots of the current v1.9.0 interface, verify the privacy-policy URL and support contact, complete the Chrome Web Store dashboard disclosures, and review the final listing against the uploaded package.
