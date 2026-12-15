# Chrome Web Store listing draft

**Name**
SnapFlow — Product Image Workflow Assistant

**Short description**
Select, search, copy, and refine product images across websites.

**Detailed description**
SnapFlow streamlines the repetitive product-image workflow for catalog and e-commerce work. Select a product name, search Google Images, copy a chosen image to your clipboard, and move between your admin catalog, Google Images, and Gemini with keyboard shortcuts.

**Workflow**
1. Select a product name and press Alt + Shift + C to search Google Images.
2. Hover over or click an image, then press Alt + C to copy its image data.
3. Return to your product editor and paste using Ctrl + V (or try Alt + V where supported).
4. In Gemini, press Alt + P to insert the saved enhancement prompt. Review and submit it yourself.
5. Review the result and save your product manually.

**Shortcuts**
- Alt + 1: switch to Fattakse Admin master-product tab.
- Alt + 2: switch to Google Images, opening it if needed.
- Alt + 3: switch to Gemini.
- Alt + Shift + C: search selected text in Google Images.
- Alt + C: copy the hovered or clicked image.
- Alt + V: attempt to paste clipboard image data into a compatible field.
- Alt + P: insert the Gemini prompt; it does not submit it.
- Alt + Shift + P: open or switch to Gemini.
- Alt + Shift + G: open or switch to ChatGPT.
- Esc: clear the selected image.

**Important limitations**
Image copying can fail when a website blocks cross-origin image access. Scripted paste is not supported by every editor or upload widget; native Ctrl + V may work better. The extension does not choose images, generate images, submit prompts, or save product records automatically.

**Category suggestion**
Productivity

**Single purpose statement for Privacy tab**
SnapFlow assists users with the product-image workflow by searching selected product text, copying chosen images to the clipboard, and navigating between related work tabs.

**Permission justifications**
- `tabs`: find and focus the user's existing Admin, Google Images, and Gemini tabs; open Google Images when needed.
- `clipboardRead`: read image data only when the user invokes Alt + V.
- `clipboardWrite`: write image data only when the user invokes Alt + C.
- Host access (`<all_urls>`): inject the keyboard shortcut and image-copy behavior on arbitrary websites, since users may source product images from many different sites.

**Remote code**
No. The extension executes only packaged JavaScript and does not load remote executable code.

**Data use declaration guidance**
The extension does not collect or transmit user data to the developer. Disclose that the extension locally processes selected text, page images, clipboard image data, and open-tab URLs when the user invokes the corresponding features. The Google Images query is sent to Google only when the user explicitly triggers the search.
