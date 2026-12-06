import { App, FileSystemAdapter, Notice, Platform, TFile } from "obsidian";
import * as fs from "fs";
import * as path from "path";
import { execFile } from "child_process";

interface ElectronModule {
    shell?: {
        showItemInFolder: (fullPath: string) => void;
    };
}

/**
 * Reveals the given vault file in the OS file manager (Windows Explorer / macOS Finder)
 * and selects it inside its containing folder.
 */
export function revealFileInSystemExplorer(app: App, file: TFile): boolean {
    if (!Platform.isDesktopApp || !(app.vault.adapter instanceof FileSystemAdapter)) {
        new Notice("Reveal in System Explorer is only supported on desktop vaults.");
        return false;
    }

    const fullPath = path.normalize(app.vault.adapter.getFullPath(file.path));
    if (!fs.existsSync(fullPath)) {
        new Notice(`File not found on disk: ${file.name}`);
        return false;
    }

    try {
        const req = (window as unknown as { require?: NodeRequire }).require ?? require;
        const electron = req("electron") as ElectronModule | undefined;
        if (electron?.shell?.showItemInFolder) {
            electron.shell.showItemInFolder(fullPath);
            return true;
        }
    } catch {
        // Fall through to OS-specific fallback below if Electron shell is unavailable.
    }

    if (process.platform === "win32") {
        execFile("explorer.exe", [`/select,${fullPath}`], (error) => {
            // explorer.exe often exits with code 1 even when it successfully opens a window.
            if (error && (error as NodeJS.ErrnoException).code === "ENOENT") {
                new Notice("Failed to launch Windows Explorer.");
            }
        });
        return true;
    }

    new Notice("System Explorer integration is unavailable in this environment.");
    return false;
}
