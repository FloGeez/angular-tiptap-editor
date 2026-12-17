import {
  Component,
  input,
  viewChild,
  ElementRef,
  OnDestroy,
  effect,
  signal,
  computed,
  inject,
  ChangeDetectionStrategy,
  AfterViewInit,
} from "@angular/core";
import tippy, { Instance as TippyInstance, sticky } from "tippy.js";
import { Editor } from "@tiptap/core";
import { Node as PMNode } from "@tiptap/pm/model";
import { AteEditorI18n } from "../../services/ate-editor-i18n.service";
import { AteTooltipDirective } from "../../directives/ate-tooltip.directive";
import { AteIconComponent } from "../ui/ate-icon.component";
import { AteBlockTypeService } from "../../services/ate-block-type.service";
import { ateCanTurnInto } from "../../utils/ate-block-type.utils";
import {
  ATE_BLOCK_CONTROLS_MIN_VISIBLE_LEFT_SPACE_PX,
  findLeftClipBoundary,
} from "../../utils/ate-block-controls-space.utils";
import {
  ATE_BLOCK_DRAG_MIME,
  ateMultiBlockSelection,
  endAteBlockDrag,
} from "../../extensions/ate-block-controls.extension";

// Share of the remaining glide kept after one 60 Hz frame: the controls follow their block like the docs source view
const GLIDE_KEEP_PER_FRAME = 0.78;
const FRAME_MS = 1000 / 60;
// Below this distance (px) the glide snaps onto its block
const GLIDE_SETTLE_PX = 0.5;

