import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import tippy, { Instance as TippyInstance } from "tippy.js";
import { Editor } from "@tiptap/core";
import type { Node as PMNode } from "@tiptap/pm/model";
import type { EditorState, Transaction } from "@tiptap/pm/state";
import { TableMap, columnIsHeader, rowIsHeader } from "@tiptap/pm/tables";
import type { EditorView } from "@tiptap/pm/view";
import { AteEditorI18n } from "../../../services/ate-editor-i18n.service";
import { AteTooltipDirective } from "../../../directives/ate-tooltip.directive";
import { AteIconKey } from "../../../services/ate-icon-registry.service";
import { AteIconComponent } from "../../ui/ate-icon.component";
import { ATE_EFFECT_OPTIONS } from "../../../utils/ate-effect.utils";
import { AteTranslations } from "../../../i18n/ateTranslationsModel";
import {
  ATE_DEFAULT_CELL_MENU_CONFIG,
  ATE_DEFAULT_TABLE_MENU_CONFIG,
} from "../../../config/ate-editor.config";
import type {
  AteCellBubbleMenuConfig,
  AteTableBubbleMenuConfig,
  AteTableBubbleMenuKey,
} from "../../../models/ate-bubble-menu.model";
import {
  type AteTableCell,
  type AteTableCellsAction,
  type AteTableHandleAction,
  type AteTableHandleActionState,
  type AteTableHandleKind,
  type AteTableHandleTarget,
  getTableTargetBackgroundColor,
  runTableHandleAction,
  runTableHandleMove,
  selectTableHandleTarget,
  selectionTableCell,
  setTableStyleAt,
  setTableTargetBackgroundColor,
  tableCellAtDOM,
  tableHandleActionState,
  tableHandleMoveState,
  tableHandleSpan,
  tableMoveBoundaries,
  tableRowPos,
} from "../../../extensions/ate-table-handles.extension";
import {
  type AteTableBorderStyle,
  isTableBorderStyle,
} from "../../../extensions/ate-table.extension";
import {
  AteCellBgPaletteComponent,
  AteTableBorderControlsComponent,
} from "./ate-table-style-controls.component";
import {
  type AteTableSortDirection,
  canSortTable,
  cellText,
  closeTableColumnMenu,
  columnFilterInfo,
  columnSortDirection,
  hasHeaderRow,
  openTableColumnMenu,
  spansRows,
  tableAt,
  tableHasHiddenRows,
  toggleTableColumnMenu,
} from "../../../extensions/ate-table-sort.extension";

interface AteBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface AteHandlesLayout {
  table: AteBox;
  row: AteBox;
  column: AteBox;
  /** Every row or column the handle selects (merged cells stretch it): previews and `+` use it */
  rowBand: AteBox;
  columnBand: AteBox;
  /** The column handle and its `+` fit in the visible part of the table */
  columnShown: boolean;
  /** The top edge of the table is inside the editor viewport */
  topShown: boolean;
  /** The middle of the row under the pointer is inside the editor viewport */
  rowShown: boolean;
}

interface AteTableElements {
  wrapper: HTMLElement;
  table: HTMLTableElement;
}

interface AteTablePreview {
  kind: "remove" | "insert";
  band: "row" | "column" | "table";
  edge: "start" | "end";
}

interface AteTableDrag {
  boundary: number | null;
  source: AteBox;
  ghost: AteBox;
  bar: AteBox | null;
}

interface AteDragGap {
  boundary: number;
  at: number;
}

interface AteDragStart {
  target: AteTableHandleTarget;
  x: number;
  y: number;
  moved: boolean;
  cancelled: boolean;
  source: AteBox | null;
  gaps: AteDragGap[];
}

interface AteHandleMenuItem {
  id: string;
  label: string;
  icon?: AteIconKey;
  glyph?: "asc" | "desc" | "filter";
  danger: boolean;
  separated: boolean;
  active: boolean;
  checked: boolean | null;
  disabled: boolean;
  reason: string | null;
  preview: AteTablePreview | null;
  run: () => void;
}

interface AteActionOptions {
  /** Why the item is disabled when a filter blocks it */
  filtered: string;
  icon?: AteIconKey;
  preview?: AteTablePreview;
  danger?: boolean;
  checked?: boolean;
  keepOpen?: boolean;
}

type AteTableLabels = AteTranslations["table"];

interface AteMenuSettings {
  t: AteTableLabels;
  sort: boolean;
  filter: boolean;
  tableMenu: AteTableBubbleMenuConfig;
  cellMenu: AteCellBubbleMenuConfig;
}

const HIDE_DELAY = 250;

const DRAG_THRESHOLD = 4;

const CONTEXT_MENU_GRACE = 1000;

const NO_ACTION: AteTableHandleActionState = { enabled: false, blockedByFilter: false };

const AVAILABLE: AteTableHandleActionState = { enabled: true, blockedByFilter: false };

let nextId = 0;

function relativeBox(
  origin: DOMRect,
  left: number,
  top: number,
  right: number,
  bottom: number
): AteBox {
  return {
    left: left - origin.left,
    top: top - origin.top,
    width: right - left,
    height: bottom - top,
  };
}

function rowElement(view: EditorView, table: PMNode, tablePos: number, row: number) {
  const dom = view.nodeDOM(tableRowPos(table, tablePos, row));
  return dom instanceof HTMLElement ? dom : null;
}

/** The box of a column, from a cell that spans it alone when there is one */
function columnRect(view: EditorView, table: PMNode, tablePos: number, col: number) {
  const map = TableMap.get(table);
  let fallback: DOMRect | null = null;
  for (let row = 0; row < map.height; row++) {
    const offset = map.map[row * map.width + col];
    const dom = view.nodeDOM(tablePos + 1 + offset);
    const rect = dom instanceof HTMLElement ? dom.getBoundingClientRect() : null;
    if (!rect?.width) {
      continue;
    }
    if (map.colCount(offset) === col && Number(table.nodeAt(offset)?.attrs["colspan"] ?? 1) === 1) {
      return rect;
    }
    if (!fallback) {
      fallback = rect;
    }
  }
  return fallback;
}

function tableElements(view: EditorView, tablePos: number): AteTableElements | null {
  const dom = view.nodeDOM(tablePos);
  if (!(dom instanceof HTMLElement)) {
    return null;
  }
  const table = dom instanceof HTMLTableElement ? dom : dom.querySelector("table");
  return table ? { wrapper: dom, table } : null;
}

function rowsBox(view: EditorView, table: PMNode, tablePos: number, from: number, to: number) {
  let top = Infinity;
  let bottom = -Infinity;
  for (let row = from; row < to; row++) {
    const rect = rowElement(view, table, tablePos, row)?.getBoundingClientRect();
    if (rect?.height) {
      top = Math.min(top, rect.top);
      bottom = Math.max(bottom, rect.bottom);
    }
  }
  return top < bottom ? { top, bottom } : null;
}

function columnsBox(view: EditorView, table: PMNode, tablePos: number, from: number, to: number) {
  const first = columnRect(view, table, tablePos, from);
  const last = columnRect(view, table, tablePos, to - 1);
  return first && last ? { left: first.left, right: last.right } : null;
}

