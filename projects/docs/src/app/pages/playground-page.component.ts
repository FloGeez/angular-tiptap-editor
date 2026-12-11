import {
  Component,
  computed,
  effect,
  inject,
  OnDestroy,
  OnInit,
  signal,
  viewChild,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormControl, ReactiveFormsModule, Validators } from "@angular/forms";
import {
  AngularTiptapEditorComponent,
  AteContentViewerComponent,
  AteEditorConfig,
  AteEditorRegistry,
  AteIconRegistry,
  AteTableOfContentsComponent,
  ATE_DEFAULT_BUBBLE_MENU_CONFIG,
  ATE_DEFAULT_SLASH_COMMANDS_CONFIG,
  ATE_DEFAULT_TOOLBAR_CONFIG,
} from "angular-tiptap-editor";
import { DocLocale } from "../components/doc-control-bar.component";
import { EditorStateViewComponent } from "../components/editor-state-view.component";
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
import { serializeLivingDocumentToMarkdown } from "../utils/docs-markdown.utils";
import {
  DEFAULT_STUDIO_STATE,
  generatePlaygroundAngularCode,
  PlaygroundStudioState,
  PlaygroundThemeTokens,
} from "../playground/playground-code-gen";
import { resolvePlaygroundIcons } from "../playground/playground-icons";
import { PlaygroundThemePanelComponent } from "../playground/playground-theme-panel.component";
import { PlaygroundConfigPanelComponent } from "../playground/playground-config-panel.component";
import { PlaygroundCodeViewComponent } from "../playground/playground-code-view.component";

const PLAYGROUND_RICH_SPEC = `
<h1>Playground</h1>
<p>Change any setting and this editor follows. <strong>Theme &amp; Icons</strong>, on the left, sets colors, radius and icon set. <strong>Configuration</strong>, on the right, turns features on and off. <strong>Code &amp; Export</strong> gives you the matching Angular code to copy.</p>

<div data-component="editableCard" data-kicker="Things to try" data-tone="surface">
  <h3>Insert blocks with <code>/</code></h3>
  <p>On an empty line, type <code>/2col</code>, <code>/callout</code>, <code>/card</code>, <code>/status</code> or <code>/pill</code>. Select a sentence to wrap it in a callout from the menu.</p>
  <ul data-type="taskList">
    <li data-type="taskItem" data-checked="false"><p>Switch the language in the top bar and open a menu</p></li>
    <li data-type="taskItem" data-checked="false"><p>Open <strong>Code &amp; Export</strong> to see your settings as code</p></li>
  </ul>
</div>

<div data-component="pasteLab">
  <p>Paste the sample here to see what your paste settings keep.</p>
</div>

<h2>A table to try sorting and filtering</h2>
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

This document was loaded with \`setContent(md, { contentType: "markdown" })\`.

## Quick checklist

- [x] Task lists
- [x] **Bold**, *italic* and \`inline code\`
- [ ] Open **Code & Export** to see the Markdown this document saves to

| Format | Read with | Notes |
| --- | --- | --- |
| HTML | \`getHTML()\` | The default value of the editor |
| Markdown | \`getContent("markdown")\` | HTML where Markdown has no syntax |
| JSON | \`getJSON()\` | The Tiptap document tree |
`;

