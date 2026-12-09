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
import { HOME_HERO_ACTIONS_NODE } from "../nodes/home-hero-actions-node.component";
import { INLINE_PILL_NODE } from "../nodes/inline-pill-node.component";
import { DOC_CALLOUT_NODE } from "../nodes/doc-callout-node.component";
import { HOME_METRIC_NODE } from "../nodes/home-metric-node.component";
import { EDITABLE_CARD_NODE } from "../nodes/editable-card-node.component";
import { PASTE_LAB_NODE } from "../nodes/paste-lab-node.component";
import { ARCHITECTURE_PIPELINE_NODE } from "../nodes/architecture-pipeline-node.component";
import {
  createDocsBubbleMenuCustomItems,
  createDocsSlashCommands,
} from "../utils/docs-editor-extensions";

const HOME_LIVING_HTML = `
<p><span data-component="inlinePill" data-label="Tiptap v3" data-tone="blue"></span> <span data-component="inlinePill" data-label="Angular 18+ Signals" data-tone="slate"></span> <span data-component="inlinePill" data-label="100% MIT" data-tone="green"></span></p>
<h1>The rich-text editor<br />Angular deserves.</h1>
<p>Signal-native rich text editing for Angular 18+ with clean <mark>Word &amp; Excel paste</mark>, editable Angular components inside the document tree, and pro tables — zero API keys.</p>
<div data-component="homeHeroActions"></div>
<div data-component="docCallout" data-type="tip">You are inside <strong>/ATE</strong> right now. Edit any text, click this callout icon to switch style, select words for fonts &amp; colors, drag blocks from the left, or type <code>/</code> to insert Angular Nodes.</div>
<div data-component="homeMetric" data-status="shipped" data-votes="24"><strong>Inline-Editable Angular Node</strong> — cycle the status pill, increment the counter, or edit this text directly (<code>Ctrl+Z</code> undoable).</div>

<h2>Try every capability live</h2>
<p>No static mockups below — every element is a real ProseMirror block or Angular Node persisted in this document. Edit freely and press <code>Ctrl+Z</code>.</p>

<div data-component="homeMetric" data-status="review" data-votes="16"><strong>Custom Slash Commands</strong> — type <code>/card</code>, <code>/status</code>, <code>/callout</code>, <code>/pill</code>, or <code>/paste</code> on any new line.</div>

<div data-component="editableCard" data-kicker="contentMode: block" data-tone="dark" data-route="/docs/angular-nodes" data-link-label="Angular Nodes guide">
  <h3>Real Angular components as editable containers</h3>
  <p>This dark card is an <code>AteAngularNodeView</code> with <code>contentMode: "block"</code>. Add paragraphs, toggle tasks, or switch its tone in the header above — all tracked by ProseMirror history.</p>
  <ul data-type="taskList">
    <li data-type="taskItem" data-checked="true"><p>Standalone Angular 18+ component with DI &amp; Signals</p></li>
    <li data-type="taskItem" data-checked="true"><p>Click <strong>Dark / Cobalt / Surface</strong> above to change node attributes</p></li>
    <li data-type="taskItem" data-checked="false"><p>Try typing <code>/</code> right here or toggling this task item</p></li>
  </ul>
</div>

<h3>Pro tables — drag, sort &amp; filter</h3>
<p>Hover any row or column edge for drag handles, click column headers to sort dates and budgets, or apply multi-column filters — shipped under MIT.</p>
<table>
  <tr>
    <th>Deliverable</th>
    <th>Module</th>
    <th>Target</th>
    <th>Budget (€)</th>
    <th>Status</th>
  </tr>
  <tr>
    <td>Row &amp; column drag handles</td>
    <td>Tables</td>
    <td>2026-04-12</td>
    <td>12 500</td>
    <td>Shipped</td>
  </tr>
  <tr>
    <td>Typed sort &amp; multi-column filters</td>
    <td>Tables</td>
    <td>2026-04-18</td>
    <td>9 800</td>
    <td>Shipped</td>
  </tr>
  <tr>
    <td>Keep / Merge / Clean up paste prompt</td>
    <td>Clipboard</td>
    <td>2026-04-24</td>
    <td>7 400</td>
    <td>Shipped</td>
  </tr>
  <tr>
    <td>SSR HTML viewer (&lt;ate-content-viewer&gt;)</td>
    <td>Performance</td>
    <td>2026-05-02</td>
    <td>11 200</td>
    <td>In review</td>
  </tr>
  <tr>
    <td>Multi-image selection &amp; batch resize</td>
    <td>Media</td>
    <td>2026-05-09</td>
    <td>6 900</td>
    <td>Shipped</td>
  </tr>
</table>

<h3>Word &amp; Excel paste — live prompt</h3>
<div data-component="pasteLab">
  <p>Click <strong>Copy Word/Docs HTML</strong> in the bar above, click right here, and press <code>Ctrl+V</code> to trigger the real <strong>Keep | Merge | Clean up</strong> prompt.</p>
</div>

<h3>Multi-image selection &amp; batch resize</h3>
<p>Hold <strong>Ctrl</strong> (or <strong>Cmd</strong>) and click both images to resize them together in one transaction, or click one image for the <code>33% / 50% / 100%</code> presets.</p>
<p><img src="https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&h=460&fit=crop" alt="Alpine mountain ridge at sunrise" width="495" /><img src="https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800&h=460&fit=crop" alt="Misty forest valley" width="495" /></p>

<h2>One package, zero paywalls</h2>
<p>Inspect how Word cleanup, Angular DI nodes, lossless Markdown, and zero-JS SSR fit together, or jump straight into any module guide.</p>
<div data-component="architecturePipeline" data-active-lane="nodes"></div>
`;

