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
    label: "Paste",
    detail:
      "A paste from Word, Excel or Google Docs is recognized. You keep its formatting, keep part of it or clean it up, and one Ctrl+Z undoes the paste.",
    route: "/docs/paste",
  },
  {
    id: "nodes",
    label: "Your components",
    detail:
      "Standalone Angular components become blocks of the document, with their signals and injected services. Part of their template can hold editable text.",
    route: "/docs/angular-nodes",
  },
  {
    id: "markdown",
    label: "Markdown",
    detail:
      "Markdown loads into the editor and comes back out. What Markdown cannot write, like colored text or a component, is kept as HTML.",
    route: "/docs/markdown",
  },
  {
    id: "ssr",
    label: "Display",
    detail:
      "Saved HTML is shown with <ate-content-viewer>: same styles as the editor, rendered on the server, without loading the editor.",
    route: "/docs/ssr-viewer",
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
            Read the guide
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
          <text x="75" y="30" text-anchor="middle" class="pipe-text">Paste from Word</text>

          <rect
            x="10"
            y="48"
            width="130"
            height="28"
            rx="7"
            class="pipe-box"
            [class.is-active]="activeLane() === 'nodes'" />
          <text x="75" y="66" text-anchor="middle" class="pipe-text">Your components</text>

          <rect
            x="10"
            y="84"
            width="130"
            height="28"
            rx="7"
            class="pipe-box"
            [class.is-active]="activeLane() === 'markdown'" />
          <text x="75" y="102" text-anchor="middle" class="pipe-text">Markdown in</text>

          <path d="M140 26 H204 C228 26 228 62 258 62" class="pipe-track" />
          <path d="M140 62 H258" class="pipe-track" />
          <path d="M140 98 H204 C228 98 228 62 258 62" class="pipe-track" />

          <path d="M140 26 H204 C228 26 228 62 258 62" class="pipe-pulse" />
          <path d="M140 62 H258" class="pipe-pulse delay-1" />
          <path d="M140 98 H204 C228 98 228 62 258 62" class="pipe-pulse delay-2" />

          <rect x="258" y="36" width="164" height="52" rx="10" class="pipe-hub" />
          <text x="340" y="59" text-anchor="middle" class="pipe-hub-title">/ATE</text>
          <text x="340" y="76" text-anchor="middle" class="pipe-hub-sub">Tiptap 3 and signals</text>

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
            [class.is-active]="activeLane() === 'paste' || activeLane() === 'nodes'" />
          <text x="605" y="30" text-anchor="middle" class="pipe-text">HTML and JSON</text>

          <rect
            x="540"
            y="48"
            width="130"
            height="28"
            rx="7"
            class="pipe-box"
            [class.is-active]="activeLane() === 'ssr'" />
          <text x="605" y="66" text-anchor="middle" class="pipe-text">Content viewer</text>

          <rect
            x="540"
            y="84"
            width="130"
            height="28"
            rx="7"
            class="pipe-box"
            [class.is-active]="activeLane() === 'markdown'" />
          <text x="605" y="102" text-anchor="middle" class="pipe-text">Markdown out</text>
        </svg>

        <p class="lane-detail">{{ currentLane().detail }}</p>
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
        border-radius: 14px;
        background: var(--doc-surface);
        box-shadow: 0 0 0 1px var(--doc-border);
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
        font-family: var(--doc-font-sans);
        font-size: 13px;
        font-weight: 550;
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
        background: var(--doc-text);
        color: var(--doc-bg);
      }

      .lane-link {
        font-size: 13.5px;
        font-weight: 550;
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
        transition:
          stroke 160ms var(--ease-out),
          fill 160ms var(--ease-out);
      }

      .pipe-box.is-active {
        fill: var(--doc-primary-soft);
        stroke: var(--doc-primary);
        stroke-width: 1.6;
      }

      .pipe-hub {
        fill: var(--doc-text);
      }

      .pipe-text {
        fill: var(--doc-text);
        font-family: var(--doc-font-sans);
        font-size: 11.5px;
        font-weight: 550;
      }

      .pipe-hub-title {
        fill: var(--doc-bg);
        font-family: var(--doc-font-sans);
        font-size: 15px;
        font-weight: 800;
      }

      .pipe-hub-sub {
        fill: color-mix(in srgb, var(--doc-bg) 72%, transparent);
        font-family: var(--doc-font-sans);
        font-size: 10.5px;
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
        max-width: 68ch;
        min-height: 3.2em;
        font-family: var(--doc-font-serif);
        font-size: 1.02rem !important;
        line-height: 1.6 !important;
        color: var(--doc-text) !important;
      }

      @media (max-width: 780px) {
        .pipeline-card {
          padding: 1.25rem;
        }
      }
    `,
  ],
})
export class ArchitecturePipelineNodeComponent extends AteAngularNodeView {
  readonly lanes = LANES;

  readonly activeLane = computed<LaneId>(() => {
    const raw = this.attributes()["activeLane"] as string;
    return raw === "paste" || raw === "markdown" || raw === "ssr" ? raw : "nodes";
  });

  readonly currentLane = computed(() => LANES.find(l => l.id === this.activeLane()) ?? LANES[1]);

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
