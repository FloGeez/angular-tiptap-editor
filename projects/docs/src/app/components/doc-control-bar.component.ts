import { Component, ElementRef, inject, input, model, output, signal } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";

export type DocEditorMode = "notion" | "classic";
export type DocLocale = "en" | "fr" | "de" | "es" | "it" | "pt";
export type DocOutputView = "none" | "markdown" | "json" | "html" | "angular";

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

        <div class="dock-group" role="group" aria-label="Editor mode">
          <button
            type="button"
            class="dock-btn"
            [class.is-on]="mode() === 'notion'"
            [attr.aria-pressed]="mode() === 'notion'"
            (click)="mode.set('notion')">
            Notion
          </button>
          <button
            type="button"
            class="dock-btn"
            [class.is-on]="mode() === 'classic'"
            [attr.aria-pressed]="mode() === 'classic'"
            (click)="mode.set('classic')">
            Classic
          </button>
        </div>

        <div class="lang-wrap">
          <button
            type="button"
            class="dock-btn lang-btn"
            [class.is-on]="langOpen()"
            aria-haspopup="menu"
            [attr.aria-expanded]="langOpen()"
            [attr.aria-label]="'Language of the editor menus: ' + currentLanguage().name"
            (click)="langOpen.set(!langOpen())">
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
                  <span class="lang-code" [class.is-on]="locale() === lang.code" aria-hidden="true">
                    {{ lang.code.toUpperCase() }}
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
          class="dock-btn dock-more-btn"
          [class.is-on]="mobileMenuOpen()"
          [attr.aria-expanded]="mobileMenuOpen()"
          (click)="mobileMenuOpen.set(!mobileMenuOpen())">
          More
        </button>
      </div>
    </div>

    <ng-template #viewKeys>
      <div class="dock-group" role="group" aria-label="Show this page as">
        <button
          type="button"
          class="dock-btn"
          [class.is-on]="outputView() === 'none'"
          [attr.aria-pressed]="outputView() === 'none'"
          (click)="showPage()">
          Page
        </button>
        @for (format of formats; track format.view) {
          <button
            type="button"
            class="dock-btn"
            [class.is-on]="outputView() === format.view"
            [attr.aria-pressed]="outputView() === format.view"
            [title]="format.title"
            (click)="outputView.set(format.view)">
            {{ format.label }}
          </button>
        }
      </div>

      @if (isDirty()) {
        <span class="dock-sep" aria-hidden="true"></span>
        <button type="button" class="dock-btn reset-btn" (click)="resetDoc.emit()">Reset</button>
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
        transition:
          opacity 160ms var(--ease-out),
          transform 160ms var(--ease-out),
          visibility 160ms;
      }

      /* Floating surface dock with classic flat high-contrast buttons */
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

      .dock-desktop-controls {
        display: inline-flex;
        align-items: center;
        gap: 8px;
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

      .dock-btn.reset-btn {
        color: var(--doc-mark);
      }

      @media (hover: hover) and (pointer: fine) {
        .dock-btn.reset-btn:hover {
          background: rgba(255, 225, 77, 0.12);
          color: #ffe68a;
        }
      }

      /* Language: one button that opens the list above it */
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

      .dock-mobile-tray {
        display: none;
      }

      .dock-bar .dock-more-btn {
        display: none;
        background: rgba(255, 255, 255, 0.08);
        color: #ffffff;
      }

      @media (prefers-reduced-motion: reduce) {
        .dock-root,
        .lang-menu,
        .lang-btn svg {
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
          padding: 8px;
        }
        .dock-btn {
          height: 28px;
          padding: 0 8px;
          font-size: 12px;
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
    { code: "it", name: "Italiano" },
    { code: "pt", name: "Português" },
  ];

  readonly hint = input<string>("This page is a live editor");
  readonly isDirty = input<boolean>(false);

  readonly mode = model<DocEditorMode>("notion");
  readonly locale = model<DocLocale>("en");
  /** With 1024px of room, the source opens next to the page; below, it replaces the page. */
  readonly outputView = model<DocOutputView>("none");

  readonly formats: { view: DocOutputView; label: string; title: string }[] = [
    { view: "markdown", label: "Markdown", title: "The page as Markdown" },
    { view: "json", label: "JSON", title: "The page as the editor's JSON" },
    { view: "html", label: "HTML", title: "The HTML that (contentChange) sends you" },
    { view: "angular", label: "Angular", title: "The Angular code of this page" },
  ];

  readonly resetDoc = output<void>();
  /** A language was picked from the list (not emitted when the same one is picked again). */
  readonly localePicked = output<DocLocale>();

  readonly langOpen = signal(false);
  readonly mobileMenuOpen = signal(false);

  showPage() {
    this.outputView.set("none");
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
