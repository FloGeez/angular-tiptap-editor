import { Component, input, ChangeDetectionStrategy, computed, signal } from "@angular/core";
import { CommonModule } from "@angular/common";
import { type Editor } from "@tiptap/core";
import type { Instance as TippyInstance } from "tippy.js";
import { AteButtonComponent } from "../../ui/ate-button.component";
import { AteSeparatorComponent } from "../../ui/ate-separator.component";
import { AteBaseBubbleMenu } from "../base/ate-base-bubble-menu";
import {
  type AteTableBorderStyle,
  isTableBorderStyle,
} from "../../../extensions/ate-table.extension";
import { getSelectedCellsBackgroundColor } from "../../../extensions/ate-table-handles.extension";
import {
  AteCellBgPaletteComponent,
  AteTableBorderControlsComponent,
} from "./ate-table-style-controls.component";

import {
  AteTableBubbleMenuConfig,
  ATE_TABLE_BUBBLE_MENU_KEYS,
} from "../../../models/ate-bubble-menu.model";
import { ATE_DEFAULT_TABLE_MENU_CONFIG } from "../../../config/ate-editor.config";

@Component({
  selector: "ate-table-bubble-menu",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    AteButtonComponent,
    AteSeparatorComponent,
    AteCellBgPaletteComponent,
    AteTableBorderControlsComponent,
  ],
  template: `
    <div #menuRef class="bubble-menu ate-table-bubble-menu" (mousedown)="$event.preventDefault()">
      <!-- Row actions -->
      @if (tableBubbleMenuConfig().addRowBefore !== false) {
        <ate-button
          icon="addRowBefore"
          [title]="t().addRowBefore"
          [disabled]="!state().can.addRowBefore"
          (buttonClick)="onCommand('addRowBefore', $event)"></ate-button>
      }
      @if (tableBubbleMenuConfig().addRowAfter !== false) {
        <ate-button
          icon="addRowAfter"
          [title]="t().addRowAfter"
          [disabled]="!state().can.addRowAfter"
          (buttonClick)="onCommand('addRowAfter', $event)"></ate-button>
      }
      @if (tableBubbleMenuConfig().deleteRow !== false) {
        <ate-button
          icon="deleteRow"
          [title]="t().deleteRow"
          variant="danger"
          [disabled]="!state().can.deleteRow"
          (buttonClick)="onCommand('deleteRow', $event)"></ate-button>
      }
      @if (tableBubbleMenuConfig().separator !== false) {
        <ate-separator />
      }

      <!-- Column actions -->
      @if (tableBubbleMenuConfig().addColumnBefore !== false) {
        <ate-button
          icon="addColumnBefore"
          [title]="t().addColumnBefore"
          [disabled]="!state().can.addColumnBefore"
          (buttonClick)="onCommand('addColumnBefore', $event)"></ate-button>
      }
      @if (tableBubbleMenuConfig().addColumnAfter !== false) {
        <ate-button
          icon="addColumnAfter"
          [title]="t().addColumnAfter"
          [disabled]="!state().can.addColumnAfter"
          (buttonClick)="onCommand('addColumnAfter', $event)"></ate-button>
      }
      @if (tableBubbleMenuConfig().deleteColumn !== false) {
        <ate-button
          icon="deleteColumn"
          [title]="t().deleteColumn"
          variant="danger"
          [disabled]="!state().can.deleteColumn"
          (buttonClick)="onCommand('deleteColumn', $event)"></ate-button>
      }
      @if (tableBubbleMenuConfig().separator !== false) {
        <ate-separator />
      }

      <!-- Cell actions -->
      @if (tableBubbleMenuConfig().toggleHeaderRow !== false) {
        <ate-button
          icon="toggleHeaderRow"
          [title]="t().toggleHeaderRow"
          [active]="state().nodes.isTableHeaderRow"
          [disabled]="!state().can.toggleHeaderRow"
          (buttonClick)="onCommand('toggleHeaderRow', $event)"></ate-button>
      }
      @if (tableBubbleMenuConfig().toggleHeaderColumn !== false) {
        <ate-button
          icon="toggleHeaderColumn"
          [title]="t().toggleHeaderColumn"
          [active]="state().nodes.isTableHeaderColumn"
          [disabled]="!state().can.toggleHeaderColumn"
          (buttonClick)="onCommand('toggleHeaderColumn', $event)"></ate-button>
      }
      @if (
        tableBubbleMenuConfig().cellBackground !== false ||
        tableBubbleMenuConfig().tableBorders !== false
      ) {
        @if (tableBubbleMenuConfig().separator !== false) {
          <ate-separator />
        }
        @if (tableBubbleMenuConfig().cellBackground !== false) {
          <ate-button
            data-ate-table-bg-trigger
            [title]="t().cellBackground || 'Background'"
            [active]="openPanel() === 'bg'"
            (buttonClick)="togglePanel('bg', $event)">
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
        @if (tableBubbleMenuConfig().tableBorders !== false) {
          <ate-button
            data-ate-table-borders-trigger
            [title]="t().tableBorders || 'Borders'"
            [active]="openPanel() === 'borders'"
            (buttonClick)="togglePanel('borders', $event)">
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
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <path d="M12 3v18" />
              <path d="M3 12h18" />
            </svg>
          </ate-button>
        }
      }
      @if (
        tableBubbleMenuConfig().separator !== false && tableBubbleMenuConfig().deleteTable !== false
      ) {
        <ate-separator />
      }

      <!-- Table actions -->
      @if (tableBubbleMenuConfig().deleteTable !== false) {
        <ate-button
          icon="deleteTable"
          [title]="t().deleteTable"
          variant="danger"
          [disabled]="!state().can.deleteTable"
          (buttonClick)="onCommand('deleteTable', $event)"></ate-button>
      }

      @if (openPanel() === "bg" && tableBubbleMenuConfig().cellBackground !== false) {
        <div class="ate-table-bubble-subrow">
          <ate-cell-bg-palette
            [compact]="true"
            [activeColor]="activeCellBg()"
            (colorSelected)="setCellBg($event)" />
        </div>
      }
      @if (openPanel() === "borders" && tableBubbleMenuConfig().tableBorders !== false) {
        <div class="ate-table-bubble-subrow">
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
      .ate-table-bubble-menu {
        flex-wrap: wrap;
        max-width: 440px;
      }

      .ate-table-bubble-subrow {
        flex-basis: 100%;
        padding-top: 4px;
        margin-top: 4px;
        border-top: 1px solid var(--ate-border, #e2e8f0);
      }
    `,
  ],
})
export class AteTableBubbleMenuComponent extends AteBaseBubbleMenu {
  // Alias for template
  readonly t = this.i18nService.table;

