import { Component, input, signal } from "@angular/core";
import { DocOutputView } from "./doc-control-bar.component";

/**
 * Wraps a living document and, when the dock asks for Markdown or JSON, replaces it in place
 * with its source. Same diagonal wipe as the demo app (clip-path, 0.75s); a plain fade when
 * the system asks for reduced motion.
 */
@Component({
  selector: "app-doc-source-swap",
  standalone: true,
  template: `
    <div class="swap" [class.flipped]="view() !== 'none'">
      <div class="page-pane" [attr.inert]="view() !== 'none' ? '' : null">
        <ng-content />
      </div>

      <section
        class="source-pane"
        [attr.inert]="view() === 'none' ? '' : null"
        [attr.aria-label]="view() === 'json' ? 'Page source as JSON' : 'Page source as Markdown'">
        <div class="source-head">
          <span class="source-title">
            {{ view() === "json" ? "JSON" : "Markdown" }}, updated as you type
          </span>
          <button type="button" class="doc-mkey" (click)="copy()">
            <span class="doc-mkey-face">{{ copied() ? "Copied" : "Copy" }}</span>
          </button>
        </div>
        <pre class="source-pre"><code>{{ source() }}</code></pre>
      </section>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .swap {
        position: relative;
        width: 100%;
      }

      .page-pane,
      .source-pane {
        width: 100%;
      }

      .source-pane {
        box-sizing: border-box;
        max-width: calc(var(--doc-max-width, 860px) + 3rem);
        margin: 0 auto;
        padding: 0 1.5rem;
        background: var(--doc-bg);
        transition: clip-path 0.75s cubic-bezier(0.4, 0, 0.2, 1);
      }

      /* Page shown: the page sets the height, the source waits folded on the right edge */
      .swap:not(.flipped) .page-pane {
        position: relative;
        z-index: 1;
      }

      .swap:not(.flipped) .source-pane {
        position: absolute;
        inset: 0;
        z-index: 2;
        overflow: hidden;
        pointer-events: none;
        clip-path: polygon(150% 0, 150% 0, 100% 100%, 100% 100%);
      }

      /* Source shown: the source sets the height and covers the page */
      .swap.flipped .page-pane {
        position: absolute;
        inset: 0;
        z-index: 1;
        overflow: hidden;
        pointer-events: none;
      }

      .swap.flipped .source-pane {
        position: relative;
        z-index: 2;
        min-height: 70vh;
        clip-path: polygon(0 0, 150% 0, 100% 100%, -50% 100%);
      }

      .source-head {
        position: sticky;
        top: var(--doc-header-offset, 64px);
        transition: top 240ms var(--ease-out);
        z-index: 1;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding: 1.25rem 0 0.85rem;
        background: var(--doc-bg);
        border-bottom: 1px solid var(--doc-border);
      }

      .source-title {
        font-family: var(--doc-font-sans);
        font-size: 15px;
        font-weight: 650;
        color: var(--doc-text);
      }

      .source-pre {
        margin: 1.25rem 0 0;
        padding: 1.1rem 1.25rem;
        border-radius: 12px;
        background: var(--doc-code-bg);
        box-shadow: inset 0 0 0 1px var(--doc-code-border);
        white-space: pre-wrap;
        overflow-wrap: anywhere;
        font-family: var(--doc-font-mono);
        font-size: 12.5px;
        line-height: 1.6;
        color: var(--doc-code-text);
      }

      @media (prefers-reduced-motion: reduce) {
        .source-head {
          transition: none;
        }
        .source-pane {
          transition: opacity 200ms linear;
        }
        .swap:not(.flipped) .source-pane {
          opacity: 0;
        }
      }
    `,
  ],
})
export class DocSourceSwapComponent {
  readonly view = input<DocOutputView>("none");
  readonly source = input<string>("");

  readonly copied = signal(false);

  copy() {
    if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
      return;
    }
    navigator.clipboard.writeText(this.source()).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    });
  }
}
