import { Component, signal } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterLink } from "@angular/router";
import { mergeAttributes } from "@tiptap/core";
import { AteAngularNode, AteAngularNodeView } from "angular-tiptap-editor";

@Component({
  selector: "app-paste-lab-node",
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="paste-lab">
      <div class="paste-bar" contenteditable="false">
        <div class="paste-bar-left">
          <span class="paste-kicker">Office Paste Lab</span>
          <code class="paste-snippet">&lt;p class="MsoNormal" style="mso-margin-top-alt:auto"&gt;Q2 Revenue…&lt;/p&gt;</code>
        </div>

        <div class="paste-bar-right">
          <button
            type="button"
            class="copy-word-btn"
            [class.copied]="copied()"
            (mousedown)="$event.stopPropagation()"
            (click)="copyWordHtml($event)">
            {{ copied() ? "Copied — click below & Ctrl+V" : "Copy Word/Docs HTML" }}
          </button>
          <a routerLink="/docs/paste" class="paste-docs-link" (mousedown)="$event.stopPropagation()">
            Paste docs →
          </a>
        </div>
      </div>

      <div class="paste-zone"></div>
    </div>
  `,
  styles: [
    `
      .paste-lab {
        margin: 1rem 0 1.5rem;
        border-radius: 12px;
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
        padding: 0.7rem 1rem;
        background: #0b1120;
        color: #e2e8f0;
        border-bottom: 1px solid rgba(148, 163, 184, 0.18);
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
        font-family: var(--doc-font-mono);
        font-size: 11px;
        font-weight: 600;
        color: #60a5fa;
        flex-shrink: 0;
      }

      .paste-snippet {
        font-family: var(--doc-font-mono);
        font-size: 11px;
        color: #cbd5e1 !important;
        background: rgba(30, 41, 59, 0.85) !important;
        border: 1px solid rgba(148, 163, 184, 0.24) !important;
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
        background: #2563eb;
        color: #ffffff;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition:
          background-color 140ms var(--ease-out),
          transform 120ms var(--ease-out);
      }

      .copy-word-btn:hover {
        background: #1d4ed8;
      }

      .copy-word-btn.copied {
        background: #16a34a;
      }

      .copy-word-btn:active {
        transform: scale(0.96);
      }

      .paste-docs-link {
        font-size: 12px;
        font-weight: 500;
        color: #93c5fd;
        text-decoration: none;
      }

      .paste-docs-link:hover {
        text-decoration: underline;
        text-underline-offset: 3px;
      }

      .paste-zone {
        padding: 1rem 1.15rem;
        min-height: 74px;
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
  readonly copied = signal(false);

  async copyWordHtml(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }

    const html =
      `<p class="MsoNormal" style="mso-margin-top-alt:auto;color:#1d4ed8;background-color:#fef08a;font-size:17px;">` +
      `<strong>Q2 Revenue Summary:</strong> Enterprise accounts grew ` +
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
