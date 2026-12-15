# SnapFlow v1.7.1

## Product icon and tab shortcuts
- Replaced the previous placeholder identity with the newly generated image-thumbnail-and-cursor mark.
- Added extension toolbar icon registration and standard 16, 32, 48, and 128 px icon assets.
- Added Alt + Shift + P to open or focus Gemini.
- Added Alt + Shift + G to open or focus ChatGPT.
- Added a favicon and a 512 px master icon asset.
- Updated the manifest version to 1.7.0 and clarified the extension description.
- Added privacy policy and Chrome Web Store listing/permission disclosures.

## Existing workflow retained
- Alt + 1: Fattakse Admin master-product tab.
- Alt + 2: Google Images tab; opens one if missing.
- Alt + 3: Gemini tab.
- Alt + Shift + C: search selected text in Google Images.
- Alt + C: copy hovered/clicked image.
- Alt + V: attempt clipboard image paste.
- Alt + P: insert Gemini prompt without submitting it.
- Alt + Shift + P: open or focus Gemini.
- Alt + Shift + G: open or focus ChatGPT.
- Esc: clear selected image.

## Known limitations
- Some websites block image-byte access through CORS.
- Scripted paste is not supported by every editor; native Ctrl + V may be more reliable.
- Broad host access is currently needed for the all-sites image-copy workflow and may receive additional Chrome Web Store review.