@Component({
  selector: "app-playground-page",
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    AngularTiptapEditorComponent,
    AteContentViewerComponent,
    AteTableOfContentsComponent,
    PlaygroundThemePanelComponent,
    PlaygroundConfigPanelComponent,
    PlaygroundCodeViewComponent,
    EditorStateViewComponent,
  ],
  template: `
    <main class="studio-page">
      <div class="studio-bar-wrap">
        <header class="studio-head">
          <div class="studio-main">
            <button
              type="button"
              class="doc-mkey panel-key panel-key-left"
              data-testid="toggle-theme-panel"
              [class.is-on]="themeOpen()"
              [attr.aria-expanded]="themeOpen()"
              (click)="toggleThemePanel()">
              <span class="doc-mkey-face">
                <svg
                  viewBox="0 0 24 24"
                  width="14"
                  height="14"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.9"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true">
                  <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
                  <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
                  <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
                  <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
                  <path
                    d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
                </svg>
                <span>Theme &amp; Icons</span>
                @if (hasCustomTheme()) {
                  <span class="custom-dot" aria-hidden="true" title="Theme changed"></span>
                }
              </span>
            </button>

            <div class="view-tabs" role="tablist" aria-label="Studio workspace view">
              <button
                type="button"
                role="tab"
                class="view-tab"
                data-testid="studio-tab-editor"
                [attr.aria-selected]="!showCodeView()"
                (click)="showCodeView.set(false)">
                Editor
              </button>
              <button
                type="button"
                role="tab"
                class="view-tab"
                data-testid="studio-tab-code"
                [attr.aria-selected]="showCodeView()"
                (click)="openCodeView()">
                Code &amp; Export
              </button>
            </div>

            <div class="panel-keys-right">
              <button
                type="button"
                class="doc-mkey panel-key"
                data-testid="toggle-inspector-panel"
                [class.is-on]="inspectorOpen()"
                [attr.aria-expanded]="inspectorOpen()"
                (click)="toggleInspector()">
                <span class="doc-mkey-face">
                  <svg
                    viewBox="0 0 24 24"
                    width="14"
                    height="14"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.9"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true">
                    <circle cx="11" cy="11" r="7" />
                    <line x1="21" x2="16" y1="21" y2="16" />
                    <line x1="8" x2="14" y1="11" y2="11" />
                  </svg>
                  <span>Inspector</span>
                </span>
              </button>
              <button
                type="button"
                class="doc-mkey panel-key"
                data-testid="toggle-config-panel"
                [class.is-on]="configOpen()"
                [attr.aria-expanded]="configOpen()"
                (click)="toggleConfigPanel()">
                <span class="doc-mkey-face">
                  <svg
                    viewBox="0 0 24 24"
                    width="14"
                    height="14"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.9"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true">
                    <line x1="4" x2="4" y1="21" y2="14" />
                    <line x1="4" x2="4" y1="10" y2="3" />
                    <line x1="12" x2="12" y1="21" y2="12" />
                    <line x1="12" x2="12" y1="8" y2="3" />
                    <line x1="20" x2="20" y1="21" y2="16" />
                    <line x1="20" x2="20" y1="12" y2="3" />
                    <line x1="2" x2="6" y1="14" y2="14" />
                    <line x1="10" x2="14" y1="8" y2="8" />
                    <line x1="18" x2="22" y1="16" y2="16" />
                  </svg>
                  <span>Configuration</span>
                </span>
              </button>
            </div>
          </div>

          <div class="studio-sub">
            <div class="ctl">
              <span class="ctl-label" id="pg-start-label">Start from</span>
              <div class="doc-mkey-row" role="group" aria-labelledby="pg-start-label">
                <button type="button" class="doc-mkey" (click)="loadRichSpec()">
                  <span class="doc-mkey-face">Sample</span>
                </button>
                <button type="button" class="doc-mkey" (click)="loadBlank()">
                  <span class="doc-mkey-face">Blank</span>
                </button>
                <button type="button" class="doc-mkey" (click)="loadMarkdownSample()">
                  <span class="doc-mkey-face">Markdown</span>
                </button>
              </div>
            </div>

            <div class="ctl">
              <span class="ctl-label" id="pg-mode-label">Mode</span>
              <div class="doc-mkey-row" role="group" aria-labelledby="pg-mode-label">
                <button
                  type="button"
                  class="doc-mkey"
                  [class.is-on]="state().mode === 'notion'"
                  [attr.aria-pressed]="state().mode === 'notion'"
                  (click)="patchState('mode', 'notion')">
                  <span class="doc-mkey-face">Notion</span>
                </button>
                <button
                  type="button"
                  class="doc-mkey"
                  [class.is-on]="state().mode === 'classic'"
                  [attr.aria-pressed]="state().mode === 'classic'"
                  (click)="patchState('mode', 'classic')">
                  <span class="doc-mkey-face">Classic</span>
                </button>
              </div>
            </div>

            <div class="ctl">
              <span class="ctl-label" id="pg-locale-label">Language</span>
              <div class="doc-mkey-row" role="group" aria-labelledby="pg-locale-label">
                @for (loc of locales; track loc) {
                  <button
                    type="button"
                    class="doc-mkey"
                    [class.is-on]="state().locale === loc"
                    [attr.aria-pressed]="state().locale === loc"
                    (click)="patchState('locale', loc)">
                    <span class="doc-mkey-face">{{ loc.toUpperCase() }}</span>
                  </button>
                }
              </div>
            </div>

            @if (showTelemetryRibbon()) {
              <div class="studio-status" data-testid="studio-telemetry">
                <span>
                  {{ state().disabled ? "Disabled" : state().editable ? "Editable" : "Read-only" }}
                </span>
                @if (state().maxCharacters > 0) {
                  <span>{{ charCount() }} of {{ state().maxCharacters }} characters</span>
                } @else {
                  <span>{{ wordCount() }} words</span>
                }
                @if (state().reactiveForm) {
                  <span>
                    Form control {{ reactiveFormControl.status | lowercase }},
                    {{ reactiveFormControl.dirty ? "changed" : "unchanged" }}
                  </span>
                }
                @if (isDirty()) {
                  <button type="button" class="status-reset" (click)="resetContent()">
                    Reset document
                  </button>
                }
              </div>
            }
          </div>
        </header>
      </div>

      <!-- Main Studio Grid -->
      <div
        class="studio-workspace"
        [class.has-left]="themeOpen()"
        [class.has-right]="configOpen() || inspectorOpen()">
        @if (themeOpen()) {
          <app-playground-theme-panel
            [darkMode]="theme.darkMode()"
            [iconSet]="state().iconSet"
            (iconSetChange)="patchState('iconSet', $event)"
            [(tokens)]="themeTokens"
            (closed)="themeOpen.set(false)"
            (resetTheme)="resetTheme()" />
        }

        <div class="studio-center">
          @if (!showCodeView()) {
            <div
              class="studio-editor-frame"
              [class.mode-notion]="state().mode === 'notion'"
              [class.mode-classic]="state().mode === 'classic'"
              [style.--ate-primary]="themeTokens().primary || null"
              [style.--ate-primary-hover]="themeTokens().primary || null"
              [style.--ate-border-color]="themeTokens().border || null"
              [style.--ate-border]="themeTokens().border || null"
              [style.--ate-surface]="themeTokens().surface || null"
              [style.--ate-background]="themeTokens().surface || null"
              [style.--ate-text]="themeTokens().text || null"
              [style.--ate-text-primary]="themeTokens().text || null"
              [style.--ate-border-radius.px]="themeTokens().borderRadius ?? null"
              [style.--ate-content-padding-inline.px]="themeTokens().contentPadding ?? null">
              @if (state().tocEnabled && !state().tocFloating) {
                <div class="inline-toc-slot">
                  <ate-table-of-contents
                    editor="docs-playground-editor"
                    [floating]="false"
                    [variant]="state().tocVariant"
                    [showTitle]="true" />
                </div>
              }

              @defer (on immediate) {
                <div
                  class="living-shell pg-shell"
                  [class.mode-notion]="state().mode === 'notion'"
                  [class.mode-classic]="state().mode === 'classic'">
                  <angular-tiptap-editor
                    #pgEditor
                    id="docs-playground-editor"
                    editorId="docs-playground-editor"
                    [content]="initialContent"
                    [config]="editorConfig()"
                    (editorCreated)="onEditorCreated()"
                    (contentChange)="onContentChange()" />
                </div>
              } @placeholder {
                <div class="ssr-fallback">
                  <ate-content-viewer [html]="initialContent" [trusted]="true" />
                </div>
              }
            </div>
          } @else {
            <div class="studio-code-wrap">
              <app-playground-code-view
                [angularCode]="generatedAngularCode()"
                [markdown]="liveMarkdown()"
                [html]="liveHtml()"
                [json]="liveJson()"
                (importMarkdown)="loadMarkdownText($event)" />
            </div>
          }
        </div>

        @if (configOpen()) {
          <app-playground-config-panel
            [(state)]="state"
            (closed)="configOpen.set(false)"
            (resetConfig)="resetConfig()" />
        }

        @if (inspectorOpen()) {
          <app-editor-state-view
            variant="panel"
            editorId="docs-playground-editor"
            [state]="liveState()"
            (closed)="inspectorOpen.set(false)" />
        }
      </div>

      @if (
        state().tocEnabled &&
        state().tocFloating &&
        !showCodeView() &&
        !configOpen() &&
        !inspectorOpen()
      ) {
        <ate-table-of-contents
          editor="docs-playground-editor"
          [floating]="true"
          positionMode="fixed"
          position="right"
          [variant]="state().tocVariant"
          [hoverExpand]="true"
          [showTitle]="true" />
      }
    </main>
  `,
  styles: [
    `
      .studio-page {
        width: 100%;
        padding: 1.15rem 0 4rem;
      }

      .studio-bar-wrap {
        max-width: 1400px;
        margin: 0 auto;
        padding: 0 1.5rem;
      }

      /* Top row: the two panel keys sit on the side where their panel opens, the view
         tabs sit in the middle on the rule. Second row: what the document starts from,
         and how the editor looks. */
      .studio-main {
        display: grid;
        grid-template-columns: 1fr auto 1fr;
        align-items: end;
        gap: 1rem;
        border-bottom: 1px solid var(--doc-border);
      }

      .panel-key {
        margin-bottom: 10px;
      }

      .panel-key-left {
        justify-self: start;
      }

      .panel-keys-right {
        justify-self: end;
        display: inline-flex;
        gap: 8px;
      }

      .panel-key .doc-mkey-face {
        height: 30px;
        padding: 0 12px;
      }

      .custom-dot {
        width: 7px;
        height: 7px;
        border-radius: 2px;
        background: var(--doc-mark);
        box-shadow: inset 0 0 0 1px rgba(14, 26, 58, 0.25);
      }

      .view-tabs {
        display: inline-flex;
        gap: 1.75rem;
      }

      .view-tab {
        position: relative;
        padding: 0.55rem 0 0.85rem;
        border: none;
        background: transparent;
        color: var(--doc-text-muted);
        font-family: var(--doc-font-sans);
        font-size: 15px;
        font-weight: 650;
        letter-spacing: -0.01em;
        white-space: nowrap;
        cursor: pointer;
        transition: color 150ms var(--ease-out);
      }

      .view-tab::after {
        content: "";
        position: absolute;
        left: 0;
        right: 0;
        bottom: -1px;
        height: 3px;
        border-radius: 2px 2px 0 0;
        background: var(--doc-text);
        transform: scaleY(0);
        transform-origin: bottom;
        transition: transform 180ms var(--ease-out);
      }

      .view-tab[aria-selected="true"] {
        color: var(--doc-text);
      }

      .view-tab[aria-selected="true"]::after {
        transform: scaleY(1);
      }

      @media (hover: hover) and (pointer: fine) {
        .view-tab:hover {
          color: var(--doc-text);
        }
      }

      .view-tab:focus-visible {
        outline: 2px solid var(--doc-primary);
        outline-offset: 2px;
        border-radius: 4px;
      }

      .studio-sub {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 0.75rem 1.75rem;
        padding: 0.85rem 0 0;
      }

      .ctl {
        display: inline-flex;
        align-items: center;
        gap: 0.6rem;
      }

      .ctl-label {
        font-size: 13px;
        font-weight: 550;
        color: var(--doc-text-muted);
        white-space: nowrap;
      }

      .studio-status {
        display: inline-flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 0.35rem 1rem;
        margin-left: auto;
        font-size: 13px;
        color: var(--doc-text-secondary);
        font-variant-numeric: tabular-nums;
      }

      .studio-status span + span::before {
        content: "";
        display: inline-block;
        width: 4px;
        height: 4px;
        margin-right: 1rem;
        border-radius: 1px;
        background: var(--doc-border-strong);
        vertical-align: middle;
      }

      .status-reset {
        padding: 0;
        border: none;
        background: transparent;
        color: var(--doc-primary);
        font: inherit;
        font-weight: 600;
        text-decoration: underline;
        text-underline-offset: 3px;
        cursor: pointer;
      }

      @media (max-width: 720px) {
        .studio-main {
          grid-template-columns: 1fr 1fr;
          row-gap: 0.75rem;
        }
        .view-tabs {
          grid-column: 1 / -1;
          grid-row: 2;
          justify-self: start;
        }
        .panel-key {
          margin-bottom: 0;
        }
        .studio-status {
          margin-left: 0;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .view-tab::after {
          transition: none;
        }
      }

      .studio-workspace {
        max-width: 1400px;
        margin: 1.25rem auto 0;
        padding: 0 1.5rem;
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 1.25rem;
        align-items: start;
      }

      .studio-workspace.has-left {
        grid-template-columns: 300px minmax(0, 1fr);
      }

      .studio-workspace.has-right {
        grid-template-columns: minmax(0, 1fr) 310px;
      }

      .studio-workspace.has-left.has-right {
        grid-template-columns: 300px minmax(0, 1fr) 310px;
      }

      .studio-center {
        min-width: 0;
      }

      .studio-editor-frame.mode-classic .living-shell.mode-classic {
        margin-top: 0;
      }

      .inline-toc-slot {
        max-width: var(--doc-max-width);
        margin: 0 auto 1.25rem;
      }

      .pg-shell {
        --ate-h1-size: clamp(2.1rem, 3.6vw, 2.8rem);
        --ate-h1-weight: 700;
        --ate-h1-line-height: 1.08;
        --ate-h1-letter-spacing: -0.035em;
        --ate-h1-margin: 0.25em 0 0.45em 0;
        --ate-h2-size: 1.5rem;
        --ate-h2-weight: 700;
        --ate-h2-margin: 3rem 0 0.85rem 0;
        --ate-h3-size: 1.12rem;
        --ate-h3-weight: 650;
        --ate-p-size: 1rem;
        --ate-p-margin: 0.75em 0;
      }

      .pg-shell.mode-notion ::ng-deep .ProseMirror {
        padding-top: 1.5rem;
      }

      .pg-shell ::ng-deep .ProseMirror > h1 + p {
        max-width: 62ch;
        color: var(--doc-text-secondary);
        line-height: 1.65;
        margin-bottom: 1.5rem;
      }

      .studio-code-wrap {
        max-width: 1080px;
        margin: 0 auto;
      }

      @media (max-width: 1160px) {
        .studio-workspace,
        .studio-workspace.has-left,
        .studio-workspace.has-right,
        .studio-workspace.has-left.has-right {
          grid-template-columns: minmax(0, 1fr);
        }
        ate-table-of-contents {
          display: none !important;
        }
      }

      @media (max-width: 767px) {
        .studio-bar-wrap,
        .studio-workspace {
          padding: 0 1rem;
        }
        .studio-bar {
          padding: 0.55rem 0.65rem;
        }
      }
    `,
  ],
})
export class PlaygroundPageComponent implements OnInit, OnDestroy {
  readonly theme = inject(DocsThemeService);
  private seo = inject(SeoService);
  private iconRegistry = inject(AteIconRegistry);

