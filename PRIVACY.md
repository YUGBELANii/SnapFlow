# SnapFlow Privacy Policy

**Effective date:** 21 December 2026

SnapFlow is a browser extension that supports user-controlled website navigation, selected-text search, image copying and pasting, a local Clipboard Bin, paste-event metadata detection, and custom prompt insertion.

## Data collection

SnapFlow does not operate analytics, advertising, account, or remote backend services. It does not collect personal information for developer use or sell personal information. SnapFlow does not send browsing history or stored settings to a developer-operated server. When you invoke a selected-text search, the selected query is sent to Google as described below.

## Data processed by SnapFlow

When you invoke or use a feature, SnapFlow may process:

- **Selected text:** read from the active page to build a Google Search URL when you invoke Alt + S or Alt + Shift + S.
- **Page images:** an image you hover over or click may be fetched and converted to PNG data when you invoke Alt + C.
- **Clipboard image data:** read when you invoke Alt + V and the Clipboard Bin is empty; image data is written to the clipboard during image-copy and paste preparation.
- **Clipboard Bin images:** images copied with Alt + C are stored in extension-owned IndexedDB in the browser profile until you remove them or clear the bin. The bin supports up to 10 images.
- **Paste-event metadata:** while the content script is active, a paste event may be inspected for event trust, target element type, editability, role, clipboard MIME type labels, and whether the page prevented the default action. The diagnostic does not read pasted text or clipboard payload bytes.
- **Open tab URLs:** used to find and focus an existing configured website or Google Search tab.
- **Saved settings:** configured website URLs and your custom prompt are stored in Chrome synced extension storage.

SnapFlow does not upload Clipboard Bin images or paste-event diagnostics to a SnapFlow-operated server. Chrome synced extension storage is managed by the browser and may synchronize saved website URLs and prompt settings through the user's signed-in browser account according to that browser's sync settings.

## When information is sent to third parties

Selected search text is included in a Google Search URL only when you invoke a search shortcut. Google receives that search request under Google's own privacy terms.

When you insert a custom prompt into a third-party website, SnapFlow only inserts the text into the page editor; it does not submit the prompt. The third-party website receives the prompt only if you subsequently submit it.

When you paste an image into a third-party website, that website may receive the image as part of the user's chosen paste or upload action. That website handles the content under its own privacy policy.

## Permissions

- **`tabs`:** locate, focus, or open configured website and Google Search tabs. Tab URLs may be inspected to identify matching destinations.
- **`storage`:** save website shortcut settings and the custom prompt in Chrome extension storage.
- **`activeTab` and `scripting`:** read the current selection after you invoke a global search shortcut. The search command requests access in response to your action rather than continuously reading page content.
- **`clipboardRead`:** read image data from the system clipboard when you invoke Alt + V and the Clipboard Bin is empty.
- **`clipboardWrite`:** write image data to the clipboard during image-copy and paste-preparation actions.
- **Broad site access (`<all_urls>`):** the current manifest declares this in both `host_permissions` and `content_scripts.matches` to enable global content-script injection and paste-event metadata detection. This can trigger a broad site-access warning in Chrome/Chromium. The script is injected in the top frame by default; browser-internal/protected pages remain restricted. Global injection does not guarantee compatibility with every editor.

## User control and retention

You can remove individual Clipboard Bin images or clear the entire bin from the SnapFlow toolbar popup. You can edit or clear saved destinations and prompts in SnapFlow settings, disable the prompt shortcut, or disable/uninstall SnapFlow through the browser extensions manager. Removing an image from the Clipboard Bin deletes its extension-owned stored copy; it does not delete copies you may already have pasted into another website.

## Children's privacy

SnapFlow is a general-purpose productivity tool and is not designed to collect personal information from children.

## Contact

For privacy questions or support, open an issue at https://github.com/YUGBELANii/SnapFlow/issues.
