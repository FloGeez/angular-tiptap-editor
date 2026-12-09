import { Component, computed } from "@angular/core";
import { CommonModule } from "@angular/common";
import { mergeAttributes } from "@tiptap/core";
import { AteAngularNode, AteAngularNodeView } from "angular-tiptap-editor";

type StatusKind = "shipped" | "review" | "draft";

const STATUS_CYCLE: StatusKind[] = ["shipped", "review", "draft"];

const STATUS_LABELS: Record<StatusKind, string> = {
  shipped: "Shipped",
  review: "In review",
  draft: "Draft",
};

@Component({
  selector: "app-home-metric-node",
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="metric-node" [attr.data-status]="status()">
      <div class="metric-head" contenteditable="false">
        <div class="metric-controls">
          <button
            type="button"
            class="status-pill"
            [attr.data-status]="status()"
            (mousedown)="$event.stopPropagation()"
            (click)="cycleStatus($event)"
            title="Click to cycle status (undoable with Ctrl+Z)">
            <span class="status-dot" aria-hidden="true"></span>
            <span>{{ statusLabel() }}</span>
          </button>

          <button
            type="button"
            class="vote-btn"
            (mousedown)="$event.stopPropagation()"
            (click)="incrementVotes($event)"
            title="Click to increment ProseMirror attribute">
            <svg
              viewBox="0 0 24 24"
              width="12"
              height="12"
              fill="none"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true">
              <path d="m18 15-6-6-6 6" />
            </svg>
            <span>{{ votes() }}</span>
          </button>
        </div>

        <span class="metric-tag">Angular Node</span>
      </div>

      <div class="metric-body"></div>
    </div>
  `,
  styles: [
    `
      .metric-node {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        height: 100%;
        margin: 0.75rem 0;
        padding: 1.15rem 1.25rem;
        border-radius: 12px;
        background: var(--doc-surface);
        box-shadow:
          0 0 0 1px var(--doc-border),
          0 2px 8px rgba(15, 23, 42, 0.03);
        font-size: 0.94rem;
        line-height: 1.55;
      }

      .metric-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        user-select: none;
      }

      .metric-controls {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }

      .status-pill,
      .vote-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        height: 26px;
        padding: 0 9px;
        border-radius: 6px;
        border: none;
        background: var(--doc-surface-subtle);
        box-shadow: 0 0 0 1px var(--doc-border);
        color: var(--doc-text);
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
        transition:
          box-shadow 140ms var(--ease-out),
          transform 120ms var(--ease-out);
      }

      @media (hover: hover) and (pointer: fine) {
        .status-pill:hover,
        .vote-btn:hover {
          box-shadow: 0 0 0 1px var(--doc-border-strong);
        }
      }

      .status-pill:active,
      .vote-btn:active {
        transform: scale(0.95);
      }

      .status-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #16a34a;
      }

      .status-pill[data-status="review"] .status-dot {
        background: #d97706;
      }

      .status-pill[data-status="draft"] .status-dot {
        background: #64748b;
      }

      .vote-btn {
        font-variant-numeric: tabular-nums;
        color: var(--doc-text-secondary);
      }

      .metric-body {
        flex: 1;
        min-width: 0;
        color: var(--doc-text);
      }

      .metric-tag {
        flex-shrink: 0;
        font-family: var(--doc-font-mono);
        font-size: 10.5px;
        font-weight: 500;
        color: var(--doc-text-muted);
      }
    `,
  ],
})
export class HomeMetricNodeComponent extends AteAngularNodeView {
  readonly status = computed<StatusKind>(() => {
    const raw = this.attributes()["status"] as string;
    return raw === "review" || raw === "draft" ? raw : "shipped";
  });

  readonly statusLabel = computed(() => STATUS_LABELS[this.status()]);

  readonly votes = computed(() => {
    const raw = Number(this.attributes()["votes"]);
    return Number.isFinite(raw) ? raw : 12;
  });

  cycleStatus(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (!this.editor().isEditable) {
      return;
    }
    const idx = STATUS_CYCLE.indexOf(this.status());
    const next = STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
    this.updateAttributes({ status: next });
  }

  incrementVotes(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (!this.editor().isEditable) {
      return;
    }
    this.updateAttributes({ votes: this.votes() + 1 });
  }
}

export const HOME_METRIC_NODE: AteAngularNode = {
  component: HomeMetricNodeComponent,
  name: "homeMetric",
  editableContent: true,
  contentSelector: ".metric-body",
  contentMode: "inline",
  attributes: {
    status: {
      default: "shipped",
      parseHTML: (el: HTMLElement) => el.getAttribute("data-status") || "shipped",
      renderHTML: (attrs: Record<string, unknown>) => ({
        "data-status": (attrs["status"] as string) || "shipped",
      }),
    },
    votes: {
      default: 12,
      parseHTML: (el: HTMLElement) => Number(el.getAttribute("data-votes")) || 12,
      renderHTML: (attrs: Record<string, unknown>) => ({
        "data-votes": String(attrs["votes"] ?? 12),
      }),
    },
  },
  renderHTML: ({ HTMLAttributes }) => [
    "div",
    mergeAttributes(HTMLAttributes, { "data-component": "homeMetric" }),
    0,
  ],
};
