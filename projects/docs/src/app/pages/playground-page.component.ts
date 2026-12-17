import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  signal,
  viewChild,
} from "@angular/core";
import { CommonModule, DOCUMENT, isPlatformBrowser } from "@angular/common";
import { FormControl, ReactiveFormsModule, Validators } from "@angular/forms";
import {
  AngularTiptapEditorComponent,
  ATE_DEFAULT_TOC_CONFIG,
  AteContentViewerComponent,
  AteEditorConfig,
  AteEditorRegistry,
  AteIconRegistry,
  AteImageRejection,
  AteImageUploadResult,
  AtePastedImageRejection,
  AteSlashCommandItem,
  AteTableOfContentsComponent,
} from "angular-tiptap-editor";
import { EditorStateViewComponent } from "../components/editor-state-view.component";
import { DocsThemeService } from "../services/docs-theme.service";
import { SeoService } from "../services/seo.service";
import { DocsLocaleService } from "./home-content";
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
  cloneThemeState,
  createDefaultStudioState,
  EMPTY_THEME_STATE,
  generatePlaygroundAngularCode,
  getConfigTabDirtyFlags,
  hasThemeOverrides,
  PlaygroundStudioState,
  PlaygroundThemeState,
} from "../playground/playground-code-gen";
import {
  getPlaygroundDemoContent,
  PLAYGROUND_LOCALES,
  PlaygroundLocale,
} from "../playground/playground-content";
import { PLAYGROUND_ICON_SETS, resolvePlaygroundIcons } from "../playground/playground-icons";
import { PlaygroundThemePanelComponent } from "../playground/playground-theme-panel.component";
import { PlaygroundConfigPanelComponent } from "../playground/playground-config-panel.component";
import { PlaygroundCodeViewComponent } from "../playground/playground-code-view.component";
import { PlaygroundToastContainerComponent } from "../playground/playground-toast-container.component";
import { PlaygroundToastService } from "../playground/playground-toast.service";

