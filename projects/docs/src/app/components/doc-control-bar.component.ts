import { Component, input, model, output, signal } from "@angular/core";
import { CommonModule } from "@angular/common";

export type DocEditorMode = "notion" | "classic";
export type DocLocale = "en" | "fr" | "de" | "es";
export type DocOutputView = "none" | "markdown" | "json";

@Component({
  selector: "app-doc-control-bar",
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="doc-control-wrap">
      <div class="doc-control-bar">
        <div class="bar-left">
          <span class="live-dot" aria-hidden="true"></span>
          <span class="bar-hint">{{ hint() }}</span>
        </div>

        <div class="bar-right">
          @if (wordCount() !== null) {
            <span class="bar-words">{{ wordCount() }} words</span>
          }

          <div class="clip-tabs" role="tablist" aria-label="Editor mode">
            <button
              type="button"
              role="tab"
              class="clip-tab"
              [attr.aria-selected]="mode() === 'notion'"
              (click)="mode.set('notion')">
              Notion
            </button>
            <button
              type="button"
              role="tab"
              class="clip-tab"
              [attr.aria-selected]="mode() === 'classic'"
              (click)="mode.set('classic')">
              Classic
            </button>

            <div
              class="clip-tabs-overlay"
              aria-hidden="true"
              [style.clip-path]="
                mode() === 'notion'
                  ? 'inset(0 50% 0 0 round 6px)'
                  : 'inset(0 0 0 50% round 6px)'
              ">
              <span class="clip-tab overlay-item">Notion</span>
              <span class="clip-tab overlay-item">Classic</span>
            </div>
          </div>

          <div class="locale-group" role="group" aria-label="Editor language">
            @for (loc of locales; track loc) {
              <button
                type="button"
                class="locale-btn"
                [class.active]="locale() === loc"
                (click)="locale.set(loc)">
                {{ loc.toUpperCase() }}
              </button>
            }
          </div>

          <button
            type="button"
            class="bar-btn"
            [class.active]="outputView() === 'markdown'"
            [attr.aria-expanded]="outputView() === 'markdown'"
            (click)="toggleOutput('markdown')">
            Markdown
          </button>

          <button
            type="button"
            class="bar-btn"
            [class.active]="outputView() === 'json'"
            [attr.aria-expanded]="outputView() === 'json'"
            (click)="toggleOutput('json')">
            JSON
          </button>

          @if (isDirty()) {
            <button type="button" class="bar-btn reset-btn" (click)="resetDoc.emit()">Reset</button>
          }
        </div>
      </div>

      @if (outputView() !== "none") {
        <div class="output-drawer">
          <div class="output-head">
            <span>
              {{
                outputView() === "markdown"
                  ? "Live Markdown (lossless @tiptap/markdown)"
                  : "Live ProseMirror JSON AST"
              }}
            </span>
            <div class="output-head-right">
              <span class="output-live">Synced</span>
              <button type="button" class="output-copy-btn" (click)="copyOutput()">
                {{ copied() ? "Copied" : "Copy" }}
              </button>
            </div>
          </div>
          <pre class="output-pre"><code>{{ outputContent() }}</code></pre>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .doc-control-wrap {
        position: relative;
        z-index: 2;
        max-width: var(--doc-max-width);
        margin: 0 auto;
        padding: 1rem 1.5rem 0;
      }

      .doc-control-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem 1rem;
        flex-wrap: wrap;
      }

      .bar-left {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 12px;
        color: var(--doc-text-muted);
        min-width: 0;
      }

      .live-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #16a34a;
        flex-shrink: 0;
      }

      .bar-hint {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .bar-right {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }

      .bar-words {
        font-family: var(--doc-font-mono);
        font-size: 11.5px;
        color: var(--doc-text-muted);
        font-variant-numeric: tabular-nums;
      }

      /* Clip-Path Segmented Tabs */
      .clip-tabs {
        position: relative;
        display: inline-grid;
        grid-template-columns: 1fr 1fr;
        padding: 3px;
        border-radius: 8px;
        background: var(--doc-surface-subtle);
        box-shadow: inset 0 0 0 1px var(--doc-border);
      }

      .clip-tab {
        height: 24px;
        padding: 0 12px;
        border: none;
        background: transparent;
        color: var(--doc-text-secondary);
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        user-select: none;
      }

      .clip-tabs-overlay {
        position: absolute;
        inset: 3px;
        display: grid;
        grid-template-columns: 1fr 1fr;
        background: var(--doc-surface);
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
        pointer-events: none;
        transition: clip-path 220ms var(--ease-out);
      }

      .overlay-item {
        color: var(--doc-text);
        font-weight: 600;
      }

      .locale-group {
        display: inline-flex;
        padding: 2px;
        border-radius: 7px;
        background: var(--doc-surface-subtle);
        box-shadow: inset 0 0 0 1px var(--doc-border);
        gap: 2px;
      }

      .locale-btn {
        height: 24px;
        padding: 0 7px;
        border: none;
        border-radius: 5px;
        background: transparent;
        color: var(--doc-text-muted);
        font-family: var(--doc-font-mono);
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        transition:
          background-color 140ms var(--ease-out),
          color 140ms var(--ease-out);
      }

      .locale-btn:hover {
        color: var(--doc-text);
      }

      .locale-btn.active {
        background: var(--doc-surface);
        color: var(--doc-text);
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
      }

      .bar-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        height: 30px;
        padding: 0 10px;
        border-radius: 7px;
        border: none;
        background: var(--doc-surface);
        box-shadow: 0 0 0 1px var(--doc-border);
        color: var(--doc-text-secondary);
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        transition:
          color 140ms var(--ease-out),
          box-shadow 140ms var(--ease-out),
          transform 140ms var(--ease-out);
      }

      @media (hover: hover) and (pointer: fine) {
        .bar-btn:hover {
          color: var(--doc-text);
          box-shadow: 0 0 0 1px var(--doc-border-strong);
        }
      }

      .bar-btn.active {
        color: var(--doc-primary);
        box-shadow: 0 0 0 1px var(--doc-primary);
      }

      .bar-btn:active,
      .output-copy-btn:active {
        transform: scale(0.97);
      }

      .output-drawer {
        margin-top: 0.9rem;
        border-radius: 10px;
        background: var(--doc-code-bg);
        box-shadow: 0 0 0 1px var(--doc-code-border);
        overflow: hidden;
      }

      .output-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 8px 14px;
        border-bottom: 1px solid var(--doc-code-border);
        font-family: var(--doc-font-mono);
        font-size: 11.5px;
        color: var(--doc-text-secondary);
      }

      .output-head-right {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .output-live {
        color: #16a34a;
      }

      .output-copy-btn {
        padding: 3px 9px;
        border-radius: 6px;
        border: 1px solid #334155;
        background: transparent;
        color: #e2e8f0;
        font-family: var(--doc-font-sans);
        font-size: 11.5px;
        font-weight: 500;
        cursor: pointer;
        transition: transform 140ms var(--ease-out);
      }

      .output-pre {
        margin: 0;
        padding: 0.9rem 1.1rem;
        max-height: 240px;
        overflow: auto;
        font-family: var(--doc-font-mono);
        font-size: 11.5px;
        line-height: 1.55;
        color: var(--doc-code-text);
      }

      @media (max-width: 768px) {
        .doc-control-wrap {
          padding: 0.85rem 1rem 0;
        }
        .bar-left {
          display: none;
        }
      }
    `,
  ],
})
export class DocControlBarComponent {
  readonly locales: DocLocale[] = ["en", "fr", "de", "es"];

  readonly hint = input<string>("Live /ATE document · Type / to insert blocks");
  readonly wordCount = input<number | null>(null);
  readonly isDirty = input<boolean>(false);
  readonly outputContent = input<string>("");

  readonly mode = model<DocEditorMode>("notion");
  readonly locale = model<DocLocale>("en");
  readonly outputView = model<DocOutputView>("none");

  readonly resetDoc = output<void>();

  readonly copied = signal(false);

  toggleOutput(view: "markdown" | "json") {
    this.outputView.update(current => (current === view ? "none" : view));
  }

  copyOutput() {
    if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
      return;
    }
    navigator.clipboard.writeText(this.outputContent()).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    });
  }
}
