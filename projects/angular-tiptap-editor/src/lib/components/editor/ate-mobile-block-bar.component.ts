import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  input,
  signal,
} from "@angular/core";
import { isPlatformBrowser } from "@angular/common";
import { Editor } from "@tiptap/core";
import { AteIconComponent } from "../ui/ate-icon.component";
import { AteEditorI18n } from "../../services/ate-editor-i18n.service";
import { AteEditorCommandsService } from "../../services/ate-editor-commands.service";
import { ATE_DEFAULT_BUBBLE_MENU_CONFIG } from "../../config/ate-editor.config";
import { AteBubbleMenuConfig } from "../../models/ate-bubble-menu.model";
import { ATE_EFFECT_OPTIONS } from "../../utils/ate-effect.utils";
import {
  deleteBlock,
  duplicateBlock,
  findBlockAtSelection,
  moveBlockDown,
  moveBlockUp,
} from "../../extensions/ate-block-shortcuts.extension";
import { ATE_BLOCK_TYPE_ICONS, ateBlockTypeLabel } from "../block-type/ate-block-type-labels";
import {
  AteBlockType,
  ateAvailableBlockTypes,
  ateBlockTypeOf,
  ateCanTurnInto,
  ateTurnInto,
} from "../../utils/ate-block-type.utils";

/**
 * Keyboard-docked mobile editing bar (`+`, Turn into, inline formatting, Undo/Redo, and `⋯` block actions).
 * Tracks `window.visualViewport` so it stays anchored directly above the virtual keyboard.
 */
