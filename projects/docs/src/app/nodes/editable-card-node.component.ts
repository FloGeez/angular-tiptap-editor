import { Component, computed } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterLink } from "@angular/router";
import { mergeAttributes } from "@tiptap/core";
import { AteAngularNode, AteAngularNodeView } from "angular-tiptap-editor";

type CardTone = "surface" | "dark" | "accent";
const TONE_CYCLE: CardTone[] = ["surface", "dark", "accent"];
const TONE_LABELS: Record<CardTone, string> = {
  surface: "Surface",
  dark: "Dark",
  accent: "Cobalt",
};

@Component({
  selector: "app-editable-card-node",
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="editable-card" [attr.data-tone]="tone()">
      <div class="card-head" contenteditable="false">
        <span class="card-kicker">{{ kicker() }}</span>

        <div class="card-head-actions">
          @if (isEditable()) {
            <button
              type="button"
              class="card-tone-btn"
              (mousedown)="$event.stopPropagation()"
              (click)="cycleTone($event)"
              title="Switch card tone (undoable with Ctrl+Z)">
              <span class="tone-swatch" aria-hidden="true"></span>
              <span>{{ toneLabel() }}</span>
            </button>
          }

          @if (route() && linkLabel()) {
            <a
              [routerLink]="route()"
              class="card-doc-link"
              (mousedown)="$event.stopPropagation()">
              <span>{{ linkLabel() }}</span>
              <span aria-hidden="true">→</span>
            </a>
          }
        </div>
      </div>

      <div class="card-body"></div>
    </div>
  `,
  styles: [
    `
      .editable-card {
        margin: 1.75rem 0;
        padding: 2rem 2.25rem;
        border-radius: 16px;
        background: var(--doc-surface);
        box-shadow:
          0 0 0 1px var(--doc-border),
          0 2px 10px rgba(15, 23, 42, 0.035);
        color: var(--doc-text);
        transition:
          background-color 180ms var(--ease-out),
          box-shadow 180ms var(--ease-out),
          color 180ms var(--ease-out);
      }

      @media (max-width: 640px) {
        .editable-card {
          padding: 1.4rem 1.25rem;
        }
      }

      .editable-card[data-tone="dark"] {
        background: #0b1120;
        color: #f8fafc;
        box-shadow:
          0 0 0 1px rgba(148, 163, 184, 0.2),
          0 16px 36px -16px rgba(15, 23, 42, 0.35);
      }

      .editable-card[data-tone="accent"] {
        background: color-mix(in srgb, var(--doc-primary) 7%, var(--doc-surface));
        box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--doc-primary) 28%, transparent);
      }

      .card-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        margin-bottom: 1.25rem;
        padding-bottom: 0.9rem;
        border-bottom: 1px solid var(--doc-border);
        user-select: none;
        flex-wrap: wrap;
      }

      .editable-card[data-tone="dark"] .card-head {
        border-bottom-color: rgba(148, 163, 184, 0.16);
      }

      .editable-card[data-tone="accent"] .card-head {
        border-bottom-color: color-mix(in srgb, var(--doc-primary) 20%, transparent);
      }

      .card-kicker {
        font-family: var(--doc-font-mono);
        font-size: 11.5px;
        font-weight: 500;
        color: var(--doc-primary);
      }

      .editable-card[data-tone="dark"] .card-kicker {
        color: #60a5fa;
      }

      .card-head-actions {
        display: inline-flex;
        align-items: center;
        gap: 10px;
      }

      .card-tone-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        height: 24px;
        padding: 0 8px;
        border-radius: 6px;
        border: none;
        background: var(--doc-surface-subtle);
        box-shadow: inset 0 0 0 1px var(--doc-border);
        color: var(--doc-text-secondary);
        font-size: 11px;
        font-weight: 500;
        cursor: pointer;
        transition:
          color 140ms var(--ease-out),
          transform 120ms var(--ease-out);
      }

      .editable-card[data-tone="dark"] .card-tone-btn {
        background: rgba(30, 41, 59, 0.9);
        box-shadow: inset 0 0 0 1px rgba(148, 163, 184, 0.22);
        color: #cbd5e1;
      }

      .card-tone-btn:active {
        transform: scale(0.95);
      }

      .tone-swatch {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: var(--doc-text-muted);
      }

      .editable-card[data-tone="dark"] .tone-swatch {
        background: #f8fafc;
      }

      .editable-card[data-tone="accent"] .tone-swatch {
        background: var(--doc-primary);
      }

      .card-doc-link {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 12.5px;
        font-weight: 500;
        color: var(--doc-primary);
        text-decoration: none;
      }

      .editable-card[data-tone="dark"] .card-doc-link {
        color: #93c5fd;
      }

      @media (hover: hover) and (pointer: fine) {
        .card-tone-btn:hover {
          color: var(--doc-text);
        }
        .editable-card[data-tone="dark"] .card-tone-btn:hover {
          color: #f8fafc;
        }
        .card-doc-link:hover {
          text-decoration: underline;
          text-underline-offset: 3px;
        }
      }

      .card-body {
        min-width: 0;
      }

      .editable-card[data-tone="dark"] .card-body {
        --ate-text-color: #e2e8f0;
        --ate-text-secondary: #94a3b8;
        --ate-task-checked-text-color: #64748b;
        --ate-border: rgba(148, 163, 184, 0.2);
      }

      :host ::ng-deep .card-body > :first-child {
        margin-top: 0;
      }

      :host ::ng-deep .card-body > :last-child {
        margin-bottom: 0;
      }

      .editable-card[data-tone="dark"] ::ng-deep .card-body h3,
      .editable-card[data-tone="dark"] ::ng-deep .card-body strong {
        color: #f8fafc;
      }

      .editable-card[data-tone="dark"] ::ng-deep .card-body p,
      .editable-card[data-tone="dark"] ::ng-deep .card-body li {
        color: #cbd5e1;
      }

      .editable-card[data-tone="dark"] ::ng-deep .card-body code {
        border: none !important;
        background: rgba(30, 41, 59, 0.95) !important;
        color: #93c5fd !important;
      }
    `,
  ],
})
export class EditableCardNodeComponent extends AteAngularNodeView {
  readonly kicker = computed(() => (this.attributes()["kicker"] as string) || "Angular Node");

  readonly tone = computed<CardTone>(() => {
    const raw = this.attributes()["tone"] as string;
    return raw === "dark" || raw === "accent" ? raw : "surface";
  });

  readonly toneLabel = computed(() => TONE_LABELS[this.tone()]);
  readonly route = computed(() => (this.attributes()["route"] as string) || "");
  readonly linkLabel = computed(() => (this.attributes()["linkLabel"] as string) || "");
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

export const EDITABLE_CARD_NODE: AteAngularNode = {
  component: EditableCardNodeComponent,
  name: "editableCard",
  group: "block",
  editableContent: true,
  contentSelector: ".card-body",
  contentMode: "block",
  attributes: {
    kicker: {
      default: "Angular Node",
      parseHTML: (el: HTMLElement) => el.getAttribute("data-kicker") || "Angular Node",
      renderHTML: (attrs: Record<string, unknown>) => ({
        "data-kicker": (attrs["kicker"] as string) || "Angular Node",
      }),
    },
    tone: {
      default: "surface",
      parseHTML: (el: HTMLElement) => el.getAttribute("data-tone") || "surface",
      renderHTML: (attrs: Record<string, unknown>) => ({
        "data-tone": (attrs["tone"] as string) || "surface",
      }),
    },
    route: {
      default: "",
      parseHTML: (el: HTMLElement) => el.getAttribute("data-route") || "",
      renderHTML: (attrs: Record<string, unknown>) => {
        const route = attrs["route"] as string;
        return route ? { "data-route": route } : {};
      },
    },
    linkLabel: {
      default: "",
      parseHTML: (el: HTMLElement) => el.getAttribute("data-link-label") || "",
      renderHTML: (attrs: Record<string, unknown>) => {
        const label = attrs["linkLabel"] as string;
        return label ? { "data-link-label": label } : {};
      },
    },
  },
  parseHTML: () => [{ tag: 'div[data-component="editableCard"]' }, { tag: "editable-card" }],
  renderHTML: ({ HTMLAttributes }) => [
    "div",
    mergeAttributes(HTMLAttributes, { "data-component": "editableCard" }),
    0,
  ],
};
