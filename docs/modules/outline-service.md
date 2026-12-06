# Outline Service

Pure-ish heading helpers in `src/modules/outline/OutlineService.ts`, plus `HeadingNode` / `FlattenedHeadingItem` in `src/types.ts`. Builds a tree from Obsidian `HeadingCache`, finds the current heading line, and jumps the editor/preview. Does not own the modal.

## Scope Boundaries

| Component | Responsible For | MUST NOT Contain |
|---|---|---|
| `cleanHeadingText` / `buildHeadingTree` / `flattenHeadingTree` | Strip links/markup; stack-build tree; flatten by `collapsed` | Vault I/O, DOM, settings |
| `findCurrentHeadingLine` | Map caret or preview scroll to a heading start line | Opening files, changing cursor |
| `jumpToHeading` | Open file or move source cursor / preview ephemeral state | `vault.modify`, modal open/close |
| `HeadingNode` / `FlattenedHeadingItem` (`src/types.ts`) | Tree and list DTOs | Persistence |

## Key Invariants

1. Tree input is `HeadingCache[]` from `metadataCache.getFileCache`, not a Markdown re-parse. *(Why chosen over scanning file text: cache is Obsidian’s heading SSOT and stays in sync with the editor.)*
2. `jumpToHeading` never writes note content. Source: `editor.setCursor` + `scrollIntoView`. Preview: `setEphemeralState({ line, subpath })`. Other file: `leaf.openFile` with `eState`. *(Why chosen over inserting a block id: navigation only.)*
3. `flattenHeadingTree` is exported but unused by `QuickOutlineModalView.svelte`, which walks via `computeVisibleItems`. *(Why chosen over deleting the helper: keep a pure flatten for non-UI callers; do not assume the modal uses it.)*

## Numbered Data Flow

1. Host passes `HeadingCache[]` into the modal; Svelte calls `buildHeadingTree(headings)`.
2. For each heading: `id = \`h-${index}-${h.position.start.line}\``, `cleanHeading = cleanHeadingText(h.heading)` (wikilinks, markdown links, `*_`~==` stripped), `line = h.position.start.line`, `collapsed: false`.
3. Stack: pop while `stack.top.level >= h.level`; else push as child of top, or root if stack empty.
4. `findCurrentHeadingLine(headings, activeView)`: no view or empty headings → `null`. Source mode → `editor.getCursor().line`. Preview reads `(activeView as any).previewMode?.containerEl`; if `scrollTop === 0` → first heading line and return. If preview is scrolled, `targetLine` stays `0` (no scroll-to-line mapping). Then last heading with `position.start.line <= targetLine`, else first heading line.
5. On jump: `jumpToHeading(app, file, line, headingText, activeView)`. Pass raw `node.heading`, not `cleanHeading`. “Top” passes `line = 0` and `headingText = ""`.
6. If `!activeView` or `activeView.file.path !== file.path` → `app.workspace.getLeaf(false).openFile(file, { eState: { line, subpath: "#" + headingText } })` and return.
7. Else `setActiveLeaf(activeView.leaf, { focus: true })`. Source → cursor `{ line, ch: 0 }` and `scrollIntoView`. Preview → `setEphemeralState({ line, subpath: "#" + headingText })`.

## Side-effects API

| Method | Signature | Side-Effects |
|---|---|---|
| `cleanHeadingText` | `(text: string): string` | None |
| `buildHeadingTree` | `(headings: HeadingCache[]): HeadingNode[]` | None |
| `flattenHeadingTree` | `(nodes: HeadingNode[], depth?: number, parentVisible?: boolean): FlattenedHeadingItem[]` | None |
| `findCurrentHeadingLine` | `(headings: HeadingCache[], activeView: MarkdownView \| null): number \| null` | Reads editor cursor or preview `scrollTop`; no writes |
| `jumpToHeading` | `(app: App, file: TFile, line: number, headingText: string, activeView: MarkdownView \| null): void` | May `openFile`, `setActiveLeaf`, `setCursor`, `scrollIntoView`, or `setEphemeralState` |

## Recipes

### Build a tree from a file

1. `const cache = app.metadataCache.getFileCache(file); const headings = cache?.headings ?? [];`
2. `const tree = buildHeadingTree(headings);` (`OutlineService.ts`).

### Jump to a node from UI

1. From a `HeadingNode`, call `jumpToHeading(app, file, node.line, node.heading, activeView)`.
2. Do not close the modal here; `QuickOutlineModalView.handleHeadingClick` calls `onClose()` when `settings.autoCloseOnJump`.

### Flatten respecting collapse (non-UI)

1. Set `node.collapsed` on the tree (the modal uses a `collapsedIds` Set instead).
2. `flattenHeadingTree(tree)` then filter `item.visible`.

### Display text without wiki syntax

1. Use `node.cleanHeading` (set in `buildHeadingTree` via `cleanHeadingText`).
2. Search in the modal matches both `cleanHeading` and raw `heading`.

<!-- BEGIN USER-SPECIFIED -->
<!-- END USER-SPECIFIED -->
