# A1 PowerToys Architecture

**id:** `a1-powertoys` · **class:** `A1PowerToysPlugin` (`src/main.ts`) · **bundle:** `esbuild.config.mjs` → `main.js` + `styles.css` · **manifest:** v1.0.0, `minAppVersion` 0.15.0, `isDesktopOnly: false`

Obsidian host plugin. `onload` loads settings, registers `A1PowerToysSettingTab`, and adds host commands. Implemented modules: **Quick Outline** and **System Explorer**; the settings tab keeps a “More Power Modules” placeholder for future utilities.

## Global Invariants

1. **Host is the only registrar.** Commands, the setting tab, and `QuickOutlineModal` construction live on `A1PowerToysPlugin`. No ribbon, no default hotkeys. *(Why chosen over module-local `addCommand`: Obsidian owns Plugin as the API surface.)*
2. **Outline is read-and-navigate.** `OutlineService` consumes `HeadingCache` and `jumpToHeading` moves editor/preview state only; it never `vault.modify`s. *(Why chosen over rewriting headings into the note: this is a floating TOC, not a document mutator.)*
3. **One settings blob.** `A1PowerToysSettings` persists via `loadData`/`saveData`. The modal receives `plugin.settings.outline` as an `onOpen` snapshot. *(Why chosen over live subscription: modal lifetime is short; a snapshot avoids mid-session races.)*

## Progressive Router

| Subsystem | Doc | Owns | Do not put here |
|---|---|---|---|
| Plugin host | [plugin-host](./docs/modules/plugin-host.md) | `src/main.ts` lifecycle, commands (`open-quick-outline`, `reveal-in-system-explorer`), dispatchers | Heading tree, Svelte markup, setting widgets |
| Settings | [settings](./docs/modules/settings.md) | `src/settings.ts`, `A1PowerToysSettings` in `src/types.ts` | Modal open, heading parse, jump |
| Outline service | [outline-service](./docs/modules/outline-service.md) | `OutlineService.ts`, heading types in `src/types.ts` | Modal chrome, `saveSettings`, commands |
| Quick Outline UI | [quick-outline-ui](./docs/modules/quick-outline-ui.md) | `QuickOutlineModal.ts`, `QuickOutlineModalView.svelte`, `src/styles.css` | `metadataCache` fetch, persistence |
| System Explorer | — | `src/modules/explorer/SystemExplorerService.ts` (`revealFileInSystemExplorer`) | Command registration, settings persistence |

## Boot Path

1. `A1PowerToysPlugin.onload` → `loadSettings` → `addSettingTab` → `addCommand({ id: "open-quick-outline" })`.
2. Command `checkCallback` requires a `TFile` (MarkdownView file or `getActiveFile`); then `openQuickOutlineModal(file, activeView)`.
3. If `settings.outline.enabled` is false → `Notice` and return; else `metadataCache.getFileCache(file)?.headings ?? []` → `new QuickOutlineModal(...).open()`.
4. Modal mounts the Svelte view; the view calls `buildHeadingTree`, `findCurrentHeadingLine`, and `jumpToHeading`.

## Shared Contracts (`src/types.ts`)

- `HeadingNode`: `id`, `heading`, `cleanHeading`, `level`, `line`, `children`, optional `collapsed`.
- `FlattenedHeadingItem`: `node`, `depth`, `visible`, optional `isCurrent` / `isMatched`.
- `QuickOutlineSettings`: `enabled`, `modalWidth`, `modalHeight`, `autoCloseOnJump`, `autoFocusSearch`, `showLevelBadges`, `defaultExpandAll`.
- `SystemExplorerSettings`: `enabled`.
- `A1PowerToysSettings`: `{ outline: QuickOutlineSettings; explorer: SystemExplorerSettings }`.

`flattenHeadingTree` is exported from OutlineService. The Svelte view does **not** call it; it walks the tree in `computeVisibleItems` and tracks fold with a `collapsedIds` Set. Treat `HeadingNode.collapsed` as unused by the modal.

## Source Map (non-module)

| Path | Role |
|---|---|
| `src/svelte.d.ts` | `*.svelte` / `*.css` module shims |
| `esbuild.config.mjs` | CJS `src/main.ts` → `main.js`; Svelte `css: "injected"`; `copyCssPlugin` copies `main.css` or `src/styles.css` → `styles.css` |
| `manifest.json` / `versions.json` | Plugin id/version; `1.0.0` → min app `0.15.0` |

Hierarchy is one level: this file → `docs/modules/*.md`. New utilities get a sibling namespace on `A1PowerToysSettings` and a new row in the router table, not nested docs.

## Cross-module Notes

- `enabled` is enforced in `openQuickOutlineModal`, not by unregistering the command.
- Jump side-effects: source `setCursor` + `scrollIntoView`; preview `setEphemeralState`; other file `getLeaf(false).openFile`.
- Modal CSS size is applied once in `QuickOutlineModal.onOpen`; an already-open modal does not live-reload sliders.
- Command has no `hotkeys` field; users bind **Open Quick Outline** in Obsidian Hotkeys.
