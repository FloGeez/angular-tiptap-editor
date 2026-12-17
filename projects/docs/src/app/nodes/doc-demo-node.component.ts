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
        <button
          type="button"
          class="counter-btn"
          (mousedown)="$event.stopPropagation()"
          (click)="step(-1, $event)">
          −
        </button>
        <strong class="counter-val">{{ count() }}</strong>
        <button
          type="button"
          class="counter-btn"
          (mousedown)="$event.stopPropagation()"
          (click)="step(1, $event)">
          +
        </button>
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
  notion: "Try it: drag a block, or type /",
  tables: "Try it: sort, filter and move rows",
  paste: "Try it: paste formatted text",
  "angular-nodes": "Try it: an Angular component in the text",
  markdown: "Try it: edit and watch the Markdown",
  images: "Try it: resize both images at once",
  slash: "Try it: Turn into and a custom command",
  forms: "Try it: a field limited to 180 characters",
  theming: "Try it: one editor, its own language",
  columns: "Try it: resize or add columns",
  fonts: "Try it: change the font and size",
};

const DEMO_CONTENTS: Record<string, string> = {
  notion: `<h3>Release notes</h3><p>Hover a block to see its handle on the left: drag it to move the block, or click it to turn the block into a heading, a list or a quote. Type <code>/</code> on an empty line to insert something new.</p><ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>Write the summary</p></li><li data-type="taskItem" data-checked="false"><p>Move this task above the summary</p></li></ul>`,
  tables: `<table><tr><th>Event</th><th>City</th><th>Date</th><th>Seats</th><th>Status</th></tr><tr><td>Angular Day</td><td>Lyon</td><td>2026-03-12</td><td>420</td><td>Confirmed</td></tr><tr><td>Frontend Summit</td><td>Berlin</td><td>2026-01-28</td><td>1 200</td><td>Confirmed</td></tr><tr><td>Web Craft</td><td>Lisbon</td><td>2026-05-07</td><td>650</td><td>Pending</td></tr><tr><td>Signals Meetup</td><td>Paris</td><td>2026-02-03</td><td>80</td><td>Confirmed</td></tr><tr><td>Editor Camp</td><td>Madrid</td><td>2026-04-19</td><td>300</td><td>Pending</td></tr></table>`,
  paste: `<p>Click <strong>Copy formatted text</strong> above, click in the empty line below and paste. A small bar offers to keep the formatting, merge it with the editor's style or clean it up.</p><p></p>`,
  "angular-nodes": `<p>The counter below is an Angular component living inside the text:</p><div data-component="inlineCounter" data-count="4"></div><p>Click <code>+</code> or <code>−</code>, then press <code>Ctrl+Z</code>: the change is undone like any other edit.</p>`,
  markdown: `<h3>Weekly update</h3><p>Edit this text, make a word <strong>bold</strong> or ==highlight== it, and the Markdown below follows.</p><ul><li>Tables, task lists and code blocks stay Markdown</li><li>Colors and alignment become inline HTML</li></ul>`,
  images: `<p>Hold <strong>Ctrl</strong> (<strong>Cmd</strong> on macOS) and click both images, then drag a side handle: both take the same width. Click a single image for the 33%, 66% and 100% buttons.</p><img src="https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&h=460&fit=crop" alt="Mountains at sunrise" width="320" /><img src="https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800&h=460&fit=crop" alt="A misty valley" width="320" />`,
  slash: `<p>Click the handle on the left of this paragraph to turn it into a heading or a list. On the empty line below, type <code>/meeting</code> to insert a meeting template added by the page.</p><p></p>`,
  forms: `<p>This field stops at 180 characters. Keep typing and watch the counter in the footer.</p>`,
  theming: `<p>Pick another language above, then select some text or type <code>/</code>: the menus of this editor change language, the rest of the page does not.</p>`,
  columns: `<p>Drag the line between two columns to resize them, double-click it to make them equal again. Type <code>/3col</code> on an empty line to add a row of three columns.</p><div data-ate-columns=""><div data-ate-column=""><h3>Before</h3><p>Pasted text kept its fonts and colors.</p></div><div data-ate-column=""><h3>After</h3><p>Clean up gave it the editor's style.</p></div></div>`,
  fonts: `<p>Select a few words, then use the <strong>Aa</strong> button to change the font and the <strong>− 16 +</strong> control to change the size.</p>`,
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
            {{ copiedSample() ? "Copied, now paste below" : "Copy formatted text" }}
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
          [editorId]="demoEditorId()"
          [content]="initialContent()"
          [config]="demoConfig()"
          (editorCreated)="onDemoEditorCreated()"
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
        font-family: var(--doc-font-mono);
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
        flex-wrap: wrap;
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
        font-size: 12.5px;
        font-weight: 600;
        color: var(--doc-text-secondary);
        margin-bottom: 6px;
      }

      .demo-md-output pre {
        margin: 0;
        font-family: var(--doc-font-mono);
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
  readonly demoTitle = computed(() => DEMO_LABELS[this.feature()] ?? "Try it");
  readonly demoEditorId = computed(() => `doc-demo-${this.feature()}`);
  readonly initialContent = computed(
    () => DEMO_CONTENTS[this.feature()] ?? DEMO_CONTENTS["notion"]
  );

  readonly copiedSample = signal(false);
  readonly liveMarkdown = signal("");
  readonly locales = ["en", "fr", "de", "es", "it", "pt"] as const;
  readonly demoLocale = signal<(typeof this.locales)[number]>("fr");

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
        fontFamily: feat === "fonts",
        fontSize: feat === "fonts",
      },
      showBubbleMenu: true,
      bubbleMenu: {
        ...ATE_DEFAULT_BUBBLE_MENU_CONFIG,
        blockType: true,
        highlight: true,
        fontFamily: feat === "fonts",
        fontSize: feat === "fonts",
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
      blockControls:
        feat === "notion" || feat === "slash" || feat === "columns" ? "inside" : "none",
      enableTableHandles: feat === "tables",
      enableTableSort: feat === "tables",
      enableTableFilter: feat === "tables",
      enableImageMultiSelect: feat === "images",
      enableColumns: feat === "columns",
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

  onDemoEditorCreated() {
    // The registry entry is added right after editorCreated fires.
    queueMicrotask(() => this.onDemoContentChange());
  }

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