function measureHandles(
  view: EditorView,
  cell: AteTableCell,
  origin: DOMRect,
  viewport: DOMRect | null
): AteHandlesLayout | null {
  const { state } = view;
  const table = tableAt(state.doc, cell.tablePos);
  const map = table ? TableMap.get(table) : null;
  const elements = tableElements(view, cell.tablePos);
  if (!table || !map || !elements || cell.row >= map.height || cell.col >= map.width) {
    return null;
  }
  const rowRect = rowElement(view, table, cell.tablePos, cell.row)?.getBoundingClientRect();
  const colRect = columnRect(view, table, cell.tablePos, cell.col);
  if (!rowRect?.height || !colRect) {
    return null;
  }
  const rows = tableHandleSpan(state, { kind: "row", tablePos: cell.tablePos, index: cell.row });
  const cols = tableHandleSpan(state, { kind: "column", tablePos: cell.tablePos, index: cell.col });
  const rowBand = (rows && rowsBox(view, table, cell.tablePos, rows.from, rows.to)) ?? rowRect;
  const columnBand =
    (cols && columnsBox(view, table, cell.tablePos, cols.from, cols.to)) ?? colRect;
  const tableRect = elements.table.getBoundingClientRect();
  const clip = elements.wrapper.getBoundingClientRect();
  const left = Math.max(tableRect.left, clip.left);
  const right = Math.min(tableRect.right, clip.right);
  const center = colRect.left + colRect.width / 2;
  const middle = rowRect.top + rowRect.height / 2;
  return {
    table: relativeBox(origin, left, tableRect.top, right, tableRect.bottom),
    row: relativeBox(origin, left, rowRect.top, right, rowRect.bottom),
    column: relativeBox(origin, colRect.left, tableRect.top, colRect.right, tableRect.bottom),
    rowBand: relativeBox(origin, left, rowBand.top, right, rowBand.bottom),
    columnBand: relativeBox(
      origin,
      columnBand.left,
      tableRect.top,
      columnBand.right,
      tableRect.bottom
    ),
    columnShown: center >= left && center <= right,
    topShown: !viewport || tableRect.top >= viewport.top,
    rowShown: !viewport || (middle >= viewport.top && middle <= viewport.bottom),
  };
}

function handleShown(kind: AteTableHandleKind, layout: AteHandlesLayout): boolean {
  switch (kind) {
    case "row":
      return layout.rowShown;
    case "column":
      return layout.topShown && layout.columnShown;
    default:
      return layout.topShown;
  }
}

function previewRect(preview: AteTablePreview, layout: AteHandlesLayout): AteBox {
  const band =
    preview.band === "row"
      ? layout.rowBand
      : preview.band === "column"
        ? layout.columnBand
        : layout.table;
  if (preview.kind === "remove") {
    return band;
  }
  if (preview.band === "column") {
    const x = preview.edge === "end" ? band.left + band.width : band.left;
    return { left: x - 1, top: band.top, width: 2, height: band.height };
  }
  const y = preview.edge === "end" ? band.top + band.height : band.top;
  return { left: band.left, top: y - 1, width: band.width, height: 2 };
}

/** Shift+F10 is also the browser's context menu key; some engines open it on keyup */
function suppressNextContextMenu() {
  const suppress = (event: Event) => event.preventDefault();
  const onKeyUp = () => setTimeout(release);
  const timeout = setTimeout(release, CONTEXT_MENU_GRACE);
  function release() {
    clearTimeout(timeout);
    document.removeEventListener("contextmenu", suppress, true);
    document.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", release);
  }
  document.addEventListener("contextmenu", suppress, { capture: true, once: true });
  document.addEventListener("keyup", onKeyUp, { once: true });
  window.addEventListener("blur", release, { once: true });
}

function sameCell(a: AteTableCell | null, b: AteTableCell | null): boolean {
  return a?.tablePos === b?.tablePos && a?.row === b?.row && a?.col === b?.col;
}

/**
 * Handles of the table under the pointer: one for the row and one for the column under it, one
 * for the table, and `+` between two handles. A handle selects its row or column and opens its
 * menu; the previews of its items are drawn here, outside the document.
 */
