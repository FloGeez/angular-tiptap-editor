import { Component, computed } from "@angular/core";
import { CommonModule } from "@angular/common";
import { mergeAttributes } from "@tiptap/core";
import { AteAngularNode, AteAngularNodeView } from "angular-tiptap-editor";

type PillTone = "blue" | "green" | "slate" | "amber";
const TONE_CYCLE: PillTone[] = ["blue", "green", "slate", "amber"];

@Component({
  selector: "app-inline-pill-node",
  standalone: true,
  imports: [CommonModule],
  template: `
    <button
      type="button"
      class="inline-pill"
      contenteditable="false"
      [attr.data-tone]="tone()"
      [class.is-editable]="isEditable()"
      [title]="isEditable() ? 'Inline Angular Node — click to cycle color (Ctrl+Z)' : label()"
      (mousedown)="$event.stopPropagation()"
      (click)="cycleTone($event)">
      <span class="pill-dot" aria-hidden="true"></span>
      <span>{{ label() }}</span>
    </button>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        vertical-align: middle;
        margin: 0 2px;
      }

      .inline-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 26px;
        padding: 0 11px;
        border-radius: 999px;
        border: none;
        background: color-mix(in srgb, var(--doc-primary) 10%, var(--doc-surface));
        box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--doc-primary) 26%, transparent);
        color: var(--doc-primary);
        font-family: var(--doc-font-mono);
        font-size: 11.5px;
        font-weight: 500;
        line-height: 1;
        user-select: none;
        cursor: default;
        transition:
          background-color 140ms var(--ease-out),
          box-shadow 140ms var(--ease-out),
          transform 120ms var(--ease-out);
      }

      .inline-pill.is-editable {
        cursor: pointer;
      }

      @media (hover: hover) and (pointer: fine) {
        .inline-pill.is-editable:hover {
          transform: translateY(-1px);
        }
      }

      .inline-pill.is-editable:active {
        transform: scale(0.96);
      }

      .pill-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: currentColor;
        flex-shrink: 0;
      }

      .inline-pill[data-tone="green"] {
        background: color-mix(in srgb, #16a34a 11%, var(--doc-surface));
        box-shadow: inset 0 0 0 1px color-mix(in srgb, #16a34a 28%, transparent);
        color: #15803d;
      }

      :host-context(.dark) .inline-pill[data-tone="green"] {
        color: #4ade80;
      }

      .inline-pill[data-tone="slate"] {
        background: var(--doc-surface-subtle);
        box-shadow: inset 0 0 0 1px var(--doc-border-strong);
        color: var(--doc-text-secondary);
      }

      .inline-pill[data-tone="amber"] {
        background: color-mix(in srgb, #d97706 11%, var(--doc-surface));
        box-shadow: inset 0 0 0 1px color-mix(in srgb, #d97706 30%, transparent);
        color: #b45309;
      }

      :host-context(.dark) .inline-pill[data-tone="amber"] {
        color: #fbbf24;
      }
    `,
  ],
})
export class InlinePillNodeComponent extends AteAngularNodeView {
  readonly label = computed(() => (this.attributes()["label"] as string) || "MIT");

  readonly tone = computed<PillTone>(() => {
    const raw = this.attributes()["tone"] as string;
    return raw === "green" || raw === "slate" || raw === "amber" ? raw : "blue";
  });

  readonly isEditable = computed(() => this.editor().isEditable);

  cycleTone(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (!this.editor().isEditable) {
      return;
    }
    const idx = TONE_CYCLE.indexOf(this.tone());
    const next = TONE_CYCLE[(idx + 1) % TONE_CYCLE.length];
    this.updateAttributes({ tone: next });
  }
}

export const INLINE_PILL_NODE: AteAngularNode = {
  component: InlinePillNodeComponent,
  name: "inlinePill",
  group: "inline",
  draggable: false,
  attributes: {
    label: {
      default: "MIT",
      parseHTML: (el: HTMLElement) => el.getAttribute("data-label") || "MIT",
      renderHTML: (attrs: Record<string, unknown>) => ({
        "data-label": (attrs["label"] as string) || "MIT",
      }),
    },
    tone: {
      default: "blue",
      parseHTML: (el: HTMLElement) => el.getAttribute("data-tone") || "blue",
      renderHTML: (attrs: Record<string, unknown>) => ({
        "data-tone": (attrs["tone"] as string) || "blue",
      }),
    },
  },
  parseHTML: () => [{ tag: 'span[data-component="inlinePill"]' }, { tag: "inline-pill" }],
  renderHTML: ({ HTMLAttributes }) => [
    "span",
    mergeAttributes(HTMLAttributes, { "data-component": "inlinePill" }),
  ],
};
