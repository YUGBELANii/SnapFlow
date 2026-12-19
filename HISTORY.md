# SnapFlow version history

This file records the feature milestones in chronological order. The version entries are separate commits; the final extension source is added after the milestone history.

> Historical note: the earlier v1.3, v1.4 and v1.5 ZIPs carried a stale `1.3.0` manifest version. Their separate milestones are retained here by feature and commit history.

## v1.0

Initial Quick Image Copy baseline: hover/click an image and copy image pixels to the clipboard; Escape clears selection.

## v1.1

Clipboard workflow: added Alt+V to paste clipboard image data into compatible editors and file inputs.

## v1.2

Workflow shortcuts: added Alt+1/2/3 tab switching for Fattakse Admin, Google Images and Gemini; Alt+P inserts the Gemini prompt.

## v1.3

Selected-text search: Alt+Shift+C sends selected product text to Google Images, reusing an existing Images tab or opening one.

## v1.4

Fattakse route matching: Admin tab detection expanded from the catalog list to all /admin/master-product/ routes, including product view/edit URLs.

## v1.5

Ambiguity protection: Alt+1 refuses to guess when multiple matching Fattakse tabs are open and asks for manual selection.

## v1.6

SnapFlow rebrand: added extension logo/icons and automatic Google Images tab creation for Alt+2 when no matching tab exists.

## v1.7.1

- Added Alt+Shift+P to open or focus Gemini.
- Added Alt+Shift+G to open or focus ChatGPT.
- Preserved Alt+P as the separate Gemini prompt-insertion shortcut.
- Updated the SnapFlow icon to the image-thumbnail and cursor identity.

## v1.8.0

- Added an options page to configure the destinations used by Alt+1, Alt+2 and Alt+3.
- Added synced storage for user-selected HTTPS destinations.
- Quick-switch reuses a tab matching the configured website and path, or opens the saved destination.
- Kept Alt+Shift+P (Gemini) and Alt+Shift+G (ChatGPT) as direct shortcuts.

## v1.9.0 (feature branch)

- Replaced purpose-specific tab destinations with four user-defined website slots on Alt+Shift+1–4.
- Added migration of saved v1.8.0 destinations into the first three new slots.
- Changed selected-text search to Google Search All results: Alt+S reuses an existing Google Search tab; Alt+Shift+S always opens a new tab.
- Removed dedicated Gemini and ChatGPT opening shortcuts; either service can be assigned to any website slot.
- Added an editable custom prompt and an enable/disable control for Alt+P.
- Kept the existing Alt+C image-copy, Alt+V image-paste, and Escape selection-clear workflow.
