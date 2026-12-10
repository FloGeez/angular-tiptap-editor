import { Component, inject, signal } from "@angular/core";
import { CommonModule, DOCUMENT } from "@angular/common";
import { RouterLink, RouterLinkActive } from "@angular/router";
import { DocsThemeService } from "../services/docs-theme.service";
import { DocsSearchService } from "../services/docs-search.service";

@Component({
  selector: "app-site-header",
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  host: { "(window:scroll)": "onScroll()" },
  template: `
    <header class="site-header" [class.is-away]="away()">
      <div class="header-inner">
        <div class="header-left">
          <a routerLink="/" class="brand-link" title="Angular Tiptap Editor">
            <img
              [src]="
                theme.darkMode()
                  ? 'assets/logo/svg/logo-keys-dark.svg'
                  : 'assets/logo/svg/logo-keys.svg'
              "
              alt="/ATE — Angular Tiptap Editor"
              class="brand-logo" />
          </a>

          <nav class="nav-links" aria-label="Main navigation">
            <a routerLink="/docs/getting-started" routerLinkActive="active" class="nav-link">
              Docs
            </a>
            <a routerLink="/compare" routerLinkActive="active" class="nav-link"> Compare </a>
            <a routerLink="/playground" routerLinkActive="active" class="nav-link"> Playground </a>
          </nav>
        </div>

        <div class="header-actions">
          <button
            type="button"
            class="search-trigger"
            (click)="search.open()"
            title="Search documentation (Ctrl+K)"
            aria-label="Search documentation">
            <svg
              viewBox="0 0 24 24"
              width="14"
              height="14"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <span class="search-label">Search</span>
            <kbd class="search-kbd">⌘K</kbd>
          </button>

          <button
            type="button"
            class="icon-btn"
            (click)="theme.toggle()"
            [title]="theme.darkMode() ? 'Switch to light mode' : 'Switch to dark mode'"
            aria-label="Toggle theme">
            @if (theme.darkMode()) {
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2" />
                <path d="M12 20v2" />
                <path d="m4.93 4.93 1.41 1.41" />
                <path d="m17.66 17.66 1.41 1.41" />
                <path d="M2 12h2" />
                <path d="M20 12h2" />
                <path d="m6.34 17.66-1.41 1.41" />
                <path d="m19.07 4.93-1.41 1.41" />
              </svg>
            } @else {
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true">
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
            }
          </button>

          <a
            href="https://github.com/FloGeez/angular-tiptap-editor"
            target="_blank"
            rel="noopener noreferrer"
            class="github-btn"
            title="GitHub repository">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
              <path
                d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
            </svg>
            <span class="github-text">GitHub</span>
          </a>
        </div>
      </div>
    </header>
  `,
  styles: [
    `
      /* No box of its own, so the sticky header is held by the whole page, not by a
         64px host */
      :host {
        display: contents;
      }

      .site-header {
        position: sticky;
        top: 0;
        z-index: 60;
        height: var(--doc-header-height);
        background: color-mix(in srgb, var(--doc-bg) 88%, transparent);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        border-bottom: 1px solid var(--doc-border);
        transition: transform 240ms var(--ease-out);
      }

      /* Slides up out of view while reading down the page, comes back on the way up.
         Stays put while a control inside it has keyboard focus. */
      .site-header.is-away:not(:focus-within) {
        transform: translateY(-100%);
      }

      @media (prefers-reduced-motion: reduce) {
        .site-header {
          transition: none;
        }
      }

      .header-inner {
        max-width: var(--doc-max-width);
        height: 100%;
        margin: 0 auto;
        padding: 0 1.5rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1.5rem;
      }

      .header-left {
        display: flex;
        align-items: center;
        gap: 2rem;
      }

      .brand-link {
        display: inline-flex;
        align-items: center;
        text-decoration: none;
        transition:
          opacity 150ms var(--ease-out),
          transform 140ms var(--ease-out);
      }

      @media (hover: hover) and (pointer: fine) {
        .brand-link:hover {
          opacity: 0.85;
        }
      }

      .brand-link:active {
        transform: scale(0.97);
      }

      .brand-logo {
        height: 26px;
        width: auto;
      }

      .nav-links {
        display: flex;
        align-items: center;
        gap: 1.25rem;
      }

      .nav-link {
        position: relative;
        padding: 4px 0;
        font-size: 14px;
        font-weight: 500;
        color: var(--doc-text-secondary);
        text-decoration: none;
        transition: color 150ms var(--ease-out);
      }

      @media (hover: hover) and (pointer: fine) {
        .nav-link:hover {
          color: var(--doc-text);
        }
      }

      .nav-link.active {
        color: var(--doc-text);
      }

      .nav-link.active::after {
        content: "";
        position: absolute;
        left: 0;
        right: 0;
        bottom: -21px;
        height: 2px;
        background: var(--doc-primary);
      }

      .header-actions {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .icon-btn,
      .github-btn,
      .search-trigger {
        height: 32px;
        padding: 0 10px;
        border-radius: 8px;
        border: 1px solid var(--doc-border);
        background: var(--doc-surface);
        color: var(--doc-text-secondary);
        font-size: 13px;
        font-weight: 500;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        text-decoration: none;
        cursor: pointer;
        transition:
          color 150ms var(--ease-out),
          border-color 150ms var(--ease-out),
          transform 140ms var(--ease-out);
      }

      .search-kbd {
        font-size: 11px;
      }

      @media (hover: hover) and (pointer: fine) {
        .icon-btn:hover,
        .github-btn:hover,
        .search-trigger:hover {
          color: var(--doc-text);
          border-color: var(--doc-border-strong);
        }
      }

      .icon-btn:active,
      .github-btn:active,
      .search-trigger:active {
        transform: scale(0.97);
      }

      @media (max-width: 640px) {
        .header-inner {
          padding: 0 1rem;
        }
        .header-left {
          gap: 1rem;
        }
        .nav-links {
          gap: 0.85rem;
        }
        .github-text,
        .search-label,
        .search-kbd {
          display: none;
        }
      }

      @media (max-width: 480px) {
        .header-inner {
          gap: 0.45rem;
          padding: 0 0.75rem;
        }
        .header-left {
          gap: 0.5rem;
          min-width: 0;
        }
        .brand-logo {
          height: 18px;
        }
        .nav-links {
          gap: 0.5rem;
        }
        .nav-link {
          font-size: 12.5px;
        }
        .header-actions {
          gap: 5px;
          flex-shrink: 0;
        }
        .icon-btn,
        .github-btn,
        .search-trigger {
          height: 28px;
          width: 28px;
          padding: 0;
          justify-content: center;
        }
      }
    `,
  ],
})
export class SiteHeaderComponent {
  readonly theme = inject(DocsThemeService);
  readonly search = inject(DocsSearchService);
  private readonly document = inject(DOCUMENT);

  /** True while the header is slid out of view. */
  readonly away = signal(false);

  private lastY = 0;

  onScroll() {
    const view = this.document.defaultView;
    if (!view) {
      return;
    }
    const y = Math.max(0, view.scrollY);
    const delta = y - this.lastY;

    if (y < 80) {
      this.setAway(false);
    } else if (delta > 8) {
      this.setAway(true);
    } else if (delta < -8) {
      this.setAway(false);
    } else {
      // Small moves (trackpad jitter) change nothing and keep the reference point
      return;
    }
    this.lastY = y;
  }

  private setAway(away: boolean) {
    if (this.away() === away) {
      return;
    }
    this.away.set(away);
    // Sticky elements below the header follow it through --doc-header-offset
    this.document.documentElement.classList.toggle("header-away", away);
  }
}