@Component({
  selector: "ate-table-handles",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AteIconComponent,
    AteTooltipDirective,
    AteCellBgPaletteComponent,
    AteTableBorderControlsComponent,
  ],
  host: {
    "(focusout)": "onFocusOut($event)",
  },
  template: `
    @if (layout(); as l) {
      @if (previewBox(); as box) {
        <div
          class="ate-table-preview"
          [class.is-remove]="preview()?.kind === 'remove'"
          [class.is-insert]="preview()?.kind === 'insert'"
          [class.is-table-band]="preview()?.band === 'table'"
          [attr.data-ate-table-preview]="preview()?.kind"
          [style.left.px]="box.left"
          [style.top.px]="box.top"
          [style.width.px]="box.width"
          [style.height.px]="box.height"></div>
      }
      @if (l.rowShown) {
        <button
          type="button"
          class="ate-table-handle is-row"
          data-ate-table-handle="row"
          aria-haspopup="menu"
          [attr.aria-expanded]="menu()?.kind === 'row'"
          [attr.aria-label]="rowLabel()"
          [ateTooltip]="rowLabel()"
          ateTooltipPlacement="left"
          [style.left.px]="l.table.left - 8"
          [style.top.px]="l.row.top + l.row.height / 2 - 12"
          (mousedown)="$event.preventDefault()"
          (pointerdown)="onHandlePointerDown($event, 'row')"
          (click)="toggleMenu('row')"
          (focus)="onHandleFocus()"
          (keydown)="onHandleKeyDown($event, 'row')">
          <ate-icon name="blockDrag" />
        </button>
      }
      @if (l.topShown && tableActions()) {
        <button
          type="button"
          class="ate-table-handle is-table"
          data-ate-table-handle="table"
          aria-haspopup="menu"
          [attr.aria-expanded]="menu()?.kind === 'table'"
          [attr.aria-label]="t().tableHandle"
          [ateTooltip]="t().tableHandle"
          ateTooltipPlacement="top"
          [style.left.px]="l.table.left - 22"
          [style.top.px]="l.table.top - 22"
          (mousedown)="$event.preventDefault()"
          (click)="toggleMenu('table')"
          (focus)="onHandleFocus()"
          (keydown)="onHandleKeyDown($event, 'table')">
          <ate-icon name="table" />
        </button>
      }
      @if (l.topShown && l.columnShown) {
        <button
          type="button"
          class="ate-table-handle is-column"
          data-ate-table-handle="column"
          aria-haspopup="menu"
          [attr.aria-expanded]="menu()?.kind === 'column'"
          [attr.aria-label]="columnLabel()"
          [ateTooltip]="columnLabel()"
          ateTooltipPlacement="top"
          [style.left.px]="l.column.left + l.column.width / 2 - 12"
          [style.top.px]="l.table.top - 8"
          (mousedown)="$event.preventDefault()"
          (pointerdown)="onHandlePointerDown($event, 'column')"
          (click)="toggleMenu('column')"
          (focus)="onHandleFocus()"
          (keydown)="onHandleKeyDown($event, 'column')">
          <ate-icon name="blockDrag" />
        </button>
      }
      @if (l.rowShown && tableMenu().addRowAfter !== false) {
        <button
          type="button"
          class="ate-table-insert is-row"
          data-ate-table-insert="row"
          [class.is-disabled]="!rowGap().enabled"
          [attr.aria-disabled]="!rowGap().enabled || null"
          [attr.aria-label]="t().insertRow"
          [attr.aria-describedby]="rowGap().blockedByFilter ? gapReasonIds.row : null"
          [ateTooltip]="rowGap().blockedByFilter ? t().filteredHeader : t().insertRow"
          ateTooltipPlacement="left"
          [style.left.px]="l.table.left - 9"
          [style.top.px]="l.rowBand.top + l.rowBand.height - 9"
          (mousedown)="$event.preventDefault()"
          (mouseenter)="showPreview(rowGap().enabled ? rowGapPreview : null)"
          (mouseleave)="hidePreview()"
          (focus)="onPreviewFocus($event, rowGap().enabled ? rowGapPreview : null)"
          (blur)="hidePreview()"
          (click)="insertInGap('row')">
          <ate-icon name="blockAdd" />
        </button>
      }
      @if (l.topShown && l.columnShown && tableMenu().addColumnAfter !== false) {
        <button
          type="button"
          class="ate-table-insert is-column"
          data-ate-table-insert="column"
          [class.is-disabled]="!columnGap().enabled"
          [attr.aria-disabled]="!columnGap().enabled || null"
          [attr.aria-label]="t().insertColumn"
          [attr.aria-describedby]="columnGap().blockedByFilter ? gapReasonIds.column : null"
          [ateTooltip]="columnGap().blockedByFilter ? t().filteredInsertColumn : t().insertColumn"
          ateTooltipPlacement="top"
          [style.left.px]="l.columnBand.left + l.columnBand.width - 9"
          [style.top.px]="l.table.top - 9"
          (mousedown)="$event.preventDefault()"
          (mouseenter)="showPreview(columnGap().enabled ? columnGapPreview : null)"
          (mouseleave)="hidePreview()"
          (focus)="onPreviewFocus($event, columnGap().enabled ? columnGapPreview : null)"
          (blur)="hidePreview()"
          (click)="insertInGap('column')">
          <ate-icon name="blockAdd" />
        </button>
      }
    }
    @if (drag(); as d) {
      <div
        class="ate-table-drag-source"
        data-ate-table-drag="source"
        [style.left.px]="d.source.left"
        [style.top.px]="d.source.top"
        [style.width.px]="d.source.width"
        [style.height.px]="d.source.height"></div>
      @if (d.bar; as bar) {
        <div
          class="ate-table-preview is-insert"
          data-ate-table-drag="target"
          [style.left.px]="bar.left"
          [style.top.px]="bar.top"
          [style.width.px]="bar.width"
          [style.height.px]="bar.height"></div>
      }
      <div
        class="ate-table-drag-ghost"
        data-ate-table-drag="ghost"
        [style.left.px]="d.ghost.left"
        [style.top.px]="d.ghost.top"
        [style.width.px]="d.ghost.width"
        [style.height.px]="d.ghost.height"></div>
    }
    <span hidden [id]="gapReasonIds.row">{{ t().filteredHeader }}</span>
    <span hidden [id]="gapReasonIds.column">{{ t().filteredInsertColumn }}</span>

    <div
      #menuRef
      class="ate-table-handle-menu"
      role="menu"
      tabindex="-1"
      [attr.aria-label]="menuTitle()"
      (keydown)="onMenuKeyDown($event)"
      (focusout)="onFocusOut($event)"
      (mousedown)="$event.preventDefault()">
      <div class="ate-table-handle-menu-title" aria-hidden="true">{{ menuTitle() }}</div>
      @for (item of items(); track item.id) {
        @if (item.separated) {
          <div class="ate-table-handle-menu-separator" role="separator"></div>
        }
        <button
          type="button"
          class="ate-table-handle-menu-item"
          [attr.role]="item.checked === null ? 'menuitem' : 'menuitemcheckbox'"
          [attr.aria-checked]="item.checked"
          [attr.aria-disabled]="item.disabled || null"
          [attr.aria-label]="item.label"
          [attr.aria-describedby]="item.reason ? reasonId(item) : null"
          [attr.data-ate-table-menu-item]="item.id"
          [class.is-danger]="item.danger"
          [class.is-active]="item.active"
          [class.is-disabled]="item.disabled"
          (click)="activate(item)"
          (mouseenter)="showPreview(item.disabled ? null : item.preview)"
          (mouseleave)="hidePreview()"
          (focus)="onPreviewFocus($event, item.disabled ? null : item.preview)"
          (blur)="hidePreview()">
          @if (item.icon) {
            <ate-icon class="ate-table-handle-menu-icon" [name]="item.icon" />
          } @else if (item.glyph) {
            <svg
              class="ate-table-handle-menu-glyph"
              viewBox="0 -960 960 960"
              fill="currentColor"
              aria-hidden="true">
              @switch (item.glyph) {
                @case ("asc") {
                  <path d="M440-160v-487L216-423l-56-57 320-320 320 320-56 57-224-224v487h-80Z" />
                }
                @case ("desc") {
                  <path d="M440-800v487L216-537l-56 57 320 320 320-320-56-57-224 224v-487h-80Z" />
                }
                @case ("filter") {
                  <path d="M400-240v-80h160v80H400ZM240-440v-80h480v80H240ZM120-640v-80h720v80H120Z" />
                }
              }
            </svg>
          }
          <span class="ate-table-handle-menu-label">{{ item.label }}</span>
          @if (item.checked !== null) {
            <span
              class="ate-table-handle-menu-switch"
              [class.is-on]="item.checked"
              aria-hidden="true"></span>
          }
          @if (item.reason) {
            <span class="ate-table-handle-menu-reason" [id]="reasonId(item)">{{
              item.reason
            }}</span>
          }
        </button>
      }
      @if (showCellBackgroundSection()) {
        <div class="ate-table-handle-menu-section">
          <ate-cell-bg-palette
            [activeColor]="targetBgColor()"
            (colorSelected)="setTargetBgColor($event)" />
        </div>
      }
      @if (showTableBordersSection()) {
        <div class="ate-table-handle-menu-section">
          <ate-table-border-controls
            [borderStyle]="tableBorderStyle()"
            [borderColor]="tableBorderColor()"
            (borderStyleSelected)="setBorderStyle($event)"
            (borderColorSelected)="setBorderColor($event)" />
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        position: absolute;
        inset: 0;
        z-index: 3;
        pointer-events: none;
      }

      .ate-table-handle,
      .ate-table-insert {
        position: absolute;
        display: grid;
        place-items: center;
        box-sizing: border-box;
        padding: 0;
        border: 1px solid var(--ate-table-handle-border-color);
        border-radius: 999px;
        background: var(--ate-table-handle-background);
        color: var(--ate-table-handle-color);
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
        cursor: pointer;
        pointer-events: auto;
        transition:
          background-color 120ms ease-out,
          border-color 120ms ease-out,
          color 120ms ease-out,
          opacity 120ms ease-out,
          box-shadow 120ms ease-out;
      }

      .ate-table-handle .ate-icon,
      .ate-table-insert .ate-icon {
        font-size: 14px;
      }

      .ate-table-handle.is-row {
        width: 16px;
        height: 24px;
        touch-action: none;
      }

      .ate-table-handle.is-column {
        width: 24px;
        height: 16px;
        touch-action: none;
      }

      .ate-table-drag-source {
        position: absolute;
        background: var(--ate-table-drag-source-background);
        pointer-events: none;
      }

      .ate-table-drag-ghost {
        position: absolute;
        box-sizing: border-box;
        border: 1px solid var(--ate-table-handle-active-background);
        background: var(--ate-table-drag-ghost-background);
        box-shadow: var(--ate-table-drag-ghost-shadow);
        pointer-events: none;
      }

      .ate-table-handle.is-column .ate-icon {
        transform: rotate(90deg);
      }

      .ate-table-handle.is-table {
        width: 20px;
        height: 20px;
        border-radius: 6px;
      }

      .ate-table-handle.is-table .ate-icon {
        font-size: 13px;
      }

      .ate-table-insert {
        width: 18px;
        height: 18px;
        border-radius: 50%;
      }

      .ate-table-handle:hover,
      .ate-table-handle[aria-expanded="true"],
      .ate-table-insert:hover:not(.is-disabled),
      .ate-table-insert:focus-visible:not(.is-disabled) {
        border-color: var(--ate-table-handle-active-background);
        background: var(--ate-table-handle-active-background);
        color: var(--ate-table-handle-active-color);
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.14);
      }

      .ate-table-insert.is-disabled {
        cursor: not-allowed;
        opacity: 0.35;
      }

      .ate-table-handle:focus-visible,
      .ate-table-insert:focus-visible {
        opacity: 1;
        outline: 2px solid var(--ate-primary);
        outline-offset: 2px;
      }

      .ate-table-preview {
        position: absolute;
        pointer-events: none;
        transition: opacity 120ms ease-out;
      }

      .ate-table-preview.is-remove {
        border-radius: 4px;
        background: var(--ate-table-preview-remove-background);
        box-shadow: inset 0 0 0 1px var(--ate-table-preview-remove-border-color);
      }

      .ate-table-preview.is-remove.is-table-band {
        border-radius: 8px;
      }

      .ate-table-preview.is-insert {
        border-radius: 999px;
        background: var(--ate-table-preview-insert-color);
        box-shadow: 0 0 0 2px var(--ate-primary-light, rgba(37, 99, 235, 0.15));
      }

      .ate-table-handle-menu {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 210px;
        max-width: 280px;
        padding: var(--ate-menu-padding, 4px);
        background: var(--ate-menu-bg, #ffffff);
        border: 1px solid var(--ate-menu-border, rgba(0, 0, 0, 0.1));
        border-radius: var(--ate-menu-border-radius, 12px);
        box-shadow: var(--ate-menu-shadow, 0 8px 32px rgba(0, 0, 0, 0.12));
        color: var(--ate-text, #2d3748);
        font-size: 14px;
        outline: none;
      }

      .ate-table-handle-menu-title {
        padding: 4px 8px 5px;
        color: var(--ate-text-muted, #94a3b8);
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.04em;
        text-transform: uppercase;
      }

      .ate-table-handle-menu-item {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 2px 8px;
        width: 100%;
        padding: 6px 8px;
        border: none;
        border-radius: var(--ate-sub-border-radius, 8px);
        background: transparent;
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
        transition:
          background-color 120ms ease-out,
          color 120ms ease-out;
      }

      .ate-table-handle-menu-icon {
        font-size: 16px;
        color: var(--ate-text-secondary, #64748b);
        flex-shrink: 0;
        transition: color 120ms ease-out;
      }

      .ate-table-handle-menu-glyph {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 16px;
        height: 16px;
        font-size: 13px;
        line-height: 1;
        color: var(--ate-text-secondary, #64748b);
        flex-shrink: 0;
      }

      .ate-table-handle-menu-item:hover:not(.is-disabled),
      .ate-table-handle-menu-item:focus-visible {
        background: var(--ate-surface-tertiary, #f1f5f9);
      }

      .ate-table-handle-menu-item:hover:not(.is-disabled) .ate-table-handle-menu-icon,
      .ate-table-handle-menu-item:hover:not(.is-disabled) .ate-table-handle-menu-glyph {
        color: var(--ate-text, #2d3748);
      }

      .ate-table-handle-menu-item:focus-visible {
        outline: 2px solid var(--ate-primary, #2563eb);
        outline-offset: -2px;
      }

      .ate-table-handle-menu-item.is-active {
        color: var(--ate-primary, #2563eb);
        font-weight: 600;
      }

      .ate-table-handle-menu-item.is-active .ate-table-handle-menu-icon,
      .ate-table-handle-menu-item.is-active .ate-table-handle-menu-glyph {
        color: var(--ate-primary, #2563eb);
      }

      .ate-table-handle-menu-item.is-danger {
        color: var(--ate-error-color, #c53030);
      }

      .ate-table-handle-menu-item.is-danger .ate-table-handle-menu-icon,
      .ate-table-handle-menu-item.is-danger:hover:not(.is-disabled) .ate-table-handle-menu-icon {
        color: var(--ate-error-color, #c53030);
      }

      .ate-table-handle-menu-item.is-danger:hover:not(.is-disabled) {
        background: var(--ate-table-preview-remove-background);
      }

      .ate-table-handle-menu-item.is-disabled {
        cursor: not-allowed;
      }

      .ate-table-handle-menu-item.is-disabled .ate-table-handle-menu-label,
      .ate-table-handle-menu-item.is-disabled .ate-table-handle-menu-icon,
      .ate-table-handle-menu-item.is-disabled .ate-table-handle-menu-glyph {
        opacity: 0.45;
      }

      .ate-table-handle-menu-label {
        flex: 1;
      }

      .ate-table-handle-menu-reason {
        flex-basis: 100%;
        padding-left: 24px;
        color: var(--ate-text-secondary, #64748b);
        font-size: 11.5px;
        font-weight: normal;
        white-space: normal;
      }

      .ate-table-handle-menu-switch {
        position: relative;
        width: 28px;
        height: 16px;
        border-radius: 999px;
        background: var(--ate-border, #e2e8f0);
        transition: background-color 150ms ease;
        flex-shrink: 0;
      }

      .ate-table-handle-menu-switch::after {
        content: "";
        position: absolute;
        top: 2px;
        left: 2px;
        width: 12px;
        height: 12px;
        border-radius: 50%;
        background: var(--ate-surface, #ffffff);
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.15);
        transition: transform 150ms cubic-bezier(0.23, 1, 0.32, 1);
      }

      .ate-table-handle-menu-switch.is-on {
        background: var(--ate-primary, #2563eb);
      }

      .ate-table-handle-menu-switch.is-on::after {
        transform: translateX(12px);
      }

      .ate-table-handle-menu-separator {
        height: 1px;
        margin: 4px 6px;
        background: var(--ate-menu-border, rgba(0, 0, 0, 0.08));
      }

      .ate-table-handle-menu-section {
        margin-top: 4px;
        padding-top: 4px;
        border-top: 1px solid var(--ate-menu-border, rgba(0, 0, 0, 0.08));
      }
    `,
  ],
})
export class AteTableHandlesComponent implements AfterViewInit, OnDestroy {
  private readonly i18n = inject(AteEditorI18n);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly id = `ate-table-handles-${nextId++}`;