  config = input<AteTableBubbleMenuConfig>(ATE_DEFAULT_TABLE_MENU_CONFIG);
  readonly openPanel = signal<"bg" | "borders" | null>(null);

  tableBubbleMenuConfig = computed(() => {
    const c = this.config();
    const result: Record<string, boolean> = {};
    ATE_TABLE_BUBBLE_MENU_KEYS.forEach(key => {
      result[key] = c[key] ?? true;
    });
    return result as Required<AteTableBubbleMenuConfig>;
  });

  readonly activeCellBg = computed(() => {
    this.state();
    const editor = this.editor();
    return editor.isDestroyed ? null : getSelectedCellsBackgroundColor(editor.state);
  });

  readonly tableBorderStyle = computed<AteTableBorderStyle | null>(() => {
    const table = this.currentTableAttrs();
    const raw = table?.["borderStyle"];
    return isTableBorderStyle(raw) && raw !== "all" ? raw : null;
  });

  readonly tableBorderColor = computed<string | null>(() => {
    const table = this.currentTableAttrs();
    const raw = table?.["borderColor"];
    return typeof raw === "string" && raw.trim() ? raw.trim() : null;
  });

  togglePanel(panel: "bg" | "borders", event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.openPanel.update(current => (current === panel ? null : panel));
    queueMicrotask(() => this.tippyInstance?.popperInstance?.update());
  }

  setCellBg(color: string | null): void {
    this.editor().chain().focus().setCellBackgroundColor(color).run();
    this.updateMenu();
  }

  setBorderStyle(borderStyle: AteTableBorderStyle): void {
    this.editor().chain().focus().setTableBorderStyle(borderStyle).run();
    this.updateMenu();
  }

  setBorderColor(borderColor: string | null): void {
    this.editor().chain().focus().setTableBorderColor(borderColor).run();
    this.updateMenu();
  }

  protected override onTippyHide(_instance: TippyInstance): void {
    this.openPanel.set(null);
  }

  private currentTableAttrs(): Record<string, unknown> | null {
    this.state();
    const editor = this.editor();
    if (editor.isDestroyed) {
      return null;
    }
    const { $from } = editor.state.selection;
    for (let depth = $from.depth; depth >= 0; depth--) {
      const node = $from.node(depth);
      if (node.type.name === "table") {
        return node.attrs;
      }
    }
    return null;
  }

  override shouldShow(): boolean {
    const { selection, nodes, isEditable, isFocused } = this.state();

    if (
      this.editorCommands.linkEditMode() ||
      this.editorCommands.colorEditMode() ||
      this.editorCommands.fontEditMode() ||
      this.editorCommands.pastePromptOpen()
    ) {
      return false;
    }

    // Only show table bubble menu if:
    // 1. We are inside a table (nodes.isTable)
    // 2. Editor is editable and focused
    // 3. Selection is EMPTY (cursor) OR the Table node itself is selected
    // 4. It's NOT a CellSelection (cell bubble menu takes priority)
    return (
      nodes.isTable &&
      isEditable &&
      isFocused &&
      (selection.empty || nodes.isTableNodeSelected) &&
      selection.type !== "cell"
    );
  }

  override getSelectionRect(): DOMRect {
    const ed = this.editor();
    if (!ed) {
      return new DOMRect(0, 0, 0, 0);
    }

    const { from } = ed.state.selection;

    try {
      // 1. Direct ProseMirror approach: get DOM node at position
      const dom = ed.view.domAtPos(from).node;

      // Find closest table element
      const tableElement =
        dom instanceof HTMLElement
          ? dom.closest("table")
          : (dom.parentElement as HTMLElement)?.closest("table");

      if (tableElement) {
        return tableElement.getBoundingClientRect();
      }
    } catch (_e) {
      // Fallback
    }

    // 2. Fallback via coordinates
    const coords = ed.view.coordsAtPos(from);
    if (coords) {
      // Search for table element at these coordinates
      const element = document.elementFromPoint(coords.left, coords.top);
      const table = (element as Element)?.closest("table");
      if (table) {
        return table.getBoundingClientRect();
      }
    }

    // 3. Ultimate fallback if selection is ambiguous
    const activeTable = ed.view.dom.querySelector(
      "table.selected, table:has(.selected), table:has(.selected-cell), table:has(.selected-node)"
    );
    if (activeTable) {
      return activeTable.getBoundingClientRect();
    }

    return new DOMRect(-9999, -9999, 0, 0);
  }

  protected override executeCommand(editor: Editor, command: string, ...args: unknown[]): void {
    this.editorCommands.execute(editor, command, ...args);
  }
}
