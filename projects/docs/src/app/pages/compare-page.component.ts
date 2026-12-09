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
import {
  createDocsBubbleMenuCustomItems,
  createDocsSlashCommands,
} from "../utils/docs-editor-extensions";
import { serializeLivingDocumentToMarkdown } from "../utils/docs-markdown.utils";

const COMPARE_LIVING_HTML = `
<p><span data-component="inlinePill" data-label="Factual Matrix" data-tone="blue"></span> <span data-component="inlinePill" data-label="Live Pro Table" data-tone="green"></span></p>
<h1>Compare editors</h1>
<p>A factual comparison of rich-text editors for Angular. The matrix below is a live <strong>/ATE Pro Table</strong> — hover row or column handles to reorder criteria, click any header to sort or filter, or edit cells directly.</p>

<h2>Feature matrix</h2>
<table>
  <tr>
    <th>Group</th>
    <th>Capability</th>
    <th>/ATE</th>
    <th>ngx-tiptap</th>
    <th>CKEditor 5</th>
    <th>TinyMCE</th>
  </tr>
  <tr>
    <td>Angular DX</td>
    <td>Angular architecture</td>
    <td>Signals, OnPush, Zoneless</td>
    <td>Thin directive wrapper</td>
    <td>Official wrapper</td>
    <td>Official wrapper</td>
  </tr>
  <tr>
    <td>Angular DX</td>
    <td>Angular components as nodes</td>
    <td>Angular NodeView (DI + Signals)</td>
    <td>Custom NodeView</td>
    <td>Custom plugin</td>
    <td>HTML widgets only</td>
  </tr>
  <tr>
    <td>Angular DX</td>
    <td>Ready-to-use UI &amp; Notion mode</td>
    <td>Toolbar, bubbles, seamless</td>
    <td><span data-component="inlinePill" data-label="Build yourself" data-tone="slate"></span></td>
    <td>Classic / balloon / inline</td>
    <td>Classic / inline</td>
  </tr>
  <tr>
    <td>Angular DX</td>
    <td>Reactive Forms (CVA)</td>
    <td>Built-in (CVA)</td>
    <td>Built-in (CVA)</td>
    <td>Built-in (CVA)</td>
    <td>Built-in (CVA)</td>
  </tr>
  <tr>
    <td>Authoring</td>
    <td>Word &amp; Excel paste</td>
    <td><span data-component="inlinePill" data-label="Keep / Merge / Clean" data-tone="green"></span></td>
    <td><span data-component="inlinePill" data-label="Build yourself" data-tone="slate"></span></td>
    <td><span data-component="inlinePill" data-label="Paid paste" data-tone="amber"></span></td>
    <td><span data-component="inlinePill" data-label="Paid PowerPaste" data-tone="amber"></span></td>
  </tr>
  <tr>
    <td>Authoring</td>
    <td>Pro tables (drag, sort, filter)</td>
    <td><span data-component="inlinePill" data-label="Built-in · MIT" data-tone="green"></span></td>
    <td><span data-component="inlinePill" data-label="Build yourself" data-tone="slate"></span></td>
    <td><span data-component="inlinePill" data-label="Paid add-on" data-tone="amber"></span></td>
    <td><span data-component="inlinePill" data-label="Paid add-on" data-tone="amber"></span></td>
  </tr>
  <tr>
    <td>Authoring</td>
    <td>Block handles &amp; slash menu</td>
    <td>Notion handles + / commands</td>
    <td><span data-component="inlinePill" data-label="Build yourself" data-tone="slate"></span></td>
    <td><span data-component="inlinePill" data-label="Paid slash" data-tone="amber"></span></td>
    <td><span data-component="inlinePill" data-label="Paid slash" data-tone="amber"></span></td>
  </tr>
  <tr>
    <td>Authoring</td>
    <td>Floating Table of Contents</td>
    <td>Scroll-spy floating TOC</td>
    <td><span data-component="inlinePill" data-label="Build yourself" data-tone="slate"></span></td>
    <td><span data-component="inlinePill" data-label="Paid outline" data-tone="amber"></span></td>
    <td><span data-component="inlinePill" data-label="Paid TOC" data-tone="amber"></span></td>
  </tr>
  <tr>
    <td>Media &amp; SSR</td>
    <td>Multi-image batch resize</td>
    <td>Multi-select + batch resize</td>
    <td><span data-component="inlinePill" data-label="Build yourself" data-tone="slate"></span></td>
    <td>Single image resize</td>
    <td>Single image resize</td>
  </tr>
  <tr>
    <td>Media &amp; SSR</td>
    <td>Lossless Markdown</td>
    <td>@tiptap/markdown + HTML fallback</td>
    <td>Manual setup</td>
    <td>GFM plugin</td>
    <td>Limited / plugin</td>
  </tr>
  <tr>
    <td>Media &amp; SSR</td>
    <td>SSR-safe HTML viewer</td>
    <td>Zero-JS &lt;ate-content-viewer&gt;</td>
    <td>Manual rendering</td>
    <td>Content stylesheet</td>
    <td>Content stylesheet</td>
  </tr>
  <tr>
    <td>Media &amp; SSR</td>
    <td>Dark mode &amp; i18n</td>
    <td>CSS tokens + 6 locales built-in</td>
    <td><span data-component="inlinePill" data-label="Build yourself" data-tone="slate"></span></td>
    <td>Built-in</td>
    <td>Built-in</td>
  </tr>
  <tr>
    <td>Licensing</td>
    <td>Commercial-free license</td>
    <td><span data-component="inlinePill" data-label="100% MIT" data-tone="green"></span></td>
    <td><span data-component="inlinePill" data-label="MIT" data-tone="green"></span></td>
    <td>GPLv2+ or commercial</td>
    <td>GPLv2+ or commercial</td>
  </tr>
</table>

<h2>Choosing the right fit</h2>
<div data-ate-columns>
  <div data-ate-column>
    <div data-component="editableCard" data-kicker="Minimal wrapper" data-tone="surface">
      <h3>ngx-tiptap</h3>
      <p>Best if you want a thin directive over raw Tiptap and plan to design and maintain every toolbar, bubble menu, slash command, paste handler, and table interaction yourself.</p>
    </div>
  </div>
  <div data-ate-column>
    <div data-component="editableCard" data-kicker="Enterprise SLA" data-tone="surface">
      <h3>CKEditor 5 &amp; TinyMCE</h3>
      <p>Best if you need an enterprise SLA, dedicated support contracts, or turnkey compliance add-ons like Track Changes and Word/PDF export, with the licensing budget to match.</p>
    </div>
  </div>
  <div data-ate-column>
    <div data-component="editableCard" data-kicker="Recommended · MIT" data-tone="accent" data-route="/docs/getting-started" data-link-label="Get started">
      <h3>/ATE (@flogeez/angular-tiptap-editor)</h3>
      <p>Best if you want a polished, Signal-native Angular 18+ editor on Tiptap v3 with pro tables, clean Office paste, floating TOC, and editable Angular Nodes under MIT.</p>
    </div>
  </div>
</div>
`;

