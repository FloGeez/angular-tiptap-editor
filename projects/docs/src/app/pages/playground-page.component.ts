import { Component, computed, effect, inject, OnInit, signal, viewChild } from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  AngularTiptapEditorComponent,
  AteContentViewerComponent,
  AteEditorConfig,
  AteTableOfContentsComponent,
  ATE_DEFAULT_BUBBLE_MENU_CONFIG,
  ATE_DEFAULT_SLASH_COMMANDS_CONFIG,
  ATE_DEFAULT_TOOLBAR_CONFIG,
} from "angular-tiptap-editor";
import {
  DocControlBarComponent,
  DocEditorMode,
  DocLocale,
  DocOutputView,
} from "../components/doc-control-bar.component";
import { DocsThemeService } from "../services/docs-theme.service";
import { SeoService } from "../services/seo.service";
import { DOC_CALLOUT_NODE } from "../nodes/doc-callout-node.component";
import { HOME_METRIC_NODE } from "../nodes/home-metric-node.component";
import { INLINE_PILL_NODE } from "../nodes/inline-pill-node.component";
import { EDITABLE_CARD_NODE } from "../nodes/editable-card-node.component";
import { PASTE_LAB_NODE } from "../nodes/paste-lab-node.component";
import {
  createDocsBubbleMenuCustomItems,
  createDocsSlashCommands,
} from "../utils/docs-editor-extensions";

const PLAYGROUND_RICH_SPEC = `
<p><span data-component="inlinePill" data-label="Sandbox" data-tone="blue"></span> <span data-component="inlinePill" data-label="All Extensions Enabled" data-tone="green"></span></p>
<h1>Editor Configurator &amp; Sandbox</h1>
<p>Toggle <strong>Read-only</strong>, <strong>Character limit</strong>, <strong>Font &amp; Color menus</strong>, or <strong>Table Pro</strong> in the configurator strip above — every setting updates the live <code>AteEditorConfig</code> without losing your edits.</p>

<div data-component="editableCard" data-kicker="Custom Slash Commands" data-tone="surface">
  <h3>Try inserting nodes with <code>/</code></h3>
  <p>Press Enter below and type <code>/callout</code>, <code>/card</code>, <code>/status</code>, <code>/pill</code>, or <code>/paste</code> — or select any sentence to test <strong>Wrap in Callout</strong> in the Bubble Menu.</p>
  <ul data-type="taskList">
    <li data-type="taskItem" data-checked="true"><p>Switch language in the top bar (<code>EN / FR / DE / ES</code>) to translate menus in real time</p></li>
    <li data-type="taskItem" data-checked="false"><p>Enable <strong>Char limit (600)</strong> to inspect live footer counters</p></li>
  </ul>
</div>

<div data-component="pasteLab">
  <p>Test <strong>Keep | Merge | Clean up</strong> paste handling here, or switch to the <strong>Blank Canvas</strong> starter above.</p>
</div>

<h2>Project Sprint Table</h2>
<table>
  <tr>
    <th>Task</th>
    <th>Owner</th>
    <th>Due</th>
    <th>Status</th>
  </tr>
  <tr>
    <td>Configure Reactive Form binding</td>
    <td>Claire</td>
    <td>2026-04-14</td>
    <td>Done</td>
  </tr>
  <tr>
    <td>Wire S3 imageUploadHandler</td>
    <td>Lucas</td>
    <td>2026-04-19</td>
    <td>In progress</td>
  </tr>
  <tr>
    <td>Prerender articles with &lt;ate-content-viewer&gt;</td>
    <td>Sofia</td>
    <td>2026-04-26</td>
    <td>Planned</td>
  </tr>
</table>
`;

