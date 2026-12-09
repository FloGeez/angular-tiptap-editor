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
  AteIconRegistry,
  AteTableOfContentsComponent,
  ATE_DEFAULT_BUBBLE_MENU_CONFIG,
  ATE_DEFAULT_SLASH_COMMANDS_CONFIG,
  ATE_DEFAULT_TOOLBAR_CONFIG,
} from "angular-tiptap-editor";
import { DocLocale } from "../components/doc-control-bar.component";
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
<p><span data-component="inlinePill" data-label="Studio Sandbox" data-tone="blue"></span> <span data-component="inlinePill" data-label="Runtime DI + Signals" data-tone="green"></span></p>
<h1>Editor Configurator &amp; Studio</h1>
<p>Open <strong>Theme &amp; Icons</strong> on the left or <strong>Configuration</strong> on the right to customize icon sets (<code>/ATE Stroke</code>, <code>Material</code>, <code>Lucide</code>), CSS variables, paste rules, tables, and live Angular code generation.</p>

<div data-component="editableCard" data-kicker="Custom Slash Commands" data-tone="surface">
  <h3>Try inserting nodes with <code>/</code></h3>
  <p>Press Enter below and type <code>/2col</code>, <code>/3col</code>, <code>/callout</code>, <code>/card</code>, <code>/status</code>, or <code>/pill</code> — or select any sentence to test <strong>Wrap in Callout</strong> in the Bubble Menu.</p>
  <ul data-type="taskList">
    <li data-type="taskItem" data-checked="true"><p>Switch language in the top bar (EN / FR / DE / ES) to translate menus in real time</p></li>
    <li data-type="taskItem" data-checked="false"><p>Inspect live generated code in the <strong>Code &amp; Export</strong> view above</p></li>
  </ul>
</div>

