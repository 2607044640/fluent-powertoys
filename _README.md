# A1 PowerToys - Usage Guide

<context>
For underlying architecture modifications, data flow, and troubleshooting, please refer to: `_Architecture.md`.
</context>

<layer_1_quick_start>
## Quick Start
1. **Enable Plugin**: Turn on `A1 PowerToys` in Obsidian Community Plugins.
2. **Set Hotkey**: Go to Obsidian `Settings -> Hotkeys`, find `A1 PowerToys: Open Quick Outline`, and bind your preferred hotkey (e.g., `Ctrl + Shift + \``).
3. **Trigger Outline**: Open any Markdown note and press your hotkey. The outline modal will pop up in near full-screen mode.
4. **Jump & Auto-Dismiss**: Click any heading or press `Enter` on a selected heading — the view instantly scrolls to the section and dismisses the modal!
</layer_1_quick_start>

<layer_2_detailed_guide>
## Core Features

### 1. Floating Quick Outline (快速悬浮大纲)
- **Near Full-Screen**: Default `85vw` x `85vh` provides an expansive bird's-eye view of your document structure.
- **Auto-Dismiss on Jump**: Instantly dismisses the popup upon selecting a heading.
- **Real-Time Search**: Filters headings with substring and pinyin support, highlighting matching terms.
- **Hierarchical Indentation**: H1–H6 with collapsible tree chevrons and color-coded level badges.
- **Keyboard Friendly**:
  - `↑` / `↓`: Navigate heading list.
  - `Enter`: Jump to highlighted heading and close modal.
  - `Esc`: Close modal immediately.

<adding_new_setting_recipe>
### Adding a New Setting
1. Open `src/types.ts` and add your property to `QuickOutlineSettings` or a new module interface inside `A1PowerToysSettings`.
2. Open `src/settings.ts`, define the default value in `DEFAULT_SETTINGS`, and add a UI control in `A1PowerToysSettingTab.display()`.
</adding_new_setting_recipe>
</layer_2_detailed_guide>

<layer_3_advanced>
## Extensible Architecture
A1 PowerToys is architected as a modular container for productivity mini-tools. Future utilities can be placed under `src/modules/[module-name]/` and registered in `main.ts`.
</layer_3_advanced>
