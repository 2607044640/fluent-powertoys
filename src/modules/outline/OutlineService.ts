import { App, MarkdownView, TFile, HeadingCache } from "obsidian";
import type { HeadingNode, FlattenedHeadingItem } from "../../types";

export function cleanHeadingText(text: string): string {
    return text
        .replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, "$1") // wikilinks [[#link|text]] -> text
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")           // markdown links [text](url) -> text
        .replace(/[*_`~==]/g, "")                          // basic formatting
        .trim();
}

export function buildHeadingTree(headings: HeadingCache[]): HeadingNode[] {
    const rootNodes: HeadingNode[] = [];
    const stack: { node: HeadingNode; level: number }[] = [];

    headings.forEach((h, index) => {
        const node: HeadingNode = {
            id: `h-${index}-${h.position.start.line}`,
            heading: h.heading,
            cleanHeading: cleanHeadingText(h.heading),
            level: h.level,
            line: h.position.start.line,
            children: [],
            collapsed: false,
        };

        while (stack.length > 0 && stack[stack.length - 1].level >= h.level) {
            stack.pop();
        }

        if (stack.length === 0) {
            rootNodes.push(node);
        } else {
            stack[stack.length - 1].node.children.push(node);
        }

        stack.push({ node, level: h.level });
    });

    return rootNodes;
}

export function flattenHeadingTree(
    nodes: HeadingNode[],
    depth = 0,
    parentVisible = true
): FlattenedHeadingItem[] {
    const result: FlattenedHeadingItem[] = [];
    for (const node of nodes) {
        result.push({
            node,
            depth,
            visible: parentVisible,
        });
        if (node.children && node.children.length > 0) {
            const childrenVisible = parentVisible && !node.collapsed;
            result.push(...flattenHeadingTree(node.children, depth + 1, childrenVisible));
        }
    }
    return result;
}

export function findCurrentHeadingLine(
    headings: HeadingCache[],
    activeView: MarkdownView | null
): number | null {
    if (!activeView || headings.length === 0) return null;

    let targetLine = 0;
    if (activeView.getMode() === "source") {
        targetLine = activeView.editor.getCursor().line;
    } else {
        const previewEl = (activeView as any).previewMode?.containerEl;
        if (previewEl) {
            const scrollTop = previewEl.scrollTop || 0;
            if (scrollTop === 0) return headings[0].position.start.line;
        }
    }

    let current: HeadingCache | null = null;
    for (const h of headings) {
        if (h.position.start.line <= targetLine) {
            current = h;
        } else {
            break;
        }
    }
    return current ? current.position.start.line : headings[0].position.start.line;
}

export function jumpToHeading(
    app: App,
    file: TFile,
    line: number,
    headingText: string,
    activeView: MarkdownView | null
): void {
    if (!activeView || activeView.file?.path !== file.path) {
        const leaf = app.workspace.getLeaf(false);
        void leaf.openFile(file, { eState: { line, subpath: "#" + headingText } });
        return;
    }

    app.workspace.setActiveLeaf(activeView.leaf, { focus: true });

    if (activeView.getMode() === "source") {
        const editor = activeView.editor;
        editor.setCursor({ line, ch: 0 });
        // Scroll the target line to the top of the viewport instead of centering it
        activeView.currentMode.applyScroll(line);
    } else {
        activeView.setEphemeralState({
            line,
            subpath: "#" + headingText,
        });
        activeView.currentMode.applyScroll(line);
    }
}
