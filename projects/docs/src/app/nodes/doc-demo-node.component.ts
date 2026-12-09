import { Component, computed, inject, signal } from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  AngularTiptapEditorComponent,
  AteAngularNode,
  AteAngularNodeView,
  AteEditorConfig,
  AteEditorRegistry,
  ATE_DEFAULT_BUBBLE_MENU_CONFIG,
  ATE_DEFAULT_SLASH_COMMANDS_CONFIG,
  ATE_DEFAULT_TOOLBAR_CONFIG,
} from "angular-tiptap-editor";
import { DocsThemeService } from "../services/docs-theme.service";

@Component({
  selector: "app-inline-counter-node",
  standalone: true,
  template: `
    <div class="inline-counter" contenteditable="false">
      <span class="counter-label">Angular Signal Node</span>
      <div class="counter-controls">
        <button type="button" class="counter-btn" (mousedown)="$event.stopPropagation()" (click)="step(-1, $event)">−</button>
        <strong class="counter-val">{{ count() }}</strong>
        <button type="button" class="counter-btn" (mousedown)="$event.stopPropagation()" (click)="step(1, $event)">+</button>
      </div>
    </div>
  `,
  styles: [
    `
      .inline-counter {
        display: inline-flex;
        align-items: center;
        gap: 12px;
        padding: 8px 12px;
        margin: 6px 0;
        border-radius: 10px;
        border: 1px solid var(--doc-border);
        background: var(--doc-surface);
        font-size: 13px;
      }
      .counter-label {
        color: var(--doc-text-secondary);
        font-weight: 500;
      }
      .counter-controls {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
      .counter-btn {
        width: 24px;
        height: 24px;
        border-radius: 6px;
        border: 1px solid var(--doc-border);
        background: var(--doc-bg);
        color: var(--doc-text);
        cursor: pointer;
        font-weight: 600;
        transition:
          border-color 140ms var(--ease-out),
          color 140ms var(--ease-out),
          transform 140ms var(--ease-out);
      }
      @media (hover: hover) and (pointer: fine) {
        .counter-btn:hover {
          border-color: var(--doc-primary);
          color: var(--doc-primary);
        }
      }
      .counter-btn:active {
        transform: scale(0.96);
      }
      .counter-val {
        min-width: 20px;
        text-align: center;
        color: var(--doc-text);
      }
    `,
  ],
})
export class InlineCounterNodeComponent extends AteAngularNodeView {
  readonly count = computed(() => Number(this.attributes()["count"] ?? 0));

  step(delta: number, event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.updateAttributes({ count: this.count() + delta });
  }
}

const INLINE_COUNTER_CONF: AteAngularNode = {
  component: InlineCounterNodeComponent,
  name: "inlineCounter",
  attributes: {
    count: {
      default: 0,
      parseHTML: (el: HTMLElement) => Number(el.getAttribute("data-count") ?? 0),
      renderHTML: (attrs: Record<string, unknown>) => ({
        "data-count": String(attrs["count"] ?? 0),
      }),
    },
  },
};

const DEMO_LABELS: Record<string, string> = {
  notion: "Interactive Demo · Notion Mode",
  tables: "Interactive Demo · Pro Tables",
  paste: "Interactive Demo · Office Paste",
  "angular-nodes": "Interactive Demo · Angular Nodes",
  markdown: "Interactive Demo · Lossless Markdown",
  images: "Interactive Demo · Multi-Image Resize",
  slash: "Interactive Demo · Slash Commands & Turn Into",
  forms: "Interactive Demo · Forms & Registry",
  theming: "Interactive Demo · Per-Instance i18n",
};