  readonly pgEditor = viewChild<AngularTiptapEditorComponent>("pgEditor");
  readonly locales: DocLocale[] = ["en", "fr", "de", "es"];
  readonly initialContent = PLAYGROUND_RICH_SPEC;

  readonly state = signal<PlaygroundStudioState>({ ...DEFAULT_STUDIO_STATE });
  readonly themeTokens = signal<Partial<PlaygroundThemeTokens>>({});
  readonly themeOpen = signal(false);
  readonly configOpen = signal(false);
  readonly inspectorOpen = signal(false);
  private registry = inject(AteEditorRegistry);
  /** The state snapshot the playground editor exposes, for the inspector */
  readonly liveState = computed(
    () => this.registry.get("docs-playground-editor")?.stateSignal() ?? null
  );
  readonly showCodeView = signal(false);

  readonly reactiveFormControl = new FormControl(PLAYGROUND_RICH_SPEC, {
    validators: [Validators.required],
  });

  readonly wordCount = signal(112);
  readonly charCount = signal(640);
  readonly isDirty = signal(false);
  readonly liveHtml = signal(PLAYGROUND_RICH_SPEC);
  readonly liveMarkdown = signal("");
  readonly liveJson = signal("");

  private initialJsonSnapshot = "";
  private readonly customSlash = createDocsSlashCommands();
  private readonly customBubble = createDocsBubbleMenuCustomItems();

