# Fluent PowerToys

Modular productivity toolkit for Obsidian featuring a floating heading outline and system file-explorer integration.

## Features

### 1. Quick Outline

- Floating heading tree modal populated from `metadataCache` with live search filtering.
- Direct jump-to-heading that aligns the target heading to the top of the viewport in both edit and reading modes.
- Expand/collapse controls, jump-to-top action, level badges, and current reading position indicator.
- Keyboard navigation with IME composition handling and fullscreen container support (`document.fullscreenElement`).

### 2. System Explorer

- Reveals the active note in the OS file manager (Windows Explorer `/select` or macOS Finder) via command palette.

## Commands

| Command Name | Command ID | Behavior |
|---|---|---|
| Open Quick Outline | `open-quick-outline` | Opens the floating heading outline for the active Markdown note. |
| Reveal Active File in System Explorer | `reveal-in-system-explorer` | Opens the active note's directory and selects the file in the OS file manager. |

No default hotkeys are registered; bind shortcuts in Obsidian Hotkeys.

## Configuration

| Option | Default | Effect |
|---|---|---|
| Enable Quick Outline | `true` | Enables or disables the Quick Outline command. |
| Modal Width (%) | `85` | Sets modal width in `vw` (range `40`–`98`). |
| Modal Height (%) | `85` | Sets modal height in `vh` (range `40`–`98`). |
| Auto-close on jump | `true` | Closes the modal immediately after jumping to a heading or top. |
| Auto-focus search | `true` | Focuses the search input when the modal opens. |
| Show level badges | `true` | Shows H1–H6 numeric badges beside headings. |
| Default expand all | `true` | Expands all heading levels when the modal opens. |
| Enable Reveal in System Explorer | `true` | Enables or disables the System Explorer reveal command. |

## Installation

Minimum Obsidian version: `1.4.11`.

- **Manual / BRAT**: Copy `manifest.json`, `main.js`, and `styles.css` into `.obsidian/plugins/fluent-powertoys/` and enable **Fluent PowerToys** in Community Plugins.

## Development

```bash
npm install
npm run build
```

`npm run build` runs the pre-build compliance guard, bundles `src/main.ts` to `main.js`, and copies `main.css` to `styles.css`.

## License

MIT License — see [LICENSE](./LICENSE).
