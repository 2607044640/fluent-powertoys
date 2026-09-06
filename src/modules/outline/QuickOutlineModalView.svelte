<script lang="ts">
    import { onMount, tick } from "svelte";
    import type { App, MarkdownView, TFile, HeadingCache } from "obsidian";
    import type { HeadingNode, FlattenedHeadingItem, QuickOutlineSettings } from "../../types";
    import {
        buildHeadingTree,
        flattenHeadingTree,
        findCurrentHeadingLine,
        jumpToHeading,
        cleanHeadingText,
    } from "./OutlineService";

    export let app: App;
    export let file: TFile;
    export let headings: HeadingCache[];
    export let activeView: MarkdownView | null;
    export let settings: QuickOutlineSettings;
    export let onClose: () => void;

    let tree: HeadingNode[] = [];
    let searchQuery = "";
    let searchInputEl: HTMLInputElement;
    let listContainerEl: HTMLElement;
    let selectedIndex = 0;
    let currentLine: number | null = null;

    // Build tree upon initialization
    $: {
        tree = buildHeadingTree(headings);
        if (!settings.defaultExpandAll) {
            collapseAllNodes(tree);
        }
        currentLine = findCurrentHeadingLine(headings, activeView);
    }

    function collapseAllNodes(nodes: HeadingNode[]) {
        for (const node of nodes) {
            node.collapsed = true;
            if (node.children.length > 0) {
                collapseAllNodes(node.children);
            }
        }
        tree = [...tree];
    }

    function expandAllNodes(nodes: HeadingNode[]) {
        for (const node of nodes) {
            node.collapsed = false;
            if (node.children.length > 0) {
                expandAllNodes(node.children);
            }
        }
        tree = [...tree];
    }

    function toggleNodeCollapse(node: HeadingNode, event: MouseEvent) {
        event.stopPropagation();
        node.collapsed = !node.collapsed;
        tree = [...tree];
    }

    // Filter and compute visible items
    $: visibleItems = computeVisibleItems(tree, searchQuery, currentLine);

    // Keep selectedIndex in bounds
    $: {
        if (visibleItems.length > 0 && selectedIndex >= visibleItems.length) {
            selectedIndex = visibleItems.length - 1;
        }
    }

    function computeVisibleItems(
        nodes: HeadingNode[],
        query: string,
        activeLine: number | null
    ): FlattenedHeadingItem[] {
        const trimmed = query.trim().toLowerCase();
        if (!trimmed) {
            const flattened = flattenHeadingTree(nodes);
            return flattened
                .filter((item) => item.visible)
                .map((item) => ({
                    ...item,
                    isCurrent: activeLine !== null && item.node.line === activeLine,
                    isMatched: false,
                }));
        }

        // When searching, match any node containing query
        const matches: FlattenedHeadingItem[] = [];
        function searchNodes(nodeList: HeadingNode[], depth = 0) {
            for (const node of nodeList) {
                const text = (node.cleanHeading + " " + node.heading).toLowerCase();
                const matched = text.includes(trimmed);
                if (matched) {
                    matches.push({
                        node,
                        depth,
                        visible: true,
                        isCurrent: activeLine !== null && node.line === activeLine,
                        isMatched: true,
                    });
                }
                if (node.children.length > 0) {
                    searchNodes(node.children, depth + 1);
                }
            }
        }
        searchNodes(nodes, 0);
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

    function handleKeydown(event: KeyboardEvent) {
        if (event.key === "Escape") {
            event.preventDefault();
            onClose();
            return;
        }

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

        if (event.key === "Enter") {
            event.preventDefault();
            if (visibleItems.length > 0 && visibleItems[selectedIndex]) {
                handleHeadingClick(visibleItems[selectedIndex].node);
            }
            return;
        }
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
        // Set initial selected item to current line if available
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
    <!-- Header -->
    <header class="a1-outline-header">
        <div class="a1-outline-title-row">
            <div class="a1-outline-note-info">
                <svg class="a1-outline-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                    <polyline points="14 2 14 8 20 8"></polyline>
                    <line x1="16" y1="13" x2="8" y2="13"></line>
                    <line x1="16" y1="17" x2="8" y2="17"></line>
                    <polyline points="10 9 9 9 8 9"></polyline>
                </svg>
                <span class="a1-outline-note-title" title={file.basename}>{file.basename}</span>
                <span class="a1-outline-badge">{headings.length} 标题</span>
            </div>

            <div class="a1-outline-actions">
                <button
                    type="button"
                    class="a1-btn a1-btn-ghost"
                    title="全部展开"
                    on:click={() => expandAllNodes(tree)}
                >
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                    <span>展开</span>
                </button>

                <button
                    type="button"
                    class="a1-btn a1-btn-ghost"
                    title="全部折叠"
                    on:click={() => collapseAllNodes(tree)}
                >
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="18 15 12 9 6 15"></polyline>
                    </svg>
                    <span>折叠</span>
                </button>

                <button
                    type="button"
                    class="a1-btn a1-btn-ghost"
                    title="跳至文首 (Top)"
                    on:click={handleJumpToTop}
                >
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="18 15 12 9 6 15"></polyline>
                        <line x1="12" y1="9" x2="12" y2="21"></line>
                    </svg>
                    <span>文首</span>
                </button>

                <button
                    type="button"
                    class="a1-btn a1-btn-close"
                    title="关闭 (Esc)"
                    on:click={onClose}
                >
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
            </div>
        </div>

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
                placeholder="搜索大纲标题 (↑↓ 移动，Enter 跳转并退出，Esc 关闭)..."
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
    </header>

    <!-- Outline Content -->
    <main class="a1-outline-body" bind:this={listContainerEl}>
        {#if visibleItems.length === 0}
            <div class="a1-outline-empty">
                {#if searchQuery}
                    <p>未找到与 "{searchQuery}" 匹配的标题</p>
                {:else}
                    <p>当前笔记暂无大纲标题</p>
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
                        style="padding-left: {item.depth * 22 + 12}px;"
                        on:click={() => handleHeadingClick(item.node)}
                    >
                        <!-- Chevron fold toggle -->
                        {#if item.node.children && item.node.children.length > 0 && !searchQuery}
                            <button
                                type="button"
                                class="a1-chevron-btn"
                                class:is-collapsed={item.node.collapsed}
                                on:click={(e) => toggleNodeCollapse(item.node, e)}
                                title={item.node.collapsed ? "展开子标题" : "折叠子标题"}
                            >
                                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
                                    <polyline points="6 9 12 15 18 9"></polyline>
                                </svg>
                            </button>
                        {:else}
                            <span class="a1-chevron-placeholder"></span>
                        {/if}

                        <!-- Level Badge -->
                        {#if settings.showLevelBadges}
                            <span class="a1-level-badge badge-h{item.node.level}">
                                H{item.node.level}
                            </span>
                        {/if}

                        <!-- Heading Text -->
                        <span class="a1-heading-text">
                            {@html highlightMatch(item.node.cleanHeading || item.node.heading, searchQuery)}
                        </span>

                        <!-- Current line indicator -->
                        {#if item.isCurrent}
                            <span class="a1-current-tag" title="当前阅读位置">当前</span>
                        {/if}

                        <!-- Line number indicator -->
                        <span class="a1-line-num">L.{item.node.line + 1}</span>
                    </li>
                {/each}
            </ul>
        {/if}
    </main>

    <!-- Footer Help -->
    <footer class="a1-outline-footer">
        <span class="a1-footer-item"><kbd>↑</kbd><kbd>↓</kbd> 移动选择</span>
        <span class="a1-footer-item"><kbd>Enter</kbd> 跳转并关闭</span>
        <span class="a1-footer-item"><kbd>Esc</kbd> 退出</span>
        <span class="a1-footer-hint">支持拼音与关键词快速过滤</span>
    </footer>
</div>
