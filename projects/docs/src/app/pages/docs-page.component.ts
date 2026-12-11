import { Component, inject, signal, computed, viewChild, effect } from "@angular/core";
import { CommonModule } from "@angular/common";
import { ActivatedRoute, Router, RouterLink, RouterLinkActive } from "@angular/router";
import { toSignal } from "@angular/core/rxjs-interop";
import { map } from "rxjs";
import {
  AngularTiptapEditorComponent,
  AteContentViewerComponent,
  AteEditorConfig,
  AteEditorRegistry,
  AteTableOfContentsComponent,
  ATE_DEFAULT_BUBBLE_MENU_CONFIG,
  ATE_DEFAULT_SLASH_COMMANDS_CONFIG,
} from "angular-tiptap-editor";
import { DocsCatalogService } from "../services/docs-catalog.service";
import { DocsSearchService } from "../services/docs-search.service";
import { DocsThemeService } from "../services/docs-theme.service";
import { SeoService } from "../services/seo.service";
import { DOC_CALLOUT_NODE } from "../nodes/doc-callout-node.component";
import { DOC_DEMO_NODE } from "../nodes/doc-demo-node.component";
import { DocsCodeHighlightExtension } from "../utils/docs-code-highlight.extension";
import {
  expandDirectivesForEditor,
  serializeEditorToDirectiveMarkdown,
} from "../utils/docs-markdown.utils";

