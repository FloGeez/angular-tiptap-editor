import {
  Component,
  input,
  viewChild,
  ElementRef,
  OnDestroy,
  effect,
  computed,
  inject,
  signal,
  ChangeDetectionStrategy,
  AfterViewInit,
} from "@angular/core";
import tippy, { Instance as TippyInstance, sticky } from "tippy.js";
import { Editor } from "@tiptap/core";
import { AteEditorI18n } from "../../services/ate-editor-i18n.service";
import { AteEditorCommandsService } from "../../services/ate-editor-commands.service";
import { createDefaultSlashCommands } from "../../config/ate-slash-commands.config";
import { AteSlashCommandItem, AteCustomSlashCommands } from "../../models/ate-slash-command.model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { EditorView, Decoration, DecorationSet } from "@tiptap/pm/view";
import { AteIconComponent } from "../ui/ate-icon.component";
import { ATE_EFFECT_OPTIONS } from "../../utils/ate-effect.utils";

// Default command definitions are now centralized in src/lib/config/slash-commands.config.ts
const SLASH_MENU_MAX_HEIGHT_PX = 320;
const SLASH_MENU_MIN_BELOW_HEIGHT_PX = 180;
const SLASH_MENU_VIEWPORT_MARGIN_PX = 20;
const SLASH_MENU_MIN_HEIGHT_PX = 120;

