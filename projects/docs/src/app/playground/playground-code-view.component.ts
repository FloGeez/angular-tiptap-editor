import { Component, computed, inject, input, output, signal } from "@angular/core";
import { CommonModule } from "@angular/common";
import { DomSanitizer } from "@angular/platform-browser";
import { highlightCodeToHtml } from "../utils/docs-syntax-highlight.utils";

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
            <button type="button" class="code-btn" (click)="mdFileInput.click()">
              Import .md
            </button>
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
        color: #94a3b8;
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        transition:
          background-color 140ms var(--ease-out),
          color 140ms var(--ease-out);
      }

      .code-tab.active {
        background: rgba(59, 130, 246, 0.16);
        color: #f8fafc;
      }

      .code-actions {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .char-meta {
        font-family: var(--doc-font-mono);
        font-size: 11px;
        color: #64748b;
        font-variant-numeric: tabular-nums;
      }

      .code-btn {
        height: 28px;
        padding: 0 10px;
        border-radius: 6px;
        border: 1px solid #334155;
        background: transparent;
        color: #e2e8f0;
        font-size: 11.5px;
        font-weight: 500;
        cursor: pointer;
        transition:
          border-color 140ms var(--ease-out),
          transform 120ms var(--ease-out);
      }

      .code-btn.primary {
        background: #2563eb;
        border-color: #2563eb;
        color: #ffffff;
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
      return;
    }
    navigator.clipboard.writeText(this.currentRaw()).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    });
  }

  downloadCurrent() {
    if (typeof document === "undefined") {
      return;
    }
    const blob = new Blob([this.currentRaw()], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ate-playground${this.currentExt()}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    file.text().then(text => {
      this.importMarkdown.emit(text);
      input.value = "";
    });
  }
}
