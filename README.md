# A1 PowerToys

Obsidian plugin (`id`: `a1-powertoys`, v1.0.0). Modular productivity host. The implemented module is **Quick Outline**: a large floating heading tree with search, fold, and jump.

Architecture: [ARCHITECTURE.md](./ARCHITECTURE.md).

## Install and build

- Runtime files: `manifest.json`, `main.js`, `styles.css`.
- Source entry: `src/main.ts`. Bundle: `npm run dev` (watch) or `npm run build` (`esbuild.config.mjs` → `main.js`; CSS copied to `styles.css`).
- `minAppVersion`: 0.15.0. `isDesktopOnly`: false.

## Quick Outline

Command palette: **Open Quick Outline (快速悬浮大纲)** (`open-quick-outline`). No default hotkey (assign one in Obsidian Hotkeys). Requires an active file. If the module is disabled in settings, a Notice is shown and the modal does not open.

Headings come from `metadataCache` (not a second Markdown parse). Wiki and markdown links in titles display as cleaned text. The modal size follows Settings (default 85% × 85%).

| Input | Effect |
|---|---|
| Type in search (IME-safe; typing still goes to search if the list is focused) | Filter headings; matches ignore fold |
| ↑ / ↓ | Move selection; Enter jumps |
| Esc / close | Dismiss |
| Chevron, 展开, 折叠 | Fold one node / expand all / collapse all |
| 文首 | Jump to line 0 |
| Row click | Jump to that heading |

Jump in source moves the cursor and scrolls. Jump in preview uses ephemeral state (`#heading`). If the file is not the active view, the leaf opens that file. “Auto-close on jump” (default on) closes the modal after a jump.

## Settings

Settings → A1 PowerToys:

| Setting | Default | Role |
|---|---|---|
| Enable Quick Outline | on | Master switch (`Notice` if command runs while off) |
| Modal Width / Height (%) | 85 (40–98) | `vw` / `vh` on the modal |
| Auto-close on jump | on | Close after heading or 文首 |
| Auto-focus search | on | Focus the search box on open |
| Show level badges | on | Numeric 1–6 pills (not `H1` prefixes) |
| Default expand all | on | If off, all parents start collapsed |

“More Power Modules” is placeholder copy; no other modules are registered.
