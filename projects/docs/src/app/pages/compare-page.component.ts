import {
  afterNextRender,
  Component,
  computed,
  effect,
  inject,
  Injector,
  OnInit,
  signal,
  viewChild,
} from "@angular/core";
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
import { openSlashMenuBelowIntro } from "../utils/docs-slash.utils";
import { DocSourceSwapComponent } from "../components/doc-source-swap.component";

const COMPARE_LIVING_HTML = `
<h1>Compare editors</h1>
<p>How /ATE compares with the rich-text editors most used in Angular apps: ngx-tiptap, CKEditor 5 and TinyMCE. The table is an /ATE table: filter it by group from the column menu, or reorder rows by their handle to put your criteria first.</p>

<h2>Feature by feature</h2>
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

<h2>Which one to pick</h2>
<div data-ate-columns>
  <div data-ate-column>
    <div data-component="editableCard" data-kicker="Thin wrapper" data-tone="surface">
      <h3>ngx-tiptap</h3>
      <p>Pick it if you want plain Tiptap in Angular and plan to build the toolbar, menus, paste handling and table tools yourself.</p>
    </div>
  </div>
  <div data-ate-column>
    <div data-component="editableCard" data-kicker="Commercial support" data-tone="surface">
      <h3>CKEditor 5 and TinyMCE</h3>
      <p>Pick them if you need a support contract, track changes or Word and PDF export, and have the budget for their commercial plans.</p>
    </div>
  </div>
  <div data-ate-column>
    <div data-component="editableCard" data-kicker="MIT licensed" data-tone="accent" data-route="/docs/getting-started" data-link-label="Install /ATE">
      <h3>/ATE</h3>
      <p>Pick it if you want a finished editor for Angular 18 and later, with sortable tables, clean paste from Word and your own components in the text, free.</p>
    </div>
  </div>
</div>
`;

const COMPARE_SSR_HTML = `
<h1>Compare editors</h1>
<p>How /ATE compares with ngx-tiptap, CKEditor 5 and TinyMCE.</p>
<h2>Feature by feature</h2>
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
<h2>Which one to pick</h2>
<h3>ngx-tiptap</h3>
<p>Pick it if you want plain Tiptap in Angular and plan to build the interface yourself.</p>
<h3>CKEditor 5 and TinyMCE</h3>
<p>Pick them if you need a support contract or their commercial add-ons.</p>
<h3>/ATE</h3>
<p>Pick it if you want a finished editor for Angular 18 and later, free under the MIT license.</p>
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
    DocSourceSwapComponent,
  ],
  template: `
    <main class="living-page">
      <app-doc-control-bar
        hint="This page is a live editor"
        [isDirty]="isDirty()"
        [(mode)]="editorMode"
        [(locale)]="editorLocale"
        [(outputView)]="outputView"
        [(split)]="splitView"
        (localePicked)="showTranslatedMenu()"
        (resetDoc)="resetDocument()" />

      <app-doc-source-swap
        [view]="outputView()"
        [source]="liveOutput()"
        [split]="splitView()"
        [editor]="compareEditor()?.editor() ?? null">
        <div
          class="living-shell compare-shell"
          [class.mode-notion]="editorMode() === 'notion'"
          [class.mode-classic]="editorMode() === 'classic'">
          @defer (on immediate) {
            <angular-tiptap-editor
              #compareEditor
              id="compare-living-doc"
              editorId="compare-living-doc"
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
      </app-doc-source-swap>

      <ate-table-of-contents
        [class.toc-away]="outputView() !== 'none'"
        editor="compare-living-doc"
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

      ate-table-of-contents.toc-away {
        display: none !important;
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
  private injector = inject(Injector);

  readonly compareEditor = viewChild<AngularTiptapEditorComponent>("compareEditor");

  readonly compareDocHtml = COMPARE_LIVING_HTML;
  readonly staticSsrHtml = COMPARE_SSR_HTML;

  readonly editorMode = signal<DocEditorMode>("notion");
  readonly editorLocale = signal<DocLocale>("en");
  readonly outputView = signal<DocOutputView>("none");
  readonly splitView = signal(false);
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
      "How /ATE compares with ngx-tiptap, CKEditor 5 and TinyMCE for Angular rich-text editing."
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

  /** After a language change, open the block menu so the translated labels show at once. */
  showTranslatedMenu() {
    this.outputView.set("none");
    this.splitView.set(false);
    afterNextRender(
      () => {
        const editor = this.compareEditor()?.editor();
        if (editor) {
          openSlashMenuBelowIntro(editor);
        }
      },
      { injector: this.injector }
    );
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
