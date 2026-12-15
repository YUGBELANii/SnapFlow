# SnapFlow Privacy Policy

<<<<<<< HEAD
SnapFlow is a browser extension for a user-operated product image workflow.

## Data collection
SnapFlow does not operate analytics, advertising, account, or remote backend services. It does not intentionally collect, transmit, or sell personal information.

## Permissions and page access
The content script runs on web pages to support keyboard shortcuts, selected-text search, and image selection. The tabs permission locates, focuses, or opens Fattakse Admin, Google Images, Gemini, and ChatGPT tabs. Clipboard permissions are used only when the user invokes image copy or paste.

Image bytes are read from the image selected or hovered over and written to the local browser clipboard. Selected product text is sent to Google Images only when the user invokes Alt+Shift+C. SnapFlow does not send product images or text to a SnapFlow-operated server.

## Third-party services
User-invoked shortcuts may open Google Images, Gemini, or ChatGPT. Their own privacy policies govern those services.

## User control
Users can disable or uninstall SnapFlow in the browser extensions manager. Image selection, clipboard operations, and tab navigation are user-initiated.

## Contact
For privacy questions, contact the publisher using the contact details on the SnapFlow Chrome Web Store listing.
=======
**Effective date:** 16 December 2026

SnapFlow is a browser extension that helps a user search for, copy, and refine product images.

## Data collection

SnapFlow does not collect, sell, or transmit personal data to its developer. It does not use analytics, advertising trackers, remote code, or an account system. It does not maintain a browsing-history database.

## Data processed locally

When you use SnapFlow, the extension may temporarily access:

- Text you have selected, only after you press **Alt + Shift + C**, so it can create a Google Images search URL.
- The image you hover over or click, only after you press **Alt + C**, so the browser can fetch and place image data on your clipboard.
- Image data already on your clipboard, only after you press **Alt + V**, so it can attempt to paste it into the current page.
- Open tab URLs, only to identify the Fattakse Admin, Google Images, and Gemini tabs for the tab-switch shortcuts.

This processing occurs in your browser. Selected search text is included in the Google Images URL when you explicitly invoke the search shortcut; Google then receives that search request under Google's own privacy terms. If you paste an image into a third-party website or submit a prompt in Gemini, that site receives the content you choose to send. SnapFlow does not submit the Gemini prompt automatically.

## Storage and sharing

SnapFlow does not store collected page text or images on developer-controlled servers. It does not share data with the developer or other third parties. Clipboard contents remain subject to your browser and operating system clipboard behavior.

## Permissions

- `tabs`: identify and switch to the relevant open tabs.
- `clipboardRead`: read image data from the clipboard when you invoke Alt + V.
- `clipboardWrite`: write the selected image to the clipboard when you invoke Alt + C.
- `<all_urls>` host access: run the image-copy and keyboard-shortcut features on the websites where you choose to use them. This broad access is required by the current design, which supports image copying from arbitrary websites.

## Children's privacy

SnapFlow is a general-purpose productivity tool and is not designed to collect information from children.

## Changes and contact

If this policy changes, the updated version will be published in the SnapFlow repository. For privacy questions or support, open an issue at https://github.com/YUGBELANii/SnapFlow/issues.
>>>>>>> bcffb95 (chore: sync local SnapFlow updates)
