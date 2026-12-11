import { Component, computed, inject, input, output, signal } from "@angular/core";
import { CommonModule } from "@angular/common";
import { DomSanitizer } from "@angular/platform-browser";
import { highlightCodeToHtml } from "../utils/docs-syntax-highlight.utils";
import { PlaygroundToastService } from "./playground-toast.service";

export type StudioCodeTab = "angular" | "markdown" | "html" | "json";

@Component({
  selector: "app-playground-code-view",
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="code-shell" data-testid="studio-code-view">
      <div class="code-head">
        <div class="code-tabs" role="tablist" aria-label="Export format">
          <button
            type="button"
            role="tab"
            class="code-tab"
            [class.active]="activeTab() === 'angular'"
            [attr.aria-selected]="activeTab() === 'angular'"
            (click)="activeTab.set('angular')">
            Angular Component
          </button>
          <button
            type="button"
            role="tab"
            class="code-tab"
            [class.active]="activeTab() === 'markdown'"
            [attr.aria-selected]="activeTab() === 'markdown'"
            (click)="activeTab.set('markdown')">
            Markdown
          </button>
          <button
            type="button"
            role="tab"
            class="code-tab"
            [class.active]="activeTab() === 'html'"
            [attr.aria-selected]="activeTab() === 'html'"
            (click)="activeTab.set('html')">
            HTML
          </button>
          <button
            type="button"
            role="tab"
            class="code-tab"
            [class.active]="activeTab() === 'json'"
            [attr.aria-selected]="activeTab() === 'json'"
            (click)="activeTab.set('json')">
            JSON AST
          </button>
        </div>

        <div class="code-actions">
          @if (activeTab() === "markdown") {
            <input
              #mdFileInput
              type="file"
              accept=".md,.markdown,.txt"
              hidden
              (change)="onFileSelected($event)" />
            <button type="button" class="code-btn" (click)="mdFileInput.click()">Import .md</button>
          }
          <span class="char-meta">{{ currentRaw().length }} chars</span>
          <button type="button" class="code-btn" (click)="downloadCurrent()">
            Download {{ currentExt() }}
          </button>
          <button type="button" class="code-btn primary" (click)="copyCurrent()">
            {{ copied() ? "Copied" : "Copy" }}
          </button>
        </div>
      </div>

      <pre class="code-pre"><code [innerHTML]="highlightedHtml()"></code></pre>
    </div>
  `,
  styles: [
    `
      .code-shell {
        border-radius: 14px;
        background: var(--doc-code-bg);
        box-shadow: 0 0 0 1px var(--doc-code-border);
        overflow: hidden;
      }

      .code-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        padding: 10px 14px;
        background: var(--doc-code-bar);
        border-bottom: 1px solid var(--doc-code-border);
        flex-wrap: wrap;
      }

      .code-tabs {
        display: inline-flex;
        gap: 4px;
        flex-wrap: wrap;
      }

      .code-tab {
        height: 28px;
        padding: 0 11px;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--doc-text-secondary);
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        transition:
          background-color 140ms var(--ease-out),
          color 140ms var(--ease-out);
      }

      @media (hover: hover) and (pointer: fine) {
        .code-tab:not(.active):hover {
          background: var(--doc-hover);
          color: var(--doc-text);
        }
      }

      .code-tab.active {
        background: var(--doc-surface);
        color: var(--doc-primary);
        font-weight: 600;
        box-shadow:
          0 1px 2px rgba(14, 26, 58, 0.08),
          inset 0 0 0 1px var(--doc-border);
      }

      .code-actions {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .char-meta {
        font-family: var(--doc-font-mono);
        font-size: 11px;
        color: var(--doc-text-muted);
        font-variant-numeric: tabular-nums;
      }

      .code-btn {
        height: 28px;
        padding: 0 10px;
        border-radius: 6px;
        border: 1px solid var(--doc-border-strong);
        background: var(--doc-surface);
        color: var(--doc-text);
        font-size: 11.5px;
        font-weight: 500;
        cursor: pointer;
        transition:
          border-color 140ms var(--ease-out),
          background-color 140ms var(--ease-out),
          transform 120ms var(--ease-out);
      }

      @media (hover: hover) and (pointer: fine) {
        .code-btn:not(.primary):hover {
          border-color: var(--doc-text-muted);
          background: var(--doc-surface-subtle);
        }
      }

      .code-btn.primary {
        background: var(--doc-primary);
        border-color: var(--doc-primary);
        color: #ffffff;
      }

      @media (hover: hover) and (pointer: fine) {
        .code-btn.primary:hover {
          background: var(--doc-primary-hover);
          border-color: var(--doc-primary-hover);
        }
      }

      .code-btn:active {
        transform: scale(0.97);
      }

      .code-pre {
        margin: 0;
        padding: 1.25rem 1.4rem;
        max-height: 620px;
        overflow: auto;
        white-space: pre-wrap;
        overflow-wrap: break-word;
        font-family: var(--doc-font-mono);
        font-size: 12.5px;
        line-height: 1.65;
        color: var(--doc-code-text);
      }
    `,
  ],
})
export class PlaygroundCodeViewComponent {
  private sanitizer = inject(DomSanitizer);
  private toast = inject(PlaygroundToastService);

  readonly angularCode = input<string>("");
  readonly markdown = input<string>("");
  readonly html = input<string>("");
  readonly json = input<string>("");
  readonly importMarkdown = output<string>();

  readonly activeTab = signal<StudioCodeTab>("angular");
  readonly copied = signal(false);

  readonly currentRaw = computed(() => {
    switch (this.activeTab()) {
      case "markdown":
        return this.markdown();
      case "html":
        return this.html();
      case "json":
        return this.json();
      default:
        return this.angularCode();
    }
  });

  readonly currentExt = computed(() => {
    switch (this.activeTab()) {
      case "markdown":
        return ".md";
      case "html":
        return ".html";
      case "json":
        return ".json";
      default:
        return ".ts";
    }
  });

  readonly highlightedHtml = computed(() => {
    const lang =
      this.activeTab() === "angular"
        ? "typescript"
        : this.activeTab() === "json"
          ? "json"
          : this.activeTab() === "html"
            ? "html"
            : "markdown";
    return this.sanitizer.bypassSecurityTrustHtml(highlightCodeToHtml(this.currentRaw(), lang));
  });

  copyCurrent() {
    if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
      this.toast.error("Clipboard is not available in this browser.");
      return;
    }
    navigator.clipboard
      .writeText(this.currentRaw())
      .then(() => {
        this.copied.set(true);
        this.toast.success("Copied to clipboard.");
        if (typeof window !== "undefined") {
          window.setTimeout(() => this.copied.set(false), 1800);
        }
      })
      .catch(() => {
        this.toast.error("Unable to copy to clipboard.");
      });
  }

  downloadCurrent() {
    if (typeof document === "undefined") {
      return;
    }
    try {
      const blob = new Blob([this.currentRaw()], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ate-playground${this.currentExt()}`;
      a.click();
      URL.revokeObjectURL(url);
      this.toast.success(`Downloaded ate-playground${this.currentExt()}.`);
    } catch {
      this.toast.error("Unable to download file.");
    }
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    file
      .text()
      .then(text => {
        this.importMarkdown.emit(text);
        this.toast.success("Markdown imported into the editor.");
        input.value = "";
      })
      .catch(() => {
        this.toast.error("Unable to read Markdown file.");
        input.value = "";
      });
  }
}
