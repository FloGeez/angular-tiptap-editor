import { Component, ChangeDetectionStrategy, computed, inject } from "@angular/core";
import { AteBlockTypeService } from "../../../services/ate-block-type.service";
import { AteIconComponent } from "../../ui/ate-icon.component";
import { AteBaseSubBubbleMenu } from "../base/ate-base-sub-bubble-menu";
import {
  AteBlockType,
  ateAvailableBlockTypes,
  ateBlockTypeOf,
} from "../../../utils/ate-block-type.utils";
import { ATE_BLOCK_TYPE_ICONS, ateBlockTypeLabel } from "../../block-type/ate-block-type-labels";

/**
 * Dropdown of the "Turn into" menu: the block types, the current one checked. Opened from the
 * bubble menu (anchored to the selected text) or from a click on the drag handle (anchored to it).
 */
@Component({
  selector: "ate-block-type-bubble-menu",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AteIconComponent],
  template: `
    <div
      #menuRef
      class="bubble-menu"
      (mousedown)="onMouseDown($event)"
      (keydown)="onKeydown($event)"
      tabindex="-1">
      <div class="ate-block-type-menu" role="menu" [attr.aria-label]="t().turnInto">
        <div class="ate-block-type-title">{{ t().turnInto }}</div>
        @for (item of items(); track item.type) {
          <button
            type="button"
            class="ate-block-type-item"
            role="menuitemradio"
            [class.is-active]="item.type === current()"
            [attr.aria-checked]="item.type === current()"
            [attr.data-block-type]="item.type"
            (click)="select(item.type)">
            @if (item.icon) {
              <ate-icon class="ate-block-type-icon" [name]="item.icon" />
            } @else {
              <span class="ate-block-type-icon ate-block-type-glyph" aria-hidden="true">T</span>
            }
            <span class="ate-block-type-name">{{ item.label }}</span>
            @if (item.type === current()) {
              <ate-icon class="ate-block-type-check" name="apply" />
            }
          </button>
        }
      </div>
    </div>
  `,
  styles: [
    `
      .bubble-menu:focus {
        outline: none;
      }

      .ate-block-type-menu {
        display: flex;
        flex-direction: column;
        gap: 1px;
        width: 220px;
      }

      .ate-block-type-title {
        padding: 4px 8px 6px;
        font-size: 12px;
        font-weight: 500;
        color: var(--ate-text-secondary);
      }

      .ate-block-type-item {
        display: flex;
        align-items: center;
        gap: 10px;
        width: 100%;
        height: 32px;
        padding: 0 8px;
        border: none;
        border-radius: var(--ate-sub-border-radius, 8px);
        background: transparent;
        color: var(--ate-text);
        font: inherit;
        font-size: 14px;
        text-align: left;
        cursor: pointer;
      }

      .ate-block-type-item:hover,
      .ate-block-type-item:focus-visible {
        background: var(--ate-surface-tertiary);
        outline: none;
      }

      .ate-block-type-item.is-active,
      .ate-block-type-item.is-active .ate-block-type-icon {
        color: var(--ate-primary);
      }

      .ate-block-type-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 20px;
        font-size: 18px;
        color: var(--ate-text-secondary);
      }

      .ate-block-type-glyph {
        font-size: 16px;
        font-weight: 600;
        line-height: 1;
      }

      .ate-block-type-name {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .ate-block-type-check {
        font-size: 16px;
      }
    `,
  ],
})
export class AteBlockTypeBubbleMenuComponent extends AteBaseSubBubbleMenu {
  private readonly blockTypeService = inject(AteBlockTypeService);

  readonly t = this.i18nService.bubbleMenu;

  readonly current = computed(() => {
    this.state();
    return ateBlockTypeOf(this.editor().state);
  });

  readonly items = computed(() => {
    const bubbleMenu = this.i18nService.bubbleMenu();
    const slashCommands = this.i18nService.slashCommands();
    return ateAvailableBlockTypes(this.editor()).map(type => ({
      type,
      label: ateBlockTypeLabel(type, bubbleMenu, slashCommands),
      icon: type === "paragraph" ? null : ATE_BLOCK_TYPE_ICONS[type],
    }));
  });

  protected override onStateChange() {
    this.blockTypeService.isOpen();
    this.blockTypeService.menuTrigger();
  }

  override shouldShow(): boolean {
    return this.state().isEditable && this.blockTypeService.isOpen();
  }

  override getSelectionRect(): DOMRect {
    const rect = this.blockTypeService.menuTrigger()?.getBoundingClientRect();
    if (rect && rect.width > 0) {
      return rect;
    }
    const selection = typeof window !== "undefined" ? window.getSelection() : null;
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0).getBoundingClientRect();
      if (range.width > 0 && range.height > 0) {
        return range;
      }
    }
    const editor = this.editor();
    const { top, bottom, left, right } = editor.view.coordsAtPos(editor.state.selection.from);
    return new DOMRect(left, top, right - left, bottom - top);
  }

  protected override onTippyShow() {
    document.addEventListener("keydown", this.onDocumentKeydown, true);
  }

  protected override onTippyHide() {
    document.removeEventListener("keydown", this.onDocumentKeydown, true);
    this.blockTypeService.close();
    this.blockTypeService.done();
  }

  override ngOnDestroy() {
    document.removeEventListener("keydown", this.onDocumentKeydown, true);
    super.ngOnDestroy();
  }

  select(type: AteBlockType) {
    this.blockTypeService.turnInto(this.editor(), type);
  }

  onMouseDown(event: MouseEvent) {
    event.stopPropagation();
    event.preventDefault();
  }

  private onDocumentKeydown = (event: KeyboardEvent) => {
    if (!this.blockTypeService.isOpen()) {
      return;
    }
    if (event.key === "Escape" || event.key === "ArrowDown" || event.key === "ArrowUp") {
      this.onKeydown(event);
    } else if (event.key === "Backspace" || event.key === "Delete") {
      this.blockTypeService.close();
    }
  };

  onKeydown(event: KeyboardEvent) {
    event.stopPropagation();
    if (event.key === "Escape") {
      event.preventDefault();
      this.blockTypeService.close();
      this.editor().commands.focus();
      return;
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) {
      return;
    }
    event.preventDefault();
    const items = Array.from(
      this.menuRef().nativeElement.querySelectorAll<HTMLElement>(".ate-block-type-item")
    );
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (index !== -1) {
      items[(index + step + items.length) % items.length]?.focus();
      return;
    }
    const active = items.findIndex(item => item.classList.contains("is-active"));
    items[active !== -1 ? active : step > 0 ? 0 : items.length - 1]?.focus();
  }
}