  readonly hasCustomTheme = computed(() => {
    const t = this.themeTokens();
    return Boolean(
      t.primary ||
      t.border ||
      t.surface ||
      t.text ||
      t.borderRadius !== undefined ||
      t.contentPadding !== undefined
    );
  });

  readonly showTelemetryRibbon = computed(() => {
    const s = this.state();
    return s.reactiveForm || s.maxCharacters > 0 || !s.editable || s.disabled || this.isDirty();
  });

  readonly generatedAngularCode = computed(() =>
    generatePlaygroundAngularCode(this.state(), this.liveHtml(), this.themeTokens())
  );

  readonly editorConfig = computed<AteEditorConfig>(() => {
    const s = this.state();
    const isNotion = s.mode === "notion";
    return {
      theme: this.theme.darkMode() ? "dark" : "light",
      locale: s.locale,
      mode: isNotion ? "seamless" : "classic",
      editable: s.editable && !s.disabled,
      disabled: s.disabled,
      showToolbar: !isNotion || s.showToolbar,
      floatingToolbar: s.floatingToolbar,
      toolbar: {
        ...ATE_DEFAULT_TOOLBAR_CONFIG,
        fontFamily: s.fontsAndColors,
        fontSize: s.fontsAndColors,
        highlight: s.fontsAndColors,
        highlightPicker: s.fontsAndColors,
        textColor: s.fontsAndColors,
        alignLeft: s.textAlign,
        alignCenter: s.textAlign,
        alignRight: s.textAlign,
        alignJustify: s.textAlign,
        taskList: s.taskList,
        table: s.table,
        image: s.image,
        codeBlock: s.codeBlock,
      },
      showBubbleMenu: s.showBubbleMenu,
      bubbleMenu: {
        ...ATE_DEFAULT_BUBBLE_MENU_CONFIG,
        blockType: true,
        fontFamily: s.fontsAndColors,
        fontSize: s.fontsAndColors,
        highlight: s.fontsAndColors,
        highlightPicker: s.fontsAndColors,
        textColor: s.fontsAndColors,
        custom: this.customBubble,
      },
      enableSlashCommands: s.enableSlashCommands,
      slashCommands: {
        ...ATE_DEFAULT_SLASH_COMMANDS_CONFIG,
        tableOfContents: s.tocEnabled,
        custom: this.customSlash,
      },
      blockControls: s.blockControls,
      enableColumns: s.enableColumns,
      enableTableHandles: s.enableTableHandles,
      enableTableSort: s.enableTableSort,
      enableTableFilter: s.enableTableFilter,
      enableImageMultiSelect: s.image,
      imageSizes: { small: "33%", medium: "50%", large: "100%" },
      showFooter: s.showFooter || s.maxCharacters > 0,
      showCharacterCount: s.showFooter || s.maxCharacters > 0,
      showWordCount: s.showFooter || s.maxCharacters > 0,
      maxCharacters: s.maxCharacters > 0 ? s.maxCharacters : undefined,
      paste: { office: s.pasteOffice, external: s.pasteExternal, markdown: s.pasteMarkdown },
      angularNodes: [
        DOC_CALLOUT_NODE,
        HOME_METRIC_NODE,
        INLINE_PILL_NODE,
        EDITABLE_CARD_NODE,
        PASTE_LAB_NODE,
      ],
      minHeight: "360px",
      placeholder: "Start writing, or type '/' for commands...",
    };
  });

