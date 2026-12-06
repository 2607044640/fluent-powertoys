import { Plugin, MarkdownView, Notice, TFile } from "obsidian";
import type { A1PowerToysSettings } from "./types";
import { DEFAULT_SETTINGS, A1PowerToysSettingTab } from "./settings";
import { QuickOutlineModal } from "./modules/outline/QuickOutlineModal";
import { revealFileInSystemExplorer } from "./modules/explorer/SystemExplorerService";
import "./styles.css";

export default class A1PowerToysPlugin extends Plugin {
    settings!: A1PowerToysSettings;

    async onload(): Promise<void> {
        console.log("Loading Fluent PowerToys plugin...");

        await this.loadSettings();

        // Register settings tab synchronously
        this.addSettingTab(new A1PowerToysSettingTab(this.app, this));

        // Register Quick Outline command (strictly no hardcoded default hotkeys per Obsidian rules)
        this.addCommand({
            id: "open-quick-outline",
            name: "Open Quick Outline",
            checkCallback: (checking: boolean) => {
                const activeView = this.app.workspace.getActiveViewOfType(MarkdownView);
                const activeFile = activeView?.file ?? this.app.workspace.getActiveFile();
                if (!activeFile) return false;
                if (checking) return true;

                this.openQuickOutlineModal(activeFile, activeView);
                return true;
            },
        });

        // Register Reveal in System Explorer command (strictly no hardcoded default hotkeys per Obsidian rules)
        this.addCommand({
            id: "reveal-in-system-explorer",
            name: "Reveal Active File in System Explorer",
            checkCallback: (checking: boolean) => {
                const activeFile =
                    this.app.workspace.getActiveFile() ??
                    this.app.workspace.getActiveViewOfType(MarkdownView)?.file;
                if (!activeFile) return false;
                if (checking) return true;

                this.revealActiveFileInExplorer(activeFile);
                return true;
            },
        });
    }

    onunload(): void {
        console.log("Unloading Fluent PowerToys plugin...");
    }

    async loadSettings(): Promise<void> {
        this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
        if (!this.settings.outline) {
            this.settings.outline = Object.assign({}, DEFAULT_SETTINGS.outline);
        }
        if (!this.settings.explorer) {
            this.settings.explorer = Object.assign({}, DEFAULT_SETTINGS.explorer);
        }
    }

    async saveSettings(): Promise<void> {
        await this.saveData(this.settings);
    }

    openQuickOutlineModal(file: TFile, activeView: MarkdownView | null): void {
        if (!this.settings.outline.enabled) {
            new Notice("Quick Outline module is disabled in Fluent PowerToys settings.");
            return;
        }

        const cache = this.app.metadataCache.getFileCache(file);
        const headings = cache?.headings ?? [];

        new QuickOutlineModal(this.app, this, file, headings, activeView).open();
    }

    revealActiveFileInExplorer(file: TFile): void {
        if (!this.settings.explorer.enabled) {
            new Notice("System Explorer module is disabled in Fluent PowerToys settings.");
            return;
        }

        revealFileInSystemExplorer(this.app, file);
    }
}
