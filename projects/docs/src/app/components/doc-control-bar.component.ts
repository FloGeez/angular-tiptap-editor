import { Component, ElementRef, inject, input, model, output, signal } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";

export type DocEditorMode = "notion" | "classic";
export type DocLocale = "en" | "fr" | "de" | "es";
export type DocOutputView = "none" | "markdown" | "json";

interface DocLanguage {
  code: DocLocale;
  name: string;
}

@Component({
  selector: "app-doc-control-bar",
  standalone: true,
  imports: [NgTemplateOutlet],
  host: {
    "(document:click)": "onDocumentClick($event)",
    "(document:keydown.escape)": "langOpen.set(false)",
  },
  template: `
    <div class="dock-root" role="region" aria-label="Live editor controls">
      @if (mobileMenuOpen()) {
        <div class="deck dock-mobile-tray">
          <ng-container *ngTemplateOutlet="viewKeys" />
        </div>
      }

      <div class="deck dock-bar" [title]="hint()">
        <span class="live-dot" aria-hidden="true"></span>

        <span class="dock-sep" aria-hidden="true"></span>

        <div class="doc-mkey-row" role="group" aria-label="Editor mode">
          <button
            type="button"
            class="doc-mkey"
            [class.is-on]="mode() === 'notion'"
            [attr.aria-pressed]="mode() === 'notion'"
            (click)="mode.set('notion')">
            <span class="doc-mkey-face">Notion</span>
          </button>
          <button
            type="button"
            class="doc-mkey"
            [class.is-on]="mode() === 'classic'"
            [attr.aria-pressed]="mode() === 'classic'"
            (click)="mode.set('classic')">
            <span class="doc-mkey-face">Classic</span>
          </button>
        </div>

        <div class="lang-wrap">
          <button
            type="button"
            class="doc-mkey lang-key"
            [class.is-on]="langOpen()"
            aria-haspopup="menu"
            [attr.aria-expanded]="langOpen()"
            [attr.aria-label]="'Language of the editor menus: ' + currentLanguage().name"
            (click)="langOpen.set(!langOpen())">
            <span class="doc-mkey-face">
              {{ locale().toUpperCase() }}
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
            </span>
          </button>

          @if (langOpen()) {
            <div class="deck lang-menu" role="menu" aria-label="Language of the editor menus">
              <span class="lang-caption">Editor menus in</span>
              @for (lang of languages; track lang.code) {
                <button
                  type="button"
                  role="menuitemradio"
                  class="lang-item"
                  [attr.aria-checked]="locale() === lang.code"
                  (click)="pickLocale(lang.code)">
                  <span class="doc-mkey" [class.is-on]="locale() === lang.code" aria-hidden="true">
                    <span class="doc-mkey-face">{{ lang.code.toUpperCase() }}</span>
                  </span>
                  {{ lang.name }}
                </button>
              }
            </div>
          }
        </div>

        <div class="dock-desktop-controls">
          <span class="dock-sep" aria-hidden="true"></span>
          <ng-container *ngTemplateOutlet="viewKeys" />
        </div>

        <button
          type="button"
          class="doc-mkey dock-more-btn"
          [class.is-on]="mobileMenuOpen()"
          [attr.aria-expanded]="mobileMenuOpen()"
          (click)="mobileMenuOpen.set(!mobileMenuOpen())">
          <span class="doc-mkey-face">More</span>
        </button>
      </div>
    </div>

    <ng-template #viewKeys>
      <div class="doc-mkey-row" role="group" aria-label="Show this page as">
        <button
          type="button"
          class="doc-mkey"
          [class.is-on]="outputView() === 'none'"
          [attr.aria-pressed]="outputView() === 'none'"
          (click)="showPage()">
          <span class="doc-mkey-face">Page</span>
        </button>
        <button
          type="button"
          class="doc-mkey"
          [class.is-on]="outputView() === 'markdown'"
          [attr.aria-pressed]="outputView() === 'markdown'"
          (click)="outputView.set('markdown')">
          <span class="doc-mkey-face">Markdown</span>
        </button>
        <button
          type="button"
          class="doc-mkey"
          [class.is-on]="outputView() === 'json'"
          [attr.aria-pressed]="outputView() === 'json'"
          (click)="outputView.set('json')">
          <span class="doc-mkey-face">JSON</span>
        </button>
      </div>

      <button
        type="button"
        class="doc-mkey split-key"
        [class.is-on]="split()"
        [attr.aria-pressed]="split()"
        title="Show the page and its source side by side"
        (click)="toggleSplit()">
        <span class="doc-mkey-face">
          <svg
            viewBox="0 0 16 16"
            width="13"
            height="13"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            aria-hidden="true">
            <rect x="1.75" y="2.75" width="12.5" height="10.5" rx="2" />
            <path d="M8 2.75v10.5" />
          </svg>
          Split
        </span>
      </button>

      @if (isDirty()) {
        <span class="dock-sep" aria-hidden="true"></span>
        <button type="button" class="doc-mkey reset-key" (click)="resetDoc.emit()">
          <span class="doc-mkey-face">Reset</span>
        </button>
      }
    </ng-template>
  `,
  styles: [
    `
      :host {
        display: block;
        height: 0;
      }

      .dock-root {
        position: fixed;
        inset: auto 0 18px 0;
        z-index: 55;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        padding: 0 12px;
        pointer-events: none;
      }

      /* The dock is a small keyboard deck: dark in both themes, with toolbar keys */
      .deck .doc-mkey {
        --mk-base: #050b1f;
        --mk-top: #1d2b55;
        --mk-ink: #b9c5e0;
        --mk-ink-hover: #fff;
        --mk-top-hover: #26376b;
        --mk-on-base: #153ca9;
        --mk-on-top: #2563eb;
      }

      :host-context(.dark) .deck .doc-mkey {
        --mk-base: #020617;
        --mk-top: #1e293b;
        --mk-top-hover: #273449;
      }

      .deck {
        pointer-events: auto;
        display: inline-flex;
        align-items: center;
        gap: 10px;
        max-width: 100%;
        padding: 8px 9px 8px 14px;
        border-radius: 15px;
        background: #0e1a3a;
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, 0.06),
          0 18px 40px -14px rgba(14, 26, 58, 0.5);
      }

      :host-context(.dark) .deck {
        background: #0b1224;
        box-shadow:
          0 0 0 1px #1e293b,
          inset 0 1px 0 rgba(255, 255, 255, 0.04),
          0 18px 40px -14px rgba(0, 0, 0, 0.7);
      }

      .live-dot {
        width: 8px;
        height: 8px;
        border-radius: 2px;
        background: var(--doc-mark);
        flex-shrink: 0;
      }

      .dock-sep {
        width: 1px;
        height: 20px;
        background: rgba(255, 255, 255, 0.1);
        flex-shrink: 0;
      }

      .dock-desktop-controls {
        display: inline-flex;
        align-items: center;
        gap: 10px;
      }

      /* Side by side needs room: no Split key below 1024px */
      @media (max-width: 1023px) {
        .split-key {
          display: none;
        }
      }

      .reset-key .doc-mkey-face {
        color: var(--doc-mark);
      }

      /* Language: one key that opens the list above it */
      .lang-wrap {
        position: relative;
        display: inline-flex;
      }

      .lang-key .doc-mkey-face {
        gap: 5px;
        padding: 0 8px 0 10px;
      }

      .lang-key svg {
        transition: transform 150ms var(--ease-out);
      }

      .lang-key.is-on svg {
        transform: rotate(180deg);
      }

      .lang-menu {
        position: absolute;
        bottom: calc(100% + 14px);
        left: 50%;
        flex-direction: column;
        align-items: stretch;
        gap: 2px;
        min-width: 172px;
        padding: 10px 8px 8px;
        transform: translateX(-50%);
        transform-origin: bottom center;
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
        padding: 0 8px 6px;
        font-size: 12px;
        font-weight: 550;
        color: #8794b4;
      }

      .lang-item {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 4px 8px 4px 4px;
        border: none;
        border-radius: 8px;
        background: transparent;
        color: #dbe4f5;
        font-family: var(--doc-font-sans);
        font-size: 13.5px;
        font-weight: 550;
        text-align: left;
        cursor: pointer;
      }

      .lang-item .doc-mkey {
        pointer-events: none;
      }

      .lang-item .doc-mkey-face {
        min-width: 32px;
        padding: 0 6px;
      }

      @media (hover: hover) and (pointer: fine) {
        .lang-item:hover {
          background: rgba(255, 255, 255, 0.06);
        }
      }

      .lang-item:focus-visible {
        outline: 2px solid var(--doc-primary);
        outline-offset: 1px;
      }

      .dock-mobile-tray {
        display: none;
      }

      .dock-bar .dock-more-btn {
        display: none;
      }

      @media (prefers-reduced-motion: reduce) {
        .lang-menu,
        .lang-key svg {
          transition: none;
        }
      }

      @media (max-width: 720px) {
        .dock-root {
          bottom: 12px;
        }
        .dock-desktop-controls {
          display: none;
        }
        .dock-bar .dock-more-btn {
          display: inline-flex;
        }
        .dock-mobile-tray .dock-sep {
          display: none;
        }
        .dock-mobile-tray {
          display: flex;
          justify-content: center;
          flex-wrap: wrap;
          padding: 9px 10px;
        }
      }
    `,
  ],
})
export class DocControlBarComponent {
  private readonly host = inject(ElementRef<HTMLElement>);

