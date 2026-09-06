import { Modal, App, MarkdownView, TFile, HeadingCache } from "obsidian";
import QuickOutlineModalView from "./QuickOutlineModalView.svelte";
import type A1PowerToysPlugin from "../../main";

export class QuickOutlineModal extends Modal {
    private component: QuickOutlineModalView | null = null;
    private plugin: A1PowerToysPlugin;
    private file: TFile;
    private headings: HeadingCache[];
    private activeView: MarkdownView | null;

    constructor(
        app: App,
        plugin: A1PowerToysPlugin,
        file: TFile,
        headings: HeadingCache[],
        activeView: MarkdownView | null
    ) {
        super(app);
        this.plugin = plugin;
        this.file = file;
        this.headings = headings;
        this.activeView = activeView;
    }

    onOpen(): void {
        const { contentEl, modalEl } = this;
        contentEl.empty();

        modalEl.addClass("a1-powertoys-modal");
        modalEl.addClass("a1-outline-modal");

        // Set dimensions based on settings
        const width = this.plugin.settings.outline.modalWidth ?? 85;
        const height = this.plugin.settings.outline.modalHeight ?? 85;
        modalEl.style.setProperty("--a1-outline-width", `${width}vw`);
        modalEl.style.setProperty("--a1-outline-height", `${height}vh`);

        this.component = new QuickOutlineModalView({
            target: contentEl,
            props: {
                app: this.app,
                file: this.file,
                headings: this.headings,
                activeView: this.activeView,
                settings: this.plugin.settings.outline,
                onClose: () => this.close(),
            },
        });
    }

    onClose(): void {
        if (this.component) {
            this.component.$destroy();
            this.component = null;
        }
    }
}
