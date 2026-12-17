import {
  Component,
  computed,
  inject,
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
import { HOME_HERO_ACTIONS_NODE } from "../nodes/home-hero-actions-node.component";
import { HOME_STATE_LINE_NODE } from "../nodes/home-state-line-node.component";
import { HOME_SLASH_KEY_NODE } from "../nodes/home-slash-key-node.component";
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
import { LivingAngularShell } from "../utils/living-source.utils";
import { DocsCodeHighlightExtension } from "../utils/docs-code-highlight.extension";
import { DocSourceSwapComponent } from "../components/doc-source-swap.component";
import { DocsLocaleService, getHomeLivingHtml } from "./home-content";

const HOME_SSR_HTML = `
<h1>A rich-text editor for Angular, in one component.</h1>
<p>Tables you can sort and filter, clean paste from Word, Markdown in and out, and your own Angular components inside the text. Built on Tiptap 3 for Angular 18 and later, MIT licensed, no API key.</p>
<p><code>npm install @flogeez/angular-tiptap-editor</code></p>
<h2>Your components, inside the text</h2>
<p>Angular components keep their signals and injected services inside the document. Undo works on them, and they are saved with the HTML.</p>
<h2>Tables that sort and filter</h2>
<p>Sort by date, number or text, filter rows, and move rows and columns from handles. Other editors often sell these tools as a paid plugin: here they come with the MIT package.</p>
<h2>Blocks side by side</h2>
<p>Put 2 to 4 resizable columns side by side with <code>/2col</code> or by dragging a block. They stack on phones. Ctrl+click several images to resize them together.</p>
<h2>Paste from Word without the mess</h2>
<p>Office markup is cleaned up, and you choose what formatting is kept.</p>
<h2>How it works</h2>
<p>Content comes in from a paste, your components or Markdown, and leaves as HTML, JSON, Markdown, or a page rendered on the server.</p>
<h2>Set up in three steps</h2>
<h3>1. Install the package</h3>
<pre><code>npm install @flogeez/angular-tiptap-editor</code></pre>
<h3>2. Add the stylesheet and the provider</h3>
<p>The stylesheet goes in <code>angular.json</code> and <code>provideAteEditor()</code> in <code>app.config.ts</code>.</p>
<h3>3. Put the editor in a component</h3>
<pre><code>&lt;angular-tiptap-editor [content]="html()" (contentChange)="html.set($event)" /&gt;</code></pre>
<h2>Fits in your Angular app</h2>
<p>A form control with validators, image upload to your own server, your own commands in the <code>/</code> menu, and the editor state as a signal for your own toolbar.</p>
<h2>Also in the box</h2>
<ul>
  <li>Markdown, images, server-side display, theming and 6 languages.</li>
</ul>
<p>Choosing between editors? See <a href="/compare">how /ATE compares</a>.</p>
<p>Every page of this site is written in Markdown and displayed by /ATE, the guides included.</p>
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
    DocSourceSwapComponent,
  ],
  template: `
    <main class="living-page">
      <div class="hero-atmosphere" aria-hidden="true"></div>

      <app-doc-control-bar
        hint="This page is a live editor"
        [isDirty]="isDirty()"
        [(mode)]="editorMode"
        [locale]="editorLocale()"
        (localeChange)="onLocaleChange($event)"
        [(outputView)]="outputView"
        (resetDoc)="resetDocument()" />

      <app-doc-source-swap
        [view]="outputView()"
        [angularShell]="angularShell()"
        [editor]="liveEditor()?.editor() ?? null">
        <div
          class="living-shell home-shell"
          [class.mode-notion]="editorMode() === 'notion'"
          [class.mode-classic]="editorMode() === 'classic'">
          @defer (on immediate) {
            <angular-tiptap-editor
              #liveEditor
              id="home-living-doc"
              editorId="home-living-doc"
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
      </app-doc-source-swap>

      <ate-table-of-contents
        [class.toc-away]="outputView() !== 'none'"
        editor="home-living-doc"
        [floating]="true"
        positionMode="fixed"
        position="right"
        variant="minimal"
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

      /* Soft blue glow and a dot grid behind the title, fading out downwards */
      .hero-atmosphere {
        position: absolute;
        inset: 0 0 auto 0;
        height: 520px;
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
export class HomePageComponent implements OnInit {
  private theme = inject(DocsThemeService);
  private seo = inject(SeoService);
  private docsLocale = inject(DocsLocaleService);

  readonly liveEditor = viewChild<AngularTiptapEditorComponent>("liveEditor");

  readonly livingDocHtml = getHomeLivingHtml("en");
  readonly staticSsrHtml = HOME_SSR_HTML;

  readonly editorMode = signal<DocEditorMode>("notion");
  readonly editorLocale = signal<DocLocale>("en");
  readonly outputView = signal<DocOutputView>("none");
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
      tiptapExtensions: [DocsCodeHighlightExtension],
      enableSlashCommands: true,
      slashCommands: {
        ...ATE_DEFAULT_SLASH_COMMANDS_CONFIG,
        tableOfContents: true,
        custom: this.customSlash,
      },
      blockControls: isNotion ? "outside" : "none",
      enableColumns: true,
      enableTableHandles: true,
      enableTableSort: true,
      enableTableFilter: true,
      enableImageMultiSelect: true,
      imageSizes: { small: "33%", medium: "50%", large: "100%" },
      paste: { office: "prompt", external: "prompt", markdown: true },
      angularNodes: [
        HOME_HERO_ACTIONS_NODE,
        HOME_SLASH_KEY_NODE,
        HOME_STATE_LINE_NODE,
        INLINE_PILL_NODE,
        DOC_CALLOUT_NODE,
        HOME_METRIC_NODE,
        EDITABLE_CARD_NODE,
        PASTE_LAB_NODE,
        ARCHITECTURE_PIPELINE_NODE,
      ],
    };
  });

  /** The Angular view writes out this page's component, with the config its editor runs. */
  readonly angularShell = computed<LivingAngularShell>(() => ({
    selector: "app-home",
    className: "HomeComponent",
    config: this.editorConfig(),
  }));

  ngOnInit() {
    this.docsLocale.setLocale(this.editorLocale());
    this.seo.update(
      "/ATE — Angular Tiptap Editor",
      "A rich-text editor for Angular 18+, built on Tiptap 3: sortable tables, clean paste from Word, Markdown and your own Angular components in the text. MIT licensed."
    );
  }

  onLocaleChange(locale: DocLocale) {
    if (locale === this.editorLocale()) {
      return;
    }
    this.editorLocale.set(locale);
    this.docsLocale.setLocale(locale);
    const cmp = this.liveEditor();
    const editor = cmp?.editor();
    if (cmp && editor) {
      cmp.setContent(getHomeLivingHtml(locale), { resetHistory: true });
      this.initialJsonSnapshot = JSON.stringify(editor.getJSON());
      this.isDirty.set(false);
    }
  }

  onEditorCreated() {
    const editor = this.liveEditor()?.editor();
    if (!editor) {
      return;
    }
    this.initialJsonSnapshot = JSON.stringify(editor.getJSON());
    this.isDirty.set(false);
  }

  onContentChange() {
    const editor = this.liveEditor()?.editor();
    if (!editor) {
      return;
    }
    if (this.initialJsonSnapshot) {
      this.isDirty.set(JSON.stringify(editor.getJSON()) !== this.initialJsonSnapshot);
    }
  }

  resetDocument() {
    const editor = this.liveEditor()?.editor();
    if (!editor) {
      return;
    }
    editor.commands.setContent(getHomeLivingHtml(this.editorLocale()));
    this.initialJsonSnapshot = JSON.stringify(editor.getJSON());
    this.isDirty.set(false);
  }
}