  readonly t = this.i18n.table;
  readonly gapReasonIds = {
    row: `${this.id}-insert-row-reason`,
    column: `${this.id}-insert-column-reason`,
  };

  editor = input.required<Editor>();
  enableSort = input(false);
  enableFilter = input(false);
  tableMenu = input<AteTableBubbleMenuConfig>(ATE_DEFAULT_TABLE_MENU_CONFIG);
  cellMenu = input<AteCellBubbleMenuConfig>(ATE_DEFAULT_CELL_MENU_CONFIG);

  /** The cell whose row and column show their handles */
  readonly hovered = signal<AteTableCell | null>(null);
  readonly layout = signal<AteHandlesLayout | null>(null);
  readonly menu = signal<AteTableHandleTarget | null>(null);
  readonly preview = signal<AteTablePreview | null>(null);
  readonly drag = signal<AteTableDrag | null>(null);
  private readonly version = signal(0);

  readonly rowGapPreview: AteTablePreview = { kind: "insert", band: "row", edge: "end" };
  readonly columnGapPreview: AteTablePreview = { kind: "insert", band: "column", edge: "end" };

  readonly rowLabel = computed(() => {
    const cell = this.hovered();
    return cell ? this.t().rowHandle.replace("{n}", String(cell.row + 1)) : "";
  });

  readonly columnLabel = computed(() => {
    this.version();
    const cell = this.hovered();
    const label = this.t().columnHandle;
    return cell ? label.replace("{name}", () => untracked(() => this.columnName(cell))) : "";
  });

  readonly menuTitle = computed(() => {
    switch (this.menu()?.kind) {
      case "row":
        return this.rowLabel();
      case "column":
        return this.columnLabel();
      case "table":
        return this.t().tableHandle;
      default:
        return "";
    }
  });

  readonly items = computed<AteHandleMenuItem[]>(() => {
    const target = this.menu();
    this.version();
    const settings: AteMenuSettings = {
      t: this.t(),
      sort: this.enableSort(),
      filter: this.enableFilter(),
      tableMenu: this.tableMenu(),
      cellMenu: this.cellMenu(),
    };
    return target ? untracked(() => this.menuItems(target, settings)) : [];
  });

  readonly tableActions = computed(() => {
    const { toggleHeaderRow, toggleHeaderColumn, tableBorders, deleteTable } = this.tableMenu();
    return (
      toggleHeaderRow !== false ||
      toggleHeaderColumn !== false ||
      tableBorders !== false ||
      deleteTable !== false
    );
  });

  readonly showCellBackgroundSection = computed(() => {
    const kind = this.menu()?.kind;
    return (kind === "row" || kind === "column") && this.tableMenu().cellBackground !== false;
  });

  readonly showTableBordersSection = computed(
    () => this.menu()?.kind === "table" && this.tableMenu().tableBorders !== false
  );

  readonly targetBgColor = computed<string | null>(() => {
    this.version();
    const target = this.menu();
    const editor = this.editor();
    if (!target || (target.kind !== "row" && target.kind !== "column") || editor.isDestroyed) {
      return null;
    }
    return untracked(() => getTableTargetBackgroundColor(editor.state, target));
  });

