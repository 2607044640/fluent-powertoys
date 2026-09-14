# Settings

Persisted plugin options and the Obsidian settings tab. Types live in `src/types.ts`; defaults and UI live in `src/settings.ts`. Only the `outline` namespace exists today.

## Scope Boundaries

| Component | Responsible For | MUST NOT Contain |
|---|---|---|
| `QuickOutlineSettings` / `A1PowerToysSettings` (`src/types.ts`) | Shape of persisted data | Default values, DOM, commands |
| `DEFAULT_SETTINGS` (`src/settings.ts`) | Initial `outline` flags and modal size | Runtime reads of `loadData` |
| `A1PowerToysSettingTab` (`src/settings.ts`) | Settings tab UI; write-through to `plugin.settings` + `saveSettings` | Opening `QuickOutlineModal`, parsing headings |

## Key Invariants

1. All live keys are under `settings.outline`: `enabled`, `modalWidth`, `modalHeight`, `autoCloseOnJump`, `autoFocusSearch`, `showLevelBadges`, `defaultExpandAll`. *(Why chosen over a flat plugin object: the host is an extensible container; new modules get sibling namespaces.)*
2. Every control `onChange` assigns the field then `await this.plugin.saveSettings()`. *(Why chosen over a Save button: Obsidian setting tabs persist immediately.)*
3. Width/height sliders are clamped 40–98 step 1 (defaults 85). *(Why chosen over free numeric input: CSS uses `vw`/`vh`; unbounded values overflow the workspace.)*

## Numbered Data Flow

1. First load: `A1PowerToysPlugin.loadSettings` merges `DEFAULT_SETTINGS` with `loadData()`.
2. User opens Settings → Community plugins → A1 PowerToys → `A1PowerToysSettingTab.display()`.
3. `containerEl.empty()`; heading “A1 PowerToys Settings”; intro paragraph; section “📖 Quick Outline (快速悬浮大纲)”.
4. Toggle/slider `onChange` writes `this.plugin.settings.outline.<field>` then `saveSettings()` → `Plugin.saveData`.
5. Next modal `onOpen` reads `plugin.settings.outline` (size CSS vars, Svelte `settings` prop). `enabled` is enforced in `openQuickOutlineModal`, not in the tab.
6. Section “🧩 More Power Modules” is italic placeholder copy only; it writes nothing.

## Side-effects API

| Method | Signature | Side-Effects |
|---|---|---|
| `DEFAULT_SETTINGS` | `const DEFAULT_SETTINGS: A1PowerToysSettings` | None (data) |
| `A1PowerToysSettingTab.constructor` | `(app: App, plugin: A1PowerToysPlugin)` | Stores `plugin` |
| `display` | `display(): void` | Rebuilds `containerEl`; registers Setting controls whose `onChange` mutates `plugin.settings.outline` and `saveSettings()` |

`QuickOutlineSettings` fields (all persisted):

| Field | Default | UI |
|---|---|---|
| `enabled` | `true` | Toggle “Enable Quick Outline” |
| `modalWidth` | `85` | Slider “Modal Width (%)” 40–98 |
| `modalHeight` | `85` | Slider “Modal Height (%)” 40–98 |
| `autoCloseOnJump` | `true` | Toggle “Auto-close on jump” |
| `autoFocusSearch` | `true` | Toggle “Auto-focus search” |
| `showLevelBadges` | `true` | Toggle “Show level badges” |
| `defaultExpandAll` | `true` | Toggle “Default expand all” |

## Recipes

### Add an outline setting

1. Add the field to `QuickOutlineSettings` in `src/types.ts`.
2. Set the default on `DEFAULT_SETTINGS.outline` in `src/settings.ts`.
3. Add a `new Setting(containerEl)` in `A1PowerToysSettingTab.display` under the Quick Outline heading; `onChange` must assign `this.plugin.settings.outline.<field>` and `await this.plugin.saveSettings()`.
4. Read it from `settings` in `QuickOutlineModalView.svelte` or from `plugin.settings.outline` in `QuickOutlineModal.onOpen`.

### Add a new module namespace

1. Add a sibling interface on `A1PowerToysSettings` in `src/types.ts`.
2. Add defaults next to `outline` on `DEFAULT_SETTINGS`.
3. Optionally harden `loadSettings` the same way `outline` is backfilled if missing.
4. Add an `h3` section in `display()`; replace the placeholder paragraph when the module exists.

### Disable Quick Outline without hiding the command

1. Settings → Quick Outline → turn off “Enable Quick Outline”.
2. Command still appears when a file is active; `openQuickOutlineModal` shows the Notice and returns.

<!-- BEGIN USER-SPECIFIED -->
<!-- END USER-SPECIFIED -->
