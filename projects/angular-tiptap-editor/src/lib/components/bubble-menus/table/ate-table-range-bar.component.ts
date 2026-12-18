import { ChangeDetectionStrategy, Component, computed } from "@angular/core";
import { CellSelection } from "@tiptap/pm/tables";
import { AteButtonComponent } from "../../ui/ate-button.component";
import { AteSeparatorComponent } from "../../ui/ate-separator.component";
import { AteCellBubbleMenuComponent } from "./ate-cell-bubble-menu.component";
import { AteCellBgPaletteComponent } from "./ate-table-style-controls.component";
import {
  type AteTableCellsAction,
  type AteTableHandleActionState,
  isTableColumnSelection,
  tableCellsActionState,
} from "../../../extensions/ate-table-handles.extension";

let nextId = 0;

/** Merge, split, and background controls on a cell range that is not a whole row or column */
@Component({
  selector: "ate-table-range-bar",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AteButtonComponent, AteSeparatorComponent, AteCellBgPaletteComponent],
  template: `
    <div #menuRef class="bubble-menu ate-table-range-bar" (mousedown)="$event.preventDefault()">
      @if (cellBubbleMenuConfig().mergeCells) {
        <ate-button
          icon="mergeCells"
          [title]="i18n().table().mergeCells"
          [disabled]="!merge().enabled"
          [describedBy]="merge().blockedByFilter ? reasonId : null"
          (buttonClick)="onCommand('mergeCells', $event)"></ate-button>
      }
      @if (cellBubbleMenuConfig().splitCell) {
        <ate-button
          icon="splitCell"
          [title]="i18n().table().splitCell"
          [disabled]="!split().enabled"
          [describedBy]="split().blockedByFilter ? reasonId : null"
          (buttonClick)="onCommand('splitCell', $event)"></ate-button>
      }
      @if (cellBubbleMenuConfig().cellBackground) {
        @if (cellBubbleMenuConfig().mergeCells || cellBubbleMenuConfig().splitCell) {
          <ate-separator />
        }
        <ate-button
          data-ate-cell-bg-trigger
          [title]="i18n().table().cellBackground || 'Background'"
          [active]="bgOpen()"
          (buttonClick)="toggleBg($event)">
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
            <path d="m19 11-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2c.8.8 2 .8 2.8 0L19 11Z" />
            <path d="m5 2 5 5" />
            <path d="M2 13h15" />
            <path d="M22 20a2 2 0 1 1-4 0c0-1.6 1.7-2.4 2-4 .3 1.6 2 2.4 2 4Z" />
          </svg>
        </ate-button>
      }
      @if (cellBubbleMenuConfig().cellBackground && bgOpen()) {
        <div class="ate-table-range-bar-subrow">
          <ate-cell-bg-palette
            [compact]="true"
            [activeColor]="activeCellBg()"
            (colorSelected)="setCellBg($event)" />
        </div>
      }
      @if (blockedByFilter()) {
        <span class="ate-table-range-bar-reason" [id]="reasonId">{{
          i18n().table().filteredCells
        }}</span>
      }
    </div>
  `,
  styles: [
    `
      .ate-table-range-bar {
        flex-wrap: wrap;
        max-width: 260px;
      }

      .ate-table-range-bar-subrow {
        flex-basis: 100%;
        padding-top: 4px;
        margin-top: 2px;
        border-top: 1px solid var(--ate-border, #e2e8f0);
      }

      .ate-table-range-bar-reason {
        flex-basis: 100%;
        padding: 2px 6px 4px;
        color: var(--ate-text-secondary, #64748b);
        font-size: 12px;
        white-space: normal;
      }
    `,
  ],
})
export class AteTableRangeBarComponent extends AteCellBubbleMenuComponent {
  readonly reasonId = `ate-table-range-bar-${nextId++}-reason`;

  readonly merge = computed(() => this.cellsState("mergeCells"));
  readonly split = computed(() => this.cellsState("splitCell"));
  readonly blockedByFilter = computed(() => {
    const { mergeCells, splitCell } = this.cellBubbleMenuConfig();
    return (
      (mergeCells && this.merge().blockedByFilter) || (splitCell && this.split().blockedByFilter)
    );
  });

  override shouldShow(): boolean {
    const { state } = this.editor();
    const { mergeCells, splitCell, cellBackground } = this.cellBubbleMenuConfig();
    return (
      super.shouldShow() &&
      (mergeCells || splitCell || cellBackground) &&
      state.selection instanceof CellSelection &&
      !state.selection.isRowSelection() &&
      !isTableColumnSelection(state)
    );
  }

  private cellsState(action: AteTableCellsAction): AteTableHandleActionState {
    this.state();
    const editor = this.editor();
    return editor.isDestroyed
      ? { enabled: false, blockedByFilter: false }
      : tableCellsActionState(editor.state, action);
  }
}
