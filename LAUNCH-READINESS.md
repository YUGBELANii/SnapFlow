# SnapFlow v1.9.0 — launch readiness

This checklist describes the current v1.9.0 product. It is a release-preparation document, not a claim that Chrome Web Store publication or every external distribution step has been completed.

## Current product baseline

- Manifest V3 extension.
- Four configurable HTTPS website destinations, assigned to Alt + Shift + 1, 2, 3, and 4.
- Selected-text Google Search All results: Alt + S reuses an existing search tab; Alt + Shift + S opens a new tab. Both global commands require manual shortcut assignment in browser settings.
- Image copy with Alt + C and a local IndexedDB Clipboard Bin with a 10-image limit.
- Image paste preparation with Alt + V and sequential bulk-paste support using Ctrl + Shift + V and Ctrl + V.
- Editable prompt insertion with Alt + P on supported content-script hosts.
- No automatic prompt submission, message sending, image selection, or product-record saving.

## Documentation alignment

- [x] README documents v1.9.0 shortcuts and current workflow.
- [x] Store listing draft describes Google Search All results, configurable destinations, and current Clipboard Bin behaviour.
- [x] Privacy policy reflects the 10-image Clipboard Bin limit and current storage/permission model.
- [x] Settings-page helper text distinguishes global search commands from host-restricted content-script features.

## Before public distribution

1. **Icon rights:** The icon provenance note identifies artwork cropped from a reference screenshot credited to Rushan Khabibullin on Dribbble. Attribution is not a redistribution license. Confirm that the applicable license permits this use or obtain written permission. If permission cannot be confirmed, replace the artwork with original SnapFlow artwork before publication.
2. **Current product screenshots:** Capture genuine screenshots of the v1.9.0 extension in Chrome or Brave, including the Clipboard Bin and settings page. Do not use concept art as a substitute for actual UI screenshots.
3. **Privacy policy URL:** Ensure the current [PRIVACY.md](PRIVACY.md) is publicly accessible at a stable URL and use that URL in the Chrome Web Store dashboard.
4. **Publisher and support details:** Confirm the publisher name, support email/contact method, developer account verification, and any required dashboard steps.
5. **Store disclosures:** Complete the Store Listing, Privacy, and Distribution sections. Ensure declared data use and permission justifications match the shipped manifest and code.
6. **Package review:** Build the upload ZIP from the intended v1.9.0 release contents, with `manifest.json` at the archive root. Exclude development-only files and inspect the archive before upload.
7. **External review:** Submit the item for Chrome Web Store review. Approval and publication are controlled by Google.
8. **GitHub Release:** Confirm whether a v1.9.0 tag and release exist. If not, create the release with accurate notes and attach the intended source and browser-installation packages.

## Permission and host-access notes

- `tabs` is used to find and focus configured website and Google Search tabs.
- `activeTab` and `scripting` support selected-text reading when a user invokes one of the global search commands.
- `clipboardRead` is used when the user invokes Alt + V and the Clipboard Bin is empty.
- `clipboardWrite` is used for image clipboard operations.
- Content scripts are limited to the host patterns declared in `manifest.json`: Fattakse Admin, Google domains, Gemini, ChatGPT, and WhatsApp Web.
- Configurable website shortcuts can navigate to any HTTPS URL, but assigning a URL does not grant content-script access to that website.
- Avoid describing the extension as having unrestricted `<all_urls>` access; the current manifest does not request it.

## Validation notes

The GitHub Actions workflow currently checks JavaScript syntax and key manifest/shortcut invariants. It does not provide comprehensive end-to-end coverage of browser clipboard behaviour, CORS handling, tab matching, settings migration, or third-party editor compatibility. Manual browser testing remains important for those workflows.

Do not treat a successful CI run as proof that every target website accepts image or prompt insertion. A browser paste event also does not prove that the destination accepted an attachment.

## Release status

Update this section when the actual distribution state is confirmed:

- Chrome Web Store submission/publication: verify in the developer dashboard.
- GitHub tag and Release: verify in the repository Releases page.
- Icon redistribution permission or replacement: pending confirmation.
- Current screenshots and final package: confirm before submission.