@Component({
  selector: "ate-mobile-block-bar",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AteIconComponent],
  template: `
    @if (isFocused() || turnIntoOpen() || moreOpen()) {
      <div
        class="ate-mobile-block-bar"
        role="toolbar"
        [attr.aria-label]="i18n.editor().blockActions || 'Block actions'"
        [class.keyboard-open]="keyboardOffset() > 0"
        [style.transform]="
          keyboardOffset() > 0 ? 'translate3d(0, -' + keyboardOffset() + 'px, 0)' : null
        ">
        @if (turnIntoOpen() && canTurnIntoBlock()) {
          <div
            class="ate-mobile-popover ate-mobile-turn-into-menu"
            role="menu"
            [attr.aria-label]="i18n.bubbleMenu().turnInto">
            @for (item of turnIntoItems(); track item.type) {
              <button
                type="button"
                class="ate-mobile-menu-item"
                role="menuitemradio"
                [class.is-active]="item.type === currentBlockType()"
                [attr.aria-checked]="item.type === currentBlockType()"
                [attr.data-block-type]="item.type"
                (mousedown)="onActionMouseDown($event)"
                (click)="selectBlockType(item.type)">
                @if (item.icon) {
                  <ate-icon class="ate-mobile-menu-icon" [name]="item.icon" />
                } @else {
                  <span class="ate-mobile-menu-icon ate-mobile-menu-glyph" aria-hidden="true">
                    T
                  </span>
                }
                <span class="ate-mobile-menu-label">{{ item.label }}</span>
                @if (item.type === currentBlockType()) {
                  <ate-icon class="ate-mobile-menu-check" name="apply" />
                }
              </button>
            }
          </div>
        }

        @if (moreOpen() && showBlockActions()) {
          <div
            class="ate-mobile-popover ate-mobile-more-menu"
            role="menu"
            [attr.aria-label]="i18n.editor().blockActions || 'Block actions'">
            <button
              type="button"
              class="ate-mobile-menu-item ate-mobile-move-up"
              role="menuitem"
              [disabled]="!canMoveUp()"
              (mousedown)="onActionMouseDown($event)"
              (click)="moveUp()">
              <svg
                class="ate-mobile-menu-svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true">
                <path d="M12 19V5" />
                <path d="m5 12 7-7 7 7" />
              </svg>
              <span class="ate-mobile-menu-label">
                {{ i18n.editor().blockMoveUp || "Move block up" }}
              </span>
            </button>

            <button
              type="button"
              class="ate-mobile-menu-item ate-mobile-move-down"
              role="menuitem"
              [disabled]="!canMoveDown()"
              (mousedown)="onActionMouseDown($event)"
              (click)="moveDown()">
              <svg
                class="ate-mobile-menu-svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true">
                <path d="M12 5v14" />
                <path d="m19 12-7 7-7-7" />
              </svg>
              <span class="ate-mobile-menu-label">
                {{ i18n.editor().blockMoveDown || "Move block down" }}
              </span>
            </button>

            <button
              type="button"
              class="ate-mobile-menu-item ate-mobile-duplicate"
              role="menuitem"
              [disabled]="!activeBlock()"
              (mousedown)="onActionMouseDown($event)"
              (click)="duplicate()">
              <svg
                class="ate-mobile-menu-svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true">
                <rect x="9" y="9" width="11" height="11" rx="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
              <span class="ate-mobile-menu-label">
                {{ i18n.editor().blockDuplicate || "Duplicate block" }}
              </span>
            </button>

            <div class="ate-mobile-menu-sep" role="separator"></div>

            <button
              type="button"
              class="ate-mobile-menu-item ate-mobile-delete"
              role="menuitem"
              [disabled]="!activeBlock()"
              (mousedown)="onActionMouseDown($event)"
              (click)="remove()">
              <svg
                class="ate-mobile-menu-svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true">
                <path d="M3 6h18" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
              <span class="ate-mobile-menu-label">
                {{ i18n.editor().blockDelete || "Delete block" }}
              </span>
            </button>
          </div>
        }

        @if (showAdd() || canTurnIntoBlock()) {
          <div class="ate-mobile-bar-group ate-mobile-bar-pinned">
            @if (showAdd()) {
              <button
                type="button"
                class="ate-mobile-bar-btn ate-mobile-add"
                [attr.aria-label]="i18n.editor().blockAdd"
                (mousedown)="onActionMouseDown($event)"
                (click)="addBlock()">
                <ate-icon name="blockAdd" />
              </button>
            }

            @if (canTurnIntoBlock()) {
              <button
                type="button"
                class="ate-mobile-bar-btn ate-mobile-turn-into-trigger"
                [class.is-open]="turnIntoOpen()"
                [attr.aria-expanded]="turnIntoOpen()"
                [attr.aria-label]="i18n.bubbleMenu().turnInto"
                (mousedown)="onActionMouseDown($event)"
                (click)="toggleTurnInto()">
                <span class="ate-mobile-turn-into-current">{{ currentBlockTypeLabel() }}</span>
                <svg
                  class="ate-mobile-chevron"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true">
                  <path d="m18 15-6-6-6 6" />
                </svg>
              </button>
            }
          </div>
        }

        @if (showFormatting() && (formatItems().length > 0 || customFormatItems().length > 0)) {
          @if (showAdd() || canTurnIntoBlock()) {
            <span class="ate-mobile-bar-sep" aria-hidden="true"></span>
          }

          <div class="ate-mobile-bar-scroll">
            @for (item of formatItems(); track item.key) {
              <button
                type="button"
                [class]="'ate-mobile-bar-btn ate-mobile-fmt-' + item.key"
                [class.is-active]="item.active"
                [disabled]="!item.enabled"
                [attr.aria-pressed]="item.active"
                [attr.aria-label]="item.label"
                (mousedown)="onActionMouseDown($event)"
                (click)="runCommand(item.command, $event)">
                <ate-icon [name]="item.icon" />
              </button>
            }

            @for (item of customFormatItems(); track item.key) {
              <button
                type="button"
                class="ate-mobile-bar-btn ate-mobile-fmt-custom"
                [attr.aria-label]="item.label"
                (mousedown)="onActionMouseDown($event)"
                (click)="runCustomCommand(item.command)">
                <ate-icon [name]="item.icon" />
              </button>
            }
          </div>
        } @else {
          <span class="ate-mobile-bar-spacer" aria-hidden="true"></span>
        }

        <span class="ate-mobile-bar-sep" aria-hidden="true"></span>

        <div class="ate-mobile-bar-group ate-mobile-bar-pinned">
          <button
            type="button"
            class="ate-mobile-bar-btn ate-mobile-undo"
            [disabled]="!state().can.undo"
            [attr.aria-label]="i18n.toolbar().undo"
            (mousedown)="onActionMouseDown($event)"
            (click)="runCommand('undo', $event)">
            <ate-icon name="undo" />
          </button>

          <button
            type="button"
            class="ate-mobile-bar-btn ate-mobile-redo"
            [disabled]="!state().can.redo"
            [attr.aria-label]="i18n.toolbar().redo"
            (mousedown)="onActionMouseDown($event)"
            (click)="runCommand('redo', $event)">
            <ate-icon name="redo" />
          </button>

          @if (showBlockActions()) {
            <button
              type="button"
              class="ate-mobile-bar-btn ate-mobile-more-trigger"
              [class.is-open]="moreOpen()"
              [attr.aria-expanded]="moreOpen()"
              [attr.aria-label]="i18n.editor().blockActions || 'Block actions'"
              (mousedown)="onActionMouseDown($event)"
              (click)="toggleMore()">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <circle cx="5" cy="12" r="1.75" />
                <circle cx="12" cy="12" r="1.75" />
                <circle cx="19" cy="12" r="1.75" />
              </svg>
            </button>
          }
        </div>
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: none;
      }

      @media (max-width: 768px), (hover: none) and (pointer: coarse) {
        :host {
          display: block;
        }
      }

      .ate-mobile-block-bar {
        position: fixed;
        left: 0;
        right: 0;
        bottom: var(--ate-mobile-bar-bottom, 0px);
        z-index: var(--ate-mobile-bar-z-index, 100);
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 6px 8px calc(6px + env(safe-area-inset-bottom, 0px));
        background: var(--ate-menu-bg, var(--ate-surface, #ffffff));
        border-top: 1px solid var(--ate-border, #e2e8f0);
        box-shadow: 0 -2px 10px rgba(15, 23, 42, 0.08);
        box-sizing: border-box;
      }

      .ate-mobile-block-bar.keyboard-open {
        padding-bottom: 6px;
      }

      .ate-mobile-bar-group {
        display: flex;
        align-items: center;
        gap: 2px;
        min-width: 0;
      }

      .ate-mobile-bar-pinned {
        flex-shrink: 0;
      }

      .ate-mobile-bar-scroll {
        display: flex;
        align-items: center;
        gap: 2px;
        flex: 1;
        min-width: 0;
        overflow-x: auto;
        scrollbar-width: none;
        -webkit-overflow-scrolling: touch;
      }

      .ate-mobile-bar-scroll::-webkit-scrollbar {
        display: none;
      }

      .ate-mobile-bar-spacer {
        flex: 1;
      }

      .ate-mobile-bar-sep {
        width: 1px;
        height: 18px;
        background: var(--ate-border, #e2e8f0);
        flex-shrink: 0;
      }

      .ate-mobile-bar-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        flex-shrink: 0;
        min-width: 34px;
        height: 34px;
        padding: 0 7px;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--ate-text, #0f172a);
        cursor: pointer;
        font-size: 13px;
        font-weight: 500;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
      }

      .ate-mobile-bar-btn:active:not(:disabled) {
        background: var(--ate-surface-tertiary, #f1f5f9);
      }

      .ate-mobile-bar-btn.is-active {
        background: var(--ate-primary-light, rgba(37, 99, 235, 0.1));
        color: var(--ate-primary, #2563eb);
      }

      .ate-mobile-bar-btn:disabled {
        opacity: 0.35;
        cursor: default;
      }

      .ate-mobile-bar-btn svg {
        width: 18px;
        height: 18px;
        flex-shrink: 0;
      }

      .ate-mobile-bar-btn .ate-icon {
        font-size: 18px;
      }

      .ate-mobile-turn-into-trigger {
        max-width: 120px;
        padding: 0 8px;
        background: var(--ate-surface-tertiary, #f1f5f9);
      }

      .ate-mobile-turn-into-trigger.is-open,
      .ate-mobile-more-trigger.is-open {
        color: var(--ate-primary, #2563eb);
      }

      .ate-mobile-turn-into-current {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .ate-mobile-chevron {
        width: 14px !important;
        height: 14px !important;
        transition: transform 150ms ease;
      }

      .ate-mobile-turn-into-trigger.is-open .ate-mobile-chevron {
        transform: rotate(180deg);
      }

      .ate-mobile-popover {
        position: absolute;
        bottom: calc(100% + 8px);
        max-height: min(280px, 45dvh);
        overflow-y: auto;
        padding: 4px;
        background: var(--ate-menu-bg, var(--ate-surface, #ffffff));
        border: 1px solid var(--ate-border, #e2e8f0);
        border-radius: var(--ate-menu-border-radius, 10px);
        box-shadow: 0 8px 24px rgba(15, 23, 42, 0.16);
        display: flex;
        flex-direction: column;
        gap: 1px;
        box-sizing: border-box;
      }

      .ate-mobile-turn-into-menu {
        left: 8px;
        width: min(240px, calc(100vw - 16px));
      }

      .ate-mobile-more-menu {
        right: 8px;
        min-width: 196px;
        max-width: calc(100vw - 16px);
      }

      .ate-mobile-menu-item {
        display: flex;
        align-items: center;
        gap: 10px;
        width: 100%;
        min-height: 38px;
        padding: 0 10px;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--ate-text, #0f172a);
        font-size: 13.5px;
        text-align: left;
        cursor: pointer;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
      }

      .ate-mobile-menu-item:active:not(:disabled) {
        background: var(--ate-surface-tertiary, #f1f5f9);
      }

      .ate-mobile-menu-item:disabled {
        opacity: 0.35;
        cursor: default;
      }

      .ate-mobile-menu-item.is-active,
      .ate-mobile-menu-item.is-active .ate-mobile-menu-icon {
        color: var(--ate-primary, #2563eb);
      }

      .ate-mobile-menu-item.ate-mobile-delete {
        color: var(--ate-error-color, #ef4444);
      }

      .ate-mobile-menu-sep {
        height: 1px;
        margin: 4px 6px;
        background: var(--ate-border, #e2e8f0);
      }

      .ate-mobile-menu-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 20px;
        font-size: 18px;
        color: var(--ate-text-secondary, #64748b);
      }

      .ate-mobile-menu-svg {
        width: 17px;
        height: 17px;
        flex-shrink: 0;
      }

      .ate-mobile-menu-glyph {
        font-size: 15px;
        font-weight: 600;
        line-height: 1;
      }

      .ate-mobile-menu-label {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .ate-mobile-menu-check {
        font-size: 16px;
      }
    `,
  ],
})
export class AteMobileBlockBarComponent {
  protected readonly i18n = inject(AteEditorI18n);
  private readonly editorCommands = inject(AteEditorCommandsService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);

