import { Component, inject, signal, computed, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterLink } from "@angular/router";
import {
  AngularTiptapEditorComponent,
  AteContentViewerComponent,
  AteEditorConfig,
  ATE_DEFAULT_BUBBLE_MENU_CONFIG,
  ATE_DEFAULT_SLASH_COMMANDS_CONFIG,
  ATE_DEFAULT_TOOLBAR_CONFIG,
} from "angular-tiptap-editor";
import { DocsThemeService } from "../services/docs-theme.service";
import { SeoService } from "../services/seo.service";

const HOME_EDITOR_CONTENT = `
<h2>Try the editor directly</h2>
<p>Type <code>/</code> for slash commands, select text to open the contextual bubble menu, drag any block by its left handle, or paste directly from Word or Excel.</p>
<ul data-type="taskList">
  <li data-type="taskItem" data-checked="true"><p>Built on Tiptap v3 with Angular Signals and OnPush</p></li>
  <li data-type="taskItem" data-checked="true"><p>Embed standalone Angular components as document nodes</p></li>
  <li data-type="taskItem" data-checked="false"><p>Hover the table below to drag rows, sort, or filter columns</p></li>
</ul>
<table>
  <tr>
    <th>Capability</th>
    <th>License</th>
    <th>Included</th>
  </tr>
  <tr>
    <td>Row and column drag handles</td>
    <td>MIT</td>
    <td>Built-in</td>
  </tr>
  <tr>
    <td>Multi-column table sort and filter</td>
    <td>MIT</td>
    <td>Built-in</td>
  </tr>
  <tr>
    <td>Office paste prompt (Keep / Merge / Clean)</td>
    <td>MIT</td>
    <td>Built-in</td>
  </tr>
</table>
`;

