<script lang="ts">
    import { onMount, tick } from "svelte";
    import type { App, MarkdownView, TFile, HeadingCache } from "obsidian";
    import type { HeadingNode, FlattenedHeadingItem, QuickOutlineSettings } from "../../types";
    import {
        buildHeadingTree,
        findCurrentHeadingLine,
        jumpToHeading,
    } from "./OutlineService";

    export let app: App;
    export let file: TFile;
    export let headings: HeadingCache[];
    export let activeView: MarkdownView | null;
    export let settings: QuickOutlineSettings;
    export let onClose: () => void;

    // Stable heading tree
    const tree: HeadingNode[] = buildHeadingTree(headings);
    const currentLine: number | null = findCurrentHeadingLine(headings, activeView);

    // Track collapsed node IDs using a reactive Set
    let collapsedIds: Set<string> = new Set();

    if (!settings.defaultExpandAll) {
        collapseAll();
    }

    let searchQuery = "";
    let searchInputEl: HTMLInputElement;
    let listContainerEl: HTMLElement;
    let selectedIndex = 0;
    let isComposing = false;

    function collapseAll() {
        const ids = new Set<string>();
        function collect(nodes: HeadingNode[]) {
            for (const node of nodes) {
                if (node.children && node.children.length > 0) {
                    ids.add(node.id);
                    collect(node.children);
                }
            }
        }
        collect(tree);
        collapsedIds = ids;
    }

    function expandAll() {
        collapsedIds = new Set();
    }

    function toggleNode(node: HeadingNode, event: MouseEvent) {
        event.stopPropagation();
        if (collapsedIds.has(node.id)) {
            collapsedIds.delete(node.id);
        } else {
            collapsedIds.add(node.id);
        }
        collapsedIds = new Set(collapsedIds);
    }

    // Filter and compute visible items reactively
    $: visibleItems = computeVisibleItems(tree, searchQuery, currentLine, collapsedIds);

    // Keep selectedIndex in bounds
    $: {
        if (visibleItems.length > 0 && selectedIndex >= visibleItems.length) {
            selectedIndex = visibleItems.length - 1;
        }
    }

    function computeVisibleItems(
        nodes: HeadingNode[],
        query: string,
        activeLine: number | null,
        collapsed: Set<string>
    ): FlattenedHeadingItem[] {
        const trimmed = query.trim().toLowerCase();
        if (!trimmed) {
            const result: FlattenedHeadingItem[] = [];
            function walk(list: HeadingNode[], depth = 0, parentVisible = true) {
                for (const item of list) {
                    const isCollapsed = collapsed.has(item.id);
                    result.push({
                        node: item,
                        depth,
                        visible: parentVisible,
                        isCurrent: activeLine !== null && item.line === activeLine,
                        isMatched: false,
                    });
                    if (item.children && item.children.length > 0) {
                        const childVisible = parentVisible && !isCollapsed;
                        walk(item.children, depth + 1, childVisible);
                    }
                }
            }
            walk(nodes, 0, true);
            return result.filter((item) => item.visible);
        }

        // When searching, match all nodes matching query
        const matches: FlattenedHeadingItem[] = [];
        function search(list: HeadingNode[], depth = 0) {
            for (const item of list) {
                const text = (item.cleanHeading + " " + item.heading).toLowerCase();
                if (text.includes(trimmed)) {
                    matches.push({
                        node: item,
                        depth,
                        visible: true,
                        isCurrent: activeLine !== null && item.line === activeLine,
                        isMatched: true,
                    });
                }
                if (item.children && item.children.length > 0) {
                    search(item.children, depth + 1);
                }
            }
        }
        search(nodes, 0);
        return matches;
    }

    function handleHeadingClick(node: HeadingNode) {
        jumpToHeading(app, file, node.line, node.heading, activeView);
        if (settings.autoCloseOnJump) {
            onClose();
        }
    }

    function handleJumpToTop() {
        jumpToHeading(app, file, 0, "", activeView);
        if (settings.autoCloseOnJump) {
            onClose();
        }
    }

    // Unified key handling with full IME composition support
    function handleKeydown(event: KeyboardEvent) {
        // 1. If currently in Chinese IME composition, do NOT intercept navigation or submit keys!
        if (event.isComposing || isComposing || event.key === "Process") {
            return;
        }

        // 2. Escape closes modal immediately
        if (event.key === "Escape") {
            event.preventDefault();
            onClose();
            return;
        }

        // 3. Arrow navigation keeps focus in search input while moving visual selection
        if (event.key === "ArrowDown") {
            event.preventDefault();
            if (visibleItems.length > 0) {
                selectedIndex = (selectedIndex + 1) % visibleItems.length;
                scrollToSelected();
            }
            return;
        }

        if (event.key === "ArrowUp") {
            event.preventDefault();
            if (visibleItems.length > 0) {
                selectedIndex = (selectedIndex - 1 + visibleItems.length) % visibleItems.length;
                scrollToSelected();
            }
            return;
        }

        // 4. Enter jumps to highlighted item
        if (event.key === "Enter") {
            event.preventDefault();
            if (visibleItems.length > 0 && visibleItems[selectedIndex]) {
                handleHeadingClick(visibleItems[selectedIndex].node);
            }
            return;
        }

        // 5. If focus is NOT in search input, redirect typing into search input
        if (document.activeElement !== searchInputEl) {
            if (
                event.ctrlKey || event.altKey || event.metaKey ||
                ["Tab", "Shift", "Control", "Alt", "Meta", "CapsLock"].includes(event.key) ||
                event.key.startsWith("F")
            ) {
                return;
            }

            // Printable character or Chinese IME started while outside input
            if (event.key === "Process") {
                searchInputEl?.focus();
            } else if (event.key === "Backspace") {
                searchInputEl?.focus();
                if (searchQuery.length > 0) {
                    event.preventDefault();
                    searchQuery = searchQuery.slice(0, -1);
                }
            } else if (event.key.length === 1 && !event.isComposing) {
                searchInputEl?.focus();
                event.preventDefault();
                searchQuery += event.key;
            }
        }
    }

    function handleCompositionStart() {
        isComposing = true;
    }

    function handleCompositionEnd(e: CompositionEvent) {
        isComposing = false;
        // Ensure Svelte value is strictly synced with composed Chinese characters
        searchQuery = (e.target as HTMLInputElement).value;
    }

    async function scrollToSelected() {
        await tick();
        const selectedEl = listContainerEl?.querySelector(".is-selected") as HTMLElement | null;
        if (selectedEl) {
            selectedEl.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
    }

    function highlightMatch(text: string, query: string): string {
        if (!query.trim()) return escapeHtml(text);
        const q = query.trim();
        const regex = new RegExp(`(${escapeRegex(q)})`, "gi");
        return escapeHtml(text).replace(regex, `<mark class="a1-outline-mark">$1</mark>`);
    }

    function escapeHtml(str: string): string {
        return str
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function escapeRegex(str: string): string {
        return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }

    onMount(() => {
        if (settings.autoFocusSearch && searchInputEl) {
            searchInputEl.focus();
        }
        if (currentLine !== null && visibleItems.length > 0) {
            const currentIndex = visibleItems.findIndex((item) => item.node.line === currentLine);
            if (currentIndex !== -1) {
                selectedIndex = currentIndex;
                scrollToSelected();
            }
        }
    });
</script>

<!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
<div class="a1-quick-outline" on:keydown={handleKeydown} role="region" aria-label="Quick Outline">
    <!-- Header: Single unified top bar with Search on Left and Action Buttons on Right -->
    <header class="a1-outline-header">
        <div class="a1-outline-top-bar">
            <!-- Search Bar -->
            <div class="a1-outline-search-wrapper">
                <svg class="a1-search-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
                <input
                    type="text"
                    bind:this={searchInputEl}
                    bind:value={searchQuery}
                    on:compositionstart={handleCompositionStart}
                    on:compositionend={handleCompositionEnd}
                    placeholder="Search headings (↑↓ navigate, Enter jump & close, Esc close)..."
                    class="a1-outline-search-input"
                />
                {#if searchQuery}
                    <button
                        type="button"
                        class="a1-search-clear"
                        on:click={() => { searchQuery = ""; searchInputEl?.focus(); }}
                    >
                        ×
                    </button>
                {/if}
            </div>

            <!-- Action Buttons on Right -->
            <div class="a1-outline-actions">
                <button
                    type="button"
                    class="a1-btn"
                    title="Expand all"
                    on:click={expandAll}
                >
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="7 13 12 18 17 13"></polyline>
                        <polyline points="7 6 12 11 17 6"></polyline>
                    </svg>
                    <span>Expand</span>
                </button>

                <button
                    type="button"
                    class="a1-btn"
                    title="Collapse all"
                    on:click={collapseAll}
                >
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="17 11 12 6 7 11"></polyline>
                        <polyline points="17 18 12 13 7 18"></polyline>
                    </svg>
                    <span>Collapse</span>
                </button>

                <button
                    type="button"
                    class="a1-btn"
                    title="Jump to top"
                    on:click={handleJumpToTop}
                >
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="12" y1="19" x2="12" y2="5"></line>
                        <polyline points="5 12 12 5 19 12"></polyline>
                    </svg>
                    <span>Top</span>
                </button>

                <button
                    type="button"
                    class="a1-btn a1-btn-close"
                    title="Close (Esc)"
                    on:click={onClose}
                >
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
            </div>
        </div>
    </header>

    <!-- Outline Content -->
    <main class="a1-outline-body" bind:this={listContainerEl}>
        {#if visibleItems.length === 0}
            <div class="a1-outline-empty">
                {#if searchQuery}
                    <p>No headings matching "{searchQuery}"</p>
                {:else}
                    <p>No headings in this note</p>
                {/if}
            </div>
        {:else}
            <ul class="a1-outline-tree">
                {#each visibleItems as item, idx (item.node.id)}
                    <!-- svelte-ignore a11y-click-events-have-key-events -->
                    <!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
                    <li
                        class="a1-outline-item level-{item.node.level}"
                        class:is-selected={idx === selectedIndex}
                        class:is-current={item.isCurrent}
                        style="padding-left: {item.depth * 20 + 10}px;"
                        on:click={() => handleHeadingClick(item.node)}
                    >
                        <!-- Chevron fold toggle -->
                        {#if item.node.children && item.node.children.length > 0 && !searchQuery}
                            <!-- svelte-ignore a11y-click-events-have-key-events -->
                            <!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
                            <span
                                class="a1-chevron-icon"
                                class:is-collapsed={collapsedIds.has(item.node.id)}
                                on:click={(e) => toggleNode(item.node, e)}
                                title={collapsedIds.has(item.node.id) ? "Expand subheadings" : "Collapse subheadings"}
                                role="button"
                                tabindex="0"
                            >
                                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                                    <polyline points="6 9 12 15 18 9"></polyline>
                                </svg>
                            </span>
                        {:else}
                            <span class="a1-chevron-placeholder"></span>
                        {/if}

                        <!-- Level Badge (numbers only) -->
                        {#if settings.showLevelBadges}
                            <span class="a1-level-badge badge-h{item.node.level}">
                                {item.node.level}
                            </span>
                        {/if}

                        <!-- Heading Text -->
                        <span class="a1-heading-text">
                            {@html highlightMatch(item.node.cleanHeading || item.node.heading, searchQuery)}
                        </span>

                        <!-- Current line indicator -->
                        {#if item.isCurrent}
                            <span class="a1-current-tag" title="Current reading position">Current</span>
                        {/if}

                        <!-- Line number indicator -->
                        <span class="a1-line-num">L.{item.node.line + 1}</span>
                    </li>
                {/each}
            </ul>
        {/if}
    </main>
</div>
