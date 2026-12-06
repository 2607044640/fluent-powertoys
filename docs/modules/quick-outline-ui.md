# Quick Outline UI

Floating outline: Obsidian `Modal` shell (`QuickOutlineModal.ts`) plus Svelte tree (`QuickOutlineModalView.svelte`) and classes in `src/styles.css`. Consumes Outline Service; does not persist settings.

## Scope Boundaries

| Component | Responsible For | MUST NOT Contain |
|---|---|---|
| `QuickOutlineModal` | `onOpen`/`onClose`, CSS vars from settings, mount/destroy Svelte | Tree parse, `saveSettings`, command registration |
| `QuickOutlineModalView.svelte` | Search, IME, collapse, keyboard, jump buttons, highlight | `metadataCache` fetch, `Plugin.saveData` |
| `src/styles.css` | `.a1-powertoys-modal.a1-outline-modal` and `.a1-quick-outline*` | Logic |

## Key Invariants

1. Collapse state is a Svelte `Set` (`collapsedIds`), not `HeadingNode.collapsed`. Tree nodes stay `collapsed: false` from `buildHeadingTree`. *(Why chosen over mutating the tree: search mode ignores collapse and listing all matches must not fight node flags.)*
2. Keyboard handling bails out when `event.isComposing || isComposing || event.keyCode === 229`. *(Why chosen over treating Enter during IME as submit: CJK composition would commit early.)*
3. Jump uses `jumpToHeading`; close is separate and only if `settings.autoCloseOnJump`. *(Why chosen over always closing: the setting tab exposes stay-open.)*

## Numbered Data Flow

1. Host `openQuickOutlineModal` → `new QuickOutlineModal(app, plugin, file, headings, activeView).open()`.
2. `onOpen`: `contentEl.empty()`; `modalEl` classes `a1-powertoys-modal` `a1-outline-modal`; `--a1-outline-width` / `--a1-outline-height` from `plugin.settings.outline.modalWidth/Height` (fallback 85); mount Svelte with `app`, `file`, `headings`, `activeView`, `settings`, `onClose: () => this.close()`.
3. Svelte: `tree = buildHeadingTree(headings)` (does **not** import `flattenHeadingTree`); `currentLine = findCurrentHeadingLine(headings, activeView)`; if `!settings.defaultExpandAll` then `collapseAll()`.
4. `visibleItems = computeVisibleItems(...)`. Empty query: walk tree, hide children of collapsed ids, mark `isCurrent`. Non-empty query: collect nodes whose `cleanHeading` or `heading` includes the lowercased query (`isMatched: true`), ignoring collapse; chevrons are hidden while searching.
5. `onMount`: optional `searchInputEl.focus()` if `autoFocusSearch`; select the current-line row and `scrollIntoView`.
6. Click / Enter on a row → `handleHeadingClick` → `jumpToHeading(app, file, node.line, node.heading, activeView)` → `onClose()` if `autoCloseOnJump`. “Top” uses `jumpToHeading(..., 0, "", activeView)`.
7. Escape, header close, or native-close-is-hidden CSS → `onClose()` → `Modal.close` → `onClose` `$destroy()`s the component.

## Side-effects API

| Method | Signature | Side-Effects |
|---|---|---|
| `QuickOutlineModal.constructor` | `(app, plugin, file, headings, activeView)` | Stores fields |
| `onOpen` | `onOpen(): void` | DOM classes, CSS variables, `new QuickOutlineModalView({ target: contentEl, props })` |
| `onClose` | `onClose(): void` | `component.$destroy()` |
| `handleHeadingClick` (Svelte) | `(node: HeadingNode)` | `jumpToHeading`; maybe `onClose()` |
| `handleJumpToTop` (Svelte) | `()` | `jumpToHeading` to line 0 with empty heading text; maybe `onClose()` |
| `handleKeydown` (Svelte) | `(event: KeyboardEvent)` | Esc close; arrows change `selectedIndex`; Enter jumps; printable keys / Backspace focus and edit search when focus is elsewhere |
| `handleCompositionStart` / `handleCompositionEnd` | composition events | Toggle `isComposing`; end copies `input.value` into `searchQuery` |
| `collapseAll` / `expandAll` / `toggleNode` | — | Mutate `collapsedIds` only |
| `highlightMatch` | `(text, query): string` | Returns escaped HTML with `<mark class="a1-outline-mark">` (used via `{@html}`) |

## Recipes

### Change modal size at runtime

1. Settings sliders write `outline.modalWidth` / `modalHeight`.
2. Next `QuickOutlineModal.onOpen` sets `--a1-outline-width` (`vw`) and `--a1-outline-height` (`vh`). Already-open modals do not resize.

### Keep the modal open after jump

1. Settings → turn off “Auto-close on jump”.
2. `handleHeadingClick` / `handleJumpToTop` still call `jumpToHeading` but skip `onClose()`.

### Add a header action

1. Add a `<button class="a1-btn">` in the `.a1-outline-actions` block in `QuickOutlineModalView.svelte`.
2. Style with existing `.a1-btn` rules in `src/styles.css`; do not re-enable `.modal-close-button` (hidden on `.a1-outline-modal`).

### Search / IME behavior to preserve

1. Bind `compositionstart` → `isComposing = true`; `compositionend` copies `input.value` into `searchQuery`.
2. Do not intercept Arrow/Enter/Esc while composing or `keyCode === 229`.
3. When focus is not in the search input, printable keys and Backspace are redirected into `searchQuery` (function keys / modifiers are ignored).

### Row chrome that must stay consistent

1. Level badge is `{item.node.level}` with class `badge-h{level}` when `showLevelBadges` is on — numeric only, no `H` prefix.
2. Line label is `L.{item.node.line + 1}` (1-based). Current-row tag text is `Current`.

<!-- BEGIN USER-SPECIFIED -->
<!-- END USER-SPECIFIED -->