  editor = input.required<Editor>();
  bubbleMenuConfig = input<AteBubbleMenuConfig>(ATE_DEFAULT_BUBBLE_MENU_CONFIG);
  showFormatting = input<boolean>(true);
  showAdd = input<boolean>(true);
  showBlockActions = input<boolean>(false);

  protected readonly state = this.editorCommands.editorState;
  protected readonly isFocused = signal(false);
  protected readonly turnIntoOpen = signal(false);
  protected readonly moreOpen = signal(false);
  protected readonly keyboardOffset = signal(0);
  private readonly docVersion = signal(0);

  protected readonly resolvedBubbleConfig = computed(() => ({
    ...ATE_DEFAULT_BUBBLE_MENU_CONFIG,
    ...this.bubbleMenuConfig(),
  }));

  protected readonly activeBlock = computed(() => {
    this.state();
    this.docVersion();
    return findBlockAtSelection(this.editor().state.selection);
  });

  protected readonly canMoveUp = computed(() => {
    const block = this.activeBlock();
    return !!block && block.index > 0;
  });

  protected readonly canMoveDown = computed(() => {
    const block = this.activeBlock();
    return !!block && block.index < block.parent.childCount - 1;
  });

  protected readonly canTurnIntoBlock = computed(() => {
    this.state();
    this.docVersion();
    return !!this.resolvedBubbleConfig().blockType && ateCanTurnInto(this.editor().state);
  });