@Component({
  selector: "ate-slash-commands",
  imports: [AteIconComponent],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div #menuRef class="slash-commands-menu">
      @for (command of filteredCommands(); track command.title) {
        <div
          class="slash-command-item"
          [class.selected]="$index === selectedIndex()"
          (mousedown)="executeCommand(command); $event.preventDefault(); $event.stopPropagation()"
          (mousemove)="onItemMouseMove($index, $event)">
          <div class="slash-command-icon">
            <ate-icon [name]="command.icon" />
          </div>
          <div class="slash-command-content">
            <div class="slash-command-title">{{ command.title }}</div>
            <div class="slash-command-description">{{ command.description }}</div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .slash-commands-menu {
        box-sizing: border-box;
        background: var(--ate-menu-bg);
        border: 1px solid var(--ate-menu-border);
        border-radius: var(--ate-menu-border-radius, 12px);
        box-shadow: var(--ate-menu-shadow);
        padding: var(--ate-menu-padding);
        max-height: 320px;
        overflow-y: auto;
        min-width: 280px;
        outline: none;
        animation: slashMenuFadeIn 0.2s cubic-bezier(0, 0, 0.2, 1);
        scrollbar-width: thin;
        scrollbar-color: var(--ate-scrollbar-thumb) var(--ate-scrollbar-track);
      }

      .slash-commands-menu::-webkit-scrollbar {
        width: var(--ate-scrollbar-width);
      }

      .slash-commands-menu::-webkit-scrollbar-track {
        background: var(--ate-scrollbar-track);
      }

      .slash-commands-menu::-webkit-scrollbar-thumb {
        background: var(--ate-scrollbar-thumb);
        border: 3px solid transparent;
        background-clip: content-box;
        border-radius: 10px;
      }

      .slash-commands-menu::-webkit-scrollbar-thumb:hover {
        background: var(--ate-scrollbar-thumb-hover);
        background-clip: content-box;
      }

      @keyframes slashMenuFadeIn {
        from {
          opacity: 0;
          transform: translateY(4px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      .slash-command-item {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: var(--ate-menu-padding);
        border-radius: var(--ate-menu-border-radius, 8px);
        cursor: pointer;
        transition: all 0.15s ease;
        border: var(--ate-border-width, 1px) solid transparent;
        outline: none;
        margin-bottom: 2px;
      }

      .slash-command-item:last-child {
        margin-bottom: 0;
      }

      .slash-command-item:hover {
        background: var(--ate-surface-secondary);
      }

      .slash-command-item.selected {
        background: var(--ate-primary-light);
        border-color: var(--ate-primary-light-alpha);
      }

      .slash-command-icon {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 32px;
        height: 32px;
        background: var(--ate-surface-tertiary);
        border-radius: var(--ate-sub-border-radius, 8px);
        color: var(--ate-primary);
        flex-shrink: 0;
        transition: all 0.15s ease;
      }

      .slash-command-item.selected .slash-command-icon {
        background: var(--ate-primary);
        color: var(--ate-primary-contrast, #ffffff);
      }

      .slash-command-icon .ate-icon {
        font-size: 18px;
      }

      .slash-command-content {
        flex: 1;
        min-width: 0;
      }

      .slash-command-title {
        font-weight: 500;
        color: var(--ate-text);
        font-size: 14px;
        margin-bottom: 1px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .slash-command-description {
        color: var(--ate-text-secondary);
        font-size: 11px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    `,
  ],
})
export class AteSlashCommandsComponent implements AfterViewInit, OnDestroy {
  readonly i18nService = inject(AteEditorI18n);
  editor = input.required<Editor>();
  config = input<AteCustomSlashCommands | undefined>(undefined);

  menuRef = viewChild.required<ElementRef<HTMLDivElement>>("menuRef");

  private tippyInstance: TippyInstance | null = null;
  private editorCommands = inject(AteEditorCommandsService);

  // Local state
  private isActive = false;
  private currentQuery = signal("");
  private menuVersion = signal(0);
  private slashRange: { from: number; to: number } | null = null;
  private pointerMovedSinceOpen = false;
  private openPointerPos: { x: number; y: number } | null = null;

  // Signal for selected index
  selectedIndex = signal(0);

  // Toolbar interaction state (from centralized service)
  private readonly isToolbarInteracting = this.editorCommands.isToolbarInteracting;

  filterPlaceholderText = computed(() => {
    return this.i18nService.slashCommands().filterPlaceholder || "Filter...";
  });

  commands = computed(() => {
    const config = this.config();
    if (config && config.commands) {
      return config.commands;
    }

    // Fallback to default native commands
    return createDefaultSlashCommands(this.i18nService, this.editorCommands);
  });

  filteredCommands = computed(() => {
    this.menuVersion();
    const editor = this.editor();
    const query = this.currentQuery().toLowerCase();
    const commands = this.commands().filter(
      command => !command.isAvailable || command.isAvailable(editor)
    );

    if (!query) {
      return commands;
    }

    return commands.filter(
      command =>
        command.title.toLowerCase().includes(query) ||
        command.description.toLowerCase().includes(query) ||
        command.keywords.some(keyword => keyword.toLowerCase().includes(query))
    );
  });

  constructor() {
    effect(() => {
      const ed = this.editor();
      if (!ed) {
        return;
      }

      // Clean up old listeners
      ed.off("selectionUpdate", this.updateMenu);
      ed.off("transaction", this.updateMenu);
      ed.off("focus", this.updateMenu);
      ed.off("blur", this.handleBlur);

      // Add new listeners
      ed.on("selectionUpdate", this.updateMenu);
      ed.on("transaction", this.updateMenu);
      ed.on("focus", this.updateMenu);
      ed.on("blur", this.handleBlur);

      // Use ProseMirror plugin system to intercept keys
      this.addKeyboardPlugin(ed);

      // updateMenu() will be called automatically when editor is ready
    }, ATE_EFFECT_OPTIONS);
  }

  ngAfterViewInit() {
    this.initTippy();
  }

  ngOnDestroy() {
    const ed = this.editor();
    if (ed) {
      ed.off("selectionUpdate", this.updateMenu);
      ed.off("transaction", this.updateMenu);
      ed.off("focus", this.updateMenu);
      ed.off("blur", this.handleBlur);
    }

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

    if (this.tippyInstance) {
      this.tippyInstance.destroy();
    }

    this.tippyInstance = tippy(document.body, {
      content: nativeElement,
      trigger: "manual",
      placement: "bottom-start",
      theme: "slash-menu",
      appendTo: _ref => {
        // Always try to climb up to editor host to inherit CSS variables
        const host = (this.editor().options.element as HTMLElement).closest(
          "angular-tiptap-editor"
        );
        return host || document.body;
      },
      interactive: true,
      arrow: false,
      offset: [0, 8],
      hideOnClick: true,
      plugins: [sticky],
      sticky: false,
      getReferenceClientRect: () => this.getSlashRect(),
      // Improve positioning with scroll
      popperOptions: {
        modifiers: [
          {
            name: "preventOverflow",
            options: {
              boundary: (this.editor().options.element as HTMLElement) || document.body,
              padding: 8,
            },
          },
          {
            name: "flip",
            options: {
              fallbackPlacements: ["top-start", "bottom-end", "top-end"],
            },
          },
          {
            name: "hide",
          },
        ],
      },
    });

    // Initial check after Tippy is initialized
    this.updateMenu();
  }

  private getSlashRect(): DOMRect {
    const ed = this.editor();
    if (!ed || !this.slashRange) {
      return new DOMRect(-9999, -9999, 0, 0);
    }

    try {
      // Use ProseMirror coordinates for better precision
      const coords = ed.view.coordsAtPos(this.slashRange.from);
      return new DOMRect(coords.left, coords.top, 0, coords.bottom - coords.top);
    } catch (error) {
      console.warn("Error calculating coordinates:", error);
      // Fallback to window.getSelection
      const selection = typeof window !== "undefined" ? window.getSelection() : null;
      if (!selection || selection.rangeCount === 0) {
        return new DOMRect(-9999, -9999, 0, 0);
      }
      const range = selection.getRangeAt(0);
      return range.getBoundingClientRect();
    }
  }

  updateMenu = () => {
    const ed = this.editor();
    if (!ed) {
      return;
    }

    const { from } = ed.state.selection;

    // Check if '/' was typed at the beginning of a line or after a space
    const textBefore = ed.state.doc.textBetween(Math.max(0, from - 20), from, "\n");
    const slashMatch = textBefore.match(/(?:^|\s)\/([^/\s]*)$/);

    if (slashMatch) {
      const query = slashMatch[1] || "";
      const wasActive = this.isActive;

      this.currentQuery.set(query);
      this.menuVersion.update(v => v + 1);
      this.slashRange = {
        from: from - slashMatch[0].length + slashMatch[0].indexOf("/"),
        to: from,
      };

      // Reset index if menu just became active
      if (!wasActive) {
        this.selectedIndex.set(0);
      }

      this.isActive = true;

      if (this.isToolbarInteracting()) {
        this.hideTippy();
      } else {
        this.showTippy();
      }
    } else {
      this.isActive = false;
      this.hideTippy();
    }
  };

  handleBlur = () => {
    setTimeout(() => this.hideTippy(), 100);
  };

  private scrollToSelected() {
    // Scroll to the selected element
    const menuEl = this.menuRef()?.nativeElement;
    if (menuEl) {
      const selectedItem = menuEl.querySelector(".slash-command-item.selected") as HTMLElement;
      if (selectedItem) {
        selectedItem.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    }
  }

  onItemMouseMove(index: number, event: MouseEvent) {
    if (!this.pointerMovedSinceOpen) {
      if (!this.openPointerPos) {
        this.openPointerPos = { x: event.clientX, y: event.clientY };
        return;
      }
      if (
        Math.abs(event.clientX - this.openPointerPos.x) < 3 &&
        Math.abs(event.clientY - this.openPointerPos.y) < 3
      ) {
        return;
      }
      this.pointerMovedSinceOpen = true;
    }
    if (this.selectedIndex() !== index) {
      this.selectedIndex.set(index);
    }
  }

  private showTippy() {
    if (!this.tippyInstance || this.filteredCommands().length === 0) {
      return;
    }
    if (!this.tippyInstance.state.isVisible) {
      this.pointerMovedSinceOpen = false;
      this.openPointerPos = null;
    }

    const menuEl = this.menuRef()?.nativeElement;
    if (menuEl && typeof window !== "undefined") {
      const rect = this.getSlashRect();
      const vv = window.visualViewport;
      const viewportTop = vv ? vv.offsetTop : 0;
      const viewportBottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
      const spaceBelow = viewportBottom - rect.bottom - SLASH_MENU_VIEWPORT_MARGIN_PX;
      const spaceAbove = rect.top - viewportTop - SLASH_MENU_VIEWPORT_MARGIN_PX;
      const available =
        spaceBelow >= SLASH_MENU_MIN_BELOW_HEIGHT_PX || spaceBelow >= spaceAbove
          ? spaceBelow
          : spaceAbove;
      const maxHeight = Math.max(
        SLASH_MENU_MIN_HEIGHT_PX,
        Math.min(SLASH_MENU_MAX_HEIGHT_PX, Math.floor(available))
      );
      menuEl.style.maxHeight = `${maxHeight}px`;
    }

    this.tippyInstance.setProps({ sticky: "reference" });
    this.tippyInstance.show();
    this.tippyInstance.popperInstance?.forceUpdate();
  }

  private hideTippy() {
    if (this.tippyInstance) {
      this.tippyInstance.setProps({ sticky: false });
      this.tippyInstance.hide();
    }
  }

  executeCommand(command: AteSlashCommandItem) {
    const ed = this.editor();
    if (!ed || !this.slashRange) {
      return;
    }

    // Remove slash text ("/")
    const { tr } = ed.state;
    tr.delete(this.slashRange.from, this.slashRange.to);
    ed.view.dispatch(tr);

    // Hide menu immediately
    this.hideTippy();
    this.isActive = false;

    // Give focus back to editor and execute command right away: ProseMirror updates the DOM synchronously
    // on dispatch, and any delay lets keys typed in the meantime land in the paragraph the "/" was typed in
    ed.commands.focus();
    command.command(ed);
  }

  private addKeyboardPlugin(ed: Editor) {
    // Add a ProseMirror plugin to intercept keyboard events
    const keyboardPlugin = new Plugin({
      key: new PluginKey("slash-commands-keyboard"),
      props: {
        decorations: state => {
          const { from } = state.selection;
          const textBefore = state.doc.textBetween(Math.max(0, from - 20), from, "\n");
          const slashMatch = textBefore.match(/(?:^|\s)\/([^/\s]*)$/);

          if (!slashMatch) {
            return DecorationSet.empty;
          }

          const slashPos = from - slashMatch[0].length + slashMatch[0].indexOf("/");
          const query = slashMatch[1] || "";
          const isEmpty = !query;
          const placeholder = this.filterPlaceholderText();
          const decorationId = `id_${slashPos}_${from}`;

          return DecorationSet.create(state.doc, [
            Decoration.inline(slashPos, from, {
              "data-decoration-id": decorationId,
              "data-decoration-content": placeholder,
              class: `ate-slash-decoration ${isEmpty ? "is-empty" : ""}`,
            }),
          ]);
        },
        handleKeyDown: (view: EditorView, event: KeyboardEvent) => {
          // Only handle if menu is active
          if (!this.isActive || this.filteredCommands().length === 0) {
            return false;
          }

          switch (event.key) {
            case "ArrowDown": {
              event.preventDefault();
              const nextIndex = (this.selectedIndex() + 1) % this.filteredCommands().length;
              this.selectedIndex.set(nextIndex);
              this.scrollToSelected();
              return true;
            }
            case "ArrowUp": {
              event.preventDefault();
              const prevIndex =
                this.selectedIndex() === 0
                  ? this.filteredCommands().length - 1
                  : this.selectedIndex() - 1;
              this.selectedIndex.set(prevIndex);
              this.scrollToSelected();
              return true;
            }
            case "Enter": {
              event.preventDefault();
              const selectedCommand = this.filteredCommands()[this.selectedIndex()];
              if (selectedCommand) {
                this.executeCommand(selectedCommand);
              }
              return true;
            }
            case "Escape": {
              event.preventDefault();
              this.isActive = false;
              this.hideTippy();
              // Remove typed "/"
              if (this.slashRange) {
                const { tr } = view.state;
                tr.delete(this.slashRange.from, this.slashRange.to);
                view.dispatch(tr);
              }
              return true;
            }
          }

          return false;
        },
      },
    });

    // Add plugin to editor
    ed.view.updateState(
      ed.view.state.reconfigure({
        plugins: [keyboardPlugin, ...ed.view.state.plugins],
      })
    );
  }
}