const COMPARE_SSR_HTML = `
<h1>Compare editors</h1>
<p>A factual comparison of rich-text editors for Angular: @flogeez/angular-tiptap-editor vs ngx-tiptap, CKEditor 5, and TinyMCE.</p>
<h2>Feature matrix</h2>
<table>
  <tr>
    <th>Group</th>
    <th>Capability</th>
    <th>/ATE</th>
    <th>ngx-tiptap</th>
    <th>CKEditor 5</th>
    <th>TinyMCE</th>
  </tr>
  <tr>
    <td>Angular DX</td>
    <td>Angular architecture</td>
    <td>Signals, OnPush, Zoneless</td>
    <td>Thin directive wrapper</td>
    <td>Official wrapper</td>
    <td>Official wrapper</td>
  </tr>
  <tr>
    <td>Authoring</td>
    <td>Word &amp; Excel paste</td>
    <td>Keep / Merge / Clean prompt (MIT)</td>
    <td>Build yourself</td>
    <td>Paid enhanced paste</td>
    <td>Paid PowerPaste</td>
  </tr>
  <tr>
    <td>Authoring</td>
    <td>Pro tables (drag, sort, filter)</td>
    <td>Built-in (MIT)</td>
    <td>Build yourself</td>
    <td>Paid add-on</td>
    <td>Paid add-on</td>
  </tr>
  <tr>
    <td>Licensing</td>
    <td>Commercial-free license</td>
    <td>100% MIT</td>
    <td>MIT</td>
    <td>GPLv2+ or commercial</td>
    <td>GPLv2+ or commercial</td>
  </tr>
</table>
<h2>Choosing the right fit</h2>
<h3>ngx-tiptap</h3>
<p>Best if you want a thin directive over raw Tiptap and plan to design every UI piece yourself.</p>
<h3>CKEditor 5 &amp; TinyMCE</h3>
<p>Best if you need enterprise SLA contracts or paid compliance add-ons.</p>
<h3>/ATE</h3>
<p>Best if you want a Signal-native Angular 18+ editor on Tiptap v3 with pro UX under MIT.</p>
`;