  protected readonly currentBlockType = computed(() => {
    this.state();
    this.docVersion();
    return ateBlockTypeOf(this.editor().state);
  });

  protected readonly currentBlockTypeLabel = computed(() => {
    const type = this.currentBlockType();
    const bubbleMenu = this.i18n.bubbleMenu();
    if (!type) {
      return bubbleMenu.turnInto;
    }
    return ateBlockTypeLabel(type, bubbleMenu, this.i18n.slashCommands());
  });

  protected readonly turnIntoItems = computed(() => {
    this.state();
    this.docVersion();
    const bubbleMenu = this.i18n.bubbleMenu();
    const slashCommands = this.i18n.slashCommands();
    return ateAvailableBlockTypes(this.editor()).map(type => ({
      type,
      label: ateBlockTypeLabel(type, bubbleMenu, slashCommands),
      icon: type === "paragraph" ? null : ATE_BLOCK_TYPE_ICONS[type],
    }));
  });

  protected readonly formatItems = computed(() => {
    const cfg = this.resolvedBubbleConfig();
    const s = this.state();
    const t = this.i18n.bubbleMenu();
    const defs = [
      {
        key: "bold",
        icon: "bold",
        command: "toggleBold",
        active: s.marks.bold,
        enabled: s.can.toggleBold,
        label: t.bold,
      },
      {
        key: "italic",
        icon: "italic",
        command: "toggleItalic",
        active: s.marks.italic,
        enabled: s.can.toggleItalic,
        label: t.italic,
      },
      {
        key: "underline",
        icon: "underline",
        command: "toggleUnderline",
        active: s.marks.underline,
        enabled: s.can.toggleUnderline,
        label: t.underline,
      },
      {
        key: "strike",
        icon: "strike",
        command: "toggleStrike",
        active: s.marks.strike,
        enabled: s.can.toggleStrike,
        label: t.strike,
      },
      {
        key: "code",
        icon: "code",
        command: "toggleCode",
        active: s.marks.code,
        enabled: s.can.toggleCode,
        label: t.code,
      },
      {
        key: "superscript",
        icon: "superscript",
        command: "toggleSuperscript",
        active: s.marks.superscript,
        enabled: s.can.toggleSuperscript,
        label: t.superscript,
      },
      {
        key: "subscript",
        icon: "subscript",
        command: "toggleSubscript",
        active: s.marks.subscript,
        enabled: s.can.toggleSubscript,
        label: t.subscript,
      },
      {
        key: "highlight",
        icon: "highlight",
        command: "toggleHighlight",
        active: s.marks.highlight,
        enabled: s.can.toggleHighlight,
        label: t.highlight,
      },
      {
        key: "link",
        icon: "link",
        command: "toggleLink",
        active: s.marks.link,
        enabled: s.can.toggleLink,
        label: t.link,
      },
    ] as const;
    return defs.filter(item => cfg[item.key]);
  });

