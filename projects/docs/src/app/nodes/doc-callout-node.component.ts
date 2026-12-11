import { Component, computed } from "@angular/core";
import { CommonModule } from "@angular/common";
import { mergeAttributes } from "@tiptap/core";
import { AteAngularNode, AteAngularNodeView } from "angular-tiptap-editor";

type CalloutKind = "tip" | "info" | "warning";
const CALLOUT_CYCLE: CalloutKind[] = ["tip", "info", "warning"];

@Component({
  selector: "app-doc-callout-node",
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="doc-callout" [attr.data-callout-type]="calloutType()">
      <button
        type="button"
        class="callout-icon"
        contenteditable="false"
        [class.is-editable]="isEditable()"
        [title]="isEditable() ? 'Click icon to switch callout type (Ctrl+Z undoable)' : 'Callout'"
        aria-label="Cycle callout type"
        (mousedown)="$event.stopPropagation()"
        (click)="cycleType($event)">
        @switch (calloutType()) {
          @case ("tip") {
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true">
              <path
                d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
              <path d="M9 18h6" />
              <path d="M10 22h4" />
            </svg>
          }
          @case ("warning") {
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
              <path d="M12 9v4" />
              <path d="M12 17h.01" />
            </svg>
          }
          @default {
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 16v-4" />
              <path d="M12 8h.01" />
            </svg>
          }
        }
      </button>
      <div class="doc-callout-body"></div>
    </div>
  `,
  styles: [
    `
      /* A note in the margin of the page: a rule and a tint, the text keeps the ink colour */
      .doc-callout {
        --callout-accent: var(--doc-info-text);
        display: flex;
        align-items: flex-start;
        gap: 12px;
        /* Same width as code blocks, so the boxes of a page share one right edge */
        max-width: min(100%, 860px);
        margin: 1.75rem 0;
        padding: 0.95rem 1.2rem 0.95rem 1rem;
        border-radius: 0 10px 10px 0;
        border-left: 3px solid var(--doc-info-border);
        background: var(--doc-info-bg);
        color: var(--doc-text);
        font-size: 0.97rem;
        line-height: 1.6;
        transition:
          background-color 160ms var(--ease-out),
          border-color 160ms var(--ease-out);
      }

      .doc-callout[data-callout-type="tip"] {
        --callout-accent: var(--doc-tip-text);
        border-left-color: var(--doc-tip-border);
        background: var(--doc-tip-bg);
      }

      .doc-callout[data-callout-type="warning"] {
        --callout-accent: var(--doc-warn-text);
        border-left-color: var(--doc-warn-border);
        background: var(--doc-warn-bg);
      }

      .callout-icon {
        flex-shrink: 0;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 26px;
        height: 26px;
        margin: -2px 0 -2px -4px;
        padding: 0;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--callout-accent);
        cursor: default;
        transition:
          background-color 140ms var(--ease-out),
          transform 120ms var(--ease-out);
      }

      .callout-icon.is-editable {
        cursor: pointer;
      }

      @media (hover: hover) and (pointer: fine) {
        .callout-icon.is-editable:hover {
          background: color-mix(in srgb, currentColor 12%, transparent);
        }
      }

      .callout-icon.is-editable:active {
        transform: scale(0.92);
      }

      .doc-callout-body {
        flex: 1;
        min-width: 0;
        max-width: var(--doc-measure);
      }
    `,
  ],
})
export class DocCalloutNodeComponent extends AteAngularNodeView {
  readonly calloutType = computed<CalloutKind>(() => {
    const raw = this.attributes()["type"] as string;
    return raw === "tip" || raw === "warning" ? raw : "info";
  });

  readonly isEditable = computed(() => this.editor().isEditable);

  cycleType(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (!this.editor().isEditable) {
      return;
    }
    const idx = CALLOUT_CYCLE.indexOf(this.calloutType());
    const next = CALLOUT_CYCLE[(idx + 1) % CALLOUT_CYCLE.length];
    this.updateAttributes({ type: next });
  }
}

export const DOC_CALLOUT_NODE: AteAngularNode = {
  component: DocCalloutNodeComponent,
  name: "docCallout",
  editableContent: true,
  contentSelector: ".doc-callout-body",
  contentMode: "inline",
  attributes: {
    type: {
      default: "info",
      parseHTML: (el: HTMLElement) => el.getAttribute("data-type") || "info",
      renderHTML: (attrs: Record<string, unknown>) => ({
        "data-type": (attrs["type"] as string) || "info",
      }),
    },
  },
  renderHTML: ({ HTMLAttributes }) => [
    "div",
    mergeAttributes(HTMLAttributes, { "data-component": "docCallout" }),
    0,
  ],
};
