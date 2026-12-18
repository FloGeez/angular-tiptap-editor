import { ChangeDetectionStrategy, Component, inject, input, output } from "@angular/core";
import {
  ATE_TABLE_BORDER_COLOR_PRESETS,
  ATE_TABLE_BORDER_STYLES,
  ATE_TABLE_CELL_BG_PRESETS,
  type AteTableBorderColorPreset,
  type AteTableBorderStyle,
  type AteTableCellBgPreset,
} from "../../../extensions/ate-table.extension";
import { AteEditorI18n } from "../../../services/ate-editor-i18n.service";

const CELL_BG_LABELS: Record<AteTableCellBgPreset, string> = {
  gray: "Gray",
  accent: "Accent",
  blue: "Blue",
  green: "Green",
  amber: "Amber",
  red: "Red",
  purple: "Purple",
};

const BORDER_COLOR_LABELS: Record<AteTableBorderColorPreset, string> = {
  muted: "Muted",
  strong: "Strong",
  primary: "Accent",
  blue: "Blue",
  green: "Green",
  amber: "Amber",
  red: "Red",
  purple: "Purple",
};

@Component({
  selector: "ate-cell-bg-palette",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="ate-style-section"
      [class.is-compact]="compact()"
      (mousedown)="$event.preventDefault()">
      @if (!compact()) {
        <span class="ate-style-caption">{{ t().cellBackground || "Background" }}</span>
      }
      <div
        class="ate-swatch-row"
        role="group"
        [attr.aria-label]="t().cellBackground || 'Background'">
        <button
          type="button"
          class="ate-swatch-btn is-default"
          [class.is-active]="!activeColor()"
          [attr.aria-pressed]="!activeColor()"
          [attr.data-ate-cell-bg]="'default'"
          [title]="t().cellBackgroundDefault || 'Default background'"
          [attr.aria-label]="t().cellBackgroundDefault || 'Default background'"
          (click)="colorSelected.emit(null)">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
            <line x1="3" y1="13" x2="13" y2="3" />
          </svg>
        </button>
        @for (preset of presets; track preset) {
          <button
            type="button"
            class="ate-swatch-btn"
            [class.is-active]="activeColor() === preset"
            [attr.aria-pressed]="activeColor() === preset"
            [attr.data-ate-cell-bg]="preset"
            [title]="presetLabel(preset)"
            [attr.aria-label]="presetLabel(preset)"
            (click)="colorSelected.emit(preset)"></button>
        }
      </div>
    </div>
  `,
  styles: [
    `
      .ate-style-section {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 6px 8px;
      }

      .ate-style-section.is-compact {
        padding: 2px 4px;
      }

      .ate-style-caption {
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.03em;
        color: var(--ate-text-muted, #64748b);
      }

      .ate-swatch-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 5px;
      }

      .ate-swatch-btn {
        position: relative;
        display: inline-grid;
        place-items: center;
        width: 20px;
        height: 20px;
        padding: 0;
        border-radius: 999px;
        border: 1px solid var(--ate-border, #e2e8f0);
        background: var(--ate-surface, #ffffff);
        color: var(--ate-text-secondary, #64748b);
        cursor: pointer;
        transition:
          transform 120ms ease,
          border-color 120ms ease,
          box-shadow 120ms ease;
      }

      .ate-swatch-btn svg {
        width: 12px;
        height: 12px;
      }

      .ate-swatch-btn:hover {
        transform: scale(1.08);
        border-color: var(--ate-text-secondary, #64748b);
      }

      .ate-swatch-btn:focus-visible {
        outline: 2px solid var(--ate-primary, #2563eb);
        outline-offset: 1px;
      }

      .ate-swatch-btn.is-active {
        border-color: var(--ate-primary, #2563eb);
        box-shadow: 0 0 0 2px var(--ate-primary-light, rgba(37, 99, 235, 0.2));
      }

      .ate-swatch-btn[data-ate-cell-bg="gray"] {
        background: rgba(100, 116, 139, 0.35);
      }

      .ate-swatch-btn[data-ate-cell-bg="accent"] {
        background: color-mix(in srgb, var(--ate-primary, #2563eb) 32%, transparent);
      }

      .ate-swatch-btn[data-ate-cell-bg="blue"] {
        background: rgba(59, 130, 246, 0.35);
      }

      .ate-swatch-btn[data-ate-cell-bg="green"] {
        background: rgba(34, 197, 94, 0.35);
      }

      .ate-swatch-btn[data-ate-cell-bg="amber"] {
        background: rgba(245, 158, 11, 0.4);
      }

      .ate-swatch-btn[data-ate-cell-bg="red"] {
        background: rgba(239, 68, 68, 0.35);
      }

      .ate-swatch-btn[data-ate-cell-bg="purple"] {
        background: rgba(168, 85, 247, 0.35);
      }
    `,
  ],
})
export class AteCellBgPaletteComponent {
  private readonly i18n = inject(AteEditorI18n);
  readonly t = this.i18n.table;
  readonly presets = ATE_TABLE_CELL_BG_PRESETS;

  activeColor = input<string | null>(null);
  compact = input(false);
  colorSelected = output<string | null>();

  presetLabel(preset: AteTableCellBgPreset): string {
    return CELL_BG_LABELS[preset];
  }
}

@Component({
  selector: "ate-table-border-controls",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ate-border-section" (mousedown)="$event.preventDefault()">
      <span class="ate-border-caption">{{ t().tableBorders || "Borders" }}</span>
      <div
        class="ate-border-style-row"
        role="group"
        [attr.aria-label]="t().tableBorders || 'Borders'">
        @for (style of styles; track style) {
          <button
            type="button"
            class="ate-border-style-btn"
            [class.is-active]="effectiveStyle() === style"
            [attr.aria-pressed]="effectiveStyle() === style"
            [attr.data-ate-border-style]="style"
            [title]="styleLabel(style)"
            [attr.aria-label]="styleLabel(style)"
            (click)="borderStyleSelected.emit(style)">
            <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              @switch (style) {
                @case ("all") {
                  <rect x="2.5" y="2.5" width="13" height="13" rx="1.8" />
                  <line x1="9" y1="2.5" x2="9" y2="15.5" />
                  <line x1="2.5" y1="9" x2="15.5" y2="9" />
                }
                @case ("horizontal") {
                  <line x1="2.5" y1="4" x2="15.5" y2="4" />
                  <line x1="2.5" y1="9" x2="15.5" y2="9" />
                  <line x1="2.5" y1="14" x2="15.5" y2="14" />
                }
                @case ("outer") {
                  <rect x="2.5" y="2.5" width="13" height="13" rx="1.8" />
                }
                @case ("none") {
                  <rect x="2.5" y="2.5" width="13" height="13" rx="1.8" stroke-dasharray="2.4 2.4" opacity="0.55" />
                  <line x1="3.5" y1="14.5" x2="14.5" y2="3.5" />
                }
              }
            </svg>
          </button>
        }
      </div>

      <span class="ate-border-caption">{{ t().borderColor || "Border color" }}</span>
      <div
        class="ate-border-color-row"
        role="group"
        [attr.aria-label]="t().borderColor || 'Border color'">
        <button
          type="button"
          class="ate-border-color-btn is-default"
          [class.is-active]="!borderColor()"
          [attr.aria-pressed]="!borderColor()"
          [attr.data-ate-border-color]="'default'"
          [title]="t().borderColorDefault || 'Default border color'"
          [attr.aria-label]="t().borderColorDefault || 'Default border color'"
          (click)="borderColorSelected.emit(null)">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
            <line x1="3" y1="13" x2="13" y2="3" />
          </svg>
        </button>
        @for (preset of colorPresets; track preset) {
          <button
            type="button"
            class="ate-border-color-btn"
            [class.is-active]="borderColor() === preset"
            [attr.aria-pressed]="borderColor() === preset"
            [attr.data-ate-border-color]="preset"
            [title]="colorLabel(preset)"
            [attr.aria-label]="colorLabel(preset)"
            (click)="borderColorSelected.emit(preset)"></button>
        }
      </div>
    </div>
  `,
  styles: [
    `
      .ate-border-section {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 6px 8px;
      }

      .ate-border-caption {
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.03em;
        color: var(--ate-text-muted, #64748b);
      }

      .ate-border-style-row,
      .ate-border-color-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 5px;
      }

      .ate-border-style-btn {
        display: inline-grid;
        place-items: center;
        width: 28px;
        height: 26px;
        padding: 0;
        border: 1px solid var(--ate-border, #e2e8f0);
        border-radius: 6px;
        background: var(--ate-surface, #ffffff);
        color: var(--ate-text-secondary, #64748b);
        cursor: pointer;
        transition:
          background-color 120ms ease,
          border-color 120ms ease,
          color 120ms ease;
      }

      .ate-border-style-btn svg {
        width: 15px;
        height: 15px;
      }

      .ate-border-style-btn:hover {
        background: var(--ate-surface-tertiary, #f1f5f9);
        color: var(--ate-text, #2d3748);
      }

      .ate-border-style-btn:focus-visible,
      .ate-border-color-btn:focus-visible {
        outline: 2px solid var(--ate-primary, #2563eb);
        outline-offset: 1px;
      }

      .ate-border-style-btn.is-active {
        border-color: var(--ate-primary, #2563eb);
        background: var(--ate-primary-light, rgba(37, 99, 235, 0.12));
        color: var(--ate-primary, #2563eb);
      }

      .ate-border-color-btn {
        display: inline-grid;
        place-items: center;
        width: 18px;
        height: 18px;
        padding: 0;
        border-radius: 999px;
        border: 2px solid var(--ate-border, #cbd5e1);
        background: var(--ate-surface, #ffffff);
        color: var(--ate-text-secondary, #64748b);
        cursor: pointer;
        transition:
          transform 120ms ease,
          box-shadow 120ms ease;
      }

      .ate-border-color-btn svg {
        width: 11px;
        height: 11px;
      }

      .ate-border-color-btn:hover {
        transform: scale(1.1);
      }

      .ate-border-color-btn.is-active {
        box-shadow: 0 0 0 2px var(--ate-primary, #2563eb);
      }

      .ate-border-color-btn[data-ate-border-color="muted"] {
        border-color: #cbd5e1;
        background: rgba(203, 213, 225, 0.35);
      }

      .ate-border-color-btn[data-ate-border-color="strong"] {
        border-color: #64748b;
        background: rgba(100, 116, 139, 0.35);
      }

      .ate-border-color-btn[data-ate-border-color="primary"] {
        border-color: var(--ate-primary, #2563eb);
        background: color-mix(in srgb, var(--ate-primary, #2563eb) 28%, transparent);
      }

      .ate-border-color-btn[data-ate-border-color="blue"] {
        border-color: #3b82f6;
        background: rgba(59, 130, 246, 0.25);
      }

      .ate-border-color-btn[data-ate-border-color="green"] {
        border-color: #22c55e;
        background: rgba(34, 197, 94, 0.25);
      }

      .ate-border-color-btn[data-ate-border-color="amber"] {
        border-color: #f59e0b;
        background: rgba(245, 158, 11, 0.25);
      }

      .ate-border-color-btn[data-ate-border-color="red"] {
        border-color: #ef4444;
        background: rgba(239, 68, 68, 0.25);
      }

      .ate-border-color-btn[data-ate-border-color="purple"] {
        border-color: #a855f7;
        background: rgba(168, 85, 247, 0.25);
      }
    `,
  ],
})
export class AteTableBorderControlsComponent {
  private readonly i18n = inject(AteEditorI18n);
  readonly t = this.i18n.table;
  readonly styles = ATE_TABLE_BORDER_STYLES;
  readonly colorPresets = ATE_TABLE_BORDER_COLOR_PRESETS;

  borderStyle = input<AteTableBorderStyle | null>(null);
  borderColor = input<string | null>(null);

  borderStyleSelected = output<AteTableBorderStyle>();
  borderColorSelected = output<string | null>();

  effectiveStyle(): AteTableBorderStyle {
    return this.borderStyle() ?? "all";
  }

  styleLabel(style: AteTableBorderStyle): string {
    const labels = this.t();
    switch (style) {
      case "all":
        return labels.borderStyleAll || "All borders";
      case "horizontal":
        return labels.borderStyleHorizontal || "Horizontal borders";
      case "outer":
        return labels.borderStyleOuter || "Outer border";
      case "none":
        return labels.borderStyleNone || "No borders";
    }
  }

  colorLabel(preset: AteTableBorderColorPreset): string {
    return BORDER_COLOR_LABELS[preset];
  }
}