const SAMPLE_MARKDOWN = `# Loaded from Markdown

This document was imported via \`setContent(md, { contentType: 'markdown' })\`.

## Quick checklist

- [x] Parsed GitHub-flavored task lists
- [x] Preserved **bold**, *italic*, and \`inline code\`
- [ ] Edit here and inspect **Markdown** or **JSON** above

| Format | Round-trip | Notes |
| --- | --- | --- |
| Markdown | Lossless | \`@tiptap/markdown\` |
| ProseMirror JSON | Exact | Full AST fidelity |
`;

@Component({
  selector: "app-playground-page",
  standalone: true,
  imports: [
    CommonModule,
    AngularTiptapEditorComponent,
    AteContentViewerComponent,
    AteTableOfContentsComponent,
    DocControlBarComponent,
  ],
  template: `
    <main class="playground-page">
      <app-doc-control-bar
        hint="Playground · Toggle live AteEditorConfig flags below"
        [wordCount]="wordCount()"
        [isDirty]="isDirty()"
        [(mode)]="editorMode"
        [(locale)]="editorLocale"
        [(outputView)]="outputView"
        [outputContent]="liveOutput()"
        (resetDoc)="resetContent()" />

      <!-- Configurator Strip unique to Playground -->
      <div class="pg-config-wrap">
        <div class="pg-config-strip">
          <div class="config-toggles" role="group" aria-label="Editor configuration toggles">
            <button
              type="button"
              class="cfg-pill"
              [class.active]="!isEditable()"
              [attr.aria-pressed]="!isEditable()"
              (click)="isEditable.set(!isEditable())">
              {{ isEditable() ? "Editable" : "Read-only" }}
            </button>

            <button
              type="button"
              class="cfg-pill"
              [class.active]="enableCharLimit()"
              [attr.aria-pressed]="enableCharLimit()"
              (click)="enableCharLimit.set(!enableCharLimit())">
              Char limit (600)
            </button>

            <button
              type="button"
              class="cfg-pill"
              [class.active]="enableFontsAndColors()"
              [attr.aria-pressed]="enableFontsAndColors()"
              (click)="enableFontsAndColors.set(!enableFontsAndColors())">
              Fonts &amp; Colors
            </button>

            <button
              type="button"
              class="cfg-pill"
              [class.active]="enableTablePro()"
              [attr.aria-pressed]="enableTablePro()"
              (click)="enableTablePro.set(!enableTablePro())">
              Table Pro
            </button>
          </div>

          <div class="starter-presets" role="group" aria-label="Starter content">
            <span class="preset-label">Load:</span>
            <button type="button" class="preset-btn" (click)="loadRichSpec()">Rich Spec</button>
            <button type="button" class="preset-btn" (click)="loadBlank()">Blank</button>
            <button type="button" class="preset-btn" (click)="loadMarkdownSample()">
              Markdown
            </button>
          </div>
        </div>
      </div>

      <div
        class="living-shell pg-shell"
        [class.mode-notion]="editorMode() === 'notion'"
        [class.mode-classic]="editorMode() === 'classic'">
        @defer (on idle) {
          <angular-tiptap-editor
            #pgEditor
            id="docs-playground-editor"
            [content]="initialContent"
            [config]="editorConfig()"
            (editorCreated)="onEditorCreated()"
            (contentChange)="onContentChange()" />
        } @placeholder {
          <div class="ssr-fallback">
            <ate-content-viewer [html]="initialContent" [trusted]="true" />
          </div>
        }
      </div>

      <ate-table-of-contents
        editorId="docs-playground-editor"
        [floating]="true"
        positionMode="fixed"
        position="right"
        variant="minimal"
        [hoverExpand]="true"
        [showTitle]="false" />
    </main>
  `,
  styles: [
    `
      .playground-page {
        position: relative;
        width: 100%;
        padding-bottom: 3rem;
      }

      .pg-config-wrap {
        max-width: var(--doc-max-width);
        margin: 0.75rem auto 0;
        padding: 0 1.5rem;
      }

      .pg-config-strip {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem 1rem;
        padding: 0.6rem 0.85rem;
        border-radius: 10px;
        background: var(--doc-surface);
        box-shadow: inset 0 0 0 1px var(--doc-border);
        flex-wrap: wrap;
      }

      .config-toggles,
      .starter-presets {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }

      .preset-label {
        font-family: var(--doc-font-mono);
        font-size: 11px;
        color: var(--doc-text-muted);
        margin-right: 2px;
      }

      .cfg-pill,
      .preset-btn {
        height: 26px;
        padding: 0 10px;
        border-radius: 6px;
        border: none;
        background: var(--doc-surface-subtle);
        box-shadow: inset 0 0 0 1px var(--doc-border);
        color: var(--doc-text-secondary);
        font-size: 11.5px;
        font-weight: 500;
        cursor: pointer;
        transition:
          background-color 140ms var(--ease-out),
          color 140ms var(--ease-out),
          box-shadow 140ms var(--ease-out),
          transform 120ms var(--ease-out);
      }

      @media (hover: hover) and (pointer: fine) {
        .cfg-pill:hover,
        .preset-btn:hover {
          color: var(--doc-text);
          box-shadow: inset 0 0 0 1px var(--doc-border-strong);
        }
      }

      .cfg-pill.active {
        background: var(--doc-primary-soft);
        color: var(--doc-primary);
        box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--doc-primary) 45%, transparent);
      }

      .cfg-pill:active,
      .preset-btn:active {
        transform: scale(0.96);
      }

      .pg-shell {
        --ate-h1-size: clamp(2rem, 3.8vw, 2.75rem);
        --ate-h1-weight: 700;
        --ate-h1-line-height: 1.1;
        --ate-h1-letter-spacing: -0.035em;
        --ate-h1-margin: 0.25em 0 0.45em 0;
        --ate-h2-size: 1.45rem;
        --ate-h2-weight: 700;
        --ate-h2-margin: 2rem 0 0.65rem 0;
        --ate-h3-size: 1.12rem;
        --ate-h3-weight: 650;
        --ate-p-size: 0.98rem;
      }

      @media (max-width: 1360px) {
        ate-table-of-contents {
          display: none !important;
        }
      }

      @media (max-width: 768px) {
        .pg-config-wrap {
          padding: 0 1rem;
        }
      }
    `,
  ],
})
export class PlaygroundPageComponent implements OnInit {
  private theme = inject(DocsThemeService);
  private seo = inject(SeoService);