const STORAGE_KEY = "ate-docs-playground-v1";
const THEME_STYLE_ID = "pg-theme-customizer-styles";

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
    PlaygroundToastContainerComponent,
    EditorStateViewComponent,
  ],
  host: {
    "(document:click)": "onDocumentClick($event)",
    "(document:keydown.escape)": "langMenuOpen.set(false)",
  },
  template: `
    <main
      class="studio-page"
      [class.side-left]="themeOpen()"
      [class.side-right]="configOpen()"
      [class.has-inspector]="inspectorOpen()">
      <!-- The editor, centered; it moves aside when a side panel opens -->
      <div class="studio-stage">
        <!-- One bar, centered above the editor -->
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

          <div class="drawer-keys">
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
                @if (hasCustomConfig()) {
                  <span class="custom-dot" aria-hidden="true" title="Configuration changed"></span>
                }
              </span>
            </button>
          </div>
        </div>

        @if (showTelemetryRibbon()) {
          <div class="studio-sub">
            <div class="studio-status" data-testid="studio-telemetry">
              <span>
                {{ state().disabled ? "Disabled" : state().editable ? "Editable" : "Read-only" }}
              </span>
              @if (state().maxCharacters && state().maxCharacters! > 0) {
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
          </div>
        }

        <div class="flip" [class.flipped]="showCodeView()">
          <div
            class="editor-pane studio-editor-frame"
            [attr.inert]="showCodeView() ? '' : null"
            [class.mode-notion]="state().seamless"
            [class.mode-classic]="!state().seamless">
            @if (state().toc.enabled && !state().toc.floating) {
              <div class="inline-toc-slot">
                <ate-table-of-contents
                  editor="docs-playground-editor"
                  [floating]="false"
                  [position]="state().toc.position"
                  [variant]="state().toc.variant"
                  [hoverExpand]="state().toc.hoverExpand"
                  [showTitle]="state().toc.showTitle"
                  [maxDepth]="state().toc.maxDepth" />
              </div>
            }

            @defer (on immediate) {
              <div
                class="living-shell pg-shell"
                [class.mode-notion]="state().seamless"
                [class.mode-classic]="!state().seamless"
                [class.fill-container-active]="state().fillContainer">
                <angular-tiptap-editor
                  #pgEditor
                  id="docs-playground-editor"
                  editorId="docs-playground-editor"
                  [content]="initialContent"
                  [config]="editorConfig()"
                  (editorCreated)="onEditorCreated()"
                  (contentChange)="onContentChange()"
                  (editableChange)="onEditableChange($event)"
                  (imageUploaded)="onImageUploaded($event)"
                  (imageRejected)="onImageRejected($event)"
                  (pastedImageRejected)="onPastedImageRejected($event)" />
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
          [(themeState)]="themeState"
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

      <!-- The inspector rises from the bottom of the screen -->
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

      @if (state().toc.enabled && state().toc.floating && !showCodeView()) {
        <ate-table-of-contents
          editor="docs-playground-editor"
          [floating]="true"
          [positionMode]="state().toc.positionMode"
          [position]="state().toc.position"
          [variant]="state().toc.variant"
          [hoverExpand]="state().toc.hoverExpand"
          [showTitle]="state().toc.showTitle"
          [maxDepth]="state().toc.maxDepth"
          [style.--ate-toc-right]="
            configOpen() && state().toc.position === 'right' ? 'calc(var(--side-w) + 28px)' : null
          "
          [style.--ate-toc-left]="
            themeOpen() && state().toc.position === 'left' ? 'calc(var(--side-w) + 28px)' : null
          " />
      }

      <div class="pg-dock-root" role="region" aria-label="Playground editor controls">
        <div class="deck dock-bar">
          <span class="live-dot" aria-hidden="true"></span>
          <span class="dock-sep dock-sep--lead" aria-hidden="true"></span>

          <div class="dock-group" role="group" aria-label="Editor preset mode">
            <button
              type="button"
              class="dock-btn"
              data-testid="mode-classic-btn"
              [class.is-on]="!state().notionMode"
              [attr.aria-pressed]="!state().notionMode"
              (click)="setNotionMode(false)">
              Classic
            </button>
            <button
              type="button"
              class="dock-btn"
              data-testid="mode-notion-btn"
              [class.is-on]="state().notionMode"
              [attr.aria-pressed]="state().notionMode"
              (click)="setNotionMode(true)">
              Notion
            </button>
          </div>

          <div class="lang-wrap">
            <button
              type="button"
              class="dock-btn lang-btn"
              data-testid="playground-lang-trigger"
              [class.is-on]="langMenuOpen()"
              aria-haspopup="menu"
              [attr.aria-expanded]="langMenuOpen()"
              [attr.aria-label]="'Editor language: ' + currentLanguageName()"
              (click)="toggleLangMenu($event)">
              {{ state().locale.toUpperCase() }}
              <svg
                viewBox="0 0 12 12"
                width="10"
                height="10"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true">
                <path d="M3 7.5 6 4.5l3 3" />
              </svg>
            </button>

            @if (langMenuOpen()) {
              <div class="deck lang-menu" role="menu" aria-label="Editor language">
                <span class="lang-caption">Editor &amp; sample in</span>
                @for (lang of locales; track lang.code) {
                  <button
                    type="button"
                    role="menuitemradio"
                    class="lang-item"
                    [attr.data-testid]="'playground-lang-' + lang.code"
                    [attr.aria-checked]="state().locale === lang.code"
                    (click)="pickLocale(lang.code)">
                    <span
                      class="lang-code"
                      [class.is-on]="state().locale === lang.code"
                      aria-hidden="true">
                      {{ lang.code.toUpperCase() }}
                    </span>
                    <span>{{ lang.name }}</span>
                  </button>
                }
              </div>
            }
          </div>

          <span class="dock-sep" aria-hidden="true"></span>

          <div class="dock-group" role="tablist" aria-label="Studio workspace view">
            <button
              type="button"
              role="tab"
              class="dock-btn"
              data-testid="studio-tab-editor"
              [class.is-on]="!showCodeView()"
              [attr.aria-selected]="!showCodeView()"
              (click)="showCodeView.set(false)">
              Editor
            </button>
            <button
              type="button"
              role="tab"
              class="dock-btn"
              data-testid="studio-tab-code"
              [class.is-on]="showCodeView()"
              [attr.aria-selected]="showCodeView()"
              (click)="openCodeView()">
              Code &amp; Export
            </button>
          </div>
        </div>
      </div>

      <app-playground-toast-container [bottomOffset]="inspectorOpen()" />
    </main>
  `,
  styles: [
    `
      .studio-page {
        --side-w: 320px;
        --inspector-h: 270px;
        width: 100%;
        padding: 1.25rem 0 6.5rem;
        transition: padding-bottom 450ms cubic-bezier(0.25, 0.46, 0.45, 0.94);
      }

      .studio-page.has-inspector {
        padding-bottom: calc(var(--inspector-h) + 5.5rem);
      }

      /* Minimal top bar: drawer keys anchored left (Theme) and right (Inspector, Config) */
      .studio-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 1rem;
      }

      .studio-bar .doc-mkey-face {
        gap: 5px;
        padding: 0 9px;
        font-size: 12px;
      }

      .drawer-keys {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }

      .panel-key .doc-mkey-face {
        position: relative;
        gap: 5px;
        padding: 0 9px;
      }

      .custom-dot {
        position: absolute;
        top: 3px;
        right: 3px;
        width: 6px;
        height: 6px;
        border-radius: 2px;
        background: var(--doc-mark);
        box-shadow: inset 0 0 0 1px rgba(14, 26, 58, 0.25);
      }

      /* Floating bottom dock matching the site's doc-control-bar */
      .pg-dock-root {
        position: fixed;
        inset: auto 0 18px 0;
        z-index: 48;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        padding: 0 12px;
        pointer-events: none;
        transition:
          bottom 450ms cubic-bezier(0.25, 0.46, 0.45, 0.94),
          padding 450ms cubic-bezier(0.25, 0.46, 0.45, 0.94),
          opacity 160ms var(--ease-out),
          transform 160ms var(--ease-out),
          visibility 160ms;
      }

      .has-inspector .pg-dock-root {
        bottom: calc(var(--inspector-h) + 14px);
      }

      .deck {
        pointer-events: auto;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        max-width: 100%;
        padding: 6px 8px 6px 12px;
        border-radius: 14px;
        background: #0e1a3a;
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, 0.06),
          0 16px 36px -12px rgba(14, 26, 58, 0.5);
      }

      :host-context(.dark) .deck {
        background: #0b1224;
        box-shadow:
          0 0 0 1px #1e293b,
          inset 0 1px 0 rgba(255, 255, 255, 0.04),
          0 16px 36px -12px rgba(0, 0, 0, 0.72);
      }

      .live-dot {
        width: 8px;
        height: 8px;
        border-radius: 2px;
        background: var(--doc-mark);
        box-shadow: inset 0 0 0 1px rgba(14, 26, 58, 0.22);
        flex-shrink: 0;
      }

      .dock-sep {
        width: 1px;
        height: 18px;
        background: rgba(255, 255, 255, 0.14);
        flex-shrink: 0;
      }

      .dock-group {
        display: inline-flex;
        align-items: center;
        gap: 2px;
      }

      .dock-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        height: 30px;
        padding: 0 10px;
        border: none;
        border-radius: 8px;
        background: transparent;
        color: #c7d2ea;
        font-family: var(--doc-font-sans);
        font-size: 12.5px;
        font-weight: 600;
        line-height: 1;
        white-space: nowrap;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        user-select: none;
        transition:
          background-color 140ms var(--ease-out),
          color 140ms var(--ease-out);
      }

      @media (hover: hover) and (pointer: fine) {
        .dock-btn:not(.is-on):hover {
          background: rgba(255, 255, 255, 0.08);
          color: #ffffff;
        }
      }

      .dock-btn.is-on {
        background: #2563eb;
        color: #ffffff;
      }

      .dock-btn:focus-visible {
        outline: 2px solid #8ab2fa;
        outline-offset: 2px;
      }

      /* Language dropdown opening upward from the dock */
      .lang-wrap {
        position: relative;
        display: inline-flex;
      }

      .dock-btn.lang-btn {
        padding: 0 8px 0 10px;
        background: rgba(255, 255, 255, 0.08);
        color: #ffffff;
      }

      @media (hover: hover) and (pointer: fine) {
        .dock-btn.lang-btn:not(.is-on):hover {
          background: rgba(255, 255, 255, 0.14);
        }
      }

      .lang-btn svg {
        transition: transform 150ms var(--ease-out);
      }

      .lang-btn.is-on svg {
        transform: rotate(180deg);
      }

      .lang-menu {
        position: absolute;
        bottom: calc(100% + 12px);
        left: 50%;
        flex-direction: column;
        align-items: stretch;
        gap: 2px;
        min-width: 174px;
        padding: 8px;
        transform: translateX(-50%);
        transform-origin: bottom center;
        z-index: 65;
        transition:
          opacity 150ms var(--ease-out),
          transform 150ms var(--ease-out);
      }

      @starting-style {
        .lang-menu {
          opacity: 0;
          transform: translateX(-50%) translateY(4px) scale(0.97);
        }
      }

      .lang-caption {
        padding: 2px 8px 6px;
        font-size: 11.5px;
        font-weight: 600;
        color: #8fa0c4;
      }

      .lang-item {
        display: flex;
        align-items: center;
        gap: 9px;
        padding: 5px 8px 5px 5px;
        border: none;
        border-radius: 8px;
        background: transparent;
        color: #e2e8f5;
        font-family: var(--doc-font-sans);
        font-size: 13px;
        font-weight: 550;
        text-align: left;
        cursor: pointer;
      }

      .lang-code {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 30px;
        height: 22px;
        padding: 0 6px;
        border-radius: 6px;
        background: rgba(255, 255, 255, 0.08);
        color: #c7d2ea;
        font-size: 11px;
        font-weight: 700;
        line-height: 1;
        flex-shrink: 0;
      }

      .lang-code.is-on {
        background: #2563eb;
        color: #ffffff;
      }

      @media (hover: hover) and (pointer: fine) {
        .lang-item:hover {
          background: rgba(255, 255, 255, 0.07);
        }
      }

      .lang-item:focus-visible {
        outline: 2px solid #8ab2fa;
        outline-offset: 1px;
      }

      .studio-sub {
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 0 0 1rem;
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
        .side-left .pg-dock-root {
          padding-left: calc(var(--side-w) + 24px);
        }
        .side-right .pg-dock-root {
          padding-right: calc(var(--side-w) + 24px);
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
        --ate-h2-margin: 2.5rem 0 0.85rem 0;
        --ate-h3-size: 1.12rem;
        --ate-h3-weight: 650;
        --ate-p-size: 1rem;
        --ate-p-margin: 0.75em 0;
      }

      .pg-shell.fill-container-active {
        position: relative;
        height: 450px;
        margin-top: 14px;
        padding: 18px 8px 8px;
        border: 2px dashed var(--doc-primary);
        border-radius: 14px;
        background: var(--doc-primary-soft);
        display: flex;
        flex-direction: column;
      }

      .pg-shell.fill-container-active::before {
        content: "fillContainer: true · height: 450px";
        position: absolute;
        top: -11px;
        left: 12px;
        padding: 2px 10px;
        border-radius: 999px;
        background: var(--doc-primary);
        color: #ffffff;
        font-family: var(--doc-font-mono);
        font-size: 10.5px;
        font-weight: 600;
        z-index: 5;
      }

      .pg-shell.fill-container-active > angular-tiptap-editor {
        flex: 1;
        min-height: 0;
        display: flex;
        flex-direction: column;
        height: 100%;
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
        ate-table-of-contents.ate-toc-host-floating {
          display: none !important;
        }
      }

      @media (max-width: 720px) {
        .studio-stage {
          --stage-w: min(960px, calc(100vw - 1.5rem));
        }
        .studio-page {
          --inspector-h: 55vh;
        }
        .pg-dock-root {
          bottom: 12px;
        }
        .has-inspector .pg-dock-root {
          bottom: calc(var(--inspector-h) + 10px);
        }
        .dock-bar {
          gap: 6px;
          padding: 6px 8px;
          border-radius: 13px;
          flex-wrap: wrap;
          justify-content: center;
        }
        .live-dot,
        .dock-sep--lead {
          display: none;
        }
        .dock-bar .dock-btn {
          height: 28px;
          padding: 0 8px;
          font-size: 12px;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .studio-stage,
        .side-drawer,
        .bottom-drawer,
        .bottom-drawer.open,
        .pg-dock-root,
        .lang-menu,
        .lang-btn svg {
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
  private docsLocale = inject(DocsLocaleService);
  private iconRegistry = inject(AteIconRegistry);
  private registry = inject(AteEditorRegistry);
  private toast = inject(PlaygroundToastService);
  private host = inject(ElementRef<HTMLElement>);
  private doc = inject(DOCUMENT);
  private platformId = inject(PLATFORM_ID);

  readonly pgEditor = viewChild<AngularTiptapEditorComponent>("pgEditor");
  readonly locales = PLAYGROUND_LOCALES;
  readonly initialContent = getPlaygroundDemoContent("en");

  readonly state = signal<PlaygroundStudioState>(createDefaultStudioState());
  readonly themeState = signal<PlaygroundThemeState>(cloneThemeState(EMPTY_THEME_STATE));
  readonly themeOpen = signal(false);
  readonly configOpen = signal(false);
  readonly inspectorOpen = signal(false);
  readonly langMenuOpen = signal(false);
  readonly showCodeView = signal(false);

  private readonly storageReady = signal(false);

  /** Live snapshot exposed by the editor for the bottom Inspector */
  readonly liveState = computed(
    () => this.registry.get("docs-playground-editor")?.stateSignal() ?? null
  );

  readonly reactiveFormControl = new FormControl(this.initialContent, {
    validators: [Validators.required],
  });

  readonly wordCount = signal(0);
  readonly charCount = signal(0);
  readonly isDirty = signal(false);
  readonly liveHtml = signal(this.initialContent);
  readonly liveMarkdown = signal("");
  readonly liveJson = signal("");

  private initialJsonSnapshot = "";
  private readonly customSlash = createDocsSlashCommands();
  private readonly customBubble = createDocsBubbleMenuCustomItems();

  readonly currentLanguageName = computed(
    () => this.locales.find(l => l.code === this.state().locale)?.name ?? "English"
  );

  readonly hasCustomTheme = computed(() => hasThemeOverrides(this.themeState()));
  readonly hasCustomConfig = computed(() => getConfigTabDirtyFlags(this.state()).any);

  readonly showTelemetryRibbon = computed(() => {
    const s = this.state();
    return (
      s.reactiveForm ||
      (s.maxCharacters !== undefined && s.maxCharacters > 0) ||
      !s.editable ||
      s.disabled ||
      this.isDirty()
    );
  });

  readonly generatedAngularCode = computed(() =>
    generatePlaygroundAngularCode(this.state(), this.liveHtml(), this.themeState())
  );

  readonly editorConfig = computed<AteEditorConfig>(() => {
    const s = this.state();
    const customSlashItems: AteSlashCommandItem[] = [];
    if (s.customSlashDocs) {
      customSlashItems.push(...this.customSlash);
    }
    if (s.customSlashMagic) {
      const title = s.magicCommandTitle.trim() || "Magic Template";
      customSlashItems.push({
        title,
        description: "Insert a custom structured block",
        icon: "callout",
        keywords: ["magic", "template", "custom"],
        command: editor => {
          editor.commands.insertContent(
            `<h3>${title}</h3><p>This block was inserted by a <strong>custom slash command</strong>.</p>`
          );
        },
      });
    }

    return {
      theme: this.theme.darkMode() ? "dark" : "light",
      locale: s.locale,
      mode: s.seamless ? "seamless" : "classic",
      height: s.height ? `${s.height}px` : undefined,
      minHeight: s.minHeight ? `${s.minHeight}px` : undefined,
      maxHeight: s.maxHeight ? `${s.maxHeight}px` : undefined,
      fillContainer: s.fillContainer,
      autofocus: s.autofocus,
      placeholder: s.placeholder.trim() ? s.placeholder.trim() : undefined,
      editable: s.editable,
      showEditToggle: s.showEditToggle,
      disabled: s.disabled,
      showToolbar: s.showToolbar,
      floatingToolbar: s.floatingToolbar,
      toolbar: s.toolbar,
      showBubbleMenu: s.showBubbleMenu,
      bubbleMenu: {
        ...s.bubbleMenu,
        custom: s.customBubbleWrapCallout ? this.customBubble : [],
      },
      showImageBubbleMenu: s.showImageBubbleMenu,
      imageBubbleMenu: s.imageBubbleMenu,
      enableImageMultiSelect: s.enableImageMultiSelect,
      imageSizes: { small: "33%", medium: "50%", large: "100%" },
      showTableMenu: s.showTableMenu,
      tableBubbleMenu: s.tableBubbleMenu,
      showCellMenu: s.showCellMenu,
      cellBubbleMenu: s.cellBubbleMenu,
      enableSlashCommands: s.enableSlashCommands,
      slashCommands: {
        ...s.slashCommands,
        custom: customSlashItems,
      },
      blockControls: s.blockControls,
      enableBlockShortcuts: s.enableBlockShortcuts,
      enableColumns: s.enableColumns,
      enableTableHandles: s.enableTableHandles,
      enableTableSort: s.enableTableSort,
      enableTableFilter: s.enableTableFilter,
      showFooter: s.showFooter,
      showWordCount: s.showWordCount,
      showCharacterCount: s.showCharacterCount,
      maxCharacters: s.maxCharacters,
      paste: {
        office: s.pasteOffice,
        external: s.pasteExternal,
        markdown: s.pasteMarkdown,
      },
      angularNodes: [
        DOC_CALLOUT_NODE,
        HOME_METRIC_NODE,
        INLINE_PILL_NODE,
        EDITABLE_CARD_NODE,
        PASTE_LAB_NODE,
      ],
    };
  });

  constructor() {
    effect(
      () => {
        this.iconRegistry.register(resolvePlaygroundIcons(this.state().iconSet));
      },
      { allowSignalWrites: true }
    );

    // Apply custom CSS variables cleanly for both Light & Dark mode
    effect(() => {
      const theme = this.themeState();
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }
      this.syncThemeStylesheet(theme);
    });

    // Persist studio state in localStorage once hydrated
    effect(() => {
      const currentState = this.state();
      const currentTheme = this.themeState();
      if (!this.storageReady() || !isPlatformBrowser(this.platformId)) {
        return;
      }
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ state: currentState, theme: currentTheme })
        );
      } catch {
        // Ignore storage quota or privacy restrictions
      }
    });

    afterNextRender(() => {
      this.loadPersistedState();
      this.storageReady.set(true);
    });
  }

  ngOnInit() {
    this.docsLocale.setLocale(this.state().locale);
    this.seo.update(
      "Playground",
      "Try every setting of the /ATE Angular editor live, then copy the matching Angular code."
    );
  }

  ngOnDestroy() {
    this.iconRegistry.register(resolvePlaygroundIcons("ate"));
    if (isPlatformBrowser(this.platformId)) {
      this.doc.getElementById(THEME_STYLE_ID)?.remove();
    }
  }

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

  toggleInspector() {
    this.inspectorOpen.update(v => !v);
  }

  toggleLangMenu(event: MouseEvent) {
    event.stopPropagation();
    this.langMenuOpen.update(v => !v);
  }

  onDocumentClick(event: MouseEvent) {
    if (!this.langMenuOpen()) {
      return;
    }
    const wrap = this.host.nativeElement.querySelector(".lang-wrap");
    if (wrap && !wrap.contains(event.target as Node)) {
      this.langMenuOpen.set(false);
    }
  }

  pickLocale(locale: PlaygroundLocale) {
    this.langMenuOpen.set(false);
    if (locale === this.state().locale) {
      return;
    }
    this.patchState("locale", locale);
    this.docsLocale.setLocale(locale);
    const cmp = this.pgEditor();
    const editor = cmp?.editor();
    if (cmp && editor) {
      const localized = getPlaygroundDemoContent(locale);
      cmp.setContent(localized, { resetHistory: true });
      this.initialJsonSnapshot = JSON.stringify(editor.getJSON());
      this.isDirty.set(false);
      this.syncState();
    }
  }

  setNotionMode(isNotion: boolean) {
    this.state.update(prev => ({
      ...prev,
      notionMode: isNotion,
      showToolbar: !isNotion,
      showFooter: false,
      showBubbleMenu: true,
      enableSlashCommands: true,
      showCharacterCount: !isNotion,
      showWordCount: !isNotion,
      seamless: isNotion,
      floatingToolbar: false,
      blockControls: isNotion ? "outside" : "none",
    }));
  }

  openCodeView() {
    this.syncState();
    this.showCodeView.set(true);
  }

  patchState<K extends keyof PlaygroundStudioState>(key: K, value: PlaygroundStudioState[K]) {
    this.state.update(prev => ({ ...prev, [key]: value }));
  }

  resetTheme() {
    this.themeState.set(cloneThemeState(EMPTY_THEME_STATE));
    this.patchState("iconSet", "material");
    this.toast.info("Theme reset to defaults.");
  }

  resetConfig() {
    const defaults = createDefaultStudioState();
    this.state.set(defaults);
    this.docsLocale.setLocale(defaults.locale);
    const cmp = this.pgEditor();
    const editor = cmp?.editor();
    if (cmp && editor) {
      cmp.setContent(getPlaygroundDemoContent(defaults.locale), { resetHistory: true });
      this.initialJsonSnapshot = JSON.stringify(editor.getJSON());
      this.isDirty.set(false);
      this.syncState();
    }
    this.toast.info("Configuration reset to defaults.");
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

  onEditableChange(editable: boolean) {
    if (editable !== this.state().editable) {
      this.patchState("editable", editable);
    }
  }

  onImageUploaded(event: AteImageUploadResult) {
    this.toast.success(`Image uploaded: ${event.name || "image"}`);
  }

  onImageRejected(event: AteImageRejection) {
    const fileName = event.file.name;
    const fileType = event.file.type || "unknown";
    const messages: Record<AteImageRejection["reason"], string> = {
      "invalid-type": `Image rejected: ${fileType} is not allowed.`,
      "too-large": `Image rejected: ${fileName} is too large.`,
      "upload-failed": `Image upload failed: ${fileName}.`,
    };
    this.toast.warning(messages[event.reason]);
  }

  onPastedImageRejected(event: AtePastedImageRejection) {
    const messages: Record<AtePastedImageRejection["reason"], string> = {
      unreachable: "Pasted image skipped (unreachable source).",
      "invalid-type": "Pasted image skipped (type not allowed).",
      "too-large": "Pasted image skipped (too large).",
      "upload-failed": "Pasted image upload failed.",
    };
    this.toast.warning(messages[event.reason]);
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
    cmp.setContent(getPlaygroundDemoContent(this.state().locale), { resetHistory: true });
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

  private syncThemeStylesheet(theme: PlaygroundThemeState) {
    let styleEl = this.doc.getElementById(THEME_STYLE_ID) as HTMLStyleElement | null;
    if (!hasThemeOverrides(theme)) {
      styleEl?.remove();
      return;
    }
    if (!styleEl) {
      styleEl = this.doc.createElement("style");
      styleEl.id = THEME_STYLE_ID;
      this.doc.head.appendChild(styleEl);
    }

    const buildVarDecls = (map: PlaygroundThemeState["light"]) => {
      const decls: string[] = [];
      for (const [key, val] of Object.entries(map)) {
        if (!val) {
          continue;
        }
        decls.push(`  ${key}: ${val};`);
        // Mirror aliases so docs shell tokens & library tokens both follow
        if (key === "--ate-primary") {
          decls.push(`  --ate-primary-hover: ${val};`);
          decls.push(`  --ate-link-color: ${val};`);
        } else if (key === "--ate-border") {
          decls.push(`  --ate-border-color: ${val};`);
        } else if (key === "--ate-surface") {
          decls.push(`  --ate-background: ${val};`);
        } else if (key === "--ate-text") {
          decls.push(`  --ate-text-color: ${val};`);
          decls.push(`  --ate-text-primary: ${val};`);
        }
      }
      return decls.join("\n");
    };

    const chunks: string[] = [];
    const lightDecls = buildVarDecls(theme.light);
    if (lightDecls) {
      chunks.push(`:root .pg-shell #docs-playground-editor {\n${lightDecls}\n}`);
      if (theme.light["--ate-surface"]) {
        chunks.push(
          `:root .pg-shell.mode-classic { background: ${theme.light["--ate-surface"]}; }`
        );
      }
      if (theme.light["--ate-highlight-bg"]) {
        chunks.push(
          `:root .pg-shell .ProseMirror mark { background: ${theme.light["--ate-highlight-bg"]}; }`
        );
      }
      if (theme.light["--ate-code-background"] || theme.light["--ate-code-color"]) {
        chunks.push(
          `:root .pg-shell .ProseMirror :not(pre) > code { ${
            theme.light["--ate-code-background"]
              ? `background: ${theme.light["--ate-code-background"]};`
              : ""
          } ${theme.light["--ate-code-color"] ? `color: ${theme.light["--ate-code-color"]};` : ""} }`
        );
      }
    }

    const darkDecls = buildVarDecls(theme.dark);
    if (darkDecls) {
      chunks.push(
        `:root.dark .pg-shell #docs-playground-editor, :root body.dark .pg-shell #docs-playground-editor {\n${darkDecls}\n}`
      );
      if (theme.dark["--ate-surface"]) {
        chunks.push(
          `:root.dark .pg-shell.mode-classic, :root body.dark .pg-shell.mode-classic { background: ${theme.dark["--ate-surface"]}; }`
        );
      }
      if (theme.dark["--ate-highlight-bg"]) {
        chunks.push(
          `:root.dark .pg-shell .ProseMirror mark, :root body.dark .pg-shell .ProseMirror mark { background: ${theme.dark["--ate-highlight-bg"]}; }`
        );
      }
      if (theme.dark["--ate-code-background"] || theme.dark["--ate-code-color"]) {
        chunks.push(
          `:root.dark .pg-shell .ProseMirror :not(pre) > code, :root body.dark .pg-shell .ProseMirror :not(pre) > code { ${
            theme.dark["--ate-code-background"]
              ? `background: ${theme.dark["--ate-code-background"]};`
              : ""
          } ${theme.dark["--ate-code-color"] ? `color: ${theme.dark["--ate-code-color"]};` : ""} }`
        );
      }
    }

    styleEl.textContent = chunks.join("\n");
  }

  private loadPersistedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return;
      }
      const parsed = JSON.parse(raw) as {
        state?: Partial<PlaygroundStudioState>;
        theme?: Partial<PlaygroundThemeState>;
      };

      if (parsed.state && typeof parsed.state === "object") {
        const defaults = createDefaultStudioState();
        const s = parsed.state;
        const validLocale = PLAYGROUND_LOCALES.some(l => l.code === s.locale)
          ? (s.locale as PlaygroundLocale)
          : defaults.locale;
        const validIconSet =
          s.iconSet && s.iconSet in PLAYGROUND_ICON_SETS ? s.iconSet : defaults.iconSet;

        this.docsLocale.setLocale(validLocale);
        this.state.set({
          ...defaults,
          ...s,
          locale: validLocale,
          iconSet: validIconSet,
          toolbar: { ...defaults.toolbar, ...(s.toolbar ?? {}) },
          bubbleMenu: { ...defaults.bubbleMenu, ...(s.bubbleMenu ?? {}) },
          imageBubbleMenu: { ...defaults.imageBubbleMenu, ...(s.imageBubbleMenu ?? {}) },
          tableBubbleMenu: { ...defaults.tableBubbleMenu, ...(s.tableBubbleMenu ?? {}) },
          cellBubbleMenu: { ...defaults.cellBubbleMenu, ...(s.cellBubbleMenu ?? {}) },
          slashCommands: { ...defaults.slashCommands, ...(s.slashCommands ?? {}) },
          toc: { ...ATE_DEFAULT_TOC_CONFIG, ...(s.toc ?? {}) },
        });

        if (validLocale !== "en") {
          const cmp = this.pgEditor();
          if (cmp) {
            cmp.setContent(getPlaygroundDemoContent(validLocale), { resetHistory: true });
            this.syncState();
          }
        }
      }

      if (parsed.theme && typeof parsed.theme === "object") {
        this.themeState.set({
          light: { ...(parsed.theme.light ?? {}) },
          dark: { ...(parsed.theme.dark ?? {}) },
        });
      }
    } catch {
      // Ignore malformed storage entries
    }
  }
}
