import { Component, computed } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterLink } from "@angular/router";
import { mergeAttributes } from "@tiptap/core";
import { AteAngularNode, AteAngularNodeView } from "angular-tiptap-editor";

type LaneId = "paste" | "nodes" | "markdown" | "ssr";

interface LaneInfo {
  id: LaneId;
  label: string;
  detail: string;
  route: string;
}

const LANES: LaneInfo[] = [
  {
    id: "paste",
    label: "Office Paste",
    detail:
      "Detects Word, Excel, and Google Docs markup and prompts Keep | Merge | Clean up with single-step Ctrl+Z.",
    route: "/docs/paste",
  },
  {
    id: "nodes",
    label: "Angular Nodes",
    detail:
      "Mounts standalone Angular 18+ components with DI, Signals, and editable ProseMirror content slots.",
    route: "/docs/angular-nodes",
  },
  {
    id: "markdown",
    label: "Lossless Markdown",
    detail:
      "Serializes documents via @tiptap/markdown with targeted HTML fallback only where Markdown has no syntax.",
    route: "/docs/markdown",
  },
  {
    id: "ssr",
    label: "Zero-JS SSR Viewer",
    detail:
      "Renders identical typography, task lists, tables, and CSS tokens on the server with <ate-content-viewer>.",
    route: "/docs/forms",
  },
];

interface CapabilityItem {
  title: string;
  detail: string;
  route: string;
}

const CAPABILITIES: CapabilityItem[] = [
  {
    title: "Pro tables",
    detail: "Row & column drag handles, typed sort (date, number, text), multi-column filters",
    route: "/docs/tables",
  },
  {
    title: "Office & Markdown paste",
    detail: "Keep / Merge / Clean up prompt for Word, Excel & Google Docs + raw Markdown paste",
    route: "/docs/paste",
  },
  {
    title: "Angular Nodes",
    detail: "Standalone components with Signals, DI, undo/redo & editable ProseMirror slots",
    route: "/docs/angular-nodes",
  },
  {
    title: "Lossless Markdown",
    detail: "@tiptap/markdown round-trip with automatic HTML fallback for rich blocks",
    route: "/docs/markdown",
  },
  {
    title: "Slash commands & Turn Into",
    detail: "Notion-style / menu, block drag-to-reorder, contextual text & block bubble menus",
    route: "/docs/slash-commands",
  },
  {
    title: "Multi-image & uploads",
    detail: "Multi-select batch resize, drag-drop, presets & custom async upload handler",
    route: "/docs/images",
  },
  {
    title: "Reactive Forms & SSR viewer",
    detail: "ControlValueAccessor + zero-JS <ate-content-viewer> for Angular SSR & SSG",
    route: "/docs/forms",
  },
  {
    title: "Theming, TOC & i18n",
    detail: "Floating scroll-spy Table of Contents, dark mode, CSS tokens, 6 locales built-in",
    route: "/docs/theming-i18n",
  },
];

