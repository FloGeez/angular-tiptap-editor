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
    <main
      class="studio-page"
      [class.side-left]="themeOpen()"
      [class.side-right]="configOpen()"
      [class.has-inspector]="inspectorOpen()">
      <!-- The editor, centered; it moves aside when a side panel opens -->
      <div class="studio-stage">
        <!-- One bar, centered above the editor, as in the demo app -->
        <div class="studio-bar" role="toolbar" aria-label="Playground controls">
          <button
            type="button"
            class="doc-mkey panel-key"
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

          <span class="bar-sep" aria-hidden="true"></span>

          <div class="doc-mkey-row" role="tablist" aria-label="Studio workspace view">
            <button
              type="button"
              role="tab"
              class="doc-mkey"
              data-testid="studio-tab-editor"
              [class.is-on]="!showCodeView()"
              [attr.aria-selected]="!showCodeView()"
              (click)="showCodeView.set(false)">
              <span class="doc-mkey-face">Editor</span>
            </button>
            <button
              type="button"
              role="tab"
              class="doc-mkey"
              data-testid="studio-tab-code"
              [class.is-on]="showCodeView()"
              [attr.aria-selected]="showCodeView()"
              (click)="openCodeView()">
              <span class="doc-mkey-face">Code &amp; Export</span>
            </button>
          </div>

          <span class="bar-sep" aria-hidden="true"></span>

          <div class="doc-mkey-row" role="group" aria-label="Editor mode">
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

          <div class="doc-mkey-row" role="group" aria-label="Language of the editor menus">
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

          <span class="bar-sep" aria-hidden="true"></span>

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

        <div class="studio-sub">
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

        <div class="flip" [class.flipped]="showCodeView()">
          <div
            class="editor-pane studio-editor-frame"
            [attr.inert]="showCodeView() ? '' : null"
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

          <div class="code-pane" [attr.inert]="showCodeView() ? null : ''">
            <app-playground-code-view
              [angularCode]="generatedAngularCode()"
              [markdown]="liveMarkdown()"
              [html]="liveHtml()"
              [json]="liveJson()"
              (importMarkdown)="loadMarkdownText($event)" />
          </div>
        </div>
      </div>

      <!-- Side panels slide in over the page; one at a time -->
      <div
        class="side-drawer left"
        [class.open]="themeOpen()"
        [attr.inert]="themeOpen() ? null : ''">
        <app-playground-theme-panel
          [darkMode]="theme.darkMode()"
          [iconSet]="state().iconSet"
          (iconSetChange)="patchState('iconSet', $event)"
          [(tokens)]="themeTokens"
          (closed)="themeOpen.set(false)"
          (resetTheme)="resetTheme()" />
      </div>

      <div
        class="side-drawer right"
        [class.open]="configOpen()"
        [attr.inert]="configOpen() ? null : ''">
        <app-playground-config-panel
          [(state)]="state"
          (closed)="configOpen.set(false)"
          (resetConfig)="resetConfig()" />
      </div>

      <!-- The inspector rises from the bottom of the screen, as in the demo app -->
      <div
        class="bottom-drawer"
        [class.open]="inspectorOpen()"
        [attr.inert]="inspectorOpen() ? null : ''">
        <app-editor-state-view
          variant="panel"
          editorId="docs-playground-editor"
          [state]="liveState()"
          (closed)="inspectorOpen.set(false)" />
      </div>

      @if (state().tocEnabled && state().tocFloating && !showCodeView() && !configOpen()) {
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
        --side-w: 320px;
        --inspector-h: 270px;
        width: 100%;
        padding: 1.25rem 0 4rem;
        transition: padding-bottom 450ms cubic-bezier(0.25, 0.46, 0.45, 0.94);
      }

      .studio-page.has-inspector {
        padding-bottom: calc(var(--inspector-h) + 2rem);
      }

      /* One centered bar: theme on the left, view, mode, language, then the two panels */
      .studio-bar {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 10px 8px;
      }

      .bar-sep {
        width: 1px;
        height: 20px;
        background: var(--doc-border);
        flex-shrink: 0;
      }

      .panel-key .doc-mkey-face {
        gap: 7px;
        padding: 0 10px;
      }

      .custom-dot {
        width: 7px;
        height: 7px;
        border-radius: 2px;
        background: var(--doc-mark);
        box-shadow: inset 0 0 0 1px rgba(14, 26, 58, 0.25);
      }

      .studio-sub {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 0.6rem 1.25rem;
        padding: 0.85rem 0 1.5rem;
      }

      .ctl-label {
        margin-right: -0.6rem;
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

      /* ===== The editor, centered; it steps aside for a side panel ===== */
      .studio-stage {
        --stage-w: min(960px, calc(100vw - 3rem));
        width: var(--stage-w);
        margin: 0 auto;
        transition: transform 450ms cubic-bezier(0.25, 0.46, 0.45, 0.94);
      }

      @media (min-width: 1024px) {
        .side-left .studio-stage,
        .side-right .studio-stage {
          --stage-w: min(960px, calc(100vw - var(--side-w) - 3rem));
        }
        .side-left .studio-stage {
          transform: translateX(
            max(0px, calc(var(--side-w) + 1.5rem - (100vw - var(--stage-w)) / 2))
          );
        }
        .side-right .studio-stage {
          transform: translateX(
            min(0px, calc((100vw - var(--stage-w)) / 2 - var(--side-w) - 1.5rem))
          );
        }
      }

      /* Editor and Code & Export swap with the demo's diagonal wipe */
      .flip {
        position: relative;
      }

      .editor-pane {
        position: relative;
        z-index: 1;
      }

      .code-pane {
        position: absolute;
        inset: 0;
        z-index: 2;
        overflow: hidden;
        pointer-events: none;
        background: var(--doc-bg);
        clip-path: polygon(150% 0, 150% 0, 100% 100%, 100% 100%);
        transition: clip-path 0.75s cubic-bezier(0.4, 0, 0.2, 1);
      }

      .flip.flipped .editor-pane {
        position: absolute;
        inset: 0;
        overflow: hidden;
        pointer-events: none;
      }

      .flip.flipped .code-pane {
        position: relative;
        min-height: 70vh;
        pointer-events: auto;
        clip-path: polygon(0 0, 150% 0, 100% 100%, -50% 100%);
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

      /* ===== Side panels: slide in from their edge, under the site header ===== */
      .side-drawer {
        position: fixed;
        top: calc(var(--doc-header-offset, 64px) + 12px);
        bottom: 12px;
        z-index: 50;
        width: var(--side-w);
        max-width: calc(100vw - 24px);
        transition:
          transform 450ms cubic-bezier(0.25, 0.46, 0.45, 0.94),
          top 240ms var(--ease-out),
          bottom 450ms cubic-bezier(0.25, 0.46, 0.45, 0.94);
      }

      .has-inspector .side-drawer {
        bottom: calc(var(--inspector-h) + 12px);
      }

      .side-drawer.left {
        left: 12px;
        transform: translateX(calc(-100% - 24px));
      }

      .side-drawer.right {
        right: 12px;
        transform: translateX(calc(100% + 24px));
      }

      .side-drawer.open {
        transform: none;
      }

      .side-drawer > * {
        display: block;
        height: 100%;
      }

      .side-drawer ::ng-deep .studio-drawer {
        height: 100%;
        max-height: none;
        box-shadow:
          0 0 0 1px var(--doc-border),
          0 18px 40px -18px rgba(14, 26, 58, 0.35);
      }

      /* ===== Inspector: a drawer along the bottom of the screen ===== */
      .bottom-drawer {
        position: fixed;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 55;
        height: var(--inspector-h);
        border-top: 1px solid var(--doc-border);
        background: var(--doc-surface);
        box-shadow: 0 -10px 40px rgba(14, 26, 58, 0.12);
        transform: translateY(100%);
        visibility: hidden;
        transition:
          transform 450ms cubic-bezier(0.25, 0.46, 0.45, 0.94),
          visibility 0s linear 450ms;
      }

      .bottom-drawer.open {
        transform: none;
        visibility: visible;
        transition: transform 450ms cubic-bezier(0.25, 0.46, 0.45, 0.94);
      }

      .bottom-drawer > * {
        height: 100%;
      }

      @media (max-width: 1200px) {
        ate-table-of-contents {
          display: none !important;
        }
      }

      @media (max-width: 720px) {
        .bar-sep {
          display: none;
        }
        .studio-page {
          --inspector-h: 55vh;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .studio-stage,
        .side-drawer,
        .bottom-drawer,
        .bottom-drawer.open {
          transition: none;
        }
        .code-pane {
          transition: opacity 200ms linear;
        }
        .flip:not(.flipped) .code-pane {
          opacity: 0;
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

  /** Theme and Configuration share the stage: opening one closes the other, as in the demo. */
  toggleThemePanel() {
    this.themeOpen.update(v => !v);
    if (this.themeOpen()) {
      this.configOpen.set(false);
    }
  }

  toggleConfigPanel() {
    this.configOpen.update(v => !v);
    if (this.configOpen()) {
      this.themeOpen.set(false);
    }
  }

  /** The inspector sits along the bottom, so it stays open next to either panel. */
  toggleInspector() {
    this.inspectorOpen.update(v => !v);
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
