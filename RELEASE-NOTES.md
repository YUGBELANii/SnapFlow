# SnapFlow v1.9.0 — Customizable Workflows

## What's new

- Four universal website shortcuts: Alt + Shift + 1, 2, 3, and 4.
- Each website slot accepts a user-defined HTTPS URL and optional label.
- Existing v1.8.0 Alt + 1/2/3 destinations are migrated into the first three new slots.
- Selected-text search now opens Google Search **All** results instead of Google Images.
- Alt + S reuses an existing Google Search results tab, opening one if none exists.
- Alt + Shift + S always opens a new Google Search tab.
- Gemini and ChatGPT are no longer hard-coded destinations. Assign either service to any custom website slot.
- Alt + P now inserts a user-defined prompt. The prompt can be edited and its shortcut can be enabled or disabled in settings.
- Existing Alt + C image-copy, Alt + V image-paste, and Escape selection-clear controls remain.

## Compatibility and notes

- The extension uses Chrome's active-tab permission when search or prompt shortcuts are invoked.
- Some browser-internal and protected pages do not allow script injection.
- Keyboard shortcuts may conflict with browser or operating-system shortcuts. Review them at `chrome://extensions/shortcuts`.
- Custom prompt insertion does not submit the prompt.