  protected readonly customFormatItems = computed(() => this.resolvedBubbleConfig().custom ?? []);

  constructor() {
    effect(onCleanup => {
      const ed = this.editor();
      this.isFocused.set(ed.isFocused);

      const onFocus = () => this.isFocused.set(true);
      const onBlur = () => {
        this.isFocused.set(false);
        this.turnIntoOpen.set(false);
        this.moreOpen.set(false);
      };
      const onSelectionUpdate = () => this.turnIntoOpen.set(false);
      const onTransaction = ({ transaction }: { transaction: { docChanged: boolean } }) => {
        if (transaction.docChanged) {
          this.docVersion.update(v => v + 1);
        }
      };

      ed.on("focus", onFocus);
      ed.on("blur", onBlur);
      ed.on("selectionUpdate", onSelectionUpdate);
      ed.on("transaction", onTransaction);

      onCleanup(() => {
        ed.off("focus", onFocus);
        ed.off("blur", onBlur);
        ed.off("selectionUpdate", onSelectionUpdate);
        ed.off("transaction", onTransaction);
      });
    }, ATE_EFFECT_OPTIONS);

    effect(onCleanup => {
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }
      const vv = window.visualViewport;
      if (!vv) {
        return;
      }

      const updateOffset = () => {
        const offset = Math.max(0, Math.round(window.innerHeight - (vv.height + vv.offsetTop)));
        this.keyboardOffset.set(offset);
      };

      updateOffset();
      vv.addEventListener("resize", updateOffset, { passive: true });
      vv.addEventListener("scroll", updateOffset, { passive: true });

      onCleanup(() => {
        vv.removeEventListener("resize", updateOffset);
        vv.removeEventListener("scroll", updateOffset);
      });
    }, ATE_EFFECT_OPTIONS);

