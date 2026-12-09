import {
  Component,
  computed,
  effect,
  ElementRef,
  HostListener,
  inject,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { Router } from "@angular/router";
import { DocsCatalogService } from "../services/docs-catalog.service";
import { DocsSearchService } from "../services/docs-search.service";
import { GENERATED_DOCS } from "../data/generated-docs";

interface SearchResultItem {
  id: string;
  title: string;
  subtitle: string;
  section: string;
  route: string;
}

@Component({
  selector: "app-docs-search-modal",
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (search.isOpen()) {
      <div
        class="search-backdrop"
        role="presentation"
        (click)="onBackdropClick($event)"
        (keydown.escape)="search.close()"
        data-testid="docs-search-modal">
        <div
          class="search-dialog"
          role="dialog"
          aria-modal="true"
          aria-label="Search documentation">
          <div class="search-input-row">
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              #searchInput
              type="text"
              class="search-input"
              placeholder="Search guides, API options, shortcuts..."
              [value]="query()"
              (input)="onQueryInput($event)"
              (keydown)="onKeyDown($event)" />
            <kbd class="esc-kbd">ESC</kbd>
          </div>

          <div class="search-results" role="listbox">
            @for (item of results(); track item.id; let i = $index) {
              <button
                type="button"
                role="option"
                class="result-row"
                [class.selected]="selectedIndex() === i"
                [attr.aria-selected]="selectedIndex() === i"
                (mouseenter)="selectedIndex.set(i)"
                (click)="navigate(item)">
                <div class="result-main">
                  <span class="result-title">{{ item.title }}</span>
                  <span class="result-sub">{{ item.subtitle }}</span>
                </div>
                <span class="result-sec">{{ item.section }}</span>
              </button>
            } @empty {
              <div class="search-empty">No matching guides for "{{ query() }}"</div>
            }
          </div>

          <div class="search-foot">
            <span>↑↓ Navigate</span>
            <span>↵ Open</span>
            <span>ESC Close</span>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .search-backdrop {
        position: fixed;
        inset: 0;
        z-index: 120;
        display: flex;
        align-items: flex-start;
        justify-content: center;
        padding: 12vh 1rem 2rem;
        background: rgba(15, 23, 42, 0.45);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
      }

      .search-dialog {
        width: min(560px, 100%);
        border-radius: 14px;
        background: var(--doc-surface);
        box-shadow:
          0 0 0 1px var(--doc-border-strong),
          0 24px 60px -18px rgba(15, 23, 42, 0.38);
        overflow: hidden;
        transform-origin: top center;
        opacity: 1;
        transform: translateY(0) scale(1);
        transition:
          opacity 160ms var(--ease-out),
          transform 160ms var(--ease-out);
      }

      @starting-style {
        .search-dialog {
          opacity: 0;
          transform: translateY(-6px) scale(0.985);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .search-dialog {
          transition: opacity 140ms ease;
        }
        @starting-style {
          .search-dialog {
            opacity: 0;
            transform: none;
          }
        }
      }

      .search-input-row {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 13px 16px;
        border-bottom: 1px solid var(--doc-border);
        color: var(--doc-text-muted);
      }

      .search-input {
        flex: 1;
        min-width: 0;
        border: none;
        background: transparent;
        color: var(--doc-text);
        font-family: inherit;
        font-size: 14px;
        outline: none;
      }

      .search-input::placeholder {
        color: var(--doc-text-muted);
      }

      .esc-kbd {
        font-family: var(--doc-font-mono);
        font-size: 10px;
        padding: 2px 6px;
        border-radius: 5px;
        background: var(--doc-surface-subtle);
        box-shadow: inset 0 0 0 1px var(--doc-border);
        color: var(--doc-text-muted);
      }

      .search-results {
        max-height: 360px;
        overflow-y: auto;
        padding: 8px;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .result-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        width: 100%;
        padding: 9px 12px;
        border: none;
        border-radius: 9px;
        background: transparent;
        text-align: left;
        cursor: pointer;
        transition: background-color 120ms var(--ease-out);
      }

      .result-row.selected {
        background: var(--doc-primary-soft);
      }

      .result-main {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }

      .result-title {
        font-size: 13.5px;
        font-weight: 600;
        color: var(--doc-text);
      }

      .result-row.selected .result-title {
        color: var(--doc-primary);
      }

      .result-sub {
        font-size: 12px;
        color: var(--doc-text-secondary);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .result-sec {
        flex-shrink: 0;
        font-family: var(--doc-font-mono);
        font-size: 10.5px;
        color: var(--doc-text-muted);
      }

      .search-empty {
        padding: 2rem 1rem;
        text-align: center;
        font-size: 13px;
        color: var(--doc-text-muted);
      }

      .search-foot {
        display: flex;
        align-items: center;
        gap: 16px;
        padding: 8px 16px;
        border-top: 1px solid var(--doc-border);
        background: var(--doc-surface-subtle);
        font-family: var(--doc-font-mono);
        font-size: 11px;
        color: var(--doc-text-muted);
      }
    `,
  ],
})
export class DocsSearchModalComponent {
  readonly search = inject(DocsSearchService);
  private catalog = inject(DocsCatalogService);
  private router = inject(Router);

  readonly searchInput = viewChild<ElementRef<HTMLInputElement>>("searchInput");

  readonly query = signal("");
  readonly selectedIndex = signal(0);

  private readonly allItems: SearchResultItem[] = this.buildIndex();

  constructor() {
    effect(() => {
      if (this.search.isOpen()) {
        untracked(() => {
          this.query.set("");
          this.selectedIndex.set(0);
        });
        setTimeout(() => this.searchInput()?.nativeElement.focus(), 10);
      }
    });
  }

  readonly results = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) {
      return this.allItems.slice(0, 12);
    }
    return this.allItems
      .filter(
        item =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.section.toLowerCase().includes(q)
      )
      .slice(0, 12);
  });

  @HostListener("window:keydown", ["$event"])
  onGlobalKeyDown(event: KeyboardEvent) {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      this.search.toggle();
      if (this.search.isOpen()) {
        this.query.set("");
        this.selectedIndex.set(0);
        setTimeout(() => this.searchInput()?.nativeElement.focus(), 10);
      }
    } else if (event.key === "Escape" && this.search.isOpen()) {
      this.search.close();
    }
  }

  onBackdropClick(event: MouseEvent) {
    if (event.target === event.currentTarget) {
      this.search.close();
    }
  }

  onQueryInput(event: Event) {
    this.query.set((event.target as HTMLInputElement).value);
    this.selectedIndex.set(0);
  }

  onKeyDown(event: KeyboardEvent) {
    const items = this.results();
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (items.length) {
        this.selectedIndex.update(i => (i + 1) % items.length);
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (items.length) {
        this.selectedIndex.update(i => (i - 1 + items.length) % items.length);
      }
    } else if (event.key === "Enter") {
      const target = items[this.selectedIndex()];
      if (target) {
        event.preventDefault();
        this.navigate(target);
      }
    }
  }

  navigate(item: SearchResultItem) {
    this.search.close();
    this.query.set("");
    this.router.navigateByUrl(item.route);
  }

  private buildIndex(): SearchResultItem[] {
    const list: SearchResultItem[] = [
      {
        id: "page-home",
        title: "Home Showcase",
        subtitle: "Interactive /ATE living document, Word paste & Pro Tables",
        section: "Overview",
        route: "/",
      },
      {
        id: "page-compare",
        title: "Compare Editors",
        subtitle: "/ATE vs ngx-tiptap, CKEditor 5 & TinyMCE feature matrix",
        section: "Overview",
        route: "/compare",
      },
      {
        id: "page-playground",
        title: "Interactive Studio & Playground",
        subtitle: "Theme customizer, icon sets, live config & Angular code export",
        section: "Studio",
        route: "/playground",
      },
    ];

    for (const page of this.catalog.pages) {
      list.push({
        id: `doc-${page.slug}`,
        title: page.title,
        subtitle: page.description,
        section: page.section,
        route: `/docs/${page.slug}`,
      });

      const entry = GENERATED_DOCS[page.slug];
      if (entry) {
        const headingMatches = entry.markdown.matchAll(/^## (.+)$/gm);
        for (const m of headingMatches) {
          const heading = m[1].trim();
          list.push({
            id: `sec-${page.slug}-${heading}`,
            title: heading,
            subtitle: `Section in ${page.title}`,
            section: page.title,
            route: `/docs/${page.slug}`,
          });
        }
      }
    }
    return list;
  }
}