@Component({
  selector: "app-compare-page",
  standalone: true,
  imports: [
    CommonModule,
    AngularTiptapEditorComponent,
    AteContentViewerComponent,
    AteTableOfContentsComponent,
    DocControlBarComponent,
  ],
  template: `
    <main class="living-page">
      <app-doc-control-bar
        hint="Live /ATE document · Click table headers to sort or filter the comparison"
        [isDirty]="isDirty()"
        [(mode)]="editorMode"
        [(locale)]="editorLocale"
        [(outputView)]="outputView"
        [outputContent]="liveOutput()"
        (resetDoc)="resetDocument()" />

      <div
        class="living-shell compare-shell"
        [class.mode-notion]="editorMode() === 'notion'"
        [class.mode-classic]="editorMode() === 'classic'">
        @defer (on immediate) {
          <angular-tiptap-editor
            #compareEditor
            id="compare-living-doc"
            [content]="compareDocHtml"
            [config]="editorConfig()"
            (editorCreated)="onEditorCreated()"
            (contentChange)="onContentChange()" />
        } @placeholder {
          <div class="ssr-fallback">
            <ate-content-viewer [html]="staticSsrHtml" [trusted]="true" />
          </div>
        }
      </div>

      <ate-table-of-contents
        editorId="compare-living-doc"
        [floating]="true"
        positionMode="fixed"
        position="right"
        variant="card"
        [hoverExpand]="true"
        [showTitle]="true" />
    </main>
  `,
  styles: [
    `
      .living-page {
        position: relative;
        width: 100%;
        padding-bottom: 1rem;
      }

      .compare-shell {
        --ate-h1-size: clamp(2.35rem, 4.3vw, 3.25rem);
        --ate-h1-weight: 700;
        --ate-h1-line-height: 1.08;
        --ate-h1-letter-spacing: -0.038em;
        --ate-h1-margin: 0.35em 0 0.4em 0;
        --ate-h2-size: clamp(1.55rem, 2.5vw, 2rem);
        --ate-h2-weight: 700;
        --ate-h2-line-height: 1.18;
        --ate-h2-letter-spacing: -0.028em;
        --ate-h2-margin: 4.5rem 0 1.25rem 0;
        --ate-h3-size: 1.12rem;
        --ate-h3-weight: 650;
        --ate-h3-margin: 0 0 0.45rem 0;
        --ate-p-size: 1rem;
        --ate-p-margin: 0.55em 0;
      }

      @media (min-width: 1024px) {
        .compare-shell.mode-notion ::ng-deep :is(.ProseMirror, .ate-content-viewer) {
          padding-top: 3rem;
        }
      }

      .compare-shell ::ng-deep :is(.ProseMirror, .ate-content-viewer) > h1 + p {
        max-width: 62ch;
        font-size: 1.08rem;
        line-height: 1.65;
        color: var(--doc-text-secondary);
        margin-bottom: 1.75rem;
      }

      .compare-shell ::ng-deep :is(.ProseMirror, .ate-content-viewer) > h2 {
        margin: 4.5rem 0 1.25rem;
        padding-top: 3rem;
        border-top: 1px solid var(--doc-border);
      }

      .compare-shell ::ng-deep :is(.ProseMirror, .ate-content-viewer) > h2:first-of-type {
        margin-top: 3.5rem;
        padding-top: 0;
        border-top: none;
      }

      /* Highlight the /ATE column inside the native ProseMirror Pro Table */
      .compare-shell ::ng-deep :is(.ProseMirror, .ate-content-viewer) table {
        font-size: 0.875rem;
        table-layout: fixed;
      }

      .compare-shell ::ng-deep .ProseMirror table th,
      .compare-shell ::ng-deep .ProseMirror table td {
        overflow-wrap: break-word;
        word-break: normal;
      }

      .compare-shell ::ng-deep .ProseMirror table th:nth-child(1),
      .compare-shell ::ng-deep .ProseMirror table td:nth-child(1) {
        width: 11%;
      }

      .compare-shell ::ng-deep .ProseMirror table th:nth-child(2),
      .compare-shell ::ng-deep .ProseMirror table td:nth-child(2) {
        width: 20%;
      }

      .compare-shell ::ng-deep .ProseMirror table th:nth-child(3),
      .compare-shell ::ng-deep .ProseMirror table td:nth-child(3) {
        width: 23%;
      }

      .compare-shell ::ng-deep .ProseMirror table th:nth-child(3) {
        box-shadow: inset 0 2px 0 var(--doc-primary);
        background: color-mix(in srgb, var(--doc-primary) 7%, var(--doc-surface-subtle));
      }

      .compare-shell ::ng-deep .ProseMirror table td:nth-child(3) {
        background: color-mix(in srgb, var(--doc-primary) 4%, transparent);
        font-weight: 500;
      }

      .compare-shell ::ng-deep .ProseMirror table .inline-pill {
        height: auto;
        min-height: 22px;
        padding: 3px 8px;
        font-size: 10.5px;
        white-space: nowrap;
      }

      /* Native /ATE multi-column row for recommendation cards */
      .compare-shell ::ng-deep :is(.ProseMirror, .ate-content-viewer) [data-ate-columns] {
        --ate-columns-gap: 1.25rem;
        margin: 1rem 0;
      }

      .compare-shell ::ng-deep :is(.ProseMirror, .ate-content-viewer) [data-ate-column] .ate-node-editableCard,
      .compare-shell ::ng-deep :is(.ProseMirror, .ate-content-viewer) [data-ate-column] .editable-card {
        height: 100%;
        margin: 0;
      }

      @media (min-width: 960px) {
        .compare-shell ::ng-deep :is(.ProseMirror, .ate-content-viewer) [data-ate-column] .editable-card {
          min-height: 272px;
        }
      }

      .compare-shell ::ng-deep .ProseMirror .tableWrapper {
        overflow-x: auto;
      }

      @media (max-width: 768px) {
        .compare-shell ::ng-deep .ProseMirror table {
          table-layout: auto;
          min-width: 680px;
        }
      }

      @media (max-width: 1360px) {
        ate-table-of-contents {
          display: none !important;
        }
      }
    `,
  ],
})
export class ComparePageComponent implements OnInit {
  private theme = inject(DocsThemeService);
  private seo = inject(SeoService);