<div data-component="pasteLab">
  <p>Test <strong>Keep | Merge | Clean up</strong> paste handling here, or switch to the <strong>Blank</strong> starter above.</p>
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
- [ ] Switch to **Code & Export** above to inspect serialized Markdown & Angular code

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
    ReactiveFormsModule,
    AngularTiptapEditorComponent,
    AteContentViewerComponent,
    AteTableOfContentsComponent,
    PlaygroundThemePanelComponent,
    PlaygroundConfigPanelComponent,
    PlaygroundCodeViewComponent,
  ],
  template: `
    <main class="studio-page">
      <!-- Single Studio Action Bar -->
      <div class="studio-bar-wrap">
        <div class="studio-bar">
          <div class="bar-group left">
            <button
              type="button"
              class="studio-btn"
              data-testid="toggle-theme-panel"
              [class.active]="themeOpen()"
              [attr.aria-expanded]="themeOpen()"
              (click)="toggleThemePanel()">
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
                <span class="custom-dot" aria-hidden="true"></span>
              }
            </button>

            <div class="preset-group" role="group" aria-label="Starter presets">
              <button type="button" class="preset-btn" (click)="loadRichSpec()">Rich Spec</button>
              <button type="button" class="preset-btn" (click)="loadBlank()">Blank</button>
              <button type="button" class="preset-btn" (click)="loadMarkdownSample()">
                Markdown
              </button>
            </div>
          </div>

          <!-- Editor / Code & Export clip-path switch -->
          <div class="clip-tabs" role="tablist" aria-label="Studio workspace view">
            <button
              type="button"
              role="tab"
              class="clip-tab"
              data-testid="studio-tab-editor"
              [attr.aria-selected]="!showCodeView()"
              (click)="showCodeView.set(false)">
              Editor
            </button>
            <button
              type="button"
              role="tab"
              class="clip-tab"
              data-testid="studio-tab-code"
              [attr.aria-selected]="showCodeView()"
              (click)="openCodeView()">
              Code &amp; Export
            </button>

            <div
              class="clip-tabs-overlay"
              aria-hidden="true"
              [style.clip-path]="
                !showCodeView()
                  ? 'inset(0 50% 0 0 round 6px)'
                  : 'inset(0 0 0 50% round 6px)'
              ">
              <span class="clip-tab overlay-item">Editor</span>
              <span class="clip-tab overlay-item">Code &amp; Export</span>
            </div>
          </div>

          <div class="bar-group right">
            <div class="mode-switch" role="group" aria-label="Editor canvas mode">
              <button
                type="button"
                class="mode-btn"
                [class.active]="state().mode === 'notion'"
                (click)="patchState('mode', 'notion')">
                Notion
              </button>
              <button
                type="button"
                class="mode-btn"
                [class.active]="state().mode === 'classic'"
                (click)="patchState('mode', 'classic')">
                Classic
              </button>
            </div>

            <div class="locale-group" role="group" aria-label="Editor language">
              @for (loc of locales; track loc) {
                <button
                  type="button"
                  class="locale-btn"
                  [class.active]="state().locale === loc"
                  (click)="patchState('locale', loc)">
                  {{ loc.toUpperCase() }}
                </button>
              }
            </div>

            <button
              type="button"
              class="studio-btn"
              data-testid="toggle-config-panel"
              [class.active]="configOpen()"
              [attr.aria-expanded]="configOpen()"
              (click)="toggleConfigPanel()">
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
              <span>Config</span>
            </button>
          </div>
        </div>

        @if (showTelemetryRibbon()) {
          <div class="telemetry-ribbon" data-testid="studio-telemetry">
            <span>
              <strong>Status:</strong>
              {{ state().disabled ? "Disabled" : state().editable ? "Editable" : "Read-only" }}
            </span>
            @if (state().maxCharacters > 0) {
              <span>
                <strong>Characters:</strong>
                {{ charCount() }} / {{ state().maxCharacters }}
              </span>
            } @else {
              <span><strong>Words:</strong> {{ wordCount() }}</span>
            }
            @if (state().reactiveForm) {
              <span>
                <strong>FormControl:</strong>
                {{ reactiveFormControl.status }}
                · {{ reactiveFormControl.dirty ? "dirty" : "pristine" }}
                · {{ reactiveFormControl.value?.length ?? 0 }}B HTML
              </span>
            }
            @if (isDirty()) {
              <button type="button" class="ribbon-reset" (click)="resetContent()">Reset doc</button>
            }
          </div>
        }
      </div>

      <!-- Main Studio Grid -->
      <div
        class="studio-workspace"
        [class.has-left]="themeOpen()"
        [class.has-right]="configOpen()">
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
                    editorId="docs-playground-editor"
                    [floating]="false"
                    [variant]="state().tocVariant"
                    [showTitle]="true" />
                </div>
              }

              @defer (on immediate) {
                <div class="living-shell pg-shell" [class.mode-notion]="state().mode === 'notion'" [class.mode-classic]="state().mode === 'classic'">
                  <angular-tiptap-editor
                    #pgEditor
                    id="docs-playground-editor"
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
      </div>

      @if (state().tocEnabled && state().tocFloating && !showCodeView() && !configOpen()) {
        <ate-table-of-contents
          editorId="docs-playground-editor"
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

      .studio-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem 1rem;
        padding: 0.6rem 0.85rem;
        border-radius: 12px;
        background: var(--doc-surface);
        box-shadow:
          0 0 0 1px var(--doc-border),
          0 2px 8px rgba(15, 23, 42, 0.03);
        flex-wrap: wrap;
      }

      .bar-group {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }

      .studio-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 30px;
        padding: 0 10px;
        border-radius: 7px;
        border: none;
        background: var(--doc-surface-subtle);
        box-shadow: inset 0 0 0 1px var(--doc-border);
        color: var(--doc-text-secondary);
        font-size: 12px;
        font-weight: 550;
        cursor: pointer;
        transition:
          color 140ms var(--ease-out),
          background-color 140ms var(--ease-out),
          box-shadow 140ms var(--ease-out),
          transform 120ms var(--ease-out);
      }

      @media (hover: hover) and (pointer: fine) {
        .studio-btn:hover {
          color: var(--doc-text);
          box-shadow: inset 0 0 0 1px var(--doc-border-strong);
        }
      }

      .studio-btn.active {
        background: var(--doc-primary-soft);
        color: var(--doc-primary);
        box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--doc-primary) 45%, transparent);
      }

      .studio-btn:active,
      .preset-btn:active,
      .clip-tab:active {
        transform: scale(0.97);
      }

      .custom-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: var(--doc-primary);
      }

      .preset-group {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }

      .preset-btn {
        height: 28px;
        padding: 0 9px;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--doc-text-muted);
        font-size: 11.5px;
        font-weight: 500;
        cursor: pointer;
      }

      @media (hover: hover) and (pointer: fine) {
        .preset-btn:hover {
          background: var(--doc-surface-subtle);
          color: var(--doc-text);
        }
      }

      /* Clip-Path Segmented Switch */
      .clip-tabs {
        position: relative;
        display: inline-grid;
        grid-template-columns: 1fr 1fr;
        padding: 3px;
        border-radius: 8px;
        background: var(--doc-surface-subtle);
        box-shadow: inset 0 0 0 1px var(--doc-border);
      }

      .clip-tab {
        height: 24px;
        padding: 0 14px;
        border: none;
        background: transparent;
        color: var(--doc-text-secondary);
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        white-space: nowrap;
        user-select: none;
      }

      .clip-tabs-overlay {
        position: absolute;
        inset: 3px;
        display: grid;
        grid-template-columns: 1fr 1fr;
        background: var(--doc-surface);
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
        pointer-events: none;
        transition: clip-path 220ms var(--ease-out);
      }

      .overlay-item {
        color: var(--doc-text);
        font-weight: 600;
      }

      .mode-switch,
      .locale-group {
        display: inline-flex;
        padding: 2px;
        border-radius: 7px;
        background: var(--doc-surface-subtle);
        box-shadow: inset 0 0 0 1px var(--doc-border);
        gap: 2px;
      }

      .mode-btn,
      .locale-btn {
        height: 24px;
        padding: 0 8px;
        border: none;
        border-radius: 5px;
        background: transparent;
        color: var(--doc-text-muted);
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
      }

      .locale-btn {
        font-family: var(--doc-font-mono);
      }

      .mode-btn.active,
      .locale-btn.active {
        background: var(--doc-surface);
        color: var(--doc-text);
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
      }

      .telemetry-ribbon {
        display: flex;
        align-items: center;
        gap: 1.25rem;
        flex-wrap: wrap;
        margin-top: 0.65rem;
        padding: 0.5rem 0.9rem;
        border-radius: 8px;
        background: var(--doc-surface-subtle);
        box-shadow: inset 0 0 0 1px var(--doc-border);
        font-family: var(--doc-font-mono);
        font-size: 11.5px;
        color: var(--doc-text-secondary);
      }

      .telemetry-ribbon strong {
        color: var(--doc-text);
        font-weight: 600;
      }

      .ribbon-reset {
        margin-left: auto;
        border: none;
        background: transparent;
        color: var(--doc-primary);
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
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
      t.primary || t.border || t.surface || t.text || t.borderRadius !== undefined || t.contentPadding !== undefined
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
      "Playground Studio",
      "Full interactive studio for @flogeez/angular-tiptap-editor: Theme customizer, Icon sets, Configuration & Angular code generation."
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
