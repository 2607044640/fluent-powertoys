import { App, PluginSettingTab, Setting } from "obsidian";
import type A1PowerToysPlugin from "./main";
import type { A1PowerToysSettings } from "./types";

export const DEFAULT_SETTINGS: A1PowerToysSettings = {
    outline: {
        enabled: true,
        modalWidth: 85,
        modalHeight: 85,
        autoCloseOnJump: true,
        autoFocusSearch: true,
        showLevelBadges: true,
        defaultExpandAll: true,
    },
};

export class A1PowerToysSettingTab extends PluginSettingTab {
    plugin: A1PowerToysPlugin;

    constructor(app: App, plugin: A1PowerToysPlugin) {
        super(app, plugin);
        this.plugin = plugin;
    }

    display(): void {
        const { containerEl } = this;
        containerEl.empty();

        containerEl.createEl("h2", { text: "A1 PowerToys Settings" });
        containerEl.createEl("p", {
            text: "Modular productivity utilities for Obsidian. Customize active modules below.",
            cls: "setting-item-description",
        });

        // ==========================================
        // Quick Outline Module Settings
        // ==========================================
        containerEl.createEl("h3", { text: "📖 Quick Outline (快速悬浮大纲)" });

        new Setting(containerEl)
            .setName("Enable Quick Outline")
            .setDesc("Enable or disable the floating quick outline feature.")
            .addToggle((toggle) =>
                toggle
                    .setValue(this.plugin.settings.outline.enabled)
                    .onChange(async (value) => {
                        this.plugin.settings.outline.enabled = value;
                        await this.plugin.saveSettings();
                    })
            );

        new Setting(containerEl)
            .setName("Modal Width (%)")
            .setDesc("Width percentage of the floating outline window (40% - 98%, default 85%).")
            .addSlider((slider) =>
                slider
                    .setLimits(40, 98, 1)
                    .setValue(this.plugin.settings.outline.modalWidth)
                    .setDynamicTooltip()
                    .onChange(async (value) => {
                        this.plugin.settings.outline.modalWidth = value;
                        await this.plugin.saveSettings();
                    })
            );

        new Setting(containerEl)
            .setName("Modal Height (%)")
            .setDesc("Height percentage of the floating outline window (40% - 98%, default 85%).")
            .addSlider((slider) =>
                slider
                    .setLimits(40, 98, 1)
                    .setValue(this.plugin.settings.outline.modalHeight)
                    .setDynamicTooltip()
                    .onChange(async (value) => {
                        this.plugin.settings.outline.modalHeight = value;
                        await this.plugin.saveSettings();
                    })
            );

        new Setting(containerEl)
            .setName("Auto-close on jump")
            .setDesc("Automatically close the modal immediately after jumping to a heading.")
            .addToggle((toggle) =>
                toggle
                    .setValue(this.plugin.settings.outline.autoCloseOnJump)
                    .onChange(async (value) => {
                        this.plugin.settings.outline.autoCloseOnJump = value;
                        await this.plugin.saveSettings();
                    })
            );

        new Setting(containerEl)
            .setName("Auto-focus search")
            .setDesc("Automatically focus the search box when the outline modal opens.")
            .addToggle((toggle) =>
                toggle
                    .setValue(this.plugin.settings.outline.autoFocusSearch)
                    .onChange(async (value) => {
                        this.plugin.settings.outline.autoFocusSearch = value;
                        await this.plugin.saveSettings();
                    })
            );

        new Setting(containerEl)
            .setName("Show level badges")
            .setDesc("Display H1-H6 level pills next to heading titles.")
            .addToggle((toggle) =>
                toggle
                    .setValue(this.plugin.settings.outline.showLevelBadges)
                    .onChange(async (value) => {
                        this.plugin.settings.outline.showLevelBadges = value;
                        await this.plugin.saveSettings();
                    })
            );

        new Setting(containerEl)
            .setName("Default expand all")
            .setDesc("Expand all heading levels when opening the outline modal.")
            .addToggle((toggle) =>
                toggle
                    .setValue(this.plugin.settings.outline.defaultExpandAll)
                    .onChange(async (value) => {
                        this.plugin.settings.outline.defaultExpandAll = value;
                        await this.plugin.saveSettings();
                    })
            );

        // ==========================================
        // Extensible Future Modules Section
        // ==========================================
        containerEl.createEl("h3", { text: "🧩 More Power Modules" });
        const comingSoonDesc = containerEl.createEl("p", {
            cls: "setting-item-description",
            text: "A1 PowerToys is designed as an extensible utility container. More convenience tools will be added here in upcoming versions.",
        });
        comingSoonDesc.style.fontStyle = "italic";
        comingSoonDesc.style.color = "var(--text-muted)";
    }
}
