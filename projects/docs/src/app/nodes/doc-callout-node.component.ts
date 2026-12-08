import { Component, computed } from "@angular/core";
import { CommonModule } from "@angular/common";
import { AteAngularNodeView, AteAngularNode } from "angular-tiptap-editor";

@Component({
  selector: "app-doc-callout-node",
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="doc-callout" [attr.data-callout-type]="calloutType()">
      <span class="callout-icon" contenteditable="false" aria-hidden="true">
        @switch (calloutType()) {
          @case ("tip") {
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
              <path d="M9 18h6" />
              <path d="M10 22h4" />
            </svg>
          }
          @case ("warning") {
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
              <path d="M12 9v4" />
              <path d="M12 17h.01" />
            </svg>
          }
          @default {
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 16v-4" />
              <path d="M12 8h.01" />
            </svg>
          }
        }
      </span>
      <div class="doc-callout-body"></div>
    </div>
  `,
  styles: [
    `
      .doc-callout {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        margin: 1.15rem 0;
        padding: 0.85rem 1rem;
        border-radius: 10px;
        border: 1px solid var(--doc-info-border);
        background: var(--doc-info-bg);
        color: var(--doc-info-text);
        font-size: 0.92rem;
        line-height: 1.55;
      }

      .doc-callout[data-callout-type="tip"] {
        border-color: var(--doc-tip-border);
        background: var(--doc-tip-bg);
        color: var(--doc-tip-text);
      }

      .doc-callout[data-callout-type="warning"] {
        border-color: var(--doc-warn-border);
        background: var(--doc-warn-bg);
        color: var(--doc-warn-text);
      }

      .callout-icon {
        flex-shrink: 0;
        margin-top: 2px;
        display: inline-flex;
      }

      .doc-callout-body {
        flex: 1;
        min-width: 0;
      }
    `,
  ],
})
export class DocCalloutNodeComponent extends AteAngularNodeView {
  readonly calloutType = computed(() => (this.attributes()["type"] as string) || "info");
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
};