    effect(onCleanup => {
      if ((!this.turnIntoOpen() && !this.moreOpen()) || !isPlatformBrowser(this.platformId)) {
        return;
      }

      const host = this.hostRef.nativeElement;
      const onPointerDown = (event: PointerEvent) => {
        if (event.target instanceof globalThis.Node && !host.contains(event.target)) {
          this.turnIntoOpen.set(false);
          this.moreOpen.set(false);
        }
      };
      const onKeydown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          this.turnIntoOpen.set(false);
          this.moreOpen.set(false);
        }
      };

      document.addEventListener("pointerdown", onPointerDown, true);
      document.addEventListener("keydown", onKeydown, true);

      onCleanup(() => {
        document.removeEventListener("pointerdown", onPointerDown, true);
        document.removeEventListener("keydown", onKeydown, true);
      });
    }, ATE_EFFECT_OPTIONS);
  }

  onActionMouseDown(event: MouseEvent): void {
    event.preventDefault();
  }

  runCommand(command: string, event: Event): void {
    this.turnIntoOpen.set(false);
    this.moreOpen.set(false);
    this.editorCommands.execute(this.editor(), command, event);
  }

  runCustomCommand(command: (editor: Editor) => void | Promise<void>): void {
    this.turnIntoOpen.set(false);
    this.moreOpen.set(false);
    void command(this.editor());
  }

  addBlock(): void {
    const ed = this.editor();
    const block = findBlockAtSelection(ed.state.selection);
    this.turnIntoOpen.set(false);
    this.moreOpen.set(false);

    if (!block) {
      ed.chain().focus().insertContent("/").run();
      return;
    }

    if (block.node.isTextblock && block.node.content.size === 0) {
      ed.chain()
        .focus()
        .setTextSelection(block.pos + 1)
        .insertContent("/")
        .run();
    } else {
      const nextPos = block.pos + block.node.nodeSize;
      ed.chain()
        .focus()
        .insertContentAt(nextPos, { type: "paragraph", content: [{ type: "text", text: "/" }] })
        .setTextSelection(nextPos + 2)
        .run();
    }
  }

  toggleTurnInto(): void {
    if (!this.canTurnIntoBlock()) {
      return;
    }
    this.moreOpen.set(false);
    this.turnIntoOpen.update(open => !open);
  }

  toggleMore(): void {
    this.turnIntoOpen.set(false);
    this.moreOpen.update(open => !open);
  }

  selectBlockType(type: AteBlockType): void {
    ateTurnInto(this.editor(), type);
    this.turnIntoOpen.set(false);
  }

  moveUp(): void {
    const ed = this.editor();
    const tr = moveBlockUp(ed.state);
    if (tr) {
      ed.view.dispatch(tr);
    }
  }

  moveDown(): void {
    const ed = this.editor();
    const tr = moveBlockDown(ed.state);
    if (tr) {
      ed.view.dispatch(tr);
    }
  }

  duplicate(): void {
    const ed = this.editor();
    const tr = duplicateBlock(ed.state);
    if (tr) {
      ed.view.dispatch(tr);
    }
    this.moreOpen.set(false);
  }

  remove(): void {
    const ed = this.editor();
    const tr = deleteBlock(ed.state);
    if (tr) {
      ed.view.dispatch(tr);
    }
    this.moreOpen.set(false);
  }
}