  readonly tableBorderStyle = computed<AteTableBorderStyle | null>(() => {
    this.version();
    const target = this.menu();
    const editor = this.editor();
    if (!target || editor.isDestroyed) {
      return null;
    }
    const table = untracked(() => tableAt(editor.state.doc, target.tablePos));
    const raw = table?.attrs["borderStyle"];
    return isTableBorderStyle(raw) && raw !== "all" ? raw : null;
  });

  readonly tableBorderColor = computed<string | null>(() => {
    this.version();
    const target = this.menu();
    const editor = this.editor();
    if (!target || editor.isDestroyed) {
      return null;
    }
    const table = untracked(() => tableAt(editor.state.doc, target.tablePos));
    const raw = table?.attrs["borderColor"];
    return typeof raw === "string" && raw.trim() ? raw.trim() : null;
  });

  readonly rowGap = computed(() => this.gapState("row"));
  readonly columnGap = computed(() => this.gapState("column"));

  readonly previewBox = computed<AteBox | null>(() => {
    const preview = this.preview();
    const layout = this.layout();
    return preview && layout ? previewRect(preview, layout) : null;
  });

  private readonly menuRef = viewChild.required<ElementRef<HTMLDivElement>>("menuRef");
  private tippyInstance: TippyInstance | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private observedTable: AteTableElements | null = null;
  private pointerInside = false;
  private lastCellElement: Element | null = null;
  private hideTimeout: ReturnType<typeof setTimeout> | null = null;
  private focusTimeout: ReturnType<typeof setTimeout> | null = null;
  private measureFrame: number | null = null;
  private dragStart: AteDragStart | null = null;
  private suppressClick = false;

  constructor() {
    effect(onCleanup => {
      const editor = this.editor();
      const onTransaction = ({ transaction }: { transaction: Transaction }) =>
        this.onTransaction(transaction);
      const onUpdate = () => this.onViewportChange();
      const resizeObserver =
        typeof ResizeObserver === "undefined" ? null : new ResizeObserver(this.onViewportChange);
      resizeObserver?.observe(editor.view.dom);
      this.resizeObserver = resizeObserver;
      editor.on("transaction", onTransaction);
      editor.on("update", onUpdate);
      document.addEventListener("pointermove", this.onPointerMove, { passive: true });
      document.addEventListener("pointerout", this.onPointerOut, { passive: true });
      document.addEventListener("pointerdown", this.onPointerDown, true);
      document.addEventListener("keydown", this.onKeyDown);
      window.addEventListener("scroll", this.onViewportChange, { capture: true, passive: true });
      window.addEventListener("resize", this.onViewportChange, { passive: true });
      onCleanup(() => {
        editor.off("transaction", onTransaction);
        editor.off("update", onUpdate);
        document.removeEventListener("pointermove", this.onPointerMove);
        document.removeEventListener("pointerout", this.onPointerOut);
        document.removeEventListener("pointerdown", this.onPointerDown, true);
        document.removeEventListener("keydown", this.onKeyDown);
        window.removeEventListener("scroll", this.onViewportChange, { capture: true });
        window.removeEventListener("resize", this.onViewportChange);
        resizeObserver?.disconnect();
        this.resizeObserver = null;
        this.observedTable = null;
        untracked(() => this.reset());
      });
    }, ATE_EFFECT_OPTIONS);
  }

  ngAfterViewInit() {
    this.tippyInstance = tippy(document.body, {
      content: this.menuRef().nativeElement,
      trigger: "manual",
      placement: "bottom-start",
      theme: "ate-bubble-menu",
      appendTo: () => (this.editor().options.element as HTMLElement) || document.body,
      interactive: true,
      hideOnClick: false,
      arrow: false,
      offset: [0, 6],
      getReferenceClientRect: () => this.menuAnchor(),
      popperOptions: {
        modifiers: [
          { name: "flip", options: { fallbackPlacements: ["top-start", "bottom-end", "top-end"] } },
        ],
      },
    });
  }

  ngOnDestroy() {
    this.clearTimers();
    this.tippyInstance?.destroy();
    this.tippyInstance = null;
  }

  reasonId(item: AteHandleMenuItem): string {
    return `${this.id}-${item.id}-reason`;
  }

  toggleMenu(kind: AteTableHandleKind) {
    const cell = this.hovered();
    if (!cell || this.suppressClick) {
      return;
    }
    if (this.menu()?.kind === kind) {
      this.closeMenu("editor");
      return;
    }
    const index = kind === "row" ? cell.row : kind === "column" ? cell.col : 0;
    this.openMenu({ kind, tablePos: cell.tablePos, index });
  }

  activate(item: AteHandleMenuItem) {
    if (!item.disabled) {
      item.run();
    }
  }

  showPreview(preview: AteTablePreview | null) {
    this.preview.set(preview);
  }

  hidePreview() {
    this.preview.set(null);
  }

  /** A focus from the keyboard previews like a hover; one set by the menu after a click does not */
  onPreviewFocus(event: FocusEvent, preview: AteTablePreview | null) {
    if (event.target instanceof Element && event.target.matches(":focus-visible")) {
      this.preview.set(preview);
    }
  }

  insertInGap(kind: "row" | "column") {
    const cell = this.hovered();
    if (cell) {
      const index = kind === "row" ? cell.row : cell.col;
      this.act({ kind, tablePos: cell.tablePos, index }, "insertAfter");
    }
  }

  onHandleFocus() {
    this.cancelHide();
  }

  onHandleKeyDown(event: KeyboardEvent, kind: AteTableHandleKind) {
    const cell = this.hovered();
    if (event.key === "Escape") {
      event.preventDefault();
      this.editor().commands.focus();
    } else if (
      kind === "row" &&
      cell &&
      (event.key === "Delete" || event.key === "Backspace") &&
      this.tableMenu().deleteRow !== false
    ) {
      event.preventDefault();
      this.act({ kind, tablePos: cell.tablePos, index: cell.row }, "delete");
    }
  }

  onHandlePointerDown(event: PointerEvent, kind: "row" | "column") {
    const cell = this.hovered();
    if (event.button !== 0 || !cell || this.dragStart) {
      return;
    }
    const index = kind === "row" ? cell.row : cell.col;
    const target = { kind, tablePos: cell.tablePos, index };
    if (!tableHandleMoveState(this.editor().state, target).enabled) {
      return;
    }
    this.dragStart = {
      target,
      x: event.clientX,
      y: event.clientY,
      moved: false,
      cancelled: false,
      source: null,
      gaps: [],
    };
    document.addEventListener("pointermove", this.onDragMove);
    document.addEventListener("pointerup", this.onDragEnd);
    document.addEventListener("pointercancel", this.onDragEnd);
    document.addEventListener("keydown", this.onDragKeyDown, true);
  }