  constructor() {
    effect(
      () => {
        this.iconRegistry.register(resolvePlaygroundIcons(this.state().iconSet));
      },
      { allowSignalWrites: true }
    );
  }

  ngOnInit() {
    this.seo.update(
      "Playground",
      "Try every setting of the /ATE Angular editor live, then copy the matching Angular code."
    );
  }

  ngOnDestroy() {
    this.iconRegistry.register(resolvePlaygroundIcons("ate"));
  }

  toggleThemePanel() {
    this.themeOpen.update(v => !v);
  }

  toggleConfigPanel() {
    this.configOpen.update(v => !v);
    if (this.configOpen()) {
      this.inspectorOpen.set(false);
    }
  }

  /** The inspector and the configuration share the right column: one at a time */
  toggleInspector() {
    this.inspectorOpen.update(v => !v);
    if (this.inspectorOpen()) {
      this.configOpen.set(false);
    }
  }

  openCodeView() {
    this.syncState();
    this.showCodeView.set(true);
  }

  patchState<K extends keyof PlaygroundStudioState>(key: K, value: PlaygroundStudioState[K]) {
    this.state.update(prev => ({ ...prev, [key]: value }));
  }

  resetTheme() {
    this.themeTokens.set({});
    this.patchState("iconSet", "ate");
  }

  resetConfig() {
    this.state.set({ ...DEFAULT_STUDIO_STATE });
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
    this.showCodeView.set(false);
    this.resetContent();
  }

  loadBlank() {
    const cmp = this.pgEditor();
    if (!cmp) {
      return;
    }
    this.showCodeView.set(false);
    cmp.setContent("<p></p>", { resetHistory: true });
    this.syncState();
  }

  loadMarkdownSample() {
    this.loadMarkdownText(SAMPLE_MARKDOWN);
  }

  loadMarkdownText(md: string) {
    const cmp = this.pgEditor();
    if (!cmp) {
      return;
    }
    this.showCodeView.set(false);
    cmp.setContent(md, { contentType: "markdown", resetHistory: true });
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
    this.charCount.set(text.length);

    const html = editor.getHTML();
    this.liveHtml.set(html);
    this.reactiveFormControl.setValue(html, { emitEvent: false });
    if (this.isDirty()) {
      this.reactiveFormControl.markAsDirty();
    } else {
      this.reactiveFormControl.markAsPristine();
    }

    this.liveMarkdown.set(serializeLivingDocumentToMarkdown(editor));
    this.liveJson.set(JSON.stringify(editor.getJSON(), null, 2));
  }
}