@Component({
  selector: "app-home-page",
  standalone: true,
  imports: [CommonModule, RouterLink, AngularTiptapEditorComponent, AteContentViewerComponent],
  template: `
    <div class="home-page">
      <!-- Asymmetric Editorial Hero -->
      <section class="hero doc-enter">
        <div class="hero-copy">
          <h1 class="hero-title">
            Rich-text editing built for modern Angular.
          </h1>
          <p class="hero-lead">
            A Signal-native editor on Tiptap v3 with clean Word and Excel paste, live Angular
            components inside the document, and pro table controls included under MIT.
          </p>

          <div class="hero-actions">
            <a routerLink="/docs/getting-started" class="btn-primary">Read documentation</a>
            <a routerLink="/playground" class="btn-secondary">Open playground</a>
          </div>

          <div class="install-bar">
            <span class="install-prompt" aria-hidden="true">$</span>
            <code>npm install &#64;flogeez/angular-tiptap-editor</code>
            <button
              type="button"
              class="copy-key"
              (click)="copyInstall()"
              aria-label="Copy npm install command">
              {{ copied() ? "Copied" : "Copy" }}
            </button>
          </div>
        </div>

        <dl class="hero-specs" aria-label="Technical specifications">
          <div class="spec-row">
            <dt>Engine</dt>
            <dd>Tiptap v3 &amp; ProseMirror</dd>
          </div>
          <div class="spec-row">
            <dt>Angular</dt>
            <dd>18+ Signals, OnPush, Zoneless</dd>
          </div>
          <div class="spec-row">
            <dt>Extensibility</dt>
            <dd>Live Angular NodeViews</dd>
          </div>
          <div class="spec-row">
            <dt>License</dt>
            <dd>MIT, no paid tiers</dd>
          </div>
        </dl>
      </section>

      <!-- Live Interactive Editor Stage -->
      <section class="stage-section">
        <div class="stage-frame">
          <div class="stage-bar">
            <div class="stage-tabs" role="tablist" aria-label="Editor presentation mode">
              <button
                type="button"
                role="tab"
                [attr.aria-selected]="editorMode() === 'notion'"
                class="stage-tab"
                [class.active]="editorMode() === 'notion'"
                (click)="editorMode.set('notion')">
                Notion mode
              </button>
              <button
                type="button"
                role="tab"
                [attr.aria-selected]="editorMode() === 'classic'"
                class="stage-tab"
                [class.active]="editorMode() === 'classic'"
                (click)="editorMode.set('classic')">
                Classic toolbar
              </button>
            </div>
            <span class="stage-hint">Type / for commands or paste from Word</span>
          </div>

          <div class="stage-body" [class.notion-body]="editorMode() === 'notion'">
            @defer (on idle) {
              <angular-tiptap-editor
                id="home-live-editor"
                [content]="initialContent"
                [config]="editorConfig()" />
            } @placeholder {
              <ate-content-viewer [html]="initialContent" [trusted]="true" />
            }
          </div>
        </div>
      </section>

      <!-- 3 Core Pillars — Open Editorial Rule Grid -->
      <section class="pillars-section">
        <div class="pillar">
          <h2>Clean Word and Excel paste</h2>
          <p>
            Keeps headings, table column widths, merged cells, and highlights while stripping
            Office markup noise. Enable the non-intrusive Keep, Merge, or Clean up prompt when users
            need control.
          </p>
          <a routerLink="/docs/paste" class="text-link">Configure paste modes</a>
        </div>

        <div class="pillar">
          <h2>Angular components as nodes</h2>
          <p>
            Mount standalone Angular components directly inside ProseMirror with
            <code>AteAngularNodeView</code>. Dependency injection, reactive Signals, undo history,
            and editable sub-regions work out of the box.
          </p>
          <a routerLink="/docs/angular-nodes" class="text-link">Build an Angular Node</a>
        </div>

        <div class="pillar">
          <h2>Paid features elsewhere, MIT here</h2>
          <p>
            Draggable row and column handles, typed column sorting, multi-column filtering,
            floating Table of Contents, multi-image resizing, and lossless Markdown ship in the
            core MIT package.
          </p>
          <a routerLink="/compare" class="text-link">Compare with alternatives</a>
        </div>
      </section>

      <footer class="site-footer">
        <span>Every documentation page on this site is written in Markdown and rendered by /ATE itself.</span>
        <a routerLink="/docs/markdown" class="footer-link">How it works</a>
      </footer>
    </div>
  `,
  styles: [
    `
      .home-page {
        max-width: var(--doc-max-width);
        margin: 0 auto;
        padding: 4.25rem 1.5rem 5rem;
      }

      .hero {
        display: grid;
        grid-template-columns: minmax(0, 1.35fr) minmax(260px, 0.85fr);
        gap: 3.5rem;
        align-items: end;
        margin-bottom: 3.75rem;
      }

      .hero-title {
        margin: 0 0 1.1rem;
        font-size: clamp(2.15rem, 4.2vw, 3.15rem);
        font-weight: 700;
        letter-spacing: -0.032em;
        line-height: 1.08;
        color: var(--doc-text);
      }

      .hero-lead {
        margin: 0 0 1.75rem;
        max-width: 56ch;
        font-size: 1.05rem;
        line-height: 1.62;
        color: var(--doc-text-secondary);
      }

      .hero-actions {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 1.25rem;
        flex-wrap: wrap;
      }

      .btn-primary,
      .btn-secondary {
        display: inline-flex;
        align-items: center;
        height: 40px;
        padding: 0 18px;
        border-radius: 9px;
        font-size: 14px;
        font-weight: 600;
        text-decoration: none;
        transition:
          background-color 150ms var(--ease-out),
          border-color 150ms var(--ease-out),
          transform 140ms var(--ease-out);
      }

      .btn-primary {
        background: var(--doc-primary);
        color: #ffffff;
      }

      .btn-primary:hover {
        background: var(--doc-primary-hover);
      }

      .btn-secondary {
        border: 1px solid var(--doc-border);
        background: var(--doc-surface);
        color: var(--doc-text);
      }

      .btn-secondary:hover {
        border-color: var(--doc-border-strong);
      }

      .btn-primary:active,
      .btn-secondary:active,
      .copy-key:active,
      .stage-tab:active {
        transform: scale(0.97);
      }

      .install-bar {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        height: 40px;
        padding: 0 6px 0 13px;
        border-radius: 9px;
        border: 1px solid var(--doc-border);
        background: var(--doc-surface);
        font-family: var(--doc-font-mono);
        font-size: 12.5px;
        color: var(--doc-text);
        max-width: 100%;
      }

      .install-prompt {
        color: var(--doc-text-muted);
        user-select: none;
      }

      .install-bar code {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .copy-key {
        height: 28px;
        padding: 0 10px;
        border-radius: 6px;
        border: 1px solid var(--doc-border);
        background: var(--doc-bg);
        color: var(--doc-text-secondary);
        font-family: var(--doc-font-sans);
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        box-shadow: 0 1px 0 var(--doc-border);
        transition:
          color 140ms var(--ease-out),
          border-color 140ms var(--ease-out),
          transform 140ms var(--ease-out);
      }

      .copy-key:hover {
        color: var(--doc-text);
        border-color: var(--doc-border-strong);
      }

      .hero-specs {
        margin: 0;
        border-top: 1px solid var(--doc-border);
      }

      .spec-row {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 1rem;
        padding: 11px 0;
        border-bottom: 1px solid var(--doc-border);
        font-size: 13.5px;
      }

      .spec-row dt {
        color: var(--doc-text-muted);
        font-weight: 500;
      }

      .spec-row dd {
        margin: 0;
        color: var(--doc-text);
        font-weight: 500;
        text-align: right;
      }

      .stage-section {
        margin-bottom: 4.5rem;
      }

      .stage-frame {
        border-radius: 14px;
        border: 1px solid var(--doc-border);
        background: var(--doc-surface);
        overflow: hidden;
      }

      .stage-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding: 8px 14px;
        border-bottom: 1px solid var(--doc-border);
        background: var(--doc-bg);
      }

      .stage-tabs {
        display: inline-flex;
        gap: 4px;
      }

      .stage-tab {
        height: 28px;
        padding: 0 10px;
        border-radius: 7px;
        border: 1px solid transparent;
        background: transparent;
        color: var(--doc-text-secondary);
        font-size: 12.5px;
        font-weight: 500;
        cursor: pointer;
        transition:
          background-color 140ms var(--ease-out),
          color 140ms var(--ease-out),
          border-color 140ms var(--ease-out),
          transform 140ms var(--ease-out);
      }

      .stage-tab:hover {
        color: var(--doc-text);
      }

      .stage-tab.active {
        background: var(--doc-surface);
        border-color: var(--doc-border);
        color: var(--doc-text);
      }

      .stage-hint {
        font-size: 12.5px;
        color: var(--doc-text-muted);
      }

      .stage-body {
        padding: 12px;
      }

      .stage-body.notion-body {
        padding: 20px 16px;
      }

      .pillars-section {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        border-top: 1px solid var(--doc-border);
        padding-top: 2.5rem;
        margin-bottom: 4rem;
      }

      .pillar {
        display: flex;
        flex-direction: column;
        padding: 0 1.75rem;
        border-left: 1px solid var(--doc-border);
      }

      .pillar:first-child {
        padding-left: 0;
        border-left: none;
      }

      .pillar:last-child {
        padding-right: 0;
      }

      .pillar h2 {
        margin: 0 0 0.65rem;
        font-size: 1.05rem;
        font-weight: 600;
        letter-spacing: -0.01em;
        color: var(--doc-text);
      }

      .pillar p {
        margin: 0 0 1.25rem;
        font-size: 0.93rem;
        line-height: 1.62;
        color: var(--doc-text-secondary);
        flex: 1;
      }

      .pillar code {
        font-family: var(--doc-font-mono);
        font-size: 0.84em;
        padding: 1px 5px;
        border-radius: 4px;
        background: var(--doc-surface-subtle);
        color: var(--doc-text);
      }

      .text-link {
        align-self: flex-start;
        font-size: 13.5px;
        font-weight: 500;
        color: var(--doc-primary);
        text-decoration: underline;
        text-underline-offset: 3px;
        text-decoration-color: color-mix(in srgb, var(--doc-primary) 40%, transparent);
        transition: text-decoration-color 150ms var(--ease-out);
      }

      .text-link:hover {
        text-decoration-color: var(--doc-primary);
      }

      .site-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding-top: 1.75rem;
        border-top: 1px solid var(--doc-border);
        font-size: 13px;
        color: var(--doc-text-muted);
        flex-wrap: wrap;
      }

      .footer-link {
        color: var(--doc-text-secondary);
        text-decoration: underline;
        text-underline-offset: 3px;
      }

      .footer-link:hover {
        color: var(--doc-text);
      }

      @media (max-width: 900px) {
        .hero {
          grid-template-columns: 1fr;
          gap: 2.25rem;
        }
        .pillars-section {
          grid-template-columns: 1fr;
          gap: 2rem;
        }
        .pillar {
          padding: 0;
          border-left: none;
          padding-top: 1.5rem;
          border-top: 1px solid var(--doc-border);
        }
        .pillar:first-child {
          padding-top: 0;
          border-top: none;
        }
        .stage-hint {
          display: none;
        }
      }
    `,
  ],
})
export class HomePageComponent implements OnInit {
  private theme = inject(DocsThemeService);
  private seo = inject(SeoService);

