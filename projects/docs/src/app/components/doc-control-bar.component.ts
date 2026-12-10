import { Component, input, model, output, signal } from "@angular/core";
import { CommonModule, NgTemplateOutlet } from "@angular/common";

export type DocEditorMode = "notion" | "classic";
export type DocLocale = "en" | "fr" | "de" | "es";
export type DocOutputView = "none" | "markdown" | "json";

@Component({
  selector: "app-doc-control-bar",
  standalone: true,
  imports: [CommonModule, NgTemplateOutlet],
  template: `
    <div class="dock-root" role="region" aria-label="Live editor controls">
      @if (outputView() !== "none") {
        <div class="output-drawer">
          <div class="output-head">
            <span>
              {{
                outputView() === "markdown"
                  ? "Markdown, updated as you type"
                  : "JSON, updated as you type"
              }}
            </span>
            <div class="output-head-right">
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
        <div class="deck dock-mobile-tray">
          <ng-container *ngTemplateOutlet="toolKeys" />
        </div>
      }

      <div class="deck dock-bar" [title]="hint()">
        <span class="dock-status">
          <span class="live-dot" aria-hidden="true"></span>
          @if (wordCount() !== null) {
            <span class="bar-words">{{ wordCount() }} words</span>
          } @else {
            <span class="bar-words">Live</span>
          }
        </span>

        <span class="dock-sep" aria-hidden="true"></span>

        <div class="doc-mkey-row" role="group" aria-label="Editor mode">
          <button
            type="button"
            class="doc-mkey"
            [class.is-on]="mode() === 'notion'"
            [attr.aria-pressed]="mode() === 'notion'"
            (click)="mode.set('notion')">
            <span class="doc-mkey-face">Notion</span>
          </button>
          <button
            type="button"
            class="doc-mkey"
            [class.is-on]="mode() === 'classic'"
            [attr.aria-pressed]="mode() === 'classic'"
            (click)="mode.set('classic')">
            <span class="doc-mkey-face">Classic</span>
          </button>
        </div>

        <div class="dock-desktop-controls">
          <span class="dock-sep" aria-hidden="true"></span>
          <ng-container *ngTemplateOutlet="toolKeys" />
        </div>

        <button
          type="button"
          class="doc-mkey dock-more-btn"
          [class.is-on]="mobileMenuOpen()"
          [attr.aria-expanded]="mobileMenuOpen()"
          (click)="mobileMenuOpen.set(!mobileMenuOpen())">
          <span class="doc-mkey-face">More</span>
        </button>
      </div>
    </div>

    <ng-template #toolKeys>
      <div class="doc-mkey-row" role="group" aria-label="Editor language">
        @for (loc of locales; track loc) {
          <button
            type="button"
            class="doc-mkey"
            [class.is-on]="locale() === loc"
            [attr.aria-pressed]="locale() === loc"
            (click)="locale.set(loc)">
            <span class="doc-mkey-face">{{ loc.toUpperCase() }}</span>
          </button>
        }
      </div>

      <span class="dock-sep" aria-hidden="true"></span>

      <div class="doc-mkey-row" role="group" aria-label="Show the document as">
        <button
          type="button"
          class="doc-mkey"
          [class.is-on]="outputView() === 'markdown'"
          [attr.aria-expanded]="outputView() === 'markdown'"
          (click)="toggleOutput('markdown')">
          <span class="doc-mkey-face">Markdown</span>
        </button>
        <button
          type="button"
          class="doc-mkey"
          [class.is-on]="outputView() === 'json'"
          [attr.aria-expanded]="outputView() === 'json'"
          (click)="toggleOutput('json')">
          <span class="doc-mkey-face">JSON</span>
        </button>
      </div>

      @if (isDirty()) {
        <span class="dock-sep" aria-hidden="true"></span>
        <button type="button" class="doc-mkey reset-key" (click)="resetDoc.emit()">
          <span class="doc-mkey-face">Reset</span>
        </button>
      }
    </ng-template>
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

      /* The dock is a small keyboard deck: dark in both themes, with toolbar keys */
      .deck .doc-mkey {
        --mk-base: #050b1f;
        --mk-top: #1d2b55;
        --mk-ink: #b9c5e0;
        --mk-ink-hover: #fff;
        --mk-top-hover: #26376b;
        --mk-on-base: #153ca9;
        --mk-on-top: #2563eb;
      }

      :host-context(.dark) .deck .doc-mkey {
        --mk-base: #020617;
        --mk-top: #1e293b;
        --mk-top-hover: #273449;
      }

      .deck {
        pointer-events: auto;
        display: inline-flex;
        align-items: center;
        gap: 10px;
        max-width: 100%;
        padding: 8px 9px 8px 14px;
        border-radius: 15px;
        background: #0e1a3a;
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, 0.06),
          0 18px 40px -14px rgba(14, 26, 58, 0.5);
      }

      :host-context(.dark) .deck {
        background: #0b1224;
        box-shadow:
          0 0 0 1px #1e293b,
          inset 0 1px 0 rgba(255, 255, 255, 0.04),
          0 18px 40px -14px rgba(0, 0, 0, 0.7);
      }

      .dock-status {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }

      .live-dot {
        width: 8px;
        height: 8px;
        border-radius: 2px;
        background: var(--doc-mark);
        flex-shrink: 0;
      }

      .bar-words {
        font-size: 12.5px;
        font-weight: 550;
        color: #9aa8c7;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }

      .dock-sep {
        width: 1px;
        height: 20px;
        background: rgba(255, 255, 255, 0.1);
        flex-shrink: 0;
      }

      .dock-desktop-controls {
        display: inline-flex;
        align-items: center;
        gap: 10px;
      }

      .reset-key .doc-mkey-face {
        color: var(--doc-mark);
      }

      .dock-mobile-tray {
        display: none;
      }

      .dock-bar .dock-more-btn {
        display: none;
      }

      .output-drawer {
        pointer-events: auto;
        width: min(820px, 100%);
        border-radius: 12px;
        background: var(--doc-code-bg);
        box-shadow:
          0 0 0 1px var(--doc-code-border),
          0 20px 44px -14px rgba(14, 26, 58, 0.28);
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
        background: var(--doc-code-bar);
        font-size: 12.5px;
        color: var(--doc-text-secondary);
      }

      .output-head-right {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .output-copy-btn,
      .output-close-btn {
        padding: 3px 9px;
        border-radius: 6px;
        border: 1px solid var(--doc-border-strong);
        background: var(--doc-surface);
        color: var(--doc-text-secondary);
        font-family: var(--doc-font-sans);
        font-size: 11.5px;
        font-weight: 500;
        cursor: pointer;
        transition: transform 140ms var(--ease-out);
      }

      .output-copy-btn:active,
      .output-close-btn:active {
        transform: scale(0.97);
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

      @media (max-width: 720px) {
        .dock-root {
          bottom: 12px;
        }
        .dock-desktop-controls {
          display: none;
        }
        .dock-bar .dock-more-btn {
          display: inline-flex;
        }
        .dock-mobile-tray .dock-sep {
          display: none;
        }
        .dock-mobile-tray {
          display: flex;
          justify-content: center;
          flex-wrap: wrap;
          padding: 9px 10px;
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