  readonly compareEditor = viewChild<AngularTiptapEditorComponent>("compareEditor");

  readonly compareDocHtml = COMPARE_LIVING_HTML;
  readonly staticSsrHtml = COMPARE_SSR_HTML;

  readonly editorMode = signal<DocEditorMode>("notion");
  readonly editorLocale = signal<DocLocale>("en");
  readonly outputView = signal<DocOutputView>("none");
  readonly liveOutput = signal("");
  readonly isDirty = signal(false);

  private initialJsonSnapshot = "";
  private readonly customSlash = createDocsSlashCommands();
  private readonly customBubble = createDocsBubbleMenuCustomItems();

  readonly editorConfig = computed<AteEditorConfig>(() => {
    const isNotion = this.editorMode() === "notion";
    return {
      theme: this.theme.darkMode() ? "dark" : "light",
      locale: this.editorLocale(),
      mode: isNotion ? "seamless" : "classic",
      showToolbar: !isNotion,
      toolbar: {
        ...ATE_DEFAULT_TOOLBAR_CONFIG,
        highlight: true,
        table: true,
      },
      showBubbleMenu: true,
      bubbleMenu: {
        ...ATE_DEFAULT_BUBBLE_MENU_CONFIG,
        blockType: true,
        highlight: true,
        custom: this.customBubble,
      },
      enableSlashCommands: true,
      slashCommands: {
        ...ATE_DEFAULT_SLASH_COMMANDS_CONFIG,
        custom: this.customSlash,
      },
      blockControls: isNotion ? "inside" : "none",
      enableColumns: true,
      enableTableHandles: true,
      enableTableSort: true,
      enableTableFilter: true,
      paste: { office: "prompt", external: "prompt", markdown: true },
      angularNodes: [DOC_CALLOUT_NODE, HOME_METRIC_NODE, INLINE_PILL_NODE, EDITABLE_CARD_NODE],
    };
  });

  constructor() {
    effect(
      () => {
        if (this.outputView() !== "none") {
          this.syncOutput();
        }
      },
      { allowSignalWrites: true }
    );
  }

  ngOnInit() {
    this.seo.update(
      "Compare",
      "Factual comparison of @flogeez/angular-tiptap-editor vs ngx-tiptap, CKEditor 5, and TinyMCE for Angular."
    );
  }

  onEditorCreated() {
    const editor = this.compareEditor()?.editor();
    if (!editor) {
      return;
    }
    this.initialJsonSnapshot = JSON.stringify(editor.getJSON());
    this.isDirty.set(false);
    this.syncOutput();
  }

  onContentChange() {
    const editor = this.compareEditor()?.editor();
    if (!editor) {
      return;
    }
    if (this.initialJsonSnapshot) {
      this.isDirty.set(JSON.stringify(editor.getJSON()) !== this.initialJsonSnapshot);
    }
    this.syncOutput();
  }

  resetDocument() {
    const editor = this.compareEditor()?.editor();
    if (!editor) {
      return;
    }
    editor.commands.setContent(this.compareDocHtml);
    this.initialJsonSnapshot = JSON.stringify(editor.getJSON());
    this.isDirty.set(false);
    this.syncOutput();
  }

  private syncOutput() {
    const editor = this.compareEditor()?.editor();
    if (!editor) {
      return;
    }
    const view = this.outputView();
    if (view === "markdown") {
      this.liveOutput.set(serializeLivingDocumentToMarkdown(editor));
    } else if (view === "json") {
      this.liveOutput.set(JSON.stringify(editor.getJSON(), null, 2));
    }
  }
}