  onMenuKeyDown(event: KeyboardEvent) {
    const target = this.menu();
    if (!target) {
      return;
    }
    const items = Array.from(
      this.menuRef().nativeElement.querySelectorAll<HTMLElement>(".ate-table-handle-menu-item")
    );
    const index = items.indexOf(document.activeElement as HTMLElement);
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp": {
        event.preventDefault();
        const step = event.key === "ArrowDown" ? 1 : -1;
        const from = index < 0 ? (step > 0 ? -1 : 0) : index;
        items[(from + step + items.length) % items.length]?.focus();
        break;
      }
      case "Home":
      case "End":
        event.preventDefault();
        (event.key === "Home" ? items[0] : items.at(-1))?.focus();
        break;
      case "Escape":
      case "Tab":
        event.preventDefault();
        event.stopPropagation();
        this.closeMenu("handle");
        break;
      case "Delete":
      case "Backspace":
        if (target.kind === "row" && this.tableMenu().deleteRow !== false) {
          event.preventDefault();
          this.act(target, "delete");
        }
        break;
    }
  }

  onFocusOut(event: FocusEvent) {
    const next = event.relatedTarget;
    if (!(next instanceof Node && this.owns(next)) && !this.pointerInside) {
      this.scheduleHide();
    }
  }

  private owns(node: Node): boolean {
    return this.host.nativeElement.contains(node) || this.menuRef().nativeElement.contains(node);
  }

  /** The handles stay while one of them or the menu has the focus */
  private focusInside(): boolean {
    const active = document.activeElement;
    return active instanceof Node && this.owns(active);
  }

  private onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === "mouse") {
      this.trackPointer(event);
    }
  };

  /** Touch fires pointerout after every tap: only a mouse leaving the page hides the handles */
  private onPointerOut = (event: PointerEvent) => {
    if (event.pointerType === "mouse" && !event.relatedTarget) {
      this.pointerInside = false;
      this.scheduleHide();
    }
  };

  private onPointerDown = (event: PointerEvent) => {
    const target = event.target;
    if (!(target instanceof Node && this.owns(target))) {
      this.closeMenu(null);
    }
    this.trackPointer(event);
  };

  private onDragMove = (event: PointerEvent) => {
    const start = this.dragStart;
    if (!start || start.cancelled) {
      return;
    }
    if (!start.moved) {
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < DRAG_THRESHOLD) {
        return;
      }
      if (!this.beginDrag(start)) {
        this.endDrag();
        return;
      }
      start.moved = true;
    }
    this.updateDrag(start, event);
  };

  private onDragEnd = (event: PointerEvent) => {
    const start = this.dragStart;
    const drag = this.drag();
    this.endDrag();
    if (!start?.moved) {
      return;
    }
    this.suppressClick = true;
    setTimeout(() => (this.suppressClick = false));
    const editor = this.editor();
    if (event.type === "pointerup" && drag && drag.boundary !== null && !editor.isDestroyed) {
      runTableHandleMove(editor.view, start.target, drag.boundary);
      editor.view.focus();
    }
  };

  private onDragKeyDown = (event: KeyboardEvent) => {
    const start = this.dragStart;
    if (event.key === "Escape" && start?.moved && !start.cancelled) {
      event.preventDefault();
      event.stopPropagation();
      start.cancelled = true;
      this.drag.set(null);
    }
  };

  private beginDrag(start: AteDragStart): boolean {
    const editor = this.editor();
    const layout = this.layout();
    const { target } = start;
    const table = tableAt(editor.state.doc, target.tablePos);
    if (editor.isDestroyed || !layout || !table) {
      return false;
    }
    const { view } = editor;
    const byRow = target.kind === "row";
    const map = TableMap.get(table);
    const size = byRow ? map.height : map.width;
    const rects = Array.from({ length: size }, (_, index) =>
      byRow
        ? (rowElement(view, table, target.tablePos, index)?.getBoundingClientRect() ?? null)
        : columnRect(view, table, target.tablePos, index)
    );
    const edge = (boundary: number): number | null => {
      const rect = rects[Math.min(boundary, size - 1)];
      if (!rect) {
        return null;
      }
      if (boundary < size) {
        return byRow ? rect.top : rect.left;
      }
      return byRow ? rect.bottom : rect.right;
    };
    const gaps = tableMoveBoundaries(editor.state, target).flatMap(boundary => {
      const at = edge(boundary);
      return at === null ? [] : [{ boundary, at }];
    });
    const rect = rects[target.index];
    if (!rect || gaps.length === 0) {
      return false;
    }
    const origin = this.host.nativeElement.getBoundingClientRect();
    start.gaps = gaps;
    start.source = byRow
      ? {
          left: layout.table.left,
          top: rect.top - origin.top,
          width: layout.table.width,
          height: rect.height,
        }
      : {
          left: rect.left - origin.left,
          top: layout.table.top,
          width: rect.width,
          height: layout.table.height,
        };
    this.closeMenu(null);
    this.preview.set(null);
    return true;
  }

  private updateDrag(start: AteDragStart, event: PointerEvent) {
    const { source, gaps, target } = start;
    const layout = this.layout();
    if (!source || !layout || gaps.length === 0) {
      return;
    }
    const byRow = target.kind === "row";
    const pointer = byRow ? event.clientY : event.clientX;
    const delta = pointer - (byRow ? start.y : start.x);
    const nearest = gaps.reduce((best, gap) =>
      Math.abs(gap.at - pointer) < Math.abs(best.at - pointer) ? gap : best
    );
    const stays = nearest.boundary === target.index || nearest.boundary === target.index + 1;
    const origin = this.host.nativeElement.getBoundingClientRect();
    const { table } = layout;
    const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
    const ghost = byRow
      ? {
          ...source,
          top: clamp(source.top + delta, table.top, table.top + table.height - source.height),
        }
      : {
          ...source,
          left: clamp(source.left + delta, table.left, table.left + table.width - source.width),
        };
    let bar: AteBox | null = null;
    if (!stays) {
      bar = byRow
        ? { left: table.left, top: nearest.at - origin.top - 1, width: table.width, height: 2 }
        : { left: nearest.at - origin.left - 1, top: table.top, width: 2, height: table.height };
    }
    this.drag.set({ boundary: stays ? null : nearest.boundary, source, ghost, bar });
  }

  private endDrag() {
    this.dragStart = null;
    this.drag.set(null);
    document.removeEventListener("pointermove", this.onDragMove);
    document.removeEventListener("pointerup", this.onDragEnd);
    document.removeEventListener("pointercancel", this.onDragEnd);
    document.removeEventListener("keydown", this.onDragKeyDown, true);
  }

  private trackPointer(event: PointerEvent) {
    const editor = this.editor();
    if (editor.isDestroyed || this.dragStart?.moved) {
      return;
    }
    const target = event.target;
    const cellElement = target instanceof Element ? target.closest("td, th") : null;
    const onTable = !!cellElement && editor.isEditable && editor.view.dom.contains(cellElement);
    const onHandles = target instanceof Node && this.host.nativeElement.contains(target);
    this.pointerInside = onTable || onHandles;
    if (this.menu() || this.filterMenuOpen()) {
      return;
    }
    if (!this.pointerInside) {
      this.lastCellElement = null;
      this.scheduleHide();
      return;
    }
    this.cancelHide();
    if (!cellElement || !onTable || cellElement === this.lastCellElement) {
      return;
    }
    const cell = this.cellAt(editor.view, cellElement, event);
    if (cell) {
      this.setHovered(cell);
    }
  }

  private onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "F10" || !event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const editor = this.editor();
    const target = event.target;
    if (
      editor.isDestroyed ||
      !editor.isEditable ||
      !(target instanceof Node) ||
      !editor.view.dom.contains(target)
    ) {
      return;
    }
    const cell = selectionTableCell(editor.state);
    if (!cell) {
      return;
    }
    event.preventDefault();
    suppressNextContextMenu();
    this.closeMenu(null);
    this.cancelHide();
    this.lastCellElement = null;
    this.setHovered(cell);
    this.focusLater(() => this.handleElement("row"));
  };

  private onViewportChange = () => {
    if (this.hovered()) {
      this.scheduleMeasure();
    }
  };

  private scheduleMeasure() {
    if (this.measureFrame === null) {
      this.measureFrame = requestAnimationFrame(() => {
        this.measureFrame = null;
        this.measure();
      });
    }
  }

  private onTransaction(tr: Transaction) {
    if (tr.docChanged) {
      this.lastCellElement = null;
      const hovered = this.hovered();
      const menu = this.menu();
      const hoveredPos = hovered && this.mapTable(tr, hovered.tablePos);
      const menuPos = menu && this.mapTable(tr, menu.tablePos);
      if (menu && menuPos === null) {
        this.closeMenu(null);
      } else if (menu && menuPos !== null && menuPos !== menu.tablePos) {
        this.menu.set({ ...menu, tablePos: menuPos });
      }
      if (hovered && hoveredPos === null) {
        this.hovered.set(null);
      } else if (hovered && hoveredPos !== null && hoveredPos !== hovered.tablePos) {
        this.hovered.set({ ...hovered, tablePos: hoveredPos });
      }
    }
    this.version.update(value => value + 1);
    if (this.hovered()) {
      this.scheduleMeasure();
    } else {
      this.measure();
    }
  }

  private mapTable(tr: Transaction, tablePos: number): number | null {
    const mapped = tr.mapping.mapResult(tablePos, 1);
    return mapped.deleted || !tableAt(tr.doc, mapped.pos) ? null : mapped.pos;
  }

  private cellAt(view: EditorView, element: Element, event: PointerEvent): AteTableCell | null {
    const cell = tableCellAtDOM(view, element);
    const table = cell && tableAt(view.state.doc, cell.tablePos);
    if (!cell || !table) {
      return null;
    }
    const map = TableMap.get(table);
    const node = table.nodeAt(map.map[cell.row * map.width + cell.col]);
    const rowspan = Number(node?.attrs["rowspan"] ?? 1);
    const colspan = Number(node?.attrs["colspan"] ?? 1);
    if (rowspan === 1 && colspan === 1) {
      this.lastCellElement = element;
    }
    let { row, col } = cell;
    for (let index = cell.row + 1; index < cell.row + rowspan; index++) {
      const rect = rowElement(view, table, cell.tablePos, index)?.getBoundingClientRect();
      if (rect?.height && event.clientY >= rect.top) {
        row = index;
      }
    }
    for (let index = cell.col + 1; index < cell.col + colspan; index++) {
      const rect = columnRect(view, table, cell.tablePos, index);
      if (rect && event.clientX >= rect.left) {
        col = index;
      }
    }
    return { tablePos: cell.tablePos, row, col };
  }

  private setHovered(cell: AteTableCell | null) {
    if (!sameCell(cell, this.hovered())) {
      this.hovered.set(cell);
      this.preview.set(null);
    }
    this.measure();
  }

  private gapState(kind: "row" | "column"): AteTableHandleActionState {
    this.version();
    const cell = this.hovered();
    if (!cell) {
      return NO_ACTION;
    }
    const target = { kind, tablePos: cell.tablePos, index: kind === "row" ? cell.row : cell.col };
    return untracked(() => {
      const { state } = this.editor();
      return tableHasHiddenRows(state, cell.tablePos)
        ? tableHandleActionState(state, target, "insertAfter")
        : AVAILABLE;
    });
  }

  private measure() {
    const cell = this.hovered();
    const editor = this.editor();
    const viewport = editor.options.element as HTMLElement | null;
    const view = cell && !editor.isDestroyed && editor.isEditable ? editor.view : null;
    const layout =
      cell && view
        ? measureHandles(
            view,
            cell,
            this.host.nativeElement.getBoundingClientRect(),
            viewport?.getBoundingClientRect() ?? null
          )
        : null;
    this.layout.set(layout);
    this.observeTable(cell && view ? tableElements(view, cell.tablePos) : null);
    const menu = this.menu();
    if (menu && !(layout && handleShown(menu.kind, layout))) {
      this.closeMenu(this.focusInside() ? "editor" : null);
    }
    if (!layout) {
      this.preview.set(null);
    }
    this.tippyInstance?.popperInstance?.update();
  }

  /** Column resizing and images loading move the handles without a transaction or a scroll */
  private observeTable(elements: AteTableElements | null) {
    if (elements?.table === this.observedTable?.table) {
      return;
    }
    if (this.observedTable) {
      this.resizeObserver?.unobserve(this.observedTable.wrapper);
      this.resizeObserver?.unobserve(this.observedTable.table);
    }
    if (elements) {
      this.resizeObserver?.observe(elements.wrapper);
      this.resizeObserver?.observe(elements.table);
    }
    this.observedTable = elements;
  }

  private scheduleHide() {
    if (this.hideTimeout !== null || !this.hovered()) {
      return;
    }
    this.hideTimeout = setTimeout(() => {
      this.hideTimeout = null;
      if (
        !this.menu() &&
        !this.dragStart &&
        !this.focusInside() &&
        !this.pointerInside &&
        !this.filterMenuOpen()
      ) {
        this.lastCellElement = null;
        this.setHovered(null);
      }
    }, HIDE_DELAY);
  }

  private cancelHide() {
    if (this.hideTimeout !== null) {
      clearTimeout(this.hideTimeout);
      this.hideTimeout = null;
    }
  }

  private filterMenuOpen(): boolean {
    const editor = this.editor();
    return !editor.isDestroyed && !!openTableColumnMenu(editor.state);
  }

  private handleElement(kind: AteTableHandleKind): HTMLElement | null {
    return this.host.nativeElement.querySelector<HTMLElement>(`[data-ate-table-handle="${kind}"]`);
  }

  private focusLater(element: () => HTMLElement | null) {
    if (this.focusTimeout !== null) {
      clearTimeout(this.focusTimeout);
    }
    this.focusTimeout = setTimeout(() => {
      this.focusTimeout = null;
      this.tippyInstance?.popperInstance?.update();
      element()?.focus({ preventScroll: true });
    });
  }

  private openMenu(target: AteTableHandleTarget) {
    const { view } = this.editor();
    this.cancelHide();
    closeTableColumnMenu(view);
    this.menu.set(target);
    this.preview.set(null);
    selectTableHandleTarget(view, target);
    if (this.menu() !== target) {
      return;
    }
    const isRow = target.kind === "row";
    this.tippyInstance?.setProps({
      placement: isRow ? "right-start" : "bottom-start",
      popperOptions: {
        modifiers: [
          {
            name: "flip",
            options: {
              fallbackPlacements: isRow
                ? ["left-start", "bottom-start", "top-start"]
                : ["top-start", "bottom-end", "top-end"],
            },
          },
        ],
      },
    });
    this.tippyInstance?.show();
    this.focusLater(() => {
      const items = Array.from(
        this.menuRef().nativeElement.querySelectorAll<HTMLElement>(".ate-table-handle-menu-item")
      );
      return items.find(item => !item.classList.contains("is-disabled")) ?? items[0] ?? null;
    });
  }

  private closeMenu(focus: "handle" | "editor" | null) {
    const target = this.menu();
    if (!target) {
      return;
    }
    this.menu.set(null);
    this.preview.set(null);
    this.tippyInstance?.hide();
    const editor = this.editor();
    if (focus === "handle") {
      this.handleElement(target.kind)?.focus({ preventScroll: true });
    } else if (focus === "editor" && !editor.isDestroyed) {
      editor.view.focus();
    }
  }

  private menuAnchor(): DOMRect {
    const target = this.menu();
    const handle = target ? this.handleElement(target.kind) : null;
    if (!target || !handle) {
      return new DOMRect(-9999, -9999, 0, 0);
    }
    return handle.getBoundingClientRect();
  }

  private act(target: AteTableHandleTarget, action: AteTableHandleAction) {
    const { view } = this.editor();
    if (!tableHandleActionState(view.state, target, action).enabled) {
      return;
    }
    this.closeMenu(null);
    runTableHandleAction(view, target, action);
    view.focus();
  }

  private toggle(target: AteTableHandleTarget, action: AteTableHandleAction) {
    runTableHandleAction(this.editor().view, target, action);
  }

  setTargetBgColor(color: string | null) {
    const target = this.menu();
    const editor = this.editor();
    if (!target || editor.isDestroyed) {
      return;
    }
    const tr = setTableTargetBackgroundColor(editor.state, target, color);
    if (tr) {
      editor.view.dispatch(tr);
    }
  }

  setBorderStyle(borderStyle: AteTableBorderStyle) {
    const target = this.menu();
    const editor = this.editor();
    if (!target || editor.isDestroyed) {
      return;
    }
    const tr = setTableStyleAt(editor.state, target.tablePos, { borderStyle });
    if (tr) {
      editor.view.dispatch(tr);
    }
  }

  setBorderColor(borderColor: string | null) {
    const target = this.menu();
    const editor = this.editor();
    if (!target || editor.isDestroyed) {
      return;
    }
    const tr = setTableStyleAt(editor.state, target.tablePos, { borderColor });
    if (tr) {
      editor.view.dispatch(tr);
    }
  }

  private sort(target: AteTableHandleTarget, dir: AteTableSortDirection) {
    this.closeMenu(null);
    this.editor().chain().focus().sortTableColumn(target.index, dir, target.tablePos).run();
  }

  private openFilter(target: AteTableHandleTarget) {
    this.lastCellElement = null;
    this.setHovered({ tablePos: target.tablePos, row: 0, col: target.index });
    this.closeMenu("handle");
    toggleTableColumnMenu(this.editor().view, { tablePos: target.tablePos, col: target.index });
  }

  private columnName(cell: AteTableCell): string {
    const table = tableAt(this.editor().state.doc, cell.tablePos);
    const text =
      table && hasHeaderRow(table) ? cellText(table, TableMap.get(table), 0, cell.col) : "";
    return text || String(cell.col + 1);
  }

  private actionItem(
    state: EditorState,
    target: AteTableHandleTarget,
    id: string,
    label: string,
    action: AteTableHandleAction,
    options: AteActionOptions
  ): AteHandleMenuItem {
    const { enabled, blockedByFilter } = tableHandleActionState(state, target, action);
    return {
      id,
      label,
      icon: options.icon,
      danger: !!options.danger,
      separated: false,
      active: false,
      checked: options.checked ?? null,
      disabled: !enabled,
      reason: blockedByFilter ? options.filtered : null,
      preview: options.preview ?? null,
      run: () => (options.keepOpen ? this.toggle(target, action) : this.act(target, action)),
    };
  }

  private menuItems(target: AteTableHandleTarget, settings: AteMenuSettings): AteHandleMenuItem[] {
    const { state } = this.editor();
    const table = tableAt(state.doc, target.tablePos);
    if (!table) {
      return [];
    }
    const { t, tableMenu } = settings;
    const item = (
      key: AteTableBubbleMenuKey,
      id: string,
      label: string,
      action: AteTableHandleAction,
      options: AteActionOptions
    ) =>
      tableMenu[key] === false ? [] : [this.actionItem(state, target, id, label, action, options)];
    let groups: AteHandleMenuItem[][];
    if (target.kind === "row") {
      groups = [
        [
          ...item("addRowBefore", "insertAbove", t.insertAbove, "insertBefore", {
            icon: "addRowBefore",
            filtered: t.filteredHeader,
            preview: { kind: "insert", band: "row", edge: "start" },
          }),
          ...item("addRowAfter", "insertBelow", t.insertBelow, "insertAfter", {
            icon: "addRowAfter",
            filtered: t.filteredHeader,
            preview: { kind: "insert", band: "row", edge: "end" },
          }),
        ],
        this.cellsItems(state, target, settings),
        this.moveItems(state, target, t),
        item("deleteRow", "deleteRow", t.deleteRow, "delete", {
          icon: "deleteRow",
          filtered: t.filteredHeader,
          preview: { kind: "remove", band: "row", edge: "start" },
          danger: true,
        }),
      ];
    } else if (target.kind === "table") {
      const map = TableMap.get(table);
      groups = [
        [
          ...item("toggleHeaderRow", "headerRow", t.headerRow, "toggleHeaderRow", {
            icon: "toggleHeaderRow",
            filtered: t.filteredHeader,
            checked: rowIsHeader(map, table, 0),
            keepOpen: true,
          }),
          ...item("toggleHeaderColumn", "headerColumn", t.headerColumn, "toggleHeaderColumn", {
            icon: "toggleHeaderColumn",
            filtered: t.filteredHeader,
            checked: columnIsHeader(map, table, 0),
            keepOpen: true,
          }),
        ],
        item("deleteTable", "deleteTable", t.deleteTable, "delete", {
          icon: "deleteTable",
          filtered: t.filteredDeleteTable,
          preview: { kind: "remove", band: "table", edge: "start" },
          danger: true,
        }),
      ];
    } else {
      groups = [
        this.sortFilterItems(state, table, target, settings),
        [
          ...item("addColumnBefore", "insertLeft", t.insertLeft, "insertBefore", {
            icon: "addColumnBefore",
            filtered: t.filteredInsertColumn,
            preview: { kind: "insert", band: "column", edge: "start" },
          }),
          ...item("addColumnAfter", "insertRight", t.insertRight, "insertAfter", {
            icon: "addColumnAfter",
            filtered: t.filteredInsertColumn,
            preview: { kind: "insert", band: "column", edge: "end" },
          }),
        ],
        this.cellsItems(state, target, settings),
        this.moveItems(state, target, t),
        item("deleteColumn", "deleteColumn", t.deleteColumn, "delete", {
          icon: "deleteColumn",
          filtered: t.filteredDeleteColumn,
          preview: { kind: "remove", band: "column", edge: "start" },
          danger: true,
        }),
      ];
    }
    return groups
      .filter(group => group.length > 0)
      .flatMap((group, index) =>
        group.map((entry, position) => ({ ...entry, separated: index > 0 && position === 0 }))
      );
  }

  private moveItems(
    state: EditorState,
    target: AteTableHandleTarget,
    t: AteTableLabels
  ): AteHandleMenuItem[] {
    if (!tableHandleMoveState(state, target).blockedByFilter) {
      return [];
    }
    return [
      {
        id: "move",
        label: target.kind === "row" ? t.moveRow : t.moveColumn,
        icon: "blockDrag",
        danger: false,
        separated: false,
        active: false,
        checked: null,
        disabled: true,
        reason: t.filteredMove,
        preview: null,
        run: () => undefined,
      },
    ];
  }

  /** Merge cells and Split cell, when they apply to what the handle selects */
  private cellsItems(
    state: EditorState,
    target: AteTableHandleTarget,
    { t, cellMenu }: AteMenuSettings
  ): AteHandleMenuItem[] {
    const actions: [AteTableCellsAction, string][] = [
      ["mergeCells", t.mergeCells],
      ["splitCell", t.splitCell],
    ];
    return actions.flatMap(([action, label]) => {
      if (cellMenu[action] === false) {
        return [];
      }
      const entry = this.actionItem(state, target, action, label, action, {
        icon: action,
        filtered: t.filteredCells,
      });
      return entry.disabled && !entry.reason ? [] : [entry];
    });
  }

  private sortFilterItems(
    state: EditorState,
    table: PMNode,
    target: AteTableHandleTarget,
    { t, sort, filter }: AteMenuSettings
  ): AteHandleMenuItem[] {
    if (!hasHeaderRow(table)) {
      return [];
    }
    const sortable = canSortTable(table);
    const merged = spansRows(table);
    const base = { danger: false, separated: false, checked: null, preview: null };
    const items: AteHandleMenuItem[] = [];
    if (sort) {
      const current = columnSortDirection(state, target.tablePos, target.index);
      const options: [string, string, AteTableSortDirection, "asc" | "desc"][] = [
        ["sortAscending", t.sortAscending, "asc", "asc"],
        ["sortDescending", t.sortDescending, "desc", "desc"],
      ];
      for (const [id, label, dir, glyph] of options) {
        items.push({
          ...base,
          id,
          label,
          glyph,
          active: current === dir,
          disabled: !sortable,
          reason: !sortable && merged ? t.sortMergedCells : null,
          run: () => this.sort(target, dir),
        });
      }
    }
    if (filter) {
      const info = columnFilterInfo(state, { tablePos: target.tablePos, col: target.index });
      items.push({
        ...base,
        id: "filter",
        label: t.filterColumn,
        glyph: "filter",
        active: !!info?.filter,
        disabled: !sortable,
        reason: !sortable && merged ? t.filterMergedCells : null,
        run: () => this.openFilter(target),
      });
    }
    return items;
  }

  private clearTimers() {
    this.cancelHide();
    if (this.focusTimeout !== null) {
      clearTimeout(this.focusTimeout);
      this.focusTimeout = null;
    }
    if (this.measureFrame !== null) {
      cancelAnimationFrame(this.measureFrame);
      this.measureFrame = null;
    }
  }

  private reset() {
    this.clearTimers();
    this.endDrag();
    this.pointerInside = false;
    this.lastCellElement = null;
    this.menu.set(null);
    this.preview.set(null);
    this.hovered.set(null);
    this.layout.set(null);
    this.tippyInstance?.hide();
  }
}