@Component({
  selector: "app-docs-page",
  standalone: true,
  host: { "(click)": "onArticleClick($event)" },
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    AngularTiptapEditorComponent,
    AteContentViewerComponent,
    AteTableOfContentsComponent,
  ],
  template: `
    <div class="docs-layout">
      <!-- Left Docs Navigation -->
      <aside class="docs-sidebar" aria-label="Documentation navigation">
        <button type="button" class="sidebar-search-btn" (click)="search.open()">
          <span>Search docs…</span>
          <kbd>⌘K</kbd>
        </button>

        @for (group of groupedPages(); track group.section) {
          <div class="nav-group">
            <div class="nav-group-title">{{ group.section }}</div>
            <div class="nav-group-list">
              @for (page of group.items; track page.slug) {
                <a
                  [routerLink]="['/docs', page.slug]"
                  routerLinkActive="active"
                  class="sidebar-link">
                  {{ page.title }}
                </a>
              }
            </div>
          </div>
        }
      </aside>

      <!-- Main Doc Article rendered by ATE itself -->
      <main class="docs-main">
        <div class="doc-toolbar">
          <span class="doc-source-badge">{{ currentSection() }}</span>

          <div class="doc-toolbar-actions">
            <button
              type="button"
              class="doc-action-btn"
              [class.is-editing]="isEditing()"
              (click)="toggleEditing()">
              {{ isEditing() ? "Done" : "Edit page" }}
            </button>
            <button
              type="button"
              class="doc-action-btn"
              [class.active]="showMarkdown()"
              (click)="toggleMarkdown()">
              {{ showMarkdown() ? "Hide Markdown" : "View Markdown" }}
            </button>
          </div>
        </div>

        @if (showMarkdown()) {
          <div class="md-drawer">
            <div class="md-drawer-head">
              <span>Round-trip Markdown with :::callout and :::demo directives</span>
              <button type="button" class="md-copy-btn" (click)="copyMarkdown()">
                {{ copiedMd() ? "Copied" : "Copy" }}
              </button>
            </div>
            <pre><code>{{ roundTripMarkdown() }}</code></pre>
          </div>
        }

        <article class="docs-article" [class.is-editing]="isEditing()">
          @defer (on immediate) {
            <div class="docs-seamless-editor" [class.with-gutter]="isEditing()">
              <angular-tiptap-editor
                #docReader
                id="docs-article-editor"
                editorId="docs-article-editor"
                [config]="readerConfig()"
                (editorCreated)="onEditorReady()"
                (contentChange)="refreshRoundTripMarkdown()" />
            </div>
          } @placeholder {
            <ate-content-viewer [html]="staticHtml()" [trusted]="true" />
          }
        </article>

        <!-- Previous / Next Page Navigation -->
        <nav class="doc-pager" aria-label="Pagination">
          @if (prevPage(); as prev) {
            <a [routerLink]="['/docs', prev.slug]" class="pager-link">
              <span class="pager-dir">Previous</span>
              <span class="pager-title">{{ prev.title }}</span>
            </a>
          } @else {
            <span></span>
          }

          @if (nextPage(); as next) {
            <a [routerLink]="['/docs', next.slug]" class="pager-link next">
              <span class="pager-dir">Next</span>
              <span class="pager-title">{{ next.title }}</span>
            </a>
          }
        </nav>
      </main>

      <!-- Native ATE Floating TOC -->
      <ate-table-of-contents
        editor="docs-article-editor"
        [floating]="true"
        positionMode="fixed"
        position="right"
        variant="minimal"
        [hoverExpand]="true"
        [showTitle]="true" />
    </div>
  `,
  styles: [
    `
      .docs-layout {
        max-width: var(--doc-max-width);
        margin: 0 auto;
        padding: 3.25rem 1.5rem 7rem;
        display: grid;
        grid-template-columns: 220px minmax(0, 1fr);
        gap: 4.5rem;
        align-items: start;
      }

      .docs-sidebar {
        position: sticky;
        top: calc(var(--doc-header-offset) + 2.5rem);
        transition: top 240ms var(--ease-out);
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
      }

      .sidebar-search-btn {
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
        height: 34px;
        padding: 0 10px;
        border-radius: 8px;
        border: 1px solid var(--doc-border);
        background: var(--doc-surface);
        color: var(--doc-text-muted);
        font-size: 12.5px;
        cursor: pointer;
        transition:
          color 140ms var(--ease-out),
          border-color 140ms var(--ease-out);
      }

      @media (hover: hover) and (pointer: fine) {
        .sidebar-search-btn:hover {
          color: var(--doc-text);
          border-color: var(--doc-border-strong);
        }
      }

      .nav-group {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .nav-group-title {
        font-size: 13px;
        font-weight: 600;
        color: var(--doc-text);
        padding-left: 12px;
      }

      .nav-group-list {
        display: flex;
        flex-direction: column;
        border-left: 1px solid var(--doc-border);
      }

      .sidebar-link {
        position: relative;
        margin-left: -1px;
        padding: 6px 12px;
        border-left: 2px solid transparent;
        font-size: 13.5px;
        color: var(--doc-text-secondary);
        text-decoration: none;
        transition:
          color 140ms var(--ease-out),
          border-color 140ms var(--ease-out);
      }

      @media (hover: hover) and (pointer: fine) {
        .sidebar-link:hover {
          color: var(--doc-text);
          border-left-color: var(--doc-border-strong);
        }
      }

      .sidebar-link.active {
        color: var(--doc-primary);
        border-left-color: var(--doc-primary);
        font-weight: 500;
      }

      .docs-main {
        min-width: 0;
        max-width: 74ch;
      }

      .doc-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 2.25rem;
        padding-bottom: 1rem;
        border-bottom: 1px solid var(--doc-border);
        flex-wrap: wrap;
      }

      .doc-source-badge {
        font-size: 14px;
        font-weight: 600;
        color: var(--doc-text-secondary);
      }

      .doc-toolbar-actions {
        display: flex;
        align-items: center;
        gap: 6px;
      }

      .doc-action-btn {
        height: 30px;
        padding: 0 11px;
        border-radius: 7px;
        border: 1px solid var(--doc-border);
        background: var(--doc-surface);
        color: var(--doc-text-secondary);
        font-size: 12.5px;
        font-weight: 500;
        cursor: pointer;
        transition:
          color 140ms var(--ease-out),
          border-color 140ms var(--ease-out),
          background-color 140ms var(--ease-out),
          transform 140ms var(--ease-out);
      }

      @media (hover: hover) and (pointer: fine) {
        .doc-action-btn:hover {
          color: var(--doc-text);
          border-color: var(--doc-border-strong);
        }
      }

      .doc-action-btn:active,
      .md-copy-btn:active {
        transform: scale(0.97);
      }

      .doc-action-btn.active {
        border-color: var(--doc-border-strong);
        background: var(--doc-surface-subtle);
        color: var(--doc-text);
      }

      /* Yellow marks what you can edit: the button while editing, and a rule beside the page */
      .doc-action-btn.is-editing {
        border-color: #e6c62e;
        background: var(--doc-mark);
        color: #0e1a3a;
      }

      .docs-article.is-editing {
        box-shadow: -14px 0 0 -11px var(--doc-mark);
      }

      .md-drawer {
        margin-bottom: 1.75rem;
        border-radius: 10px;
        border: 1px solid var(--doc-code-border);
        background: var(--doc-code-bg);
        color: var(--doc-code-text);
        overflow: hidden;
        transform-origin: top center;
        opacity: 1;
        transform: translateY(0) scale(1);
        transition:
          opacity 180ms var(--ease-out),
          transform 180ms var(--ease-out);
      }

      @starting-style {
        .md-drawer {
          opacity: 0;
          transform: translateY(-4px) scale(0.99);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .md-drawer {
          transition: opacity 160ms ease;
        }
        @starting-style {
          .md-drawer {
            opacity: 0;
            transform: none;
          }
        }
      }

      .md-drawer-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 8px 12px;
        border-bottom: 1px solid var(--doc-code-border);
        font-size: 12px;
        color: var(--doc-text-muted);
      }

      .md-copy-btn {
        padding: 3px 9px;
        border-radius: 6px;
        border: 1px solid #334155;
        background: transparent;
        color: #e2e8f0;
        font-size: 12px;
        cursor: pointer;
        transition: transform 140ms var(--ease-out);
      }

      .md-drawer pre {
        margin: 0;
        padding: 12px 14px;
        max-height: 320px;
        overflow: auto;
        white-space: pre-wrap;
        overflow-wrap: break-word;
        font-family: var(--doc-font-mono);
        font-size: 12px;
        line-height: 1.55;
      }

      .doc-pager {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 1rem;
        margin-top: 3.5rem;
        padding-top: 1.5rem;
        border-top: 1px solid var(--doc-border);
      }

      .pager-link {
        display: flex;
        flex-direction: column;
        gap: 2px;
        padding: 12px 14px;
        border-radius: 10px;
        border: 1px solid var(--doc-border);
        background: var(--doc-surface);
        text-decoration: none;
        transition:
          border-color 150ms var(--ease-out),
          transform 140ms var(--ease-out);
      }

      .pager-link.next {
        text-align: right;
      }

      @media (hover: hover) and (pointer: fine) {
        .pager-link:hover {
          border-color: var(--doc-border-strong);
        }
      }

      .pager-link:active {
        transform: scale(0.985);
      }

      .pager-dir {
        font-size: 12px;
        color: var(--doc-text-muted);
      }

      .pager-title {
        font-size: 14px;
        font-weight: 600;
        color: var(--doc-text);
      }

      @media (max-width: 1160px) {
        ate-table-of-contents {
          display: none !important;
        }
      }

      @media (max-width: 820px) {
        .docs-layout {
          grid-template-columns: 1fr;
          gap: 1.5rem;
        }
        .docs-sidebar {
          position: static;
          flex-direction: row;
          flex-wrap: wrap;
          gap: 1rem;
          padding-bottom: 1rem;
          border-bottom: 1px solid var(--doc-border);
        }
        .nav-group-list {
          flex-direction: row;
          flex-wrap: wrap;
          border-left: none;
          gap: 4px;
        }
        .sidebar-link {
          border-left: none;
          border-radius: 6px;
          padding: 5px 9px;
        }
        .sidebar-link.active {
          background: var(--doc-primary-soft);
        }
      }
    `,
  ],
})
export class DocsPageComponent {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private catalog = inject(DocsCatalogService);
  readonly search = inject(DocsSearchService);
  private theme = inject(DocsThemeService);
  private registry = inject(AteEditorRegistry);
  private seo = inject(SeoService);