  readonly pgEditor = viewChild<AngularTiptapEditorComponent>("pgEditor");

  readonly initialContent = PLAYGROUND_RICH_SPEC;

  readonly editorMode = signal<DocEditorMode>("notion");
  readonly editorLocale = signal<DocLocale>("en");
  readonly outputView = signal<DocOutputView>("none");
  readonly liveOutput = signal("");
  readonly wordCount = signal(132);
  readonly isDirty = signal(false);

  readonly isEditable = signal(true);
  readonly enableCharLimit = signal(false);
  readonly enableFontsAndColors = signal(true);
  readonly enableTablePro = signal(true);

  private initialJsonSnapshot = "";
  private readonly customSlash = createDocsSlashCommands();
  private readonly customBubble = createDocsBubbleMenuCustomItems();

  readonly editorConfig = computed<AteEditorConfig>(() => {
    const isNotion = this.editorMode() === "notion";
    const fontsColors = this.enableFontsAndColors();
    const charLimit = this.enableCharLimit();
    const tablePro = this.enableTablePro();

    return {
      theme: this.theme.darkMode() ? "dark" : "light",
      locale: this.editorLocale(),
      editable: this.isEditable(),
      mode: isNotion ? "seamless" : "classic",
      showToolbar: !isNotion && this.isEditable(),
      toolbar: {
        ...ATE_DEFAULT_TOOLBAR_CONFIG,
        fontFamily: fontsColors,
        fontSize: fontsColors,
        highlight: true,
        highlightPicker: fontsColors,
        textColor: fontsColors,
        taskList: true,
        table: true,
        image: true,
      },
      showBubbleMenu: true,
      bubbleMenu: {
        ...ATE_DEFAULT_BUBBLE_MENU_CONFIG,
        blockType: true,
        fontFamily: fontsColors,
        fontSize: fontsColors,
        highlight: true,
        highlightPicker: fontsColors,
        textColor: fontsColors,
        custom: this.customBubble,
      },
      enableSlashCommands: true,
      slashCommands: {
        ...ATE_DEFAULT_SLASH_COMMANDS_CONFIG,
        tableOfContents: true,
        custom: this.customSlash,
      },
      blockControls: isNotion ? "inside" : "none",
      enableTableHandles: tablePro,
      enableTableSort: tablePro,
      enableTableFilter: tablePro,
      enableImageMultiSelect: true,
      imageSizes: { small: "33%", medium: "50%", large: "100%" },
      showFooter: charLimit,
      showCharacterCount: charLimit,
      showWordCount: charLimit,
      maxCharacters: charLimit ? 600 : undefined,
      paste: { office: "prompt", external: "prompt", markdown: true },
      angularNodes: [
        DOC_CALLOUT_NODE,
        HOME_METRIC_NODE,
        INLINE_PILL_NODE,
        EDITABLE_CARD_NODE,
        PASTE_LAB_NODE,
      ],
      minHeight: "340px",
      placeholder: "Start writing, or type '/' for commands...",
    };
  });