function prefersReducedMotion(): boolean {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Component providing Notion-like block controls (Plus button and Drag Handle).
 */
@Component({
  selector: "ate-block-controls",
  standalone: true,
  imports: [AteTooltipDirective, AteIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      #menuRef
      class="ate-block-controls"
      [class.in-column]="isInNestedColumn()"
      (mouseenter)="onMouseEnter()"
      (mouseleave)="onMouseLeave()"
      (mousedown)="onContainerMouseDown($event)">
      <button
        class="ate-control-btn ate-block-add"
        (mousedown)="onButtonMouseDown($event)"
        (click)="addBlock($event)"
        [ateTooltip]="i18n.editor().blockAdd"
        ateTooltipPlacement="top">
        <ate-icon name="blockAdd" />
      </button>
      <div
        class="ate-control-btn ate-block-drag"
        draggable="true"
        (pointerdown)="onDragHandlePointerDown($event)"
        (mousedown)="onDragHandleMouseDown($event)"
        (mouseup)="onDragHandleMouseUp($event)"
        (dragstart)="onDragStart($event)"
        (dragend)="onDragEnd()"
        [ateTooltip]="i18n.editor().blockDrag"
        ateTooltipPlacement="top">
        <ate-icon name="blockDrag" />
      </div>
    </div>
  `,
  styles: [
    `
      .ate-block-controls {
        display: flex;
        align-items: center;
        gap: 2px;
        padding: 4px;
        pointer-events: auto;
        will-change: transform;
      }

      .ate-block-controls.in-column {
        background: var(--ate-menu-bg, var(--ate-surface, #ffffff));
        border: 1px solid var(--ate-border, #e2e8f0);
        border-radius: 7px;
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.12);
        padding: 2px;
      }

      .ate-control-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        border-radius: 4px;
        border: none;
        background: transparent;
        color: var(--ate-text-secondary);
        cursor: pointer;
      }

      /* Hovered dozens of times a minute: a flash at most, and only with a real pointer */
      @media (hover: hover) and (pointer: fine) {
        .ate-control-btn {
          transition:
            background-color 120ms ease-out,
            color 120ms ease-out;
        }

        .ate-control-btn:hover {
          background: var(--ate-surface-tertiary);
          color: var(--ate-text);
        }
      }

      .ate-control-btn .ate-icon {
        font-size: 18px;
      }

      @media (max-width: 768px), (hover: none) and (pointer: coarse) {
        :host {
          display: none !important;
        }
      }
    `,
  ],
})
export class AteBlockControlsComponent implements AfterViewInit, OnDestroy {
  protected readonly i18n = inject(AteEditorI18n);
  private readonly blockTypeService = inject(AteBlockTypeService);

  editor = input.required<Editor>();
  /** A click on the drag handle opens the "Turn into" menu of the block */
  turnInto = input<boolean>(false);
  hoveredData = input<{ node: PMNode; element: HTMLElement; pos: number } | null>(null);

  protected readonly isInNestedColumn = computed(() => {
    const el = this.hoveredData()?.element;
    const col = el?.closest("[data-ate-column]");
    return !!(col && col.previousElementSibling?.hasAttribute("data-ate-column"));
  });

  menuRef = viewChild.required<ElementRef<HTMLDivElement>>("menuRef");

  protected isInteracting = signal(false);
  private isDragging = signal(false);
  private dragCleanup: (() => void) | null = null;
  private lastValidData: { node: PMNode; element: HTMLElement; pos: number } | null = null;
  private lastValidRect: DOMRect | null = null;
  private lastOffsetDistance = 8;
  private tippyInstance: TippyInstance | null = null;
  private updateTimeout: ReturnType<typeof setTimeout> | null = null;
  /** Block the controls are placed against; it only changes in showTippy, so tippy's sticky loop never moves them first */
  private anchor: { node: PMNode; element: HTMLElement; pos: number } | null = null;
  /** Offset (px) between where the controls are drawn and their block, eased to 0 every frame */
  private glideX = 0;
  private glideY = 0;
  private glideFrame: number | null = null;
  private glideLastTime: number | null = null;
  private wasTurnIntoOpen = false;

  constructor() {
    effect(() => {
      const data = this.hoveredData();
      const interacting = this.isInteracting();
      const dragging = this.isDragging();

      if (data) {
        this.lastValidData = data;
        if (data.element.isConnected) {
          this.lastValidRect = data.element.getBoundingClientRect();
        }
      }

      this.updateMenu(!dragging && (!!data || interacting));
    });
  }

  ngAfterViewInit() {
    this.initTippy();
    window.addEventListener("scroll", this.onScroll, { capture: true, passive: true });
  }

  ngOnDestroy() {
    window.removeEventListener("scroll", this.onScroll, { capture: true });
    this.dragCleanup?.();
    this.dragCleanup = null;
    if (this.updateTimeout) {
      clearTimeout(this.updateTimeout);
    }
    this.stopGlide();
    if (this.tippyInstance) {
      this.tippyInstance.destroy();
      this.tippyInstance = null;
    }
  }

  private initTippy() {
    const nativeElement = this.menuRef().nativeElement;
    if (!nativeElement) {
      return;
    }

    this.tippyInstance = tippy(document.body, {
      content: nativeElement,
      trigger: "manual",
      placement: "left",
      theme: "ate-block-controls",
      appendTo: () => (this.editor()?.options?.element as HTMLElement) || document.body,
      interactive: true,
      hideOnClick: false,
      arrow: false,
      duration: [150, 0],
      offset: [0, 8],
      zIndex: 99,
      plugins: [sticky],
      sticky: "reference",
      // Popper places the controls on their block at once; glideBy() draws the move from block to block
      moveTransition: "",
      getReferenceClientRect: () => this.getSelectionRect(),
      popperOptions: {
        modifiers: [
          {
            name: "flip",
            enabled: false,
          },
          {
            name: "preventOverflow",
            enabled: false,
          },
        ],
      },
    });
  }

  private updateMenu(show: boolean) {
    if (this.updateTimeout) {
      clearTimeout(this.updateTimeout);
    }
    const delay = show ? 0 : 400;
    this.updateTimeout = setTimeout(() => {
      if (show) {
        this.showTippy();
      } else {
        this.hideTippy();
      }
    }, delay);
  }

  /** While scrolling, the controls follow their block every frame: a glide would make them trail behind it */
  private onScroll = () => {
    if (this.tippyInstance?.state.isVisible) {
      this.stopGlide();
    }
  };

  private showTippy() {
    const instance = this.tippyInstance;
    if (!instance) {
      return;
    }
    const menu = this.menuRef().nativeElement;
    // Appearing: show the controls in place, the glide is only for moving between blocks
    const from =
      instance.state.isVisible && !prefersReducedMotion() ? menu.getBoundingClientRect() : null;

    this.anchor = this.hoveredData();
    if (!this.isInNestedColumn() && !this.hasLeftClearance()) {
      this.hideTippy();
      return;
    }

    const nextOffset = this.isInNestedColumn() ? 4 : 8;
    if (nextOffset !== this.lastOffsetDistance) {
      this.lastOffsetDistance = nextOffset;
      instance.setProps({ offset: [0, nextOffset] });
    }

    if (!from) {
      this.stopGlide();
      if (instance.state.isVisible) {
        instance.popperInstance?.forceUpdate();
      }
      instance.show();
      return;
    }
    // Place the controls on their new block now, then draw them back where they were and ease them there
    instance.popperInstance?.forceUpdate();
    const to = menu.getBoundingClientRect();
    this.glideBy(from.left - to.left, from.top - to.top);
  }

  private hideTippy() {
    this.stopGlide();
    this.tippyInstance?.hide();
  }

  private hasLeftClearance(): boolean {
    const refRect = this.getSelectionRect();
    const contentEl = this.editor()?.options?.element as HTMLElement | undefined;
    const clipLeft = contentEl ? findLeftClipBoundary(contentEl) : 0;
    return refRect.left - clipLeft >= ATE_BLOCK_CONTROLS_MIN_VISIBLE_LEFT_SPACE_PX;
  }

  /**
   * Adds a distance to the glide still under way, so a new block taken mid-glide carries on from where
   * the controls are drawn instead of starting over.
   */
  private glideBy(dx: number, dy: number) {
    this.glideX += dx;
    this.glideY += dy;
    if (Math.abs(this.glideX) < GLIDE_SETTLE_PX && Math.abs(this.glideY) < GLIDE_SETTLE_PX) {
      this.stopGlide();
      return;
    }
    this.applyGlide();
    if (this.glideFrame === null) {
      this.glideLastTime = null;
      this.glideFrame = requestAnimationFrame(this.glideStep);
    }
  }

  private glideStep = (time: number) => {
    // Time based, so the glide lasts as long on a 120 Hz screen as on a 60 Hz one
    const elapsed = this.glideLastTime === null ? FRAME_MS : Math.max(0, time - this.glideLastTime);
    this.glideLastTime = time;
    const keep = Math.pow(GLIDE_KEEP_PER_FRAME, elapsed / FRAME_MS);
    this.glideX *= keep;
    this.glideY *= keep;
    if (Math.abs(this.glideX) < GLIDE_SETTLE_PX && Math.abs(this.glideY) < GLIDE_SETTLE_PX) {
      this.glideFrame = null;
      this.stopGlide();
      return;
    }
    this.applyGlide();
    this.glideFrame = requestAnimationFrame(this.glideStep);
  };

  private applyGlide() {
    const menu = this.menuRef().nativeElement;
    menu.style.transform =
      this.glideX || this.glideY ? `translate3d(${this.glideX}px, ${this.glideY}px, 0)` : "";
  }

  /** Puts the controls exactly on their block at once */
  private stopGlide() {
    if (this.glideFrame !== null) {
      cancelAnimationFrame(this.glideFrame);
      this.glideFrame = null;
    }
    this.glideX = 0;
    this.glideY = 0;
    this.glideLastTime = null;
    this.applyGlide();
  }

  private getSelectionRect(): DOMRect {
    const data = this.anchor;
    // A block removed by an edit is detached: its rect is (0, 0), which would send the controls to the editor's corner
    if (data?.element?.isConnected) {
      const rect = data.element.getBoundingClientRect();
      if (/^H[1-6]$|^P$/.test(data.element.tagName)) {
        const cs = getComputedStyle(data.element);
        const padTop = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.borderTopWidth) || 0);
        const padBottom =
          (parseFloat(cs.paddingBottom) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
        const innerHeight = rect.height - padTop - padBottom;
        if ((padTop > 0 || padBottom > 0) && innerHeight >= 16) {
          this.lastValidRect = new DOMRect(rect.left, rect.top + padTop, rect.width, innerHeight);
          return this.lastValidRect;
        }
      }
      this.lastValidRect = rect;
      return this.lastValidRect;
    }
    return this.lastValidRect || new DOMRect(-9999, -9999, 0, 0);
  }

  onMouseEnter() {
    this.isInteracting.set(true);
  }

  onMouseLeave() {
    this.isInteracting.set(false);
  }

  onContainerMouseDown(event: MouseEvent) {
    if (event.target === event.currentTarget) {
      event.preventDefault();
    }
  }

  onButtonMouseDown(event: MouseEvent) {
    event.preventDefault();
  }

  /**
   * Runs before the mousedown on which the open dropdown hides itself, so it still sees the dropdown open.
   */
  onDragHandlePointerDown(event: PointerEvent) {
    this.wasTurnIntoOpen =
      this.blockTypeService.isOpen() &&
      this.blockTypeService.menuTrigger() === event.currentTarget;
  }

  /**
   * Selection strategy to avoid partial node dragging (ghost table issue).
   */
  onDragHandleMouseDown(event: MouseEvent) {
    event.stopPropagation();
    const ed = this.editor();
    const data = this.hoveredData() || this.lastValidData;
    if (ed && data && !ateMultiBlockSelection(ed.state, data.pos)) {
      // Force whole-node selection. This is crucial for atomic nodes like tables and images.
      ed.commands.setNodeSelection(data.pos);
    }
  }

  /**
   * The mousedown cannot prevent the default (that would cancel the native drag), so the handle takes the focus.
   * Releasing it gives it back to the editor, or keys like Backspace and Delete never reach the selected block.
   */
  onDragHandleMouseUp(event: MouseEvent) {
    const ed = this.editor();
    ed?.view.focus();
    const reopenSuppressed = this.wasTurnIntoOpen;
    this.wasTurnIntoOpen = false;
    if (
      !reopenSuppressed &&
      event.button === 0 &&
      ed &&
      this.turnInto() &&
      ateCanTurnInto(ed.state)
    ) {
      this.blockTypeService.open(event.currentTarget as HTMLElement);
    }
  }

  addBlock(event: MouseEvent) {
    event.stopPropagation();
    const ed = this.editor();
    const data = this.hoveredData() || this.lastValidData;
    if (!ed || !data) {
      return;
    }

    const { pos, node } = data;
    if (node.content.size === 0) {
      ed.chain()
        .focus()
        .setTextSelection(pos + 1)
        .insertContent("/")
        .run();
    } else {
      const nextPos = pos + node.nodeSize;
      ed.chain()
        .focus()
        .insertContentAt(nextPos, { type: "paragraph", content: [{ type: "text", text: "/" }] })
        .setTextSelection(nextPos + 2)
        .run();
    }

    this.isInteracting.set(false);
    this.hideTippy();
  }

  onDragStart(event: DragEvent) {
    const ed = this.editor();
    const data = this.hoveredData() || this.lastValidData;
    if (!ed || !data || !event.dataTransfer) {
      return;
    }

    const { element, pos } = data;
    const view = ed.view;

    // 1. Select the grabbed block, unless it belongs to a multi-block selection that is dragged as a whole
    view.focus();
    if (!ateMultiBlockSelection(ed.state, pos)) {
      ed.commands.setNodeSelection(pos);
    }

    // 2. Browser Drag Image & metadata
    event.dataTransfer.setDragImage(element, 0, 10);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData(ATE_BLOCK_DRAG_MIME, "1");

    // 3. Dispatch virtual dragstart directly on view.dom so NodeViews cannot intercept it
    const pmEvent = new DragEvent("dragstart", {
      dataTransfer: event.dataTransfer,
      bubbles: true,
      cancelable: true,
    });
    view.dom.dispatchEvent(pmEvent);

    // 4. Cleanup UI right after browser captures dragstart, suppressing re-show until drag ends
    this.dragCleanup?.();
    const finishDrag = () => {
      this.dragCleanup = null;
      this.isDragging.set(false);
      window.removeEventListener("dragend", finishDrag, true);
      window.removeEventListener("drop", finishDrag, true);
    };
    window.addEventListener("dragend", finishDrag, true);
    window.addEventListener("drop", finishDrag, true);
    this.dragCleanup = () => {
      window.removeEventListener("dragend", finishDrag, true);
      window.removeEventListener("drop", finishDrag, true);
    };

    setTimeout(() => {
      this.isDragging.set(true);
      this.isInteracting.set(false);
      if (this.updateTimeout) {
        clearTimeout(this.updateTimeout);
        this.updateTimeout = null;
      }
      this.hideTippy();
    }, 0);
  }

  onDragEnd() {
    const ed = this.editor();
    if (!ed.isDestroyed) {
      endAteBlockDrag(ed.view);
    }
    this.isInteracting.set(false);
  }
}
