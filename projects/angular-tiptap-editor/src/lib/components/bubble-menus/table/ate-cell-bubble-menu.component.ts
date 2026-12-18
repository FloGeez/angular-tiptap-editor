import { Component, input, ChangeDetectionStrategy, computed, signal } from "@angular/core";
import { CommonModule } from "@angular/common";
import { type Editor } from "@tiptap/core";
import type { Instance as TippyInstance } from "tippy.js";
import { AteButtonComponent } from "../../ui/ate-button.component";
import { AteSeparatorComponent } from "../../ui/ate-separator.component";
import { AteBaseBubbleMenu } from "../base/ate-base-bubble-menu";
import { getSelectedCellsBackgroundColor } from "../../../extensions/ate-table-handles.extension";
import { AteCellBgPaletteComponent } from "./ate-table-style-controls.component";

import { AteCellBubbleMenuConfig } from "../../../models/ate-bubble-menu.model";
import { ATE_DEFAULT_CELL_MENU_CONFIG } from "../../../config/ate-editor.config";

@Component({
  selector: "ate-cell-bubble-menu",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, AteButtonComponent, AteSeparatorComponent, AteCellBgPaletteComponent],
  template: `
    <div #menuRef class="bubble-menu ate-cell-bubble-menu" (mousedown)="$event.preventDefault()">
      <!-- Cell specific actions -->
      @if (cellBubbleMenuConfig().mergeCells !== false && !state().selection.isSingleCell) {
        <ate-button
          icon="mergeCells"
          [title]="i18n().table().mergeCells"
          [disabled]="!state().can.mergeCells"
          (buttonClick)="onCommand('mergeCells', $event)"></ate-button>
      }
      @if (cellBubbleMenuConfig().splitCell !== false && state().selection.isSingleCell) {
        <ate-button
          icon="splitCell"
          [title]="i18n().table().splitCell"
          [disabled]="!state().can.splitCell"
          (buttonClick)="onCommand('splitCell', $event)"></ate-button>
      }
      @if (cellBubbleMenuConfig().cellBackground !== false) {
        @if (
          (cellBubbleMenuConfig().mergeCells !== false && !state().selection.isSingleCell) ||
          (cellBubbleMenuConfig().splitCell !== false && state().selection.isSingleCell)
        ) {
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
      @if (cellBubbleMenuConfig().cellBackground !== false && bgOpen()) {
        <div class="ate-cell-bg-subrow">
          <ate-cell-bg-palette
            [compact]="true"
            [activeColor]="activeCellBg()"
            (colorSelected)="setCellBg($event)" />
        </div>
      }
    </div>
  `,
  styles: [
    `
      .ate-cell-bubble-menu {
        flex-wrap: wrap;
        max-width: 260px;
      }

      .ate-cell-bg-subrow {
        flex-basis: 100%;
        padding-top: 4px;
        margin-top: 2px;
        border-top: 1px solid var(--ate-border, #e2e8f0);
      }
    `,
  ],
})
export class AteCellBubbleMenuComponent extends AteBaseBubbleMenu {
  // Inputs
  config = input<AteCellBubbleMenuConfig>(ATE_DEFAULT_CELL_MENU_CONFIG);

  cellBubbleMenuConfig = computed(() => ({
    mergeCells: this.config().mergeCells ?? true,
    splitCell: this.config().splitCell ?? true,
    cellBackground: this.config().cellBackground ?? true,
  }));

  readonly bgOpen = signal(false);
  readonly activeCellBg = computed(() => {
    this.state();
    const editor = this.editor();
    return editor.isDestroyed ? null : getSelectedCellsBackgroundColor(editor.state);
  });

  // Signals
  readonly i18n = () => this.i18nService;

  toggleBg(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.bgOpen.update(open => !open);
    queueMicrotask(() => this.tippyInstance?.popperInstance?.update());
  }

  setCellBg(color: string | null): void {
    this.editor().chain().focus().setCellBackgroundColor(color).run();
    this.updateMenu();
  }

  protected override onTippyHide(_instance: TippyInstance): void {
    this.bgOpen.set(false);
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

    // Only show cell bubble menu for CellSelection
    return selection.type === "cell" && nodes.isTableCell && isEditable && isFocused;
  }

  override getSelectionRect(): DOMRect {
    const ed = this.editor();
    if (!ed) {
      return new DOMRect(0, 0, 0, 0);
    }

    // CellSelection
    const selection = ed.state.selection as unknown as {
      $anchorCell?: { pos: number };
      $headCell?: { pos: number };
    };

    // 1. Multiple cells selected
    if (selection.$anchorCell && selection.$headCell) {
      const cells: HTMLElement[] = [];

      // Try to find all selected cell nodes
      ed.view.dom.querySelectorAll(".selectedCell").forEach(el => {
        if (el instanceof HTMLElement) {
          cells.push(el);
        }
      });

      if (cells.length > 0) {
        let top = Infinity,
          bottom = -Infinity,
          left = Infinity,
          right = -Infinity;

        cells.forEach(cell => {
          const r = cell.getBoundingClientRect();
          top = Math.min(top, r.top);
          bottom = Math.max(bottom, r.bottom);
          left = Math.min(left, r.left);
          right = Math.max(right, r.right);
        });

        return new DOMRect(left, top, right - left, bottom - top);
      }

      // Fallback to anchor/head if no .selectedCell (rare)
      const anchor = ed.view.nodeDOM(selection.$anchorCell.pos) as HTMLElement;
      const head = ed.view.nodeDOM(selection.$headCell.pos) as HTMLElement;

      if (anchor && head) {
        const anchorRect = anchor.getBoundingClientRect();
        const headRect = head.getBoundingClientRect();

        const top = Math.min(anchorRect.top, headRect.top);
        const bottom = Math.max(anchorRect.bottom, headRect.bottom);
        const left = Math.min(anchorRect.left, headRect.left);
        const right = Math.max(anchorRect.right, headRect.right);

        return new DOMRect(left, top, right - left, bottom - top);
      }
    }

    // 2. Ultimate fallback via ProseMirror class
    const singleCell = ed.view.dom.querySelector(".selectedCell");
    if (singleCell) {
      return singleCell.getBoundingClientRect();
    }

    return new DOMRect(-9999, -9999, 0, 0);
  }

  protected override executeCommand(editor: Editor, command: string, ...args: unknown[]): void {
    this.editorCommands.execute(editor, command, ...args);
  }
}
