import {
  Component,
  computed,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterLink } from "@angular/router";
import { DomSanitizer, SafeHtml } from "@angular/platform-browser";
import { getIconPreviewSvg, PLAYGROUND_ICON_SETS, PlaygroundIconSetKey } from "./playground-icons";
import {
  ADVANCED_CSS_VARIABLES,
  generateThemeCssSnippet,
  PlaygroundThemeState,
  PlaygroundThemeVariable,
  PlaygroundThemeVarKey,
  THEME_SECTIONS,
} from "./playground-code-gen";
import { PlaygroundToastService } from "./playground-toast.service";

interface IconCardVm {
  key: PlaygroundIconSetKey;
  name: string;
  description: string;
  previews: SafeHtml[];
}

type ThemeTabKey = "tokens" | "icons";

@Component({
  selector: "app-playground-theme-panel",
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <aside
      class="studio-drawer left"
      aria-label="Theme customizer"
      data-testid="studio-theme-panel">
      <div class="drawer-head">
        <div class="drawer-title">
          <svg
            viewBox="0 0 24 24"
            width="15"
            height="15"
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
          <span class="mode-badge" [class.dark]="darkMode()">
            {{ darkMode() ? "Dark" : "Light" }}
          </span>
        </div>

        <button
          type="button"
          class="drawer-close"
          aria-label="Close theme panel"
          (click)="closed.emit()">
          ×
        </button>
      </div>

      <div class="drawer-tabs" role="tablist" aria-label="Theme panel sections">
        <button
          type="button"
          role="tab"
          class="drawer-tab"
          data-testid="theme-tab-tokens"
          [class.active]="activeTab() === 'tokens'"
          [attr.aria-selected]="activeTab() === 'tokens'"
          (click)="setTab('tokens')">
          <span>Colors &amp; Size</span>
          @if (activeOverrideCount() > 0) {
            <span class="tab-count">{{ activeOverrideCount() }}</span>
          }
        </button>
        <button
          type="button"
          role="tab"
          class="drawer-tab"
          data-testid="theme-tab-icons"
          [class.active]="activeTab() === 'icons'"
          [attr.aria-selected]="activeTab() === 'icons'"
          (click)="setTab('icons')">
          <span>Icons</span>
        </button>
      </div>

      <div
        #drawerScroll
        class="drawer-scroll"
        role="tabpanel"
        [attr.aria-label]="activeTab() === 'tokens' ? 'Colors & Size' : 'Icons'">
        @if (activeTab() === "tokens") {
          <!-- 5 Theme Variable Sections -->
          @for (section of sections; track section.key) {
            <section class="acc-sec">
              <button
                type="button"
                class="acc-head"
                [attr.data-testid]="'theme-acc-' + section.key"
                [attr.aria-expanded]="openSections()[section.key]"
                (click)="toggleSection(section.key)">
                <span class="acc-title">{{ section.title }}</span>
                <span class="acc-meta">
                  @if (section.key !== "geometry") {
                    <span class="acc-swatches" aria-hidden="true">
                      @for (v of section.variables; track v.cssVar) {
                        <span class="acc-swatch" [style.background]="getResolvedValue(v)"></span>
                      }
                    </span>
                  }
                  <svg
                    class="chevron"
                    [class.open]="openSections()[section.key]"
                    viewBox="0 0 12 12"
                    width="12"
                    height="12"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    aria-hidden="true">
                    <path d="M3 4.5 6 7.5l3-3" />
                  </svg>
                </span>
              </button>

              @if (openSections()[section.key]) {
                <div class="acc-body">
                  @for (v of section.variables; track v.cssVar) {
                    @if (v.type === "color") {
                      <div class="token-row">
                        <div class="token-info">
                          <span class="token-label">{{ v.label }}</span>
                          <span class="token-key">{{ v.cssVar }}</span>
                        </div>
                        <div class="token-controls">
                          <span class="swatch-tile" [style.background]="getResolvedValue(v)">
                            <input
                              type="color"
                              class="swatch-input"
                              [attr.aria-label]="v.label"
                              [value]="getPickerValue(v)"
                              (input)="onColorInput(v.cssVar, $event)" />
                          </span>
                          <input
                            type="text"
                            class="color-hex"
                            [value]="getCustomValue(v.cssVar) ?? ''"
                            [placeholder]="getDefaultValue(v)"
                            (change)="onTextInput(v.cssVar, $event)" />
                          @if (getCustomValue(v.cssVar)) {
                            <button
                              type="button"
                              class="clear-var-btn"
                              title="Reset variable"
                              (click)="clearVar(v.cssVar)">
                              ×
                            </button>
                          }
                        </div>
                      </div>
                    } @else {
                      <label class="slider-row">
                        <div class="slider-head">
                          <span [title]="v.cssVar">{{ v.label }}</span>
                          <span class="slider-val">{{ getSizeValue(v) }}px</span>
                        </div>
                        <input
                          type="range"
                          class="pg-range"
                          [min]="v.min ?? 0"
                          [max]="v.max ?? 48"
                          [step]="v.step ?? 1"
                          [value]="getSizeValue(v)"
                          [style.--range-pct]="rangePct(v)"
                          (input)="onSizeInput(v.cssVar, $event)" />
                      </label>
                    }
                  }
                </div>
              }
            </section>
          }

          <!-- More CSS Variables -->
          <section class="acc-sec">
            <button
              type="button"
              class="acc-head"
              data-testid="theme-acc-more"
              [attr.aria-expanded]="openSections()['more']"
              (click)="toggleSection('more')">
              <span>More CSS Variables</span>
              <svg
                class="chevron"
                [class.open]="openSections()['more']"
                viewBox="0 0 12 12"
                width="12"
                height="12"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                aria-hidden="true">
                <path d="M3 4.5 6 7.5l3-3" />
              </svg>
            </button>

            @if (openSections()["more"]) {
              <div class="acc-body">
                <p class="more-note">
                  You can override additional CSS custom properties directly on
                  <code>angular-tiptap-editor</code>:
                </p>
                <div class="more-vars">
                  @for (cssVar of advancedVars; track cssVar) {
                    <code>{{ cssVar }}</code>
                  }
                </div>
                <a routerLink="/docs/theming" class="docs-link">Read the theming guide →</a>
              </div>
            }
          </section>
        } @else {
          <!-- Icon Sets -->
          <section class="panel-sec">
            <div class="sec-label">Icon Set (runtime DI)</div>
            <div class="icon-cards" role="radiogroup" aria-label="Icon set">
              @for (card of iconCards; track card.key) {
                <button
                  type="button"
                  class="icon-card"
                  [class.active]="iconSet() === card.key"
                  [attr.aria-checked]="iconSet() === card.key"
                  [attr.data-testid]="'studio-icon-set-' + card.key"
                  (click)="iconSet.set(card.key)">
                  <div class="icon-card-top">
                    <span class="icon-card-name">{{ card.name }}</span>
                    @if (card.key === "material") {
                      <span class="icon-badge">Default</span>
                    }
                  </div>
                  <div class="icon-preview-row">
                    @for (svg of card.previews; track $index) {
                      <span class="icon-glyph" [innerHTML]="svg"></span>
                    }
                  </div>
                  <div class="icon-card-desc">{{ card.description }}</div>
                </button>
              }
            </div>
            <p class="icon-hint">
              Register globally with <code>provideAteIcons(...)</code> at bootstrap, or swap at
              runtime with <code>AteIconRegistry</code>.
            </p>
          </section>
        }
      </div>

      <div class="drawer-foot">
        <button type="button" class="foot-btn primary" (click)="copyCss()">
          {{ copiedCss() ? "CSS Copied" : "Copy CSS" }}
        </button>
        <button type="button" class="foot-btn" (click)="resetTheme.emit()">Reset</button>
      </div>
    </aside>
  `,
  styles: [
    `
      .studio-drawer {
        display: flex;
        flex-direction: column;
        height: 100%;
        max-height: calc(100vh - 9.5rem);
        border-radius: 14px;
        background: var(--doc-surface);
        box-shadow: 0 0 0 1px var(--doc-border);
        overflow: hidden;
      }

      .drawer-head {
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 11px 14px;
        border-bottom: 1px solid var(--doc-border);
      }

      .drawer-title {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 13px;
        font-weight: 600;
        color: var(--doc-text);
      }

      .mode-badge {
        font-family: var(--doc-font-mono);
        font-size: 10px;
        font-weight: 600;
        padding: 2px 6px;
        border-radius: 999px;
        background: var(--doc-warn-bg);
        color: var(--doc-warn-text);
      }

      .mode-badge.dark {
        background: var(--doc-primary-soft);
        color: var(--doc-primary);
      }

      .drawer-close {
        width: 26px;
        height: 26px;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--doc-text-muted);
        font-size: 17px;
        line-height: 1;
        cursor: pointer;
      }

      @media (hover: hover) and (pointer: fine) {
        .drawer-close:hover {
          background: var(--doc-surface-subtle);
          color: var(--doc-text);
        }
      }

      .drawer-tabs {
        flex-shrink: 0;
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 4px;
        padding: 6px 10px;
        border-bottom: 1px solid var(--doc-border);
        background: var(--doc-surface-subtle);
      }

      .drawer-tab {
        height: 26px;
        padding: 0 8px;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--doc-text-secondary);
        font-size: 11.5px;
        font-weight: 500;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        transition:
          background-color 140ms var(--ease-out),
          color 140ms var(--ease-out);
      }

      @media (hover: hover) and (pointer: fine) {
        .drawer-tab:not(.active):hover {
          color: var(--doc-text);
          background: var(--doc-hover);
        }
      }

      .drawer-tab.active {
        background: var(--doc-surface);
        color: var(--doc-primary);
        font-weight: 600;
        box-shadow:
          0 1px 2px rgba(14, 26, 58, 0.08),
          inset 0 0 0 1px var(--doc-border);
      }

      .drawer-tab:focus-visible {
        outline: 2px solid var(--doc-primary);
        outline-offset: 1px;
      }

      .tab-count {
        font-family: var(--doc-font-mono);
        font-size: 10px;
        font-weight: 600;
        padding: 1px 5px;
        border-radius: 999px;
        background: var(--doc-primary-soft);
        color: var(--doc-primary);
      }

      .drawer-scroll {
        flex: 1 1 0;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 12px 12px 18px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .drawer-scroll > * {
        flex-shrink: 0;
      }

      .panel-sec {
        flex-shrink: 0;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .sec-label {
        font-size: 12px;
        font-weight: 650;
        color: var(--doc-text-muted);
      }

      .icon-cards {
        display: flex;
        flex-direction: column;
        gap: 7px;
      }

      .icon-card {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 9px 10px;
        border-radius: 10px;
        border: none;
        background: var(--doc-surface-subtle);
        box-shadow: inset 0 0 0 1px var(--doc-border);
        text-align: left;
        cursor: pointer;
        transition:
          box-shadow 140ms var(--ease-out),
          background-color 140ms var(--ease-out),
          transform 120ms var(--ease-out);
      }

      .icon-card.active {
        background: var(--doc-primary-soft);
        box-shadow: inset 0 0 0 1.5px var(--doc-primary);
      }

      .icon-card:active {
        transform: scale(0.985);
      }

      .icon-card-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .icon-card-name {
        font-size: 12.5px;
        font-weight: 600;
        color: var(--doc-text);
      }

      .icon-badge {
        font-family: var(--doc-font-mono);
        font-size: 10px;
        font-weight: 600;
        padding: 2px 6px;
        border-radius: 999px;
        background: var(--doc-primary);
        color: #ffffff;
      }

      .icon-preview-row {
        display: grid;
        grid-template-columns: repeat(6, 1fr);
        gap: 5px;
      }

      .icon-glyph {
        display: flex;
        align-items: center;
        justify-content: center;
        height: 26px;
        border-radius: 6px;
        background: var(--doc-surface);
        box-shadow: inset 0 0 0 1px var(--doc-border);
        color: var(--doc-text-secondary);
      }

      .icon-card.active .icon-glyph {
        color: var(--doc-primary);
      }

      .icon-glyph ::ng-deep svg {
        width: 14px;
        height: 14px;
        display: block;
      }

      .icon-card-desc {
        font-size: 11px;
        line-height: 1.4;
        color: var(--doc-text-muted);
      }

      .icon-hint {
        margin: 2px 0 0;
        padding: 8px 10px;
        border-radius: 8px;
        background: var(--doc-info-bg);
        border: 1px solid var(--doc-info-border);
        color: var(--doc-info-text);
        font-size: 11px;
        line-height: 1.45;
      }

      .icon-hint code {
        font-family: var(--doc-font-mono);
        font-size: 10.5px;
      }

      .acc-sec {
        flex-shrink: 0;
        border: 1px solid var(--doc-border);
        border-radius: 10px;
        overflow: hidden;
      }

      .acc-head {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 10px;
        border: none;
        background: var(--doc-surface-subtle);
        color: var(--doc-text);
        font-size: 12px;
        font-weight: 650;
        cursor: pointer;
        text-align: left;
      }

      .acc-title {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .acc-meta {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }

      .acc-swatches {
        display: inline-flex;
        align-items: center;
        gap: 3px;
      }

      .acc-swatch {
        width: 11px;
        height: 11px;
        border-radius: 3px;
        box-shadow: inset 0 0 0 1px rgba(14, 26, 58, 0.18);
      }

      :host-context(.dark) .acc-swatch {
        box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.22);
      }

      .chevron {
        transition: transform 160ms var(--ease-out);
        color: var(--doc-text-muted);
      }

      .chevron.open {
        transform: rotate(180deg);
      }

      .acc-body {
        padding: 10px;
        display: flex;
        flex-direction: column;
        gap: 9px;
      }

      .token-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .token-info {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }

      .token-label {
        font-size: 11.5px;
        font-weight: 500;
        color: var(--doc-text);
      }

      .token-key {
        font-family: var(--doc-font-mono);
        font-size: 10px;
        color: var(--doc-text-muted);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .token-controls {
        display: flex;
        align-items: center;
        gap: 5px;
        flex-shrink: 0;
      }

      .swatch-tile {
        position: relative;
        width: 24px;
        height: 24px;
        border-radius: 7px;
        box-shadow:
          inset 0 0 0 1px rgba(14, 26, 58, 0.16),
          0 1px 0 rgba(14, 26, 58, 0.08);
        cursor: pointer;
        overflow: hidden;
        flex-shrink: 0;
        transition: transform 120ms var(--ease-out);
      }

      :host-context(.dark) .swatch-tile {
        box-shadow:
          inset 0 0 0 1px rgba(255, 255, 255, 0.24),
          0 1px 0 rgba(0, 0, 0, 0.35);
      }

      .swatch-tile:hover {
        transform: translateY(-1px);
      }

      .swatch-tile:has(:focus-visible) {
        outline: 2px solid var(--doc-primary);
        outline-offset: 2px;
      }

      .swatch-input {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        opacity: 0;
        cursor: pointer;
        padding: 0;
        border: none;
      }

      .color-hex {
        width: 72px;
        height: 24px;
        padding: 0 6px;
        border-radius: 6px;
        border: 1px solid var(--doc-border);
        background: var(--doc-surface-subtle);
        color: var(--doc-text);
        font-family: var(--doc-font-mono);
        font-size: 10.5px;
      }

      .clear-var-btn {
        width: 20px;
        height: 20px;
        border: none;
        border-radius: 4px;
        background: transparent;
        color: var(--doc-text-muted);
        font-size: 14px;
        line-height: 1;
        cursor: pointer;
      }

      .slider-row {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .pg-range {
        -webkit-appearance: none;
        appearance: none;
        width: 100%;
        height: 5px;
        border-radius: 999px;
        background: linear-gradient(
          to right,
          var(--doc-primary) var(--range-pct, 0%),
          var(--doc-border-strong) var(--range-pct, 0%)
        );
        outline: none;
        cursor: pointer;
        margin: 4px 0 2px;
      }

      .pg-range::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: var(--doc-surface);
        border: 2px solid var(--doc-primary);
        box-shadow: 0 1px 3px rgba(14, 26, 58, 0.25);
        cursor: pointer;
        transition: transform 100ms var(--ease-out);
      }

      .pg-range::-webkit-slider-thumb:hover {
        transform: scale(1.12);
      }

      .pg-range::-moz-range-thumb {
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: var(--doc-surface);
        border: 2px solid var(--doc-primary);
        box-shadow: 0 1px 3px rgba(14, 26, 58, 0.25);
        cursor: pointer;
      }

      .slider-head {
        display: flex;
        justify-content: space-between;
        font-size: 11.5px;
        color: var(--doc-text-secondary);
      }

      .slider-val {
        font-family: var(--doc-font-mono);
        color: var(--doc-text);
      }

      .more-note {
        margin: 0;
        font-size: 11.5px;
        line-height: 1.45;
        color: var(--doc-text-secondary);
      }

      .more-vars {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }

      .more-vars code,
      .more-note code {
        font-family: var(--doc-font-mono);
        font-size: 10.5px;
        padding: 2px 5px;
        border-radius: 4px;
        background: var(--doc-surface-subtle);
        color: var(--doc-primary);
      }

      .docs-link {
        font-size: 11.5px;
        font-weight: 600;
        color: var(--doc-primary);
        text-decoration: none;
      }

      .docs-link:hover {
        text-decoration: underline;
      }

      .drawer-foot {
        flex-shrink: 0;
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 8px;
        padding: 10px 14px;
        border-top: 1px solid var(--doc-border);
        background: var(--doc-surface-subtle);
      }

      .foot-btn {
        height: 30px;
        padding: 0 12px;
        border-radius: 7px;
        border: 1px solid var(--doc-border);
        background: var(--doc-surface);
        color: var(--doc-text);
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
      }

      .foot-btn.primary {
        border-color: transparent;
        background: var(--doc-primary);
        color: #ffffff;
      }

      @media (max-width: 1160px) {
        .studio-drawer {
          max-height: none;
        }
      }
    `,
  ],
})
export class PlaygroundThemePanelComponent {
  private sanitizer = inject(DomSanitizer);
  private toast = inject(PlaygroundToastService);

  readonly darkMode = input<boolean>(false);
  readonly iconSet = model<PlaygroundIconSetKey>("material");
  readonly themeState = model.required<PlaygroundThemeState>();
  readonly closed = output<void>();
  readonly resetTheme = output<void>();

  private readonly drawerScroll = viewChild<ElementRef<HTMLElement>>("drawerScroll");

  readonly activeTab = signal<ThemeTabKey>("tokens");
  readonly copiedCss = signal(false);
  readonly sections = THEME_SECTIONS;
  readonly advancedVars = ADVANCED_CSS_VARIABLES;

  readonly openSections = signal<Record<string, boolean>>({
    accents: true,
    surfaces: false,
    typography: false,
    blocks: false,
    geometry: false,
    more: false,
  });

  readonly activeOverrideCount = computed(
    () => Object.keys(this.themeState()[this.activeMode()]).length
  );

  readonly iconCards: IconCardVm[] = (
    Object.keys(PLAYGROUND_ICON_SETS) as PlaygroundIconSetKey[]
  ).map(key => {
    const set = PLAYGROUND_ICON_SETS[key];
    return {
      key,
      name: set.name,
      description: set.description,
      previews: set.preview.map(name =>
        this.sanitizer.bypassSecurityTrustHtml(getIconPreviewSvg(key, name))
      ),
    };
  });

  setTab(tab: ThemeTabKey) {
    this.activeTab.set(tab);
    const el = this.drawerScroll()?.nativeElement;
    if (el) {
      el.scrollTop = 0;
    }
  }

  private activeMode(): "light" | "dark" {
    return this.darkMode() ? "dark" : "light";
  }

  toggleSection(key: string) {
    this.openSections.update(prev => ({ ...prev, [key]: !prev[key] }));
  }

  getDefaultValue(v: PlaygroundThemeVariable): string {
    return this.darkMode() ? v.darkDefault : v.lightDefault;
  }

  getCustomValue(cssVar: PlaygroundThemeVarKey): string | undefined {
    return this.themeState()[this.activeMode()][cssVar];
  }

  getResolvedValue(v: PlaygroundThemeVariable): string {
    return this.getCustomValue(v.cssVar) || this.getDefaultValue(v);
  }

  getPickerValue(v: PlaygroundThemeVariable): string {
    const raw = this.getCustomValue(v.cssVar) || this.getDefaultValue(v);
    if (raw.startsWith("#") && (raw.length === 7 || raw.length === 9)) {
      return raw.slice(0, 7);
    }
    return "#2563eb";
  }

  getSizeValue(v: PlaygroundThemeVariable): number {
    const raw = this.getCustomValue(v.cssVar) || this.getDefaultValue(v);
    const parsed = parseInt(raw, 10);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  rangePct(v: PlaygroundThemeVariable): string {
    const min = v.min ?? 0;
    const max = v.max ?? 48;
    if (max <= min) {
      return "0%";
    }
    const pct = Math.min(100, Math.max(0, ((this.getSizeValue(v) - min) / (max - min)) * 100));
    return `${pct}%`;
  }

  onColorInput(cssVar: PlaygroundThemeVarKey, event: Event) {
    const value = (event.target as HTMLInputElement).value.trim();
    this.setVar(cssVar, value);
  }

  onTextInput(cssVar: PlaygroundThemeVarKey, event: Event) {
    const value = (event.target as HTMLInputElement).value.trim();
    if (!value) {
      this.clearVar(cssVar);
      return;
    }
    this.setVar(cssVar, value);
  }

  onSizeInput(cssVar: PlaygroundThemeVarKey, event: Event) {
    const value = Number((event.target as HTMLInputElement).value);
    if (Number.isFinite(value)) {
      this.setVar(cssVar, `${value}px`);
    }
  }

  setVar(cssVar: PlaygroundThemeVarKey, value: string) {
    const mode = this.activeMode();
    this.themeState.update(prev => ({
      ...prev,
      [mode]: {
        ...prev[mode],
        [cssVar]: value,
      },
    }));
  }

  clearVar(cssVar: PlaygroundThemeVarKey) {
    const mode = this.activeMode();
    this.themeState.update(prev => {
      const nextMode = { ...prev[mode] };
      delete nextMode[cssVar];
      return {
        ...prev,
        [mode]: nextMode,
      };
    });
  }

  copyCss() {
    const current = this.themeState();
    const hasValues = Object.keys(current.light).length > 0 || Object.keys(current.dark).length > 0;
    if (!hasValues) {
      this.toast.info("No custom CSS values set yet.");
      return;
    }
    if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
      return;
    }
    navigator.clipboard
      .writeText(generateThemeCssSnippet(current))
      .then(() => {
        this.copiedCss.set(true);
        this.toast.success("Theme CSS copied to clipboard.");
        if (typeof window !== "undefined") {
          window.setTimeout(() => this.copiedCss.set(false), 1800);
        }
      })
      .catch(() => {
        this.toast.error("Unable to copy CSS.");
      });
  }
}