  readonly docReader = viewChild<AngularTiptapEditorComponent>("docReader");

  readonly currentSlug = toSignal(
    this.route.paramMap.pipe(map(params => params.get("slug") || "getting-started")),
    { initialValue: "getting-started" }
  );

  readonly isEditing = signal(false);
  readonly showMarkdown = signal(false);
  readonly roundTripMarkdown = signal("");
  readonly copiedMd = signal(false);
  private editorReady = signal(false);

  readonly groupedPages = computed(() => {
    const groups = new Map<string, typeof this.catalog.pages>();
    for (const page of this.catalog.pages) {
      const list = groups.get(page.section) ?? [];
      list.push(page);
      groups.set(page.section, list);
    }
    return Array.from(groups.entries()).map(([section, items]) => ({ section, items }));
  });

  readonly currentSection = computed(() => this.catalog.getMeta(this.currentSlug()).section);

  readonly staticHtml = computed(() => this.catalog.getDoc(this.currentSlug()).staticHtml);

  readonly prevPage = computed(() => {
    const idx = this.catalog.pages.findIndex(p => p.slug === this.currentSlug());
    return idx > 0 ? this.catalog.pages[idx - 1] : null;
  });

  readonly nextPage = computed(() => {
    const idx = this.catalog.pages.findIndex(p => p.slug === this.currentSlug());
    return idx >= 0 && idx < this.catalog.pages.length - 1 ? this.catalog.pages[idx + 1] : null;
  });

