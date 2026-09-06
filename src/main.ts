import { Plugin, MarkdownView, Notice, TFile } from "obsidian";
import type { A1PowerToysSettings } from "./types";
import { DEFAULT_SETTINGS, A1PowerToysSettingTab } from "./settings";
import { QuickOutlineModal } from "./modules/outline/QuickOutlineModal";
import "./styles.css";

export default class A1PowerToysPlugin extends Plugin {
    settings!: A1PowerToysSettings;

    async onload(): Promise<void> {
        console.log("Loading A1 PowerToys plugin...");

        await this.loadSettings();

        // Register settings tab synchronously
        this.addSettingTab(new A1PowerToysSettingTab(this.app, this));

        // Register Quick Outline command (strictly no hardcoded default hotkeys per Obsidian rules)
        this.addCommand({
            id: "open-quick-outline",
            name: "Open Quick Outline (快速悬浮大纲)",
            checkCallback: (checking: boolean) => {
                const activeView = this.app.workspace.getActiveViewOfType(MarkdownView);
                const activeFile = activeView?.file ?? this.app.workspace.getActiveFile();
                if (!activeFile) return false;
                if (checking) return true;

                this.openQuickOutlineModal(activeFile, activeView);
                return true;
            },
        });
    }

    onunload(): void {
        console.log("Unloading A1 PowerToys plugin...");
    }

    async loadSettings(): Promise<void> {
        this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
        if (!this.settings.outline) {
            this.settings.outline = Object.assign({}, DEFAULT_SETTINGS.outline);
        }
    }

    async saveSettings(): Promise<void> {
        await this.saveData(this.settings);
    }

    openQuickOutlineModal(file: TFile, activeView: MarkdownView | null): void {
        if (!this.settings.outline.enabled) {
            new Notice("Quick Outline module is disabled in A1 PowerToys settings.");
            return;
        }

        const cache = this.app.metadataCache.getFileCache(file);
        const headings = cache?.headings ?? [];

        new QuickOutlineModal(this.app, this, file, headings, activeView).open();
    }
}
