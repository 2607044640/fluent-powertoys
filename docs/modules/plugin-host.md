# Plugin Host

`A1PowerToysPlugin` in `src/main.ts` is the Obsidian `Plugin` subclass: lifecycle, settings I/O, command registration, and Quick Outline dispatch. It does not parse headings or render UI.

## Scope Boundaries

| Component | Responsible For | MUST NOT Contain |
|---|---|---|
| `A1PowerToysPlugin` (`src/main.ts`) | `onload` / `onunload`, `loadSettings` / `saveSettings`, command `open-quick-outline`, `openQuickOutlineModal` | Heading tree logic, Svelte markup, settings control widgets |
| Command `open-quick-outline` | Gate on an active `TFile`, then call `openQuickOutlineModal` | Hardcoded hotkeys, ribbon icons, vault writes |
| `esbuild.config.mjs` | Bundle `src/main.ts` → `main.js`; copy CSS → `styles.css` | Runtime plugin behavior |

## Key Invariants

1. Command availability is `checkCallback`-gated on a real `TFile`; with no file the command is hidden. *(Why chosen over `callback` always enabled: avoids opening a modal with no cache target.)*
2. `openQuickOutlineModal` respects `settings.outline.enabled` with a `Notice` and early return. *(Why chosen over unregistering the command: the command stays discoverable; disable is a settings flag.)*
3. `onunload` only logs; no explicit modal teardown. *(Why chosen over tracking open modals: Obsidian destroys plugin-owned UI on unload.)*

## Numbered Data Flow

1. Obsidian loads the plugin → `A1PowerToysPlugin.onload`.
2. `loadSettings()`: `Object.assign({}, DEFAULT_SETTINGS, await this.loadData())`; if `settings.outline` is missing, clone `DEFAULT_SETTINGS.outline`.
3. `addSettingTab(new A1PowerToysSettingTab(this.app, this))`.
4. `addCommand({ id: "open-quick-outline", name: "Open Quick Outline (快速悬浮大纲)", checkCallback })`.
5. User runs the command: `getActiveViewOfType(MarkdownView)` and `activeView?.file ?? getActiveFile()`. If no file → `false`. If `checking` → `true`. Else `openQuickOutlineModal(activeFile, activeView)`.
6. If `!settings.outline.enabled` → `new Notice("Quick Outline module is disabled in A1 PowerToys settings.")` and return.
7. `headings = app.metadataCache.getFileCache(file)?.headings ?? []`.
8. `new QuickOutlineModal(this.app, this, file, headings, activeView).open()`.
9. Plugin disable → `onunload` logs `"Unloading A1 PowerToys plugin..."`.

## Side-effects API

| Method | Signature | Side-Effects |
|---|---|---|
| `onload` | `async onload(): Promise<void>` | Console log; `loadSettings`; `addSettingTab`; `addCommand` |
| `onunload` | `onunload(): void` | Console log only |
| `loadSettings` | `async loadSettings(): Promise<void>` | Reads plugin data; mutates `this.settings` |
| `saveSettings` | `async saveSettings(): Promise<void>` | `saveData(this.settings)` (called from the setting tab) |
| `openQuickOutlineModal` | `openQuickOutlineModal(file: TFile, activeView: MarkdownView \| null): void` | Optional `Notice`; reads metadata cache; constructs and `.open()`s `QuickOutlineModal` |

## Recipes

### Register another host command

1. In `src/main.ts` `onload`, after the existing `addCommand`, add a new `this.addCommand({ id, name, checkCallback })`.
2. Keep hotkeys unset (no `hotkeys` field), matching the current command.
3. Dispatch into a module constructor from the plugin class; do not call `addCommand` from Svelte or `OutlineService`.

### Open Quick Outline from new host code

1. Resolve `TFile` and optional `MarkdownView`.
2. Call `this.openQuickOutlineModal(file, activeView)` — do not `new QuickOutlineModal` outside the host if you need the enabled-flag `Notice`.

### Persist a settings change from a module

1. Mutate `plugin.settings` (typed `A1PowerToysSettings`).
2. `await plugin.saveSettings()` (`src/main.ts`). Do not call `saveData` directly from UI.

<!-- BEGIN USER-SPECIFIED -->
<!-- END USER-SPECIFIED -->
