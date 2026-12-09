import { Component, computed, inject, input, model, output, signal } from "@angular/core";
import { CommonModule } from "@angular/common";
import { DomSanitizer, SafeHtml } from "@angular/platform-browser";
import {
  getIconPreviewSvg,
  PLAYGROUND_ICON_SETS,
  PlaygroundIconSetKey,
} from "./playground-icons";
import {
  generateThemeCssSnippet,
  PlaygroundThemeTokens,
  THEME_ACCENT_PRESETS,
} from "./playground-code-gen";

interface IconCardVm {
  key: PlaygroundIconSetKey;
  name: string;
  description: string;
  previews: SafeHtml[];
}

@Component({
  selector: "app-playground-theme-panel",
  standalone: true,
  imports: [CommonModule],
  template: `
    <aside class="studio-drawer left" aria-label="Theme customizer" data-testid="studio-theme-panel">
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
        </div>

        <button
          type="button"
          class="drawer-close"
          aria-label="Close theme panel"
          (click)="closed.emit()">
          ×
        </button>
      </div>

      <div class="drawer-scroll">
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
                  @if (card.key === "ate") {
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
        </section>

        <!-- Accent Presets -->
        <section class="panel-sec">
          <div class="sec-label">Accent Preset</div>
          <div class="preset-swatches">
            @for (preset of presets; track preset.id) {
              <button
                type="button"
                class="swatch-btn"
                [class.active]="tokens().primary?.toLowerCase() === preset.primary"
                [title]="preset.label"
                (click)="patchToken('primary', preset.primary)">
                <span class="swatch-dot" [style.background]="preset.swatch"></span>
                <span>{{ preset.label }}</span>
              </button>
            }
          </div>
        </section>

        <!-- Color Tokens -->
        <section class="panel-sec">
          <div class="sec-label">CSS Custom Properties</div>
          <div class="token-rows">
            <label class="token-row">
              <span class="token-key">--ate-primary</span>
              <div class="token-controls">
                <input
                  type="color"
                  class="color-picker"
                  [value]="resolvedPrimary()"
                  (input)="onColorInput('primary', $event)" />
                <input
                  type="text"
                  class="color-hex"
                  [value]="tokens().primary ?? ''"
                  placeholder="default"
                  (change)="onColorInput('primary', $event)" />
              </div>
            </label>

            <label class="token-row">
              <span class="token-key">--ate-border</span>
              <div class="token-controls">
                <input
                  type="color"
                  class="color-picker"
                  [value]="resolvedBorder()"
                  (input)="onColorInput('border', $event)" />
                <input
                  type="text"
                  class="color-hex"
                  [value]="tokens().border ?? ''"
                  placeholder="default"
                  (change)="onColorInput('border', $event)" />
              </div>
            </label>

            <label class="token-row">
              <span class="token-key">--ate-surface</span>
              <div class="token-controls">
                <input
                  type="color"
                  class="color-picker"
                  [value]="resolvedSurface()"
                  (input)="onColorInput('surface', $event)" />
                <input
                  type="text"
                  class="color-hex"
                  [value]="tokens().surface ?? ''"
                  placeholder="default"
                  (change)="onColorInput('surface', $event)" />
              </div>
            </label>

            <label class="token-row">
              <span class="token-key">--ate-text</span>
              <div class="token-controls">
                <input
                  type="color"
                  class="color-picker"
                  [value]="resolvedText()"
                  (input)="onColorInput('text', $event)" />
                <input
                  type="text"
                  class="color-hex"
                  [value]="tokens().text ?? ''"
                  placeholder="default"
                  (change)="onColorInput('text', $event)" />
              </div>
            </label>
          </div>
        </section>

        <!-- Geometry -->
        <section class="panel-sec">
          <div class="sec-label">Geometry</div>
          <div class="slider-group">
            <label class="slider-row">
              <div class="slider-head">
                <span>Corner radius</span>
                <span class="slider-val">{{ resolvedRadius() }}px</span>
              </div>
              <input
                type="range"
                min="0"
                max="20"
                step="1"
                [value]="resolvedRadius()"
                (input)="onRangeInput('borderRadius', $event)" />
            </label>

            <label class="slider-row">
              <div class="slider-head">
                <span>Content padding</span>
                <span class="slider-val">{{ resolvedPadding() }}px</span>
              </div>
              <input
                type="range"
                min="12"
                max="48"
                step="2"
                [value]="resolvedPadding()"
                (input)="onRangeInput('contentPadding', $event)" />
            </label>
          </div>
        </section>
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
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 14px;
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

      .drawer-scroll {
        flex: 1 1 auto;
        overflow-y: auto;
        padding: 14px;
        display: flex;
        flex-direction: column;
        gap: 18px;
      }

      .sec-label {
        font-family: var(--doc-font-mono);
        font-size: 10.5px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--doc-text-muted);
        margin-bottom: 8px;
      }

      .icon-cards {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .icon-card {
        display: flex;
        flex-direction: column;
        gap: 7px;
        padding: 10px;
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
        height: 28px;
        border-radius: 6px;
        background: var(--doc-surface);
        box-shadow: inset 0 0 0 1px var(--doc-border);
        color: var(--doc-text-secondary);
      }

      .icon-card.active .icon-glyph {
        color: var(--doc-primary);
      }

      .icon-glyph ::ng-deep svg {
        width: 15px;
        height: 15px;
        display: block;
      }

      .icon-card-desc {
        font-size: 11px;
        line-height: 1.4;
        color: var(--doc-text-muted);
      }

      .preset-swatches {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }

      .swatch-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 28px;
        padding: 0 9px;
        border-radius: 7px;
        border: none;
        background: var(--doc-surface-subtle);
        box-shadow: inset 0 0 0 1px var(--doc-border);
        color: var(--doc-text-secondary);
        font-size: 11.5px;
        font-weight: 500;
        cursor: pointer;
      }

      .swatch-btn.active {
        color: var(--doc-text);
        box-shadow: inset 0 0 0 1.5px var(--doc-primary);
        background: var(--doc-primary-soft);
      }

      .swatch-dot {
        width: 9px;
        height: 9px;
        border-radius: 50%;
      }

      .token-rows {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .token-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .token-key {
        font-family: var(--doc-font-mono);
        font-size: 11px;
        color: var(--doc-text-secondary);
      }

      .token-controls {
        display: flex;
        align-items: center;
        gap: 6px;
      }

      .color-picker {
        width: 26px;
        height: 26px;
        padding: 0;
        border: 1px solid var(--doc-border);
        border-radius: 6px;
        background: transparent;
        cursor: pointer;
      }

      .color-hex {
        width: 74px;
        height: 26px;
        padding: 0 7px;
        border-radius: 6px;
        border: 1px solid var(--doc-border);
        background: var(--doc-surface-subtle);
        color: var(--doc-text);
        font-family: var(--doc-font-mono);
        font-size: 11px;
      }

      .slider-group {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .slider-row {
        display: flex;
        flex-direction: column;
        gap: 5px;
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

      .drawer-foot {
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

  readonly darkMode = input<boolean>(false);
  readonly iconSet = model<PlaygroundIconSetKey>("ate");
  readonly tokens = model<Partial<PlaygroundThemeTokens>>({});
  readonly closed = output<void>();
  readonly resetTheme = output<void>();

  readonly copiedCss = signal(false);
  readonly presets = THEME_ACCENT_PRESETS;

  readonly iconCards: IconCardVm[] = (Object.keys(PLAYGROUND_ICON_SETS) as PlaygroundIconSetKey[]).map(
    key => {
      const set = PLAYGROUND_ICON_SETS[key];
      return {
        key,
        name: set.name,
        description: set.description,
        previews: set.preview.map(name =>
          this.sanitizer.bypassSecurityTrustHtml(getIconPreviewSvg(key, name))
        ),
      };
    }
  );

  readonly resolvedPrimary = computed(
    () => this.tokens().primary || (this.darkMode() ? "#3b82f6" : "#2563eb")
  );
  readonly resolvedBorder = computed(
    () => this.tokens().border || (this.darkMode() ? "#1e293b" : "#e2e8f0")
  );
  readonly resolvedSurface = computed(
    () => this.tokens().surface || (this.darkMode() ? "#0b1120" : "#ffffff")
  );
  readonly resolvedText = computed(
    () => this.tokens().text || (this.darkMode() ? "#f8fafc" : "#0f172a")
  );
  readonly resolvedRadius = computed(() => this.tokens().borderRadius ?? 12);
  readonly resolvedPadding = computed(() => this.tokens().contentPadding ?? 32);

  patchToken<K extends keyof PlaygroundThemeTokens>(key: K, value: PlaygroundThemeTokens[K]) {
    this.tokens.update(prev => ({ ...prev, [key]: value }));
  }

  onColorInput(key: "primary" | "border" | "surface" | "text", event: Event) {
    const val = (event.target as HTMLInputElement).value.trim();
    if (!val) {
      this.tokens.update(prev => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      return;
    }
    this.patchToken(key, val);
  }

  onRangeInput(key: "borderRadius" | "contentPadding", event: Event) {
    const val = Number((event.target as HTMLInputElement).value);
    if (Number.isFinite(val)) {
      this.patchToken(key, val);
    }
  }

  copyCss() {
    if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
      return;
    }
    navigator.clipboard.writeText(generateThemeCssSnippet(this.tokens())).then(() => {
      this.copiedCss.set(true);
      setTimeout(() => this.copiedCss.set(false), 1800);
    });
  }
}
