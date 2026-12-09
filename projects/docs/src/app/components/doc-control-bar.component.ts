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
    <div class="dock-root" role="region" aria-label="Live editor controls">
      @if (outputView() !== "none") {
        <div class="output-drawer">
          <div class="output-head">
            <span>
              {{
                outputView() === "markdown"
                  ? "Live Markdown (AST-synced)"
                  : "Live ProseMirror JSON AST"
              }}
            </span>
            <div class="output-head-right">
              <span class="output-live">Synced</span>
              <button type="button" class="output-copy-btn" (click)="copyOutput()">
                {{ copied() ? "Copied" : "Copy" }}
              </button>
              <button
                type="button"
                class="output-close-btn"
                aria-label="Close drawer"
                (click)="outputView.set('none')">
                ×
              </button>
            </div>
          </div>
          <pre class="output-pre"><code>{{ outputContent() }}</code></pre>
        </div>
      }

      @if (mobileMenuOpen()) {
        <div class="dock-mobile-tray">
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
      }

      <div class="dock-bar" [title]="hint()">
        <div class="dock-status">
          <span class="live-dot" aria-hidden="true"></span>
          <span class="dock-brand">/ATE</span>
          @if (wordCount() !== null) {
            <span class="bar-words">{{ wordCount() }}w</span>
          }
        </div>

        <span class="dock-sep" aria-hidden="true"></span>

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

        <div class="dock-desktop-controls">
          <span class="dock-sep" aria-hidden="true"></span>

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

          <span class="dock-sep" aria-hidden="true"></span>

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

        <button
          type="button"
          class="bar-btn dock-more-btn"
          [class.active]="mobileMenuOpen()"
          [attr.aria-expanded]="mobileMenuOpen()"
          (click)="mobileMenuOpen.set(!mobileMenuOpen())">
          Tools
        </button>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        height: 0;
      }

      .dock-root {
        position: fixed;
        inset: auto 0 18px 0;
        z-index: 55;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        padding: 0 12px;
        pointer-events: none;
      }

      .dock-bar {
        pointer-events: auto;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        max-width: 100%;
        padding: 6px 8px 6px 12px;
        border-radius: 14px;
        background: color-mix(in srgb, var(--doc-surface) 90%, transparent);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        box-shadow:
          0 0 0 1px var(--doc-border-strong),
          0 14px 36px -12px rgba(15, 23, 42, 0.24);
      }

      .dock-status {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        flex-shrink: 0;
      }

      .live-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #16a34a;
        flex-shrink: 0;
      }

      .dock-brand {
        font-family: var(--doc-font-mono);
        font-size: 11.5px;
        font-weight: 700;
        letter-spacing: -0.02em;
        color: var(--doc-text);
      }

      .bar-words {
        font-family: var(--doc-font-mono);
        font-size: 11px;
        color: var(--doc-text-muted);
        font-variant-numeric: tabular-nums;
      }

      .dock-sep {
        width: 1px;
        height: 18px;
        background: var(--doc-border);
        flex-shrink: 0;
      }

      .dock-desktop-controls {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }

      .dock-more-btn {
        display: none;
      }

      .dock-mobile-tray {
        pointer-events: auto;
        display: none;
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
        transition:
          color 140ms var(--ease-out),
          transform 140ms var(--ease-out);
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
          color 140ms var(--ease-out),
          transform 140ms var(--ease-out);
      }

      @media (hover: hover) and (pointer: fine) {
        .locale-btn:hover {
          color: var(--doc-text);
        }
      }

      .locale-btn.active {
        background: var(--doc-surface);
        color: var(--doc-text);
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
      }

      .locale-btn:active,
      .clip-tab:active {
        transform: scale(0.97);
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
      .output-copy-btn:active,
      .output-close-btn:active {
        transform: scale(0.97);
      }

      .output-drawer {
        pointer-events: auto;
        width: min(820px, 100%);
        border-radius: 12px;
        background: var(--doc-code-bg);
        box-shadow:
          0 0 0 1px var(--doc-code-border),
          0 20px 44px -14px rgba(15, 23, 42, 0.42);
        overflow: hidden;
        transform-origin: bottom center;
        opacity: 1;
        transform: translateY(0) scale(1);
        transition:
          opacity 180ms var(--ease-out),
          transform 180ms var(--ease-out);
      }

      @starting-style {
        .output-drawer {
          opacity: 0;
          transform: translateY(6px) scale(0.99);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .output-drawer {
          transition: opacity 160ms ease;
        }
        @starting-style {
          .output-drawer {
            opacity: 0;
            transform: none;
          }
        }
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
        gap: 8px;
      }

      .output-live {
        color: #16a34a;
      }

      .output-copy-btn,
      .output-close-btn {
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

      .output-close-btn {
        padding: 2px 8px;
        font-size: 14px;
        line-height: 1;
      }

      .output-pre {
        margin: 0;
        padding: 0.9rem 1.1rem;
        max-height: min(280px, 42vh);
        overflow: auto;
        white-space: pre-wrap;
        overflow-wrap: break-word;
        font-family: var(--doc-font-mono);
        font-size: 11.5px;
        line-height: 1.55;
        color: var(--doc-code-text);
      }

      .dock-bar .dock-more-btn {
        display: none;
      }

      @media (max-width: 720px) {
        .dock-root {
          bottom: 12px;
        }
        .dock-desktop-controls,
        .bar-words {
          display: none;
        }
        .dock-bar .dock-more-btn {
          display: inline-flex;
        }
        .dock-mobile-tray {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          flex-wrap: wrap;
          max-width: 100%;
          padding: 8px 10px;
          border-radius: 12px;
          background: color-mix(in srgb, var(--doc-surface) 94%, transparent);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          box-shadow:
            0 0 0 1px var(--doc-border-strong),
            0 12px 28px -10px rgba(15, 23, 42, 0.24);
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
  readonly mobileMenuOpen = signal(false);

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