  constructor() {
    effect(
      () => {
        if (this.outputView() !== "none") {
          this.syncState();
        }
      },
      { allowSignalWrites: true }
    );
  }

  ngOnInit() {
    this.seo.update(
      "Playground",
      "Interactive configurator and full-canvas sandbox for @flogeez/angular-tiptap-editor."
    );
  }

  onEditorCreated() {
    const editor = this.pgEditor()?.editor();
    if (!editor) {
      return;
    }
    this.initialJsonSnapshot = JSON.stringify(editor.getJSON());
    this.isDirty.set(false);
    this.syncState();
  }

  onContentChange() {
    const editor = this.pgEditor()?.editor();
    if (!editor) {
      return;
    }
    if (this.initialJsonSnapshot) {
      this.isDirty.set(JSON.stringify(editor.getJSON()) !== this.initialJsonSnapshot);
    }
    this.syncState();
  }

  loadRichSpec() {
    this.resetContent();
  }

  loadBlank() {
    const cmp = this.pgEditor();
    if (!cmp) {
      return;
    }
    cmp.setContent("<p></p>", { resetHistory: true });
    this.isDirty.set(true);
    this.syncState();
  }

  loadMarkdownSample() {
    const cmp = this.pgEditor();
    if (!cmp) {
      return;
    }
    cmp.setContent(SAMPLE_MARKDOWN, { contentType: "markdown", resetHistory: true });
    this.isDirty.set(true);
    this.syncState();
  }

  resetContent() {
    const cmp = this.pgEditor();
    const editor = cmp?.editor();
    if (!cmp || !editor) {
      return;
    }
    cmp.setContent(this.initialContent, { resetHistory: true });
    this.initialJsonSnapshot = JSON.stringify(editor.getJSON());
    this.isDirty.set(false);
    this.syncState();
  }

  private syncState() {
    const editor = this.pgEditor()?.editor();
    if (!editor) {
      return;
    }
    const text = editor.getText().trim();
    this.wordCount.set(text ? text.split(/\s+/).length : 0);

    const view = this.outputView();
    if (view === "markdown") {
      try {
        const md = (editor as unknown as { getMarkdown?: () => string }).getMarkdown?.();
        this.liveOutput.set(md ?? editor.getHTML());
      } catch {
        this.liveOutput.set(editor.getHTML());
      }
    } else if (view === "json") {
      this.liveOutput.set(JSON.stringify(editor.getJSON(), null, 2));
    }
  }
}
