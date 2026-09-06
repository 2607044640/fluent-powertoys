# A1 PowerToys - Internal Architecture & Core Dev

This document details the internal components, data flows, and constraints of the A1 PowerToys plugin.

---

<data_flow>
## Data Flow
The sequence of data propagation for the Quick Outline feature:

1. **User Invocation**: User triggers `open-quick-outline` command (via hotkey or command palette).
2. **Active Leaf Detection**: `main.ts` queries `app.workspace.getActiveViewOfType(MarkdownView)` and `app.workspace.getActiveFile()`.
3. **Metadata Extraction**: `app.metadataCache.getFileCache(file)?.headings` extracts `HeadingCache[]`.
4. **Tree Structuring**: `OutlineService.buildHeadingTree()` transforms flat headings into a nested parent-child tree.
5. **Modal Instantiation**: `QuickOutlineModal` injects CSS custom properties (`--a1-outline-width`, `--a1-outline-height`) and mounts Svelte component `QuickOutlineModalView`.
6. **Interaction & Jump**:
   - Clicking a heading or pressing `Enter` calls `OutlineService.jumpToHeading()`.
   - `jumpToHeading()` scrolls the editor/preview and repositions the cursor.
   - If `autoCloseOnJump` is enabled (default `true`), `modal.close()` dismisses the popup immediately.
7. **Lifecycle Cleanup**: On modal dismiss, Svelte component is destroyed via `$destroy()`.
</data_flow>

---

## Component Boundaries

| Component | Responsible For | MUST NOT Contain |
| :--- | :--- | :--- |
| `main.ts` | Plugin lifecycle, command registration, settings persistence. | Direct DOM manipulation or modal rendering logic. |
| `QuickOutlineModal` | Obsidian `Modal` shell, container styling, Svelte mounting. | Heading tree calculation or editor scrolling logic. |
| `OutlineService` | Heading extraction, tree construction, jump coordination. | Svelte framework state or direct DOM event listeners. |
| `QuickOutlineModalView.svelte` | UI presentation, keyboard selection, filtering, and chevron state. | Direct file system mutation or settings file disk writes. |
| `settings.ts` | Settings tab UI, module toggle controls, dimension sliders. | Runtime command execution or modal instantiation. |

---

## Key Invariants

1. **Auto-Dismiss Invariant**: When `autoCloseOnJump` is true, the modal MUST close immediately upon heading selection. (Why chosen: preserves user focus on reading without manual dismissal friction).
2. **No Hardcoded Hotkeys**: Default hotkeys MUST NOT be registered inside `this.addCommand()` or written to `hotkeys.json`. (Why chosen: guarantees user freedom and avoids hotkey collisions).
3. **Anti-Zombie-CSS**: Post-build pipeline MUST synchronize `main.css` to `styles.css`.