const HOME_SSR_HTML = `
<h1>The rich-text editor Angular deserves.</h1>
<p>Signal-native rich text editing for Angular 18+ with clean Word &amp; Excel paste, editable Angular components inside the document tree, and pro tables — zero API keys.</p>
<p><code>npm install @flogeez/angular-tiptap-editor</code></p>
<h2>Try every capability live</h2>
<ul>
  <li>Inline and block-editable Angular Nodes via AteAngularNodeView</li>
  <li>Pro tables with drag handles, typed sorting, and multi-column filters</li>
  <li>Word &amp; Excel paste with Keep / Merge / Clean up prompt</li>
  <li>Multi-image batch resize and custom slash commands</li>
</ul>
<h2>One package, zero paywalls</h2>
<ul>
  <li>Pro tables, Office &amp; Markdown paste, Angular Nodes, Lossless Markdown</li>
  <li>Slash commands &amp; Turn Into, Multi-image resize, Reactive Forms &amp; SSR, Theming, TOC &amp; i18n</li>
</ul>
`;

@Component({
  selector: "app-home-page",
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
      <div class="hero-atmosphere" aria-hidden="true"></div>

      <app-doc-control-bar
        hint="Live /ATE document · Edit any text, drag blocks, or type /"
        [wordCount]="wordCount()"
        [isDirty]="isDirty()"
        [(mode)]="editorMode"
        [(locale)]="editorLocale"
        [(outputView)]="outputView"
        [outputContent]="liveOutput()"
        (resetDoc)="resetDocument()" />

      <div
        class="living-shell home-shell"
        [class.mode-notion]="editorMode() === 'notion'"
        [class.mode-classic]="editorMode() === 'classic'">
        @defer (on idle) {
          <angular-tiptap-editor
            #liveEditor
            id="home-living-doc"
            [content]="livingDocHtml"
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
        editorId="home-living-doc"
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
      .living-page {
        position: relative;
        width: 100%;
        padding-bottom: 2.5rem;
      }

      /* Subtle cobalt atmospheric glow + fading dot grid (zero violet) */
      .hero-atmosphere {
        position: absolute;
        inset: 0 0 auto 0;
        height: 460px;
        pointer-events: none;
        background:
          radial-gradient(
            ellipse 65% 55% at 50% -10%,
            color-mix(in srgb, var(--doc-primary) 9%, transparent),
            transparent 72%
          ),
          radial-gradient(
            circle at 1px 1px,
            color-mix(in srgb, var(--doc-text) 7%, transparent) 1px,
            transparent 0
          );
        background-size:
          100% 100%,
          28px 28px;
        -webkit-mask-image: radial-gradient(ellipse 80% 70% at 50% 0%, #000 30%, transparent 100%);
        mask-image: radial-gradient(ellipse 80% 70% at 50% 0%, #000 30%, transparent 100%);
      }

      .home-shell {
        --ate-h1-size: clamp(2.55rem, 5.2vw, 4.05rem);
        --ate-h1-weight: 700;
        --ate-h1-line-height: 1.04;
        --ate-h1-letter-spacing: -0.045em;
        --ate-h1-margin: 0.35em 0 0.35em 0;
        --ate-h2-size: clamp(1.5rem, 2.7vw, 2.05rem);
        --ate-h2-weight: 700;
        --ate-h2-line-height: 1.15;
        --ate-h2-letter-spacing: -0.03em;
        --ate-h2-margin: 3.25rem 0 0.75rem 0;
        --ate-h3-size: 1.18rem;
        --ate-h3-weight: 650;
        --ate-h3-margin: 2rem 0 0.45rem 0;
        --ate-p-size: 1.04rem;
        --ate-p-margin: 0.6em 0;
      }

      /* Keep the Hero cleanly alone on Screen 1 on desktop viewports */
      @media (min-width: 1024px) {
        .home-shell.mode-notion ::ng-deep .ProseMirror {
          padding-top: 2.75rem;
        }
        .home-shell.mode-notion ::ng-deep .ProseMirror > h2:first-of-type {
          margin-top: 21rem;
        }
      }

      /* Clean side-by-side layout for multi-image resize demo */
      @media (min-width: 768px) {
        .home-shell ::ng-deep .ProseMirror .resizable-image-wrapper:not([style*="justify-content"]) {
          display: inline-block !important;
          width: auto !important;
          max-width: 100%;
          vertical-align: top;
          margin: 0.5rem 16px 0.5rem 0;
        }
      }

      .home-shell ::ng-deep .ProseMirror img {
        border-radius: 10px;
      }

      @media (max-width: 1360px) {
        ate-table-of-contents {
          display: none !important;
        }
      }
    `,
  ],
})
export class HomePageComponent implements OnInit {
  private theme = inject(DocsThemeService);
  private seo = inject(SeoService);

  readonly liveEditor = viewChild<AngularTiptapEditorComponent>("liveEditor");

  readonly livingDocHtml = HOME_LIVING_HTML;
  readonly staticSsrHtml = HOME_SSR_HTML;

  readonly editorMode = signal<DocEditorMode>("notion");
  readonly editorLocale = signal<DocLocale>("en");
  readonly outputView = signal<DocOutputView>("none");
  readonly liveOutput = signal("");
  readonly wordCount = signal(182);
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
        fontFamily: true,
        fontSize: true,
        highlight: true,
        highlightPicker: true,
        textColor: true,
        taskList: true,
        table: true,
        image: true,
      },
      showBubbleMenu: true,
      bubbleMenu: {
        ...ATE_DEFAULT_BUBBLE_MENU_CONFIG,
        blockType: true,
        fontFamily: true,
        fontSize: true,
        highlight: true,
        highlightPicker: true,
        textColor: true,
        custom: this.customBubble,
      },
      enableSlashCommands: true,
      slashCommands: {
        ...ATE_DEFAULT_SLASH_COMMANDS_CONFIG,
        tableOfContents: true,
        custom: this.customSlash,
      },
      blockControls: isNotion ? "inside" : "none",
      enableTableHandles: true,
      enableTableSort: true,
      enableTableFilter: true,
      enableImageMultiSelect: true,
      imageSizes: { small: "33%", medium: "50%", large: "100%" },
      paste: { office: "prompt", external: "prompt", markdown: true },
      angularNodes: [
        HOME_HERO_ACTIONS_NODE,
        INLINE_PILL_NODE,
        DOC_CALLOUT_NODE,
        HOME_METRIC_NODE,
        EDITABLE_CARD_NODE,
        PASTE_LAB_NODE,
        ARCHITECTURE_PIPELINE_NODE,
      ],
    };
  });

  constructor() {
    effect(
      () => {
        if (this.outputView() !== "none") {
          this.syncTelemetry();
        }
      },
      { allowSignalWrites: true }
    );
  }

  ngOnInit() {
    this.seo.update(
      "/ATE — Angular Tiptap Editor",
      "Signal-based rich-text editor for Angular 18+ built on Tiptap v3. Clean Word/Excel paste, Angular Nodes, and pro tables under MIT."
    );
  }

  onEditorCreated() {
    const editor = this.liveEditor()?.editor();
    if (!editor) {
      return;
    }
    this.initialJsonSnapshot = JSON.stringify(editor.getJSON());
    this.isDirty.set(false);
    this.syncTelemetry();
  }

  onContentChange() {
    const editor = this.liveEditor()?.editor();
    if (!editor) {
      return;
    }
    if (this.initialJsonSnapshot) {
      this.isDirty.set(JSON.stringify(editor.getJSON()) !== this.initialJsonSnapshot);
    }
    this.syncTelemetry();
  }

  resetDocument() {
    const editor = this.liveEditor()?.editor();
    if (!editor) {
      return;
    }
    editor.commands.setContent(this.livingDocHtml);
    this.initialJsonSnapshot = JSON.stringify(editor.getJSON());
    this.isDirty.set(false);
    this.syncTelemetry();
  }

  private syncTelemetry() {
    const editor = this.liveEditor()?.editor();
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