const DEMO_CONTENTS: Record<string, string> = {
  notion: `<h3>Quick Sandbox</h3><p>Hover any block to drag it or click its handle for <strong>Turn Into</strong>. Type <code>/</code> to insert headings, tables, or task lists.</p><ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>Signals + ChangeDetectionStrategy.OnPush</p></li><li data-type="taskItem" data-checked="false"><p>Try dragging this block or toggling this task</p></li></ul>`,
  tables: `<table><tr><th>Feature</th><th>Owner</th><th>Status</th><th>Budget (€)</th></tr><tr><td>Row &amp; Col Drag</td><td>Claire</td><td>Shipped</td><td>12 500</td></tr><tr><td>Multi-Column Filters</td><td>Lucas</td><td>Shipped</td><td>9 800</td></tr><tr><td>Office Paste Prompt</td><td>Max</td><td>Shipped</td><td>7 400</td></tr><tr><td>Docs SSG Site</td><td>Sofia</td><td>In Progress</td><td>11 200</td></tr></table>`,
  paste: `<p>Click <strong>Copy styled Word/Docs HTML</strong> above, then paste (<code>Ctrl+V</code>) below to trigger the non-intrusive <strong>Keep | Merge | Clean up</strong> prompt:</p><p></p>`,
  "angular-nodes": `<p>The widget below is a live standalone Angular component persisted inside ProseMirror:</p><div data-component="inlineCounter" data-count="4"></div><p>Click <code>+</code> or <code>−</code> and press <code>Ctrl+Z</code> — undo/redo works automatically.</p>`,
  markdown: `<h3>Lossless Round-Trip</h3><p>Edit this text, add a <strong>bold</strong> word or ==highlight==, and watch the Markdown output below stay in sync.</p><ul><li>Tables, task lists &amp; code blocks</li><li>HTML fallback only where Markdown has no syntax</li></ul>`,
  images: `<p>Hold <strong>Ctrl</strong> (or <strong>Cmd</strong>) and click both images to resize them together, or click one image for the 33% / 66% / 100% presets:</p><img src="https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&h=460&fit=crop" alt="Alpine sunrise" width="320" /><img src="https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800&h=460&fit=crop" alt="Misty valley" width="320" />`,
  slash: `<p>Click the handle on the left of this paragraph to open <strong>Turn Into</strong>, or type <code>/meeting</code> on a new line to insert a custom template:</p><p></p>`,
  forms: `<p>Constrained summary field (<code>maxCharacters: 180</code>) tracked live in <code>AteEditorRegistry</code>. Try typing past the limit or checking the footer counter.</p>`,
  theming: `<p>Switch the locale selector above (<code>EN</code> / <code>FR</code> / <code>DE</code> / <code>ES</code>) to translate this editor instance independently without affecting the rest of the page.</p>`,
};

@Component({
  selector: "app-doc-demo-node",
  standalone: true,
  imports: [CommonModule, AngularTiptapEditorComponent],
  template: `
    <div class="doc-demo-frame" contenteditable="false">
      <div class="demo-bar">
        <span class="demo-tag">{{ demoTitle() }}</span>

        @if (feature() === "paste") {
          <button type="button" class="demo-action-btn" (click)="copyStyledSample()">
            {{ copiedSample() ? "Copied — now Ctrl+V below" : "Copy styled Word/Docs HTML" }}
          </button>
        }

        @if (feature() === "theming") {
          <div class="locale-pills">
            @for (loc of locales; track loc) {
              <button
                type="button"
                class="locale-pill"
                [class.active]="demoLocale() === loc"
                (click)="demoLocale.set(loc)">
                {{ loc.toUpperCase() }}
              </button>
            }
          </div>
        }
      </div>

      <div class="demo-editor-wrap">
        <angular-tiptap-editor
          [id]="demoEditorId()"
          [content]="initialContent()"
          [config]="demoConfig()"
          (contentChange)="onDemoContentChange()" />
      </div>

      @if (feature() === "markdown") {
        <div class="demo-md-output">
          <div class="demo-md-label">Markdown output</div>
          <pre><code>{{ liveMarkdown() }}</code></pre>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .doc-demo-frame {
        margin: 1.5rem 0;
        border-radius: 12px;
        box-shadow: 0 0 0 1px var(--doc-border);
        background: var(--doc-surface);
        overflow: visible;
      }

      .demo-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 8px 12px;
        border-bottom: 1px solid var(--doc-border);
        background: var(--doc-surface-subtle);
        border-top-left-radius: 12px;
        border-top-right-radius: 12px;
      }

      .demo-editor-wrap angular-tiptap-editor {
        --ate-border-width: 0px;
        --ate-border-radius: 12px;
        --ate-menu-border-radius: 12px;
        --ate-background: transparent;
      }

      .demo-editor-wrap ::ng-deep .ate-editor {
        border: none;
        box-shadow: none;
        border-radius: 0 0 12px 12px;
      }

      .demo-editor-wrap ::ng-deep .ate-toolbar {
        border-radius: 0;
      }

      .demo-tag {
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 11.5px;
        color: var(--doc-text-secondary);
      }

      .demo-action-btn {
        padding: 4px 10px;
        border-radius: 6px;
        border: 1px solid var(--doc-primary);
        background: var(--doc-primary-soft);
        color: var(--doc-primary);
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        transition:
          background-color 140ms var(--ease-out),
          color 140ms var(--ease-out),
          transform 140ms var(--ease-out);
      }

      .locale-pills {
        display: inline-flex;
        gap: 4px;
      }

      .locale-pill {
        height: 24px;
        padding: 0 8px;
        border-radius: 6px;
        border: 1px solid var(--doc-border);
        background: var(--doc-surface);
        color: var(--doc-text-secondary);
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        transition:
          border-color 140ms var(--ease-out),
          color 140ms var(--ease-out),
          background-color 140ms var(--ease-out),
          transform 140ms var(--ease-out);
      }

      @media (hover: hover) and (pointer: fine) {
        .demo-action-btn:hover {
          background: var(--doc-primary);
          color: #ffffff;
        }
        .locale-pill:hover {
          color: var(--doc-text);
          border-color: var(--doc-border-strong);
        }
      }

      .demo-action-btn:active,
      .locale-pill:active {
        transform: scale(0.96);
      }

      .locale-pill.active {
        border-color: var(--doc-primary);
        background: var(--doc-primary-soft);
        color: var(--doc-primary);
      }

      .demo-editor-wrap {
        padding: 8px;
      }

      .demo-md-output {
        border-top: 1px solid var(--doc-border);
        background: var(--doc-code-bg);
        color: var(--doc-code-text);
        padding: 10px 14px;
      }

      .demo-md-label {
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--doc-text-muted);
        margin-bottom: 6px;
      }

      .demo-md-output pre {
        margin: 0;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 12px;
        line-height: 1.5;
        white-space: pre-wrap;
      }
    `,
  ],
})
export class DocDemoNodeComponent extends AteAngularNodeView {
  private theme = inject(DocsThemeService);
  private registry = inject(AteEditorRegistry);