  readonly readerConfig = computed<AteEditorConfig>(() => {
    const editing = this.isEditing();
    return {
      theme: this.theme.darkMode() ? "dark" : "light",
      mode: "seamless",
      editable: editing,
      showToolbar: false,
      showBubbleMenu: editing,
      bubbleMenu: {
        ...ATE_DEFAULT_BUBBLE_MENU_CONFIG,
        blockType: true,
        highlight: true,
      },
      enableSlashCommands: editing,
      slashCommands: { ...ATE_DEFAULT_SLASH_COMMANDS_CONFIG },
      blockControls: editing ? "inside" : "none",
      angularNodes: [DOC_CALLOUT_NODE, DOC_DEMO_NODE],
      tiptapExtensions: [DocsCodeHighlightExtension],
    };
  });

  constructor() {
    effect(() => {
      const slug = this.currentSlug();
      const ready = this.editorReady();
      const meta = this.catalog.getMeta(slug);
      this.seo.update(meta.title, meta.description);

      if (ready) {
        queueMicrotask(() => this.loadDoc(slug));
      }
    });
  }

  onEditorReady() {
    this.editorReady.set(true);
  }

  /** Internal links inside the read-only article navigate with the router instead of reloading. */
  onArticleClick(event: MouseEvent) {
    if (this.isEditing() || event.defaultPrevented || event.button !== 0) {
      return;
    }
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    const anchor = (event.target as HTMLElement | null)?.closest(".docs-article a");
    const href = anchor?.getAttribute("href");
    if (!href || !href.startsWith("/") || href.startsWith("//")) {
      return;
    }
    event.preventDefault();
    this.router.navigateByUrl(href);
  }

  toggleEditing() {
    this.isEditing.update(v => !v);
  }

  toggleMarkdown() {
    this.showMarkdown.update(v => !v);
    if (this.showMarkdown()) {
      this.refreshRoundTripMarkdown();
    }
  }

  refreshRoundTripMarkdown() {
    const cmp = this.docReader();
    const editor = cmp?.editor();
    const ref = this.registry.get("docs-article-editor");
    if (!editor || !ref) {
      return;
    }
    const baseMd = ref.getContent("markdown");
    this.roundTripMarkdown.set(serializeEditorToDirectiveMarkdown(editor, baseMd));
  }

  copyMarkdown() {
    navigator.clipboard.writeText(this.roundTripMarkdown()).then(() => {
      this.copiedMd.set(true);
      setTimeout(() => this.copiedMd.set(false), 1800);
    });
  }

  private loadDoc(slug: string) {
    const cmp = this.docReader();
    if (!cmp) {
      return;
    }
    const { markdown } = this.catalog.getDoc(slug);
    const expanded = expandDirectivesForEditor(markdown);
    cmp.setContent(expanded, {
      contentType: "markdown",
      emitUpdate: false,
      resetHistory: true,
    });
    this.roundTripMarkdown.set(markdown);
  }
}