  readonly languages: DocLanguage[] = [
    { code: "en", name: "English" },
    { code: "fr", name: "Français" },
    { code: "de", name: "Deutsch" },
    { code: "es", name: "Español" },
  ];

  readonly hint = input<string>("This page is a live editor");
  readonly isDirty = input<boolean>(false);

  readonly mode = model<DocEditorMode>("notion");
  readonly locale = model<DocLocale>("en");
  readonly outputView = model<DocOutputView>("none");
  /** Page and source side by side instead of the source replacing the page. */
  readonly split = model<boolean>(false);

  readonly resetDoc = output<void>();
  /** A language was picked from the list (not emitted when the same one is picked again). */
  readonly localePicked = output<DocLocale>();

  readonly langOpen = signal(false);
  readonly mobileMenuOpen = signal(false);

  showPage() {
    this.outputView.set("none");
    this.split.set(false);
  }

  /** Split shows the Markdown next to the page unless JSON is already chosen. */
  toggleSplit() {
    if (this.split()) {
      this.showPage();
      return;
    }
    this.split.set(true);
    if (this.outputView() === "none") {
      this.outputView.set("markdown");
    }
  }

  currentLanguage(): DocLanguage {
    return this.languages.find(l => l.code === this.locale()) ?? this.languages[0];
  }

  pickLocale(code: DocLocale) {
    this.langOpen.set(false);
    if (code === this.locale()) {
      return;
    }
    this.locale.set(code);
    this.localePicked.emit(code);
  }

  onDocumentClick(event: MouseEvent) {
    if (!this.langOpen()) {
      return;
    }
    const wrap = this.host.nativeElement.querySelector(".lang-wrap");
    if (wrap && !wrap.contains(event.target as Node)) {
      this.langOpen.set(false);
    }
  }
}