@Component({
  selector: "app-architecture-pipeline-node",
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="arch-wrap" contenteditable="false">
      <!-- Interactive Pipeline Diagram -->
      <div class="pipeline-card">
        <div class="pipeline-top">
          <div class="lane-tabs" role="tablist" aria-label="Pipeline stage">
            @for (lane of lanes; track lane.id) {
              <button
                type="button"
                role="tab"
                class="lane-tab"
                [class.active]="activeLane() === lane.id"
                [attr.aria-selected]="activeLane() === lane.id"
                (mousedown)="$event.stopPropagation()"
                (click)="selectLane(lane.id, $event)">
                {{ lane.label }}
              </button>
            }
          </div>

          <a
            [routerLink]="currentLane().route"
            class="lane-link"
            (mousedown)="$event.stopPropagation()">
            Read guide →
          </a>
        </div>

        <svg viewBox="0 0 680 124" class="pipeline-svg" fill="none" aria-hidden="true">
          <rect
            x="10"
            y="12"
            width="130"
            height="28"
            rx="7"
            class="pipe-box"
            [class.is-active]="activeLane() === 'paste'" />
          <text x="75" y="30" text-anchor="middle" class="pipe-text">Word / Excel</text>

          <rect
            x="10"
            y="48"
            width="130"
            height="28"
            rx="7"
            class="pipe-box"
            [class.is-active]="activeLane() === 'nodes'" />
          <text x="75" y="66" text-anchor="middle" class="pipe-text">Angular DI</text>

          <rect
            x="10"
            y="84"
            width="130"
            height="28"
            rx="7"
            class="pipe-box"
            [class.is-active]="activeLane() === 'markdown'" />
          <text x="75" y="102" text-anchor="middle" class="pipe-text">Markdown</text>

          <path d="M140 26 H204 C228 26 228 62 258 62" class="pipe-track" />
          <path d="M140 62 H258" class="pipe-track" />
          <path d="M140 98 H204 C228 98 228 62 258 62" class="pipe-track" />

          <path d="M140 26 H204 C228 26 228 62 258 62" class="pipe-pulse" />
          <path d="M140 62 H258" class="pipe-pulse delay-1" />
          <path d="M140 98 H204 C228 98 228 62 258 62" class="pipe-pulse delay-2" />

          <rect x="258" y="36" width="164" height="52" rx="10" class="pipe-hub" />
          <text x="340" y="59" text-anchor="middle" class="pipe-hub-title">/ATE Core</text>
          <text x="340" y="75" text-anchor="middle" class="pipe-hub-sub">Tiptap v3 + Signals</text>

          <path d="M422 62 C452 62 452 26 482 26 H540" class="pipe-track" />
          <path d="M422 62 H540" class="pipe-track" />
          <path d="M422 62 C452 62 452 98 482 98 H540" class="pipe-track" />

          <path d="M422 62 C452 62 452 26 482 26 H540" class="pipe-pulse delay-1" />
          <path d="M422 62 H540" class="pipe-pulse delay-2" />
          <path d="M422 62 C452 62 452 98 482 98 H540" class="pipe-pulse" />

          <rect
            x="540"
            y="12"
            width="130"
            height="28"
            rx="7"
            class="pipe-box"
            [class.is-active]="activeLane() === 'nodes'" />
          <text x="605" y="30" text-anchor="middle" class="pipe-text">ProseMirror AST</text>

          <rect
            x="540"
            y="48"
            width="130"
            height="28"
            rx="7"
            class="pipe-box"
            [class.is-active]="activeLane() === 'ssr'" />
          <text x="605" y="66" text-anchor="middle" class="pipe-text">SSR Viewer</text>

          <rect
            x="540"
            y="84"
            width="130"
            height="28"
            rx="7"
            class="pipe-box"
            [class.is-active]="activeLane() === 'markdown'" />
          <text x="605" y="102" text-anchor="middle" class="pipe-text">Lossless MD</text>
        </svg>

        <p class="lane-detail">{{ currentLane().detail }}</p>
      </div>

      <!-- Clean 2-Column Module Index -->
      <div class="index-list">
        @for (item of capabilities; track item.title) {
          <a
            [routerLink]="item.route"
            class="index-row"
            (mousedown)="$event.stopPropagation()">
            <div class="index-row-main">
              <span class="index-title">{{ item.title }}</span>
              <span class="index-detail">{{ item.detail }}</span>
            </div>
            <svg
              viewBox="0 0 24 24"
              width="15"
              height="15"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="index-arrow"
              aria-hidden="true">
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </a>
        }
      </div>

      <div class="index-foot">
        <a routerLink="/compare" class="inline-link" (mousedown)="$event.stopPropagation()">
          Compare /ATE with CKEditor 5, TinyMCE &amp; ngx-tiptap
        </a>
        <a
          routerLink="/docs/getting-started"
          class="inline-link"
          (mousedown)="$event.stopPropagation()">
          Browse all documentation
        </a>
      </div>
    </div>
  `,
  styles: [
    `
      .arch-wrap {
        margin: 2rem 0 0;
        user-select: none;
      }

      .pipeline-card {
        padding: 1.85rem 2rem;
        border-radius: 16px;
        background: var(--doc-surface);
        box-shadow:
          0 0 0 1px var(--doc-border),
          0 2px 8px rgba(15, 23, 42, 0.03);
        margin-bottom: 3rem;
      }

      .pipeline-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        margin-bottom: 1.5rem;
        flex-wrap: wrap;
      }

      .lane-tabs {
        display: inline-flex;
        gap: 4px;
        flex-wrap: wrap;
      }

      .lane-tab {
        height: 28px;
        padding: 0 10px;
        border-radius: 7px;
        border: none;
        background: transparent;
        color: var(--doc-text-secondary);
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        transition:
          background-color 140ms var(--ease-out),
          color 140ms var(--ease-out),
          transform 140ms var(--ease-out);
      }

      @media (hover: hover) and (pointer: fine) {
        .lane-tab:hover {
          background: var(--doc-hover);
          color: var(--doc-text);
        }
        .lane-link:hover {
          text-decoration: underline;
          text-underline-offset: 3px;
        }
      }

      .lane-tab:active {
        transform: scale(0.97);
      }

      .lane-tab.active {
        background: var(--doc-primary-soft);
        color: var(--doc-primary);
        box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--doc-primary) 30%, transparent);
      }

      .lane-link {
        font-size: 12.5px;
        font-weight: 500;
        color: var(--doc-primary);
        text-decoration: none;
      }

      .pipeline-svg {
        width: 100%;
        height: auto;
        display: block;
      }

      .pipe-box {
        fill: var(--doc-bg);
        stroke: var(--doc-border-strong);
        stroke-width: 1;
        transition: stroke 160ms var(--ease-out);
      }

      .pipe-box.is-active {
        stroke: var(--doc-primary);
        stroke-width: 1.6;
      }

      .pipe-hub {
        fill: var(--doc-text);
      }

      .pipe-text {
        fill: var(--doc-text-secondary);
        font-family: var(--doc-font-mono);
        font-size: 10.5px;
        font-weight: 500;
      }

      .pipe-hub-title {
        fill: var(--doc-bg);
        font-size: 12px;
        font-weight: 700;
      }

      .pipe-hub-sub {
        fill: color-mix(in srgb, var(--doc-bg) 72%, transparent);
        font-family: var(--doc-font-mono);
        font-size: 9px;
      }

      .pipe-track {
        stroke: var(--doc-border-strong);
        stroke-width: 1.3;
      }

      @keyframes pulseFlow {
        from {
          stroke-dashoffset: 64;
        }
        to {
          stroke-dashoffset: 0;
        }
      }

      .pipe-pulse {
        stroke: var(--doc-primary);
        stroke-width: 1.8;
        stroke-dasharray: 12 52;
        animation: pulseFlow 2.6s linear infinite;
      }

      .pipe-pulse.delay-1 {
        animation-delay: -0.85s;
      }

      .pipe-pulse.delay-2 {
        animation-delay: -1.7s;
      }

      @media (prefers-reduced-motion: reduce) {
        .pipe-pulse {
          animation: none;
          stroke-dasharray: none;
          opacity: 0.45;
        }
      }

      .lane-detail {
        margin: 1.35rem 0 0 !important;
        padding-top: 1.1rem;
        border-top: 1px solid var(--doc-border);
        font-size: 0.95rem !important;
        line-height: 1.6 !important;
        color: var(--doc-text-secondary) !important;
      }

      .index-list {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        border-top: 1px solid var(--doc-border);
        column-gap: 3rem;
      }

      .index-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding: 1.2rem 0.65rem;
        border-bottom: 1px solid var(--doc-border);
        text-decoration: none;
        transition: background-color 140ms var(--ease-out);
      }

      .index-row-main {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .index-title {
        font-size: 14px;
        font-weight: 600;
        color: var(--doc-text);
      }

      .index-detail {
        font-size: 12.5px;
        line-height: 1.45;
        color: var(--doc-text-secondary);
      }

      .index-arrow {
        flex-shrink: 0;
        color: var(--doc-text-muted);
        transition:
          transform 150ms var(--ease-out),
          color 150ms var(--ease-out);
      }

      @media (hover: hover) and (pointer: fine) {
        .index-row:hover {
          background: var(--doc-hover);
        }
        .index-row:hover .index-arrow {
          transform: translateX(3px);
          color: var(--doc-text);
        }
      }

      .index-foot {
        display: flex;
        align-items: center;
        gap: 2rem;
        margin-top: 1.75rem;
        flex-wrap: wrap;
      }

      .inline-link {
        font-size: 13.5px;
        font-weight: 500;
        color: var(--doc-primary);
        text-decoration: underline;
        text-underline-offset: 4px;
        text-decoration-color: color-mix(in srgb, var(--doc-primary) 35%, transparent);
      }

      @media (max-width: 780px) {
        .pipeline-card {
          padding: 1.25rem;
        }
        .index-list {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class ArchitecturePipelineNodeComponent extends AteAngularNodeView {
  readonly lanes = LANES;
  readonly capabilities = CAPABILITIES;

  readonly activeLane = computed<LaneId>(() => {
    const raw = this.attributes()["activeLane"] as string;
    return raw === "paste" || raw === "markdown" || raw === "ssr" ? raw : "nodes";
  });

  readonly currentLane = computed(
    () => LANES.find(l => l.id === this.activeLane()) ?? LANES[1]
  );

  selectLane(id: LaneId, event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (!this.editor().isEditable) {
      return;
    }
    this.updateAttributes({ activeLane: id });
  }
}

export const ARCHITECTURE_PIPELINE_NODE: AteAngularNode = {
  component: ArchitecturePipelineNodeComponent,
  name: "architecturePipeline",
  group: "block",
  attributes: {
    activeLane: {
      default: "nodes",
      parseHTML: (el: HTMLElement) => el.getAttribute("data-active-lane") || "nodes",
      renderHTML: (attrs: Record<string, unknown>) => ({
        "data-active-lane": (attrs["activeLane"] as string) || "nodes",
      }),
    },
  },
  parseHTML: () => [
    { tag: 'div[data-component="architecturePipeline"]' },
    { tag: "architecture-pipeline" },
  ],
  renderHTML: ({ HTMLAttributes }) => [
    "div",
    mergeAttributes(HTMLAttributes, { "data-component": "architecturePipeline" }),
  ],
};
