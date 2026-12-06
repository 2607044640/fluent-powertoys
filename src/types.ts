export interface HeadingNode {
    id: string;
    heading: string;
    cleanHeading: string;
    level: number;
    line: number;
    children: HeadingNode[];
    collapsed?: boolean;
}

export interface FlattenedHeadingItem {
    node: HeadingNode;
    depth: number;
    visible: boolean;
    isCurrent?: boolean;
    isMatched?: boolean;
}

export interface QuickOutlineSettings {
    enabled: boolean;
    modalWidth: number;
    modalHeight: number;
    autoCloseOnJump: boolean;
    autoFocusSearch: boolean;
    showLevelBadges: boolean;
    defaultExpandAll: boolean;
}

export interface SystemExplorerSettings {
    enabled: boolean;
}

export interface A1PowerToysSettings {
    outline: QuickOutlineSettings;
    explorer: SystemExplorerSettings;
}