  readonly initialContent = HOME_EDITOR_CONTENT;
  readonly editorMode = signal<"notion" | "classic">("notion");
  readonly copied = signal(false);

  readonly editorConfig = computed<AteEditorConfig>(() => {
    const isNotion = this.editorMode() === "notion";
    return {
      theme: this.theme.darkMode() ? "dark" : "light",
      mode: isNotion ? "seamless" : "classic",
      showToolbar: !isNotion,
      toolbar: {
        ...ATE_DEFAULT_TOOLBAR_CONFIG,
        highlight: true,
        taskList: true,
        table: true,
      },
      showBubbleMenu: true,
      bubbleMenu: {
        ...ATE_DEFAULT_BUBBLE_MENU_CONFIG,
        blockType: true,
        highlight: true,
      },
      enableSlashCommands: true,
      slashCommands: { ...ATE_DEFAULT_SLASH_COMMANDS_CONFIG },
      blockControls: isNotion ? "inside" : "none",
      enableTableHandles: true,
      enableTableSort: true,
      enableTableFilter: true,
      paste: { office: "prompt", external: "prompt" },
    };
  });

  ngOnInit() {
    this.seo.update(
      "/ATE — Angular Tiptap Editor",
      "Signal-based rich-text editor for Angular 18+ built on Tiptap v3. Clean Word/Excel paste, Angular Nodes, and pro tables under MIT."
    );
  }

  copyInstall() {
    navigator.clipboard.writeText("npm install @flogeez/angular-tiptap-editor").then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    });
  }
}
