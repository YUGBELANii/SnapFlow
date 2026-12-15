# SnapFlow v1.7.0 — launch readiness

## Prepared
- Manifest V3 package, version 1.7.0.
- Runtime source files and extension icons.
- Chrome Web Store upload ZIP with `manifest.json` at the archive root.
- Full source ZIP with README, privacy policy, listing copy, and release notes.
- Privacy and permission disclosure draft.

## Must be completed before public launch
1. **Icon rights:** The supplied reference screenshot credits the icon artwork to Rushan Khabibullin on Dribbble. The package contains a crop of that artwork. Attribution alone does not establish permission to redistribute it. Confirm an applicable license or written permission before publishing; otherwise replace it with original artwork.
2. **Real product screenshots:** Capture genuine screenshots of SnapFlow working in Chrome/Brave. Do not use concept art as a substitute for actual UI screenshots. Chrome Web Store listings require screenshots and accurate listing metadata.
3. **Live browser QA:** Load the unpacked v1.7.0 folder in Chrome/Brave and test every shortcut on real target pages, including clipboard permissions, CORS failure handling, multi-tab Admin behavior, and Gemini prompt insertion. The current automated checks cover manifest/ZIP integrity and JavaScript syntax only.
4. **Public privacy-policy URL:** Publish `PRIVACY.md` in the public repository (or on a public website) and paste its stable URL into the Chrome Web Store Privacy tab.
5. **Developer account details:** Confirm the Chrome Web Store developer account, publisher name, support email, and any required verification/payment steps in the dashboard.
6. **Submit for review:** Complete the Store Listing, Privacy, and Distribution tabs, then submit the item for Google's review. Approval and publication are controlled by Google.
7. **GitHub Release:** Create tag `v1.7.0`, publish release notes, and attach `SnapFlow-v1.7.0-source.zip` plus `SnapFlow-v1.7.0-chrome-web-store.zip` as release assets.

## Permission review notes
- `tabs` is used to locate and focus the Admin, Google Images, and Gemini tabs.
- `clipboardRead` is used only after Alt + V.
- `clipboardWrite` is used only after Alt + C.
- `<all_urls>` is required by the current design because the content script must run on arbitrary websites to support image selection/copying and keyboard shortcuts. This is a broad permission and may receive additional review. Consider a narrower host model in a future version if the workflow can be constrained without breaking the product's core behavior.

## Automated checks performed
- `manifest.json` parses and declares Manifest V3 / version 1.7.0.
- `background.js` and `content.js` pass Node syntax checks.
- Both ZIP archives pass integrity checks.
- Chrome Web Store ZIP contains `manifest.json` at its root and includes only runtime files.

## Not yet done
- No Chrome Web Store submission has been made.
- No GitHub Release has been published or tagged.
- No end-to-end browser QA has been performed in this environment.
