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
import { serializeLivingDocumentToMarkdown } from "../utils/docs-markdown.utils";
import { openSlashMenuBelowIntro } from "../utils/docs-slash.utils";
import { DocsCodeHighlightExtension } from "../utils/docs-code-highlight.extension";
import { DocSourceSwapComponent } from "../components/doc-source-swap.component";

const HOME_LIVING_HTML = `
<h1>A rich-text editor for Angular, in one component.</h1>
<p>Tables you can sort and filter, clean paste from Word, Markdown in and out, and your own Angular components inside the text. Built on Tiptap 3 for Angular 18 and later, MIT licensed, no API key.</p>
<div data-component="homeHeroActions"></div>
<div data-component="homeSlashKey"></div>

<h2>Your components, inside the text</h2>
<p>The card below is an Angular component. It keeps its signals and its injected services, and the text inside it is part of the document: edit it, add a task, switch its color in the corner. Undo works on all of it, and it is saved with the HTML.</p>
<div data-component="editableCard" data-kicker="Angular component" data-tone="dark" data-route="/docs/angular-nodes" data-link-label="How to build one">
  <h3>Launch checklist</h3>
  <p>Everything in this card can be edited, like the rest of the page.</p>
  <ul data-type="taskList">
    <li data-type="taskItem" data-checked="true"><p>Write the release notes</p></li>
    <li data-type="taskItem" data-checked="true"><p>Switch the card color from its corner</p></li>
    <li data-type="taskItem" data-checked="false"><p>Type <code>/</code> here to add a block inside the card</p></li>
  </ul>
</div>

<h2>Tables that sort and filter</h2>
<p>Open a column menu to sort by date, number or text, or to filter rows: try keeping only the confirmed events. Filters only hide rows on screen, the saved document does not change. Hover the edge of a row or a column to move it, insert next to it or delete it.</p>
<p>Other editors often sell these table tools as a paid plugin. Here they come with the MIT package.</p>
<table>
  <tr>
    <th>Event</th>
    <th>City</th>
    <th>Date</th>
    <th>Seats</th>
    <th>Status</th>
  </tr>
  <tr><td>Angular Day</td><td>Lyon</td><td>2026-03-12</td><td>420</td><td>Confirmed</td></tr>
  <tr><td>Frontend Summit</td><td>Berlin</td><td>2026-01-28</td><td>1 200</td><td>Confirmed</td></tr>
  <tr><td>Web Craft</td><td>Lisbon</td><td>2026-05-07</td><td>650</td><td>Pending</td></tr>
  <tr><td>Signals Meetup</td><td>Paris</td><td>2026-02-03</td><td>80</td><td>Confirmed</td></tr>
  <tr><td>Editor Camp</td><td>Madrid</td><td>2026-04-19</td><td>300</td><td>Pending</td></tr>
</table>

<h2>Blocks side by side</h2>
<p>Type <code>/2col</code> on an empty line, or drag a block to the edge of another one. Drag the line between the two columns below to resize them, and double-click it to make them equal again. On a phone, they stack.</p>
<div data-ate-columns>
  <div data-ate-column>
    <h3>Classic</h3>
    <p>A toolbar above the text, for forms and back offices.</p>
    <p><img src="/assets/ate-preview-light.svg" alt="The editor in Classic mode, with its toolbar, in the light theme" /></p>
  </div>
  <div data-ate-column>
    <h3>Notion</h3>
    <p>No toolbar, a <code>/</code> menu instead, for long documents.</p>
    <p><img src="/assets/ate-preview-dark.svg" alt="The editor in Notion mode, without a toolbar, in the dark theme" /></p>
  </div>
</div>
<p>Hold Ctrl (Cmd on a Mac) and click both images: they resize together, in one step you can undo.</p>

<h2>Paste from Word without the mess</h2>
<p>Word, Excel and Google Docs bring their own fonts, colors and spacing. The editor cleans up Office markup, then keeps what you choose. It can also ask after each paste, without taking the focus away from the writer.</p>
<div data-component="pasteLab">
  <p>Copy the sample from the bar above, click on this line and paste.</p>
</div>

<h2>How it works</h2>
<p>Everything goes through one document. Content comes in from a paste, your components or Markdown, and leaves as HTML, JSON, Markdown, or a page rendered on the server. Pick a step to see what happens.</p>
<div data-component="architecturePipeline" data-active-lane="paste"></div>

<h2>Set up in three steps</h2>
<h3>1. Install the package</h3>
<pre><code class="language-bash">npm install @flogeez/angular-tiptap-editor</code></pre>
<h3>2. Add the stylesheet and the provider</h3>
<p>The stylesheet goes in <code>angular.json</code>:</p>
<pre><code class="language-json">"styles": ["node_modules/@flogeez/angular-tiptap-editor/styles/index.css"]</code></pre>
<p>The provider goes in <code>app.config.ts</code>:</p>
<pre><code class="language-typescript">export const appConfig: ApplicationConfig = {
  providers: [provideAteEditor()],
};</code></pre>
<h3>3. Put the editor in a component</h3>
<pre><code class="language-typescript">import { Component, signal } from "@angular/core";
import { AngularTiptapEditorComponent } from "@flogeez/angular-tiptap-editor";

@Component({
  selector: "app-note",
  standalone: true,
  imports: [AngularTiptapEditorComponent],
  template: \`&lt;angular-tiptap-editor [content]="html()" (contentChange)="html.set($event)" /&gt;\`,
})
export class NoteComponent {
  readonly html = signal("&lt;p&gt;Hello&lt;/p&gt;");
}</code></pre>
<p>The <a href="/docs/getting-started">installation guide</a> covers icons and options, and the <a href="/playground">playground</a> writes the config for you.</p>

<h2>Fits in your Angular app</h2>
<h3>A form control</h3>
<p>Bind the editor like any input, with validators and the disabled state.</p>
<pre><code class="language-typescript">content = new FormControl("", Validators.required);</code></pre>
<pre><code class="language-html">&lt;angular-tiptap-editor [formControl]="content" /&gt;</code></pre>
<h3>Images on your server</h3>
<p>Give the editor an upload function, and images are saved as URLs instead of base64. It can return a Promise or an Observable, so <code>HttpClient</code> works as is.</p>
<pre><code class="language-typescript">private http = inject(HttpClient);

uploadHandler: AteImageUploadHandler = ctx =&gt; {
  const body = new FormData();
  body.append("image", ctx.file);
  return this.http
    .post&lt;{ url: string }&gt;("/api/upload", body)
    .pipe(map(res =&gt; ({ src: res.url })));
};</code></pre>
<pre><code class="language-html">&lt;angular-tiptap-editor [imageUploadHandler]="uploadHandler" /&gt;</code></pre>
<h3>Your own commands in the / menu</h3>
<p>An item of the <code>/</code> menu gets the Tiptap editor, so it can insert a template, call your API or open a dialog.</p>
<pre><code class="language-typescript">config: AteEditorConfig = {
  slashCommands: {
    ...ATE_DEFAULT_SLASH_COMMANDS_CONFIG,
    custom: [
      {
        title: "Meeting notes",
        description: "Insert a meeting template",
        icon: "description",
        keywords: ["meeting", "notes"],
        command: editor =&gt;
          editor.chain().focus()
            .insertContent("&lt;h2&gt;Meeting notes&lt;/h2&gt;&lt;ul&gt;&lt;li&gt;Agenda&lt;/li&gt;&lt;/ul&gt;")
            .run(),
      },
    ],
  },
};</code></pre>

<h3>Your own toolbar</h3>
<p>The editor exposes its state as a signal: the block under the caret, the marks, what can be undone. Select a few words of this paragraph, some <strong>bold</strong>, some <em>italic</em> or the <a href="/docs/programmatic-control">link</a>, and the line below follows.</p>
<div data-component="homeStateLine"></div>
<pre><code class="language-typescript">private registry = inject(AteEditorRegistry);

state = computed(() =&gt; this.registry.get("notes")?.stateSignal());
// state()?.marks.bold, state()?.selection.from, state()?.can.undo</code></pre>

<h2>Also in the box</h2>
<ul>
  <li><p><a href="/docs/markdown">Markdown</a>: load and export without losing colors or image sizes.</p></li>
  <li><p><a href="/docs/images">Images</a>: resize several at once, limit file types and sizes, load images behind a token.</p></li>
  <li><p><a href="/docs/ssr-viewer">Saved content</a>: display HTML on the server without loading the editor.</p></li>
  <li><p><a href="/docs/theming-i18n">Theming and languages</a>: CSS variables, dark mode and 6 languages.</p></li>
</ul>
<p>Choosing between editors? See <a href="/compare">how /ATE compares</a> with ngx-tiptap, CKEditor 5 and TinyMCE.</p>
<p>Every page of this site is written in Markdown and displayed by /ATE, the guides included.</p>
`;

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
        [(locale)]="editorLocale"
        [(outputView)]="outputView"
        [(split)]="splitView"
        (localePicked)="showTranslatedMenu()"
        (resetDoc)="resetDocument()" />

      <app-doc-source-swap
        [view]="outputView()"
        [source]="liveOutput()"
        [split]="splitView()"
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
  private injector = inject(Injector);

  readonly liveEditor = viewChild<AngularTiptapEditorComponent>("liveEditor");

  readonly livingDocHtml = HOME_LIVING_HTML;
  readonly staticSsrHtml = HOME_SSR_HTML;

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
      blockControls: isNotion ? "inside" : "none",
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
      "A rich-text editor for Angular 18+, built on Tiptap 3: sortable tables, clean paste from Word, Markdown and your own Angular components in the text. MIT licensed."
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

  /** After a language change, open the block menu so the translated labels show at once. */
  showTranslatedMenu() {
    this.outputView.set("none");
    this.splitView.set(false);
    afterNextRender(
      () => {
        const editor = this.liveEditor()?.editor();
        if (editor) {
          openSlashMenuBelowIntro(editor);
        }
      },
      { injector: this.injector }
    );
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
    const view = this.outputView();
    if (view === "markdown") {
      this.liveOutput.set(serializeLivingDocumentToMarkdown(editor));
    } else if (view === "json") {
      this.liveOutput.set(JSON.stringify(editor.getJSON(), null, 2));
    }
  }
}
