import { Component, computed, inject, signal } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterLink } from "@angular/router";
import { mergeAttributes } from "@tiptap/core";
import { AteAngularNode, AteAngularNodeView } from "angular-tiptap-editor";
import { DocsLocaleService } from "../pages/home-content";

@Component({
  selector: "app-paste-lab-node",
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="paste-lab">
      <div class="paste-bar" contenteditable="false">
        <div class="paste-bar-left">
          <span class="paste-kicker">{{ copy().kicker }}</span>
          <code class="paste-snippet"
            >&lt;p class="MsoNormal" style="mso-margin-top-alt:auto"&gt;Q2 Revenue…&lt;/p&gt;</code
          >
        </div>

        <div class="paste-bar-right">
          <button
            type="button"
            class="copy-word-btn"
            [class.copied]="copied()"
            (mousedown)="$event.stopPropagation()"
            (click)="copyWordHtml($event)">
            {{ copied() ? copy().copied : copy().copy }}
          </button>
          <a
            routerLink="/docs/paste"
            class="paste-docs-link"
            (mousedown)="$event.stopPropagation()">
            {{ copy().guide }}
          </a>
        </div>
      </div>

      <div class="paste-zone"></div>
    </div>
  `,
  styles: [
    `
      .paste-lab {
        margin: 2rem 0;
        border-radius: 14px;
        background: var(--doc-surface);
        box-shadow:
          0 0 0 1px var(--doc-border),
          0 2px 8px rgba(15, 23, 42, 0.03);
        overflow: hidden;
      }

      .paste-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem 1rem;
        padding: 0.95rem 1.35rem;
        background: var(--doc-surface-subtle);
        color: var(--doc-text);
        border-bottom: 1px solid var(--doc-border);
        flex-wrap: wrap;
        user-select: none;
      }

      .paste-bar-left {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
        flex: 1 1 320px;
      }

      .paste-kicker {
        font-family: var(--doc-font-sans);
        font-size: 13px;
        font-weight: 650;
        color: var(--doc-text);
        flex-shrink: 0;
      }

      .paste-snippet {
        font-family: var(--doc-font-mono);
        font-size: 11px;
        color: var(--doc-text-secondary) !important;
        background: var(--doc-surface) !important;
        border: 1px solid var(--doc-border) !important;
        padding: 2px 7px !important;
        border-radius: 5px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .paste-bar-right {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-shrink: 0;
      }

      .copy-word-btn {
        height: 28px;
        padding: 0 11px;
        border-radius: 6px;
        border: none;
        background: var(--doc-primary);
        color: #ffffff;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition:
          background-color 140ms var(--ease-out),
          transform 120ms var(--ease-out);
      }

      @media (hover: hover) and (pointer: fine) {
        .copy-word-btn:hover {
          background: var(--doc-primary-hover);
        }
        .paste-docs-link:hover {
          text-decoration: underline;
          text-underline-offset: 3px;
        }
      }

      .copy-word-btn.copied {
        background: #1d6b3a;
      }

      .copy-word-btn:active {
        transform: scale(0.96);
      }

      .paste-docs-link {
        font-size: 12px;
        font-weight: 500;
        color: var(--doc-primary);
        text-decoration: none;
      }

      .paste-zone {
        padding: 1.5rem;
        min-height: 108px;
        color: var(--doc-text);
      }

      :host ::ng-deep .paste-zone > :first-child {
        margin-top: 0;
      }

      :host ::ng-deep .paste-zone > :last-child {
        margin-bottom: 0;
      }
    `,
  ],
})
export class PasteLabNodeComponent extends AteAngularNodeView {
  private readonly docsLocale = inject(DocsLocaleService);
  protected readonly copy = computed(() => this.docsLocale.homeCopy().pasteLab);
  readonly copied = signal(false);

  async copyWordHtml(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }

    const html =
      `<p class="MsoNormal" style="mso-margin-top-alt:auto;margin-bottom:14px;font-family:Georgia,serif;font-size:17px;color:#1d4ed8;">` +
      `<span style="background-color:#fef08a;color:#92400e;"><strong>Q2 Revenue Summary:</strong></span> Enterprise accounts grew ` +
      `<span style="color:#059669;">+34% YoY</span> across EMEA and NA.</p>`;
    const plain = "Q2 Revenue Summary: Enterprise accounts grew +34% YoY across EMEA and NA.";

    try {
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/html": new Blob([html], { type: "text/html" }),
            "text/plain": new Blob([plain], { type: "text/plain" }),
          }),
        ]);
      } else {
        await navigator.clipboard.writeText(plain);
      }
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 3200);
    } catch {
      // Clipboard API unavailable
    }
  }
}

export const PASTE_LAB_NODE: AteAngularNode = {
  component: PasteLabNodeComponent,
  name: "pasteLab",
  group: "block",
  editableContent: true,
  contentSelector: ".paste-zone",
  contentMode: "block",
  parseHTML: () => [{ tag: 'div[data-component="pasteLab"]' }, { tag: "paste-lab" }],
  renderHTML: ({ HTMLAttributes }) => [
    "div",
    mergeAttributes(HTMLAttributes, { "data-component": "pasteLab" }),
    0,
  ],
};