  readonly feature = computed(() => (this.attributes()["feature"] as string) || "notion");
  readonly demoTitle = computed(
    () => DEMO_LABELS[this.feature()] ?? `Interactive Demo · ${this.feature()}`
  );
  readonly demoEditorId = computed(() => `doc-demo-${this.feature()}`);
  readonly initialContent = computed(
    () => DEMO_CONTENTS[this.feature()] ?? DEMO_CONTENTS["notion"]
  );

  readonly copiedSample = signal(false);
  readonly liveMarkdown = signal("");
  readonly locales = ["en", "fr", "de", "es"] as const;
  readonly demoLocale = signal<"en" | "fr" | "de" | "es">("fr");

  readonly demoConfig = computed<AteEditorConfig>(() => {
    const feat = this.feature();
    const dark = this.theme.darkMode();

    return {
      theme: dark ? "dark" : "light",
      locale: feat === "theming" ? this.demoLocale() : "en",
      mode: feat === "notion" || feat === "slash" ? "seamless" : "classic",
      showToolbar: feat !== "notion" && feat !== "slash",
      toolbar: {
        ...ATE_DEFAULT_TOOLBAR_CONFIG,
        highlight: true,
        taskList: true,
        table: true,
        image: feat === "images",
      },
      showBubbleMenu: true,
      bubbleMenu: {
        ...ATE_DEFAULT_BUBBLE_MENU_CONFIG,
        blockType: true,
        highlight: true,
      },
      enableSlashCommands: true,
      slashCommands: {
        ...ATE_DEFAULT_SLASH_COMMANDS_CONFIG,
        custom:
          feat === "slash"
            ? [
                {
                  title: "Meeting Notes",
                  description: "Insert a structured meeting template",
                  icon: "bulletList",
                  keywords: ["meeting", "notes", "template"],
                  command: editor => {
                    editor
                      .chain()
                      .focus()
                      .insertContent(
                        "<h3>Meeting Notes</h3><ul><li>Agenda</li><li>Action items</li></ul>"
                      )
                      .run();
                  },
                },
              ]
            : undefined,
      },
      blockControls: feat === "notion" || feat === "slash" ? "inside" : "none",
      enableTableHandles: feat === "tables",
      enableTableSort: feat === "tables",
      enableTableFilter: feat === "tables",
      enableImageMultiSelect: feat === "images",
      imageSizes: feat === "images" ? { small: "33%", medium: "66%", large: "100%" } : undefined,
      paste: feat === "paste" ? { office: "prompt", external: "prompt" } : undefined,
      angularNodes: feat === "angular-nodes" ? [INLINE_COUNTER_CONF] : [],
      showFooter: feat === "forms",
      showCharacterCount: feat === "forms",
      showWordCount: feat === "forms",
      maxCharacters: feat === "forms" ? 180 : undefined,
      minHeight: "140px",
    };
  });

  onDemoContentChange() {
    if (this.feature() !== "markdown") {
      return;
    }
    const ref = this.registry.get(this.demoEditorId());
    if (ref) {
      this.liveMarkdown.set(ref.getContent("markdown"));
    }
  }

  async copyStyledSample() {
    const html = `<p style="color:#1d4ed8;background-color:#fef08a;font-size:17px;"><strong>Quarterly Summary:</strong> Revenue grew <span style="color:#059669;">+34% YoY</span> across enterprise accounts.</p>`;
    const plain = "Quarterly Summary: Revenue grew +34% YoY across enterprise accounts.";
    try {
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/html": new Blob([html], { type: "text/html" }),
            "text/plain": new Blob([plain], { type: "text/plain" }),
          }),
        ]);
      } else {
        await navigator.clipboard.writeText(plain);
      }
      this.copiedSample.set(true);
      setTimeout(() => this.copiedSample.set(false), 3000);
    } catch {
      // Clipboard blocked
    }
  }
}

export const DOC_DEMO_NODE: AteAngularNode = {
  component: DocDemoNodeComponent,
  name: "docDemo",
  attributes: {
    feature: {
      default: "notion",
      parseHTML: (el: HTMLElement) => el.getAttribute("data-feature") || "notion",
      renderHTML: (attrs: Record<string, unknown>) => ({
        "data-feature": (attrs["feature"] as string) || "notion",
      }),
    },
  },
};
