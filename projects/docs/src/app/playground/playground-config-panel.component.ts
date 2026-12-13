import {
  Component,
  computed,
  ElementRef,
  inject,
  model,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { DomSanitizer, SafeHtml } from "@angular/platform-browser";
import {
  AteAutofocusMode,
  AteBlockControlsMode,
  AteIconName,
  AtePasteMode,
  AteTocVariant,
} from "angular-tiptap-editor";
import {
  BUBBLE_MENU_ITEM_LIST,
  CELL_BUBBLE_MENU_ITEM_LIST,
  getConfigTabDirtyFlags,
  IMAGE_BUBBLE_MENU_ITEM_LIST,
  PlaygroundItemIcon,
  PlaygroundStudioState,
  SLASH_COMMAND_ITEM_LIST,
  TABLE_BUBBLE_MENU_ITEM_LIST,
  TOOLBAR_ITEM_LIST,
} from "./playground-code-gen";
import { getIconPreviewSvg } from "./playground-icons";

type MenuDropdownKey =
  | "toolbar"
  | "bubble"
  | "imageBubble"
  | "tableBubble"
  | "cellBubble"
  | "slash";
type ConfigTabKey = "menus" | "extensions" | "layout" | "behavior";

const EXTRA_ITEM_SVGS: Record<"fontFamily" | "fontSize" | "blockType" | "separator", string> = {
  fontFamily:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h3m-1.5 0V4l6 16m-4.5-6h6"/><path d="M16 14a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm3 0v6"/></svg>',
  fontSize:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7V4h10v3"/><path d="M9 4v16"/><path d="M15 12h6"/><path d="M18 12v8"/></svg>',
  blockType:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 4v16"/><path d="M17 4v16"/><path d="M19 4H9.5a4.5 4.5 0 0 0 0 9H13"/></svg>',
  separator:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="4" x2="12" y2="20"/></svg>',
};

@Component({
  selector: "app-playground-config-panel",
  standalone: true,
  imports: [CommonModule],
  template: `
    <aside
      class="studio-drawer right"
      aria-label="Editor configuration"
      data-testid="studio-config-panel">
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
            <line x1="4" x2="4" y1="21" y2="14" />
            <line x1="4" x2="4" y1="10" y2="3" />
            <line x1="12" x2="12" y1="21" y2="12" />
            <line x1="12" x2="12" y1="8" y2="3" />
            <line x1="20" x2="20" y1="21" y2="16" />
            <line x1="20" x2="20" y1="12" y2="3" />
            <line x1="2" x2="6" y1="14" y2="14" />
            <line x1="10" x2="14" y1="8" y2="8" />
            <line x1="18" x2="22" y1="16" y2="16" />
          </svg>
          <span>Configuration</span>
        </div>

        <div class="head-actions">
          <button
            type="button"
            class="reset-link"
            data-testid="config-reset-btn"
            (click)="resetConfig.emit()">
            Reset
          </button>
          <button
            type="button"
            class="drawer-close"
            aria-label="Close config panel"
            (click)="closed.emit()">
            ×
          </button>
        </div>
      </div>

      <div class="drawer-tabs" role="tablist" aria-label="Configuration sections">
        @for (tab of tabs; track tab.key) {
          <button
            type="button"
            role="tab"
            class="drawer-tab"
            [attr.data-testid]="'config-tab-' + tab.key"
            [class.active]="activeTab() === tab.key"
            [attr.aria-selected]="activeTab() === tab.key"
            (click)="setTab(tab.key)">
            <span>{{ tab.label }}</span>
            @if (dirtyTabs()[tab.key]) {
              <span class="tab-dot" aria-hidden="true" title="Modified from defaults"></span>
            }
          </button>
        }
      </div>

      <div #drawerScroll class="drawer-scroll" role="tabpanel" [attr.aria-label]="activeTabLabel()">
        @switch (activeTab()) {
          @case ("menus") {
            <div class="tab-stack" [class.is-disabled]="editingLocked()">
              <!-- Toolbar -->
              <div class="menu-card" [class.enabled]="state().showToolbar">
                <div class="menu-card-head">
                  <button
                    type="button"
                    class="menu-expand-btn"
                    data-testid="expand-toolbar-items"
                    [disabled]="!state().showToolbar"
                    [attr.aria-expanded]="openMenus().toolbar"
                    (click)="toggleMenu('toolbar')">
                    <svg
                      class="chevron"
                      [class.open]="openMenus().toolbar && state().showToolbar"
                      viewBox="0 0 12 12"
                      width="11"
                      height="11"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.8"
                      aria-hidden="true">
                      <path d="M4.5 3 7.5 6l-3 3" />
                    </svg>
                    <span class="menu-badge-icon" aria-hidden="true">
                      <svg
                        viewBox="0 0 24 24"
                        width="13"
                        height="13"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.9"
                        stroke-linecap="round"
                        stroke-linejoin="round">
                        <rect width="18" height="7" x="3" y="4" rx="2" />
                        <path d="M7 15h10M7 19h6" />
                      </svg>
                    </span>
                    <span class="menu-name">Toolbar</span>
                    <span class="count-pill">{{ toolbarCount() }}</span>
                  </button>
                  <span class="pg-switch" [class.is-on]="state().showToolbar">
                    <input
                      type="checkbox"
                      aria-label="Show toolbar"
                      data-testid="toggle-show-toolbar"
                      [checked]="state().showToolbar"
                      (change)="toggleBool('showToolbar')" />
                    <span class="pg-switch-track" aria-hidden="true">
                      <span class="pg-switch-thumb"></span>
                    </span>
                  </span>
                </div>

                @if (state().showToolbar) {
                  <label class="sub-toggle">
                    <span class="sub-toggle-copy">
                      <span>Floating toolbar</span>
                      <span class="micro-hint">Sticks above selection instead of top bar</span>
                    </span>
                    <span class="pg-switch" [class.is-on]="state().floatingToolbar">
                      <input
                        type="checkbox"
                        [checked]="state().floatingToolbar"
                        (change)="toggleBool('floatingToolbar')" />
                      <span class="pg-switch-track" aria-hidden="true">
                        <span class="pg-switch-thumb"></span>
                      </span>
                    </span>
                  </label>

                  @if (openMenus().toolbar) {
                    <div class="items-grid" data-testid="toolbar-items-grid">
                      @for (item of toolbarItems; track item.key) {
                        <label class="item-chip" [class.is-on]="state().toolbar[item.key]">
                          <input
                            type="checkbox"
                            class="sr-check"
                            [checked]="state().toolbar[item.key]"
                            (change)="toggleMapItem('toolbar', item.key)" />
                          <span
                            class="item-chip-icon"
                            [innerHTML]="itemIconSvgs()[item.icon]"
                            aria-hidden="true"></span>
                          <span class="item-chip-label">{{ item.label }}</span>
                        </label>
                      }
                    </div>
                  }
                }
              </div>

              <!-- Text Bubble Menu -->
              <div class="menu-card" [class.enabled]="state().showBubbleMenu">
                <div class="menu-card-head">
                  <button
                    type="button"
                    class="menu-expand-btn"
                    data-testid="expand-bubble-items"
                    [disabled]="!state().showBubbleMenu"
                    [attr.aria-expanded]="openMenus().bubble"
                    (click)="toggleMenu('bubble')">
                    <svg
                      class="chevron"
                      [class.open]="openMenus().bubble && state().showBubbleMenu"
                      viewBox="0 0 12 12"
                      width="11"
                      height="11"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.8"
                      aria-hidden="true">
                      <path d="M4.5 3 7.5 6l-3 3" />
                    </svg>
                    <span class="menu-badge-icon" aria-hidden="true">
                      <svg
                        viewBox="0 0 24 24"
                        width="13"
                        height="13"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.9"
                        stroke-linecap="round"
                        stroke-linejoin="round">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                      </svg>
                    </span>
                    <span class="menu-name">Text Bubble Menu</span>
                    <span class="count-pill">{{ bubbleCount() }}</span>
                  </button>
                  <span class="pg-switch" [class.is-on]="state().showBubbleMenu">
                    <input
                      type="checkbox"
                      aria-label="Show text bubble menu"
                      data-testid="toggle-show-bubble"
                      [checked]="state().showBubbleMenu"
                      (change)="toggleBool('showBubbleMenu')" />
                    <span class="pg-switch-track" aria-hidden="true">
                      <span class="pg-switch-thumb"></span>
                    </span>
                  </span>
                </div>

                @if (state().showBubbleMenu && openMenus().bubble) {
                  <div class="items-grid" data-testid="bubble-items-grid">
                    @for (item of bubbleItems; track item.key) {
                      <label class="item-chip" [class.is-on]="state().bubbleMenu[item.key]">
                        <input
                          type="checkbox"
                          class="sr-check"
                          [checked]="state().bubbleMenu[item.key]"
                          (change)="toggleMapItem('bubbleMenu', item.key)" />
                        <span
                          class="item-chip-icon"
                          [innerHTML]="itemIconSvgs()[item.icon]"
                          aria-hidden="true"></span>
                        <span class="item-chip-label">{{ item.label }}</span>
                      </label>
                    }
                    <label
                      class="item-chip is-custom"
                      [class.is-on]="state().customBubbleWrapCallout">
                      <input
                        type="checkbox"
                        class="sr-check"
                        [checked]="state().customBubbleWrapCallout"
                        (change)="toggleBool('customBubbleWrapCallout')" />
                      <span class="item-chip-icon" aria-hidden="true">
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="2"
                          stroke-linecap="round"
                          stroke-linejoin="round">
                          <path
                            d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
                        </svg>
                      </span>
                      <span class="item-chip-label">Wrap in Callout (custom)</span>
                    </label>
                  </div>
                }
              </div>

              <!-- Image Bubble Menu -->
              <div class="menu-card" [class.enabled]="state().showImageBubbleMenu">
                <div class="menu-card-head">
                  <button
                    type="button"
                    class="menu-expand-btn"
                    data-testid="expand-image-bubble-items"
                    [disabled]="!state().showImageBubbleMenu"
                    [attr.aria-expanded]="openMenus().imageBubble"
                    (click)="toggleMenu('imageBubble')">
                    <svg
                      class="chevron"
                      [class.open]="openMenus().imageBubble && state().showImageBubbleMenu"
                      viewBox="0 0 12 12"
                      width="11"
                      height="11"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.8"
                      aria-hidden="true">
                      <path d="M4.5 3 7.5 6l-3 3" />
                    </svg>
                    <span class="menu-badge-icon" aria-hidden="true">
                      <svg
                        viewBox="0 0 24 24"
                        width="13"
                        height="13"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.9"
                        stroke-linecap="round"
                        stroke-linejoin="round">
                        <rect width="18" height="18" x="3" y="3" rx="2" />
                        <circle cx="9" cy="9" r="2" />
                        <path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />
                      </svg>
                    </span>
                    <span class="menu-name">Image Bubble Menu</span>
                    <span class="count-pill">{{ imageBubbleCount() }}</span>
                  </button>
                  <span class="pg-switch" [class.is-on]="state().showImageBubbleMenu">
                    <input
                      type="checkbox"
                      aria-label="Show image bubble menu"
                      data-testid="toggle-show-image-bubble"
                      [checked]="state().showImageBubbleMenu"
                      (change)="toggleBool('showImageBubbleMenu')" />
                    <span class="pg-switch-track" aria-hidden="true">
                      <span class="pg-switch-thumb"></span>
                    </span>
                  </span>
                </div>

                <label class="sub-toggle">
                  <span>Multi-select images</span>
                  <span class="pg-switch" [class.is-on]="state().enableImageMultiSelect">
                    <input
                      type="checkbox"
                      [checked]="state().enableImageMultiSelect"
                      (change)="toggleBool('enableImageMultiSelect')" />
                    <span class="pg-switch-track" aria-hidden="true">
                      <span class="pg-switch-thumb"></span>
                    </span>
                  </span>
                </label>

                @if (state().showImageBubbleMenu && openMenus().imageBubble) {
                  <div class="items-grid" data-testid="image-bubble-items-grid">
                    @for (item of imageBubbleItems; track item.key) {
                      <label class="item-chip" [class.is-on]="state().imageBubbleMenu[item.key]">
                        <input
                          type="checkbox"
                          class="sr-check"
                          [checked]="state().imageBubbleMenu[item.key]"
                          (change)="toggleMapItem('imageBubbleMenu', item.key)" />
                        <span
                          class="item-chip-icon"
                          [innerHTML]="itemIconSvgs()[item.icon]"
                          aria-hidden="true"></span>
                        <span class="item-chip-label">{{ item.label }}</span>
                      </label>
                    }
                  </div>
                }
              </div>

              <!-- Table Bubble Menu -->
              <div class="menu-card" [class.enabled]="state().showTableMenu">
                <div class="menu-card-head">
                  <button
                    type="button"
                    class="menu-expand-btn"
                    data-testid="expand-table-bubble-items"
                    [disabled]="!state().showTableMenu"
                    [attr.aria-expanded]="openMenus().tableBubble"
                    (click)="toggleMenu('tableBubble')">
                    <svg
                      class="chevron"
                      [class.open]="openMenus().tableBubble && state().showTableMenu"
                      viewBox="0 0 12 12"
                      width="11"
                      height="11"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.8"
                      aria-hidden="true">
                      <path d="M4.5 3 7.5 6l-3 3" />
                    </svg>
                    <span class="menu-badge-icon" aria-hidden="true">
                      <svg
                        viewBox="0 0 24 24"
                        width="13"
                        height="13"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.9"
                        stroke-linecap="round"
                        stroke-linejoin="round">
                        <rect width="18" height="18" x="3" y="3" rx="2" />
                        <path d="M3 9h18M9 21V9" />
                      </svg>
                    </span>
                    <span class="menu-name">Table Bubble Menu</span>
                    <span class="count-pill">{{ tableBubbleCount() }}</span>
                  </button>
                  <span class="pg-switch" [class.is-on]="state().showTableMenu">
                    <input
                      type="checkbox"
                      aria-label="Show table bubble menu"
                      data-testid="toggle-show-table-bubble"
                      [checked]="state().showTableMenu"
                      (change)="toggleBool('showTableMenu')" />
                    <span class="pg-switch-track" aria-hidden="true">
                      <span class="pg-switch-thumb"></span>
                    </span>
                  </span>
                </div>

                @if (state().showTableMenu && openMenus().tableBubble) {
                  <div class="items-grid" data-testid="table-bubble-items-grid">
                    @for (item of tableBubbleItems; track item.key) {
                      <label class="item-chip" [class.is-on]="state().tableBubbleMenu[item.key]">
                        <input
                          type="checkbox"
                          class="sr-check"
                          [checked]="state().tableBubbleMenu[item.key]"
                          (change)="toggleMapItem('tableBubbleMenu', item.key)" />
                        <span
                          class="item-chip-icon"
                          [innerHTML]="itemIconSvgs()[item.icon]"
                          aria-hidden="true"></span>
                        <span class="item-chip-label">{{ item.label }}</span>
                      </label>
                    }
                  </div>
                }
              </div>

              <!-- Cell Bubble Menu -->
              <div class="menu-card" [class.enabled]="state().showCellMenu">
                <div class="menu-card-head">
                  <button
                    type="button"
                    class="menu-expand-btn"
                    data-testid="expand-cell-bubble-items"
                    [disabled]="!state().showCellMenu"
                    [attr.aria-expanded]="openMenus().cellBubble"
                    (click)="toggleMenu('cellBubble')">
                    <svg
                      class="chevron"
                      [class.open]="openMenus().cellBubble && state().showCellMenu"
                      viewBox="0 0 12 12"
                      width="11"
                      height="11"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.8"
                      aria-hidden="true">
                      <path d="M4.5 3 7.5 6l-3 3" />
                    </svg>
                    <span class="menu-badge-icon" aria-hidden="true">
                      <svg
                        viewBox="0 0 24 24"
                        width="13"
                        height="13"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.9"
                        stroke-linecap="round"
                        stroke-linejoin="round">
                        <path d="M12 21v-6M12 9V3M3 15h18M3 9h18" />
                        <rect width="18" height="18" x="3" y="3" rx="2" />
                      </svg>
                    </span>
                    <span class="menu-name">Cell Bubble Menu</span>
                    <span class="count-pill">{{ cellBubbleCount() }}</span>
                  </button>
                  <span class="pg-switch" [class.is-on]="state().showCellMenu">
                    <input
                      type="checkbox"
                      aria-label="Show cell bubble menu"
                      data-testid="toggle-show-cell-bubble"
                      [checked]="state().showCellMenu"
                      (change)="toggleBool('showCellMenu')" />
                    <span class="pg-switch-track" aria-hidden="true">
                      <span class="pg-switch-thumb"></span>
                    </span>
                  </span>
                </div>

                @if (state().showCellMenu && openMenus().cellBubble) {
                  <div class="items-grid" data-testid="cell-bubble-items-grid">
                    @for (item of cellBubbleItems; track item.key) {
                      <label class="item-chip" [class.is-on]="state().cellBubbleMenu[item.key]">
                        <input
                          type="checkbox"
                          class="sr-check"
                          [checked]="state().cellBubbleMenu[item.key]"
                          (change)="toggleMapItem('cellBubbleMenu', item.key)" />
                        <span
                          class="item-chip-icon"
                          [innerHTML]="itemIconSvgs()[item.icon]"
                          aria-hidden="true"></span>
                        <span class="item-chip-label">{{ item.label }}</span>
                      </label>
                    }
                  </div>
                }
              </div>

              <!-- Slash Commands -->
              <div class="menu-card" [class.enabled]="state().enableSlashCommands">
                <div class="menu-card-head">
                  <button
                    type="button"
                    class="menu-expand-btn"
                    data-testid="expand-slash-items"
                    [disabled]="!state().enableSlashCommands"
                    [attr.aria-expanded]="openMenus().slash"
                    (click)="toggleMenu('slash')">
                    <svg
                      class="chevron"
                      [class.open]="openMenus().slash && state().enableSlashCommands"
                      viewBox="0 0 12 12"
                      width="11"
                      height="11"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.8"
                      aria-hidden="true">
                      <path d="M4.5 3 7.5 6l-3 3" />
                    </svg>
                    <kbd class="mini-kbd" aria-hidden="true">/</kbd>
                    <span class="menu-name">Slash Commands</span>
                    <span class="count-pill">{{ slashCount() }}</span>
                  </button>
                  <span class="pg-switch" [class.is-on]="state().enableSlashCommands">
                    <input
                      type="checkbox"
                      aria-label="Enable slash commands"
                      data-testid="toggle-slash-commands"
                      [checked]="state().enableSlashCommands"
                      (change)="toggleBool('enableSlashCommands')" />
                    <span class="pg-switch-track" aria-hidden="true">
                      <span class="pg-switch-thumb"></span>
                    </span>
                  </span>
                </div>

                @if (state().enableSlashCommands && openMenus().slash) {
                  <div class="items-grid" data-testid="slash-items-grid">
                    @for (item of slashItems; track item.key) {
                      <label class="item-chip" [class.is-on]="state().slashCommands[item.key]">
                        <input
                          type="checkbox"
                          class="sr-check"
                          [checked]="state().slashCommands[item.key]"
                          (change)="toggleMapItem('slashCommands', item.key)" />
                        <span
                          class="item-chip-icon"
                          [innerHTML]="itemIconSvgs()[item.icon]"
                          aria-hidden="true"></span>
                        <span class="item-chip-label">{{ item.label }}</span>
                      </label>
                    }
                    <label class="item-chip is-custom" [class.is-on]="state().customSlashDocs">
                      <input
                        type="checkbox"
                        class="sr-check"
                        [checked]="state().customSlashDocs"
                        (change)="toggleBool('customSlashDocs')" />
                      <span class="item-chip-icon" aria-hidden="true">
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="2"
                          stroke-linecap="round"
                          stroke-linejoin="round">
                          <rect width="18" height="18" x="3" y="3" rx="3" />
                          <path d="M3 9h18" />
                        </svg>
                      </span>
                      <span class="item-chip-label">Docs blocks (/callout, /card…)</span>
                    </label>
                    <label class="item-chip is-custom" [class.is-on]="state().customSlashMagic">
                      <input
                        type="checkbox"
                        class="sr-check"
                        data-testid="toggle-magic-slash"
                        [checked]="state().customSlashMagic"
                        (change)="toggleBool('customSlashMagic')" />
                      <span class="item-chip-icon" aria-hidden="true">
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="2"
                          stroke-linecap="round"
                          stroke-linejoin="round">
                          <path
                            d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
                        </svg>
                      </span>
                      <span class="item-chip-label">Magic Command (custom)</span>
                    </label>
                  </div>

                  @if (state().customSlashMagic) {
                    <div class="magic-box">
                      <label class="field-caption" for="pg-magic-title">
                        Custom command title
                      </label>
                      <input
                        id="pg-magic-title"
                        type="text"
                        class="text-input"
                        data-testid="magic-title-input"
                        [value]="state().magicCommandTitle"
                        placeholder="Magic Template"
                        (input)="onMagicTitleInput($event)" />
                      <pre
                        class="mini-code"><code>command: (editor) =&gt; editor.commands.insertContent("{{ state().magicCommandTitle || 'Magic Template' }}")</code></pre>
                    </div>
                  }
                }
              </div>
            </div>
          }

          @case ("extensions") {
            <div class="tab-stack" [class.is-disabled]="state().disabled">
              <div class="field-block">
                <span class="field-caption">Block handles</span>
                <div class="seg-group" role="group" aria-label="Block controls mode">
                  @for (opt of blockControlModes; track opt) {
                    <button
                      type="button"
                      class="seg-btn"
                      [class.active]="state().blockControls === opt"
                      (click)="patch('blockControls', opt)">
                      {{ opt }}
                    </button>
                  }
                </div>
              </div>

              <div class="switch-list" [class.is-disabled]="!state().editable">
                <label class="toggle-row">
                  <span class="toggle-copy">
                    <span class="toggle-title">Block shortcuts</span>
                    <span class="micro-hint">
                      Duplicate <kbd>⌘D</kbd>, move <kbd>⇧↑</kbd> <kbd>⇧↓</kbd>
                    </span>
                  </span>
                  <span class="pg-switch" [class.is-on]="state().enableBlockShortcuts">
                    <input
                      type="checkbox"
                      [checked]="state().enableBlockShortcuts"
                      (change)="toggleBool('enableBlockShortcuts')" />
                    <span class="pg-switch-track" aria-hidden="true">
                      <span class="pg-switch-thumb"></span>
                    </span>
                  </span>
                </label>

                <label class="toggle-row">
                  <span class="toggle-copy">
                    <span class="toggle-title">Multi-column layout</span>
                    <span class="micro-hint">
                      Type <kbd>/2col</kbd>–<kbd>/4col</kbd> or drag blocks side-by-side
                    </span>
                  </span>
                  <span class="pg-switch" [class.is-on]="state().enableColumns">
                    <input
                      type="checkbox"
                      [checked]="state().enableColumns"
                      (change)="toggleBool('enableColumns')" />
                    <span class="pg-switch-track" aria-hidden="true">
                      <span class="pg-switch-thumb"></span>
                    </span>
                  </span>
                </label>
              </div>

              <div class="sub-box" [class.is-disabled]="!state().editable">
                <div class="sub-box-title">Tables</div>
                <label class="toggle-row">
                  <span>Sort by column</span>
                  <span class="pg-switch" [class.is-on]="state().enableTableSort">
                    <input
                      type="checkbox"
                      [checked]="state().enableTableSort"
                      (change)="toggleBool('enableTableSort')" />
                    <span class="pg-switch-track" aria-hidden="true">
                      <span class="pg-switch-thumb"></span>
                    </span>
                  </span>
                </label>
                <label class="toggle-row">
                  <span>Filter by column</span>
                  <span class="pg-switch" [class.is-on]="state().enableTableFilter">
                    <input
                      type="checkbox"
                      [checked]="state().enableTableFilter"
                      (change)="toggleBool('enableTableFilter')" />
                    <span class="pg-switch-track" aria-hidden="true">
                      <span class="pg-switch-thumb"></span>
                    </span>
                  </span>
                </label>
                <label class="toggle-row">
                  <span>Row &amp; column handles</span>
                  <span class="pg-switch" [class.is-on]="state().enableTableHandles">
                    <input
                      type="checkbox"
                      [checked]="state().enableTableHandles"
                      (change)="toggleBool('enableTableHandles')" />
                    <span class="pg-switch-track" aria-hidden="true">
                      <span class="pg-switch-thumb"></span>
                    </span>
                  </span>
                </label>
              </div>

              <div class="sub-box" [class.is-disabled]="!state().editable">
                <div class="sub-box-title">Paste Handling</div>
                <div class="field-block">
                  <span class="field-caption">Word / Excel (office)</span>
                  <div class="seg-group">
                    @for (mode of pasteModes; track mode) {
                      <button
                        type="button"
                        class="seg-btn"
                        [class.active]="state().pasteOffice === mode"
                        (click)="patch('pasteOffice', mode)">
                        {{ mode }}
                      </button>
                    }
                  </div>
                </div>
                <div class="field-block">
                  <span class="field-caption">Google Docs / Web (external)</span>
                  <div class="seg-group">
                    @for (mode of pasteModes; track mode) {
                      <button
                        type="button"
                        class="seg-btn"
                        [class.active]="state().pasteExternal === mode"
                        (click)="patch('pasteExternal', mode)">
                        {{ mode }}
                      </button>
                    }
                  </div>
                </div>
                <label class="toggle-row">
                  <span>Markdown clipboard paste</span>
                  <span class="pg-switch" [class.is-on]="state().pasteMarkdown">
                    <input
                      type="checkbox"
                      [checked]="state().pasteMarkdown"
                      (change)="toggleBool('pasteMarkdown')" />
                    <span class="pg-switch-track" aria-hidden="true">
                      <span class="pg-switch-thumb"></span>
                    </span>
                  </span>
                </label>
              </div>

              <div class="sub-box">
                <div class="sub-box-head">
                  <span class="sub-box-title">Table of Contents</span>
                  <span class="pg-switch" [class.is-on]="state().toc.enabled">
                    <input
                      type="checkbox"
                      aria-label="Enable table of contents"
                      [checked]="state().toc.enabled"
                      (change)="patchToc('enabled', !state().toc.enabled)" />
                    <span class="pg-switch-track" aria-hidden="true">
                      <span class="pg-switch-thumb"></span>
                    </span>
                  </span>
                </div>

                @if (state().toc.enabled) {
                  <label class="toggle-row">
                    <span>Floating rail</span>
                    <span class="pg-switch" [class.is-on]="state().toc.floating">
                      <input
                        type="checkbox"
                        [checked]="state().toc.floating"
                        (change)="patchToc('floating', !state().toc.floating)" />
                      <span class="pg-switch-track" aria-hidden="true">
                        <span class="pg-switch-thumb"></span>
                      </span>
                    </span>
                  </label>
                  <label class="toggle-row">
                    <span>Show header title</span>
                    <span class="pg-switch" [class.is-on]="state().toc.showTitle">
                      <input
                        type="checkbox"
                        [checked]="state().toc.showTitle"
                        (change)="patchToc('showTitle', !state().toc.showTitle)" />
                      <span class="pg-switch-track" aria-hidden="true">
                        <span class="pg-switch-thumb"></span>
                      </span>
                    </span>
                  </label>

                  @if (state().toc.floating) {
                    <label class="toggle-row">
                      <span>Hover expand</span>
                      <span class="pg-switch" [class.is-on]="state().toc.hoverExpand">
                        <input
                          type="checkbox"
                          [checked]="state().toc.hoverExpand"
                          (change)="patchToc('hoverExpand', !state().toc.hoverExpand)" />
                        <span class="pg-switch-track" aria-hidden="true">
                          <span class="pg-switch-thumb"></span>
                        </span>
                      </span>
                    </label>

                    <div class="field-block">
                      <span class="field-caption">Position mode</span>
                      <div class="seg-group">
                        <button
                          type="button"
                          class="seg-btn"
                          [class.active]="state().toc.positionMode === 'fixed'"
                          (click)="patchToc('positionMode', 'fixed')">
                          fixed
                        </button>
                        <button
                          type="button"
                          class="seg-btn"
                          [class.active]="state().toc.positionMode === 'absolute'"
                          (click)="patchToc('positionMode', 'absolute')">
                          absolute
                        </button>
                      </div>
                    </div>

                    <div class="field-block">
                      <span class="field-caption">Floating side</span>
                      <div class="seg-group">
                        <button
                          type="button"
                          class="seg-btn"
                          [class.active]="state().toc.position === 'left'"
                          (click)="patchToc('position', 'left')">
                          left
                        </button>
                        <button
                          type="button"
                          class="seg-btn"
                          [class.active]="state().toc.position === 'right'"
                          (click)="patchToc('position', 'right')">
                          right
                        </button>
                      </div>
                    </div>
                  }

                  <div class="field-block">
                    <span class="field-caption">Variant</span>
                    <div class="seg-group">
                      @for (v of tocVariants; track v) {
                        <button
                          type="button"
                          class="seg-btn"
                          [class.active]="state().toc.variant === v"
                          (click)="patchToc('variant', v)">
                          {{ v }}
                        </button>
                      }
                    </div>
                  </div>

                  <div class="field-block">
                    <span class="field-caption">Max depth</span>
                    <div class="seg-group">
                      @for (d of tocDepths; track d) {
                        <button
                          type="button"
                          class="seg-btn"
                          [class.active]="state().toc.maxDepth === d"
                          (click)="patchToc('maxDepth', d)">
                          H{{ d }}
                        </button>
                      }
                    </div>
                  </div>
                }
              </div>
            </div>
          }

          @case ("layout") {
            <div class="tab-stack" [class.is-disabled]="state().disabled">
              <div class="switch-list">
                <label class="toggle-row">
                  <span class="toggle-copy">
                    <span class="toggle-title">Seamless mode</span>
                    <span class="micro-hint">Removes outer border and surface chrome</span>
                  </span>
                  <span class="pg-switch" [class.is-on]="state().seamless">
                    <input
                      type="checkbox"
                      data-testid="toggle-seamless"
                      [checked]="state().seamless"
                      (change)="toggleSeamless()" />
                    <span class="pg-switch-track" aria-hidden="true">
                      <span class="pg-switch-thumb"></span>
                    </span>
                  </span>
                </label>

                <label class="toggle-row">
                  <span class="toggle-copy">
                    <span class="toggle-title">Fill container</span>
                    <span class="micro-hint">Stretches editor to parent container height</span>
                  </span>
                  <span class="pg-switch" [class.is-on]="state().fillContainer">
                    <input
                      type="checkbox"
                      data-testid="toggle-fill-container"
                      [checked]="state().fillContainer"
                      (change)="toggleBool('fillContainer')" />
                    <span class="pg-switch-track" aria-hidden="true">
                      <span class="pg-switch-thumb"></span>
                    </span>
                  </span>
                </label>
              </div>

              @if (state().fillContainer) {
                <div class="inline-note">
                  Fixed height is ignored when fillContainer is active. Max height still applies.
                </div>
              }

              <div class="sub-box">
                <div class="sub-box-title">Height</div>

                <!-- Fixed height -->
                <div class="height-row" [class.is-disabled]="state().fillContainer">
                  <div class="height-head">
                    <label class="height-check">
                      <span class="pg-switch" [class.is-on]="state().height !== undefined">
                        <input
                          type="checkbox"
                          [disabled]="state().fillContainer"
                          [checked]="state().height !== undefined"
                          (change)="toggleHeight('height', 320)" />
                        <span class="pg-switch-track" aria-hidden="true">
                          <span class="pg-switch-thumb"></span>
                        </span>
                      </span>
                      <span>Fixed height</span>
                    </label>
                    <span class="slider-val">
                      {{ state().height !== undefined ? state().height + "px" : "auto" }}
                    </span>
                  </div>
                  @if (state().height !== undefined) {
                    <input
                      type="range"
                      class="pg-range"
                      min="150"
                      max="600"
                      step="10"
                      [style.--range-pct]="rangePct(state().height!, 150, 600)"
                      [disabled]="state().fillContainer"
                      [value]="state().height"
                      (input)="onHeightInput('height', $event)" />
                  }
                </div>

                <!-- Min height -->
                <div class="height-row">
                  <div class="height-head">
                    <label class="height-check">
                      <span class="pg-switch" [class.is-on]="state().minHeight !== undefined">
                        <input
                          type="checkbox"
                          [checked]="state().minHeight !== undefined"
                          (change)="toggleHeight('minHeight', 240)" />
                        <span class="pg-switch-track" aria-hidden="true">
                          <span class="pg-switch-thumb"></span>
                        </span>
                      </span>
                      <span>Min height</span>
                    </label>
                    <span class="slider-val">
                      {{ state().minHeight !== undefined ? state().minHeight + "px" : "default" }}
                    </span>
                  </div>
                  @if (state().minHeight !== undefined) {
                    <input
                      type="range"
                      class="pg-range"
                      min="120"
                      max="500"
                      step="10"
                      [style.--range-pct]="rangePct(state().minHeight!, 120, 500)"
                      [value]="state().minHeight"
                      (input)="onHeightInput('minHeight', $event)" />
                  }
                </div>

                <!-- Max height -->
                <div class="height-row">
                  <div class="height-head">
                    <label class="height-check">
                      <span class="pg-switch" [class.is-on]="state().maxHeight !== undefined">
                        <input
                          type="checkbox"
                          [checked]="state().maxHeight !== undefined"
                          (change)="toggleHeight('maxHeight', 420)" />
                        <span class="pg-switch-track" aria-hidden="true">
                          <span class="pg-switch-thumb"></span>
                        </span>
                      </span>
                      <span>Max height</span>
                    </label>
                    <span class="slider-val">
                      {{ state().maxHeight !== undefined ? state().maxHeight + "px" : "none" }}
                    </span>
                  </div>
                  @if (state().maxHeight !== undefined) {
                    <input
                      type="range"
                      class="pg-range"
                      min="200"
                      max="800"
                      step="10"
                      [style.--range-pct]="rangePct(state().maxHeight!, 200, 800)"
                      [value]="state().maxHeight"
                      (input)="onHeightInput('maxHeight', $event)" />
                  }
                </div>
              </div>

              <div class="sub-box" [class.is-disabled]="!state().editable">
                <div class="sub-box-head">
                  <span class="sub-box-title">Footer &amp; Counters</span>
                  <span class="pg-switch" [class.is-on]="state().showFooter">
                    <input
                      type="checkbox"
                      aria-label="Show editor footer"
                      data-testid="toggle-show-footer"
                      [checked]="state().showFooter"
                      (change)="toggleBool('showFooter')" />
                    <span class="pg-switch-track" aria-hidden="true">
                      <span class="pg-switch-thumb"></span>
                    </span>
                  </span>
                </div>

                @if (state().showFooter) {
                  <label class="toggle-row">
                    <span>Word count</span>
                    <span class="pg-switch" [class.is-on]="state().showWordCount">
                      <input
                        type="checkbox"
                        [checked]="state().showWordCount"
                        (change)="toggleBool('showWordCount')" />
                      <span class="pg-switch-track" aria-hidden="true">
                        <span class="pg-switch-thumb"></span>
                      </span>
                    </span>
                  </label>
                  <label class="toggle-row">
                    <span>Character count</span>
                    <span class="pg-switch" [class.is-on]="state().showCharacterCount">
                      <input
                        type="checkbox"
                        [checked]="state().showCharacterCount"
                        (change)="toggleBool('showCharacterCount')" />
                      <span class="pg-switch-track" aria-hidden="true">
                        <span class="pg-switch-thumb"></span>
                      </span>
                    </span>
                  </label>
                  @if (state().showCharacterCount) {
                    <div class="number-row">
                      <label class="field-caption" for="pg-max-chars">Max characters</label>
                      <input
                        id="pg-max-chars"
                        type="number"
                        min="0"
                        class="number-input"
                        data-testid="max-characters-input"
                        [value]="state().maxCharacters ?? ''"
                        placeholder="∞"
                        (input)="onMaxCharactersInput($event)" />
                    </div>
                  }
                }
              </div>
            </div>
          }

          @case ("behavior") {
            <div class="tab-stack">
              <div class="switch-list">
                <label class="toggle-row">
                  <span>Editable</span>
                  <span class="pg-switch" [class.is-on]="state().editable">
                    <input
                      type="checkbox"
                      data-testid="toggle-editable"
                      [checked]="state().editable"
                      (change)="toggleBool('editable')" />
                    <span class="pg-switch-track" aria-hidden="true">
                      <span class="pg-switch-thumb"></span>
                    </span>
                  </span>
                </label>

                <label class="toggle-row">
                  <span class="toggle-copy">
                    <span class="toggle-title">Show edit toggle button</span>
                    <span class="micro-hint">Adds a quick read/edit button in the editor</span>
                  </span>
                  <span class="pg-switch" [class.is-on]="state().showEditToggle">
                    <input
                      type="checkbox"
                      data-testid="toggle-show-edit-toggle"
                      [checked]="state().showEditToggle"
                      (change)="toggleBool('showEditToggle')" />
                    <span class="pg-switch-track" aria-hidden="true">
                      <span class="pg-switch-thumb"></span>
                    </span>
                  </span>
                </label>

                <label class="toggle-row">
                  <span class="toggle-copy">
                    <span class="toggle-title">Disabled</span>
                    <span class="micro-hint">Locks all editing and toolbar controls</span>
                  </span>
                  <span class="pg-switch" [class.is-on]="state().disabled">
                    <input
                      type="checkbox"
                      data-testid="toggle-disabled"
                      [checked]="state().disabled"
                      (change)="toggleBool('disabled')" />
                    <span class="pg-switch-track" aria-hidden="true">
                      <span class="pg-switch-thumb"></span>
                    </span>
                  </span>
                </label>
              </div>

              <div class="sub-box" [class.is-disabled]="state().disabled">
                <div class="sub-box-head">
                  <span class="sub-box-title">Autofocus</span>
                  <span class="pg-switch" [class.is-on]="state().autofocus !== false">
                    <input
                      type="checkbox"
                      aria-label="Enable autofocus"
                      data-testid="toggle-autofocus"
                      [checked]="state().autofocus !== false"
                      (change)="toggleAutofocus()" />
                    <span class="pg-switch-track" aria-hidden="true">
                      <span class="pg-switch-thumb"></span>
                    </span>
                  </span>
                </div>

                @if (state().autofocus !== false) {
                  <div class="seg-group">
                    @for (mode of autofocusModes; track mode) {
                      <button
                        type="button"
                        class="seg-btn"
                        [class.active]="state().autofocus === mode"
                        (click)="patch('autofocus', mode)">
                        {{ mode }}
                      </button>
                    }
                  </div>
                  <div class="inline-note">Takes effect on load.</div>
                }
              </div>

              <div class="field-block" [class.is-disabled]="state().disabled">
                <label class="field-caption" for="pg-placeholder-input">Placeholder</label>
                <input
                  id="pg-placeholder-input"
                  type="text"
                  class="text-input"
                  data-testid="placeholder-input"
                  [value]="state().placeholder"
                  placeholder="Default for language"
                  (input)="onPlaceholderInput($event)" />
              </div>

              <label class="toggle-row" [class.is-disabled]="state().disabled">
                <span class="toggle-copy">
                  <span class="toggle-title">Reactive Form (CVA) bar</span>
                  <span class="micro-hint">Shows FormControl validity &amp; dirty state</span>
                </span>
                <span class="pg-switch" [class.is-on]="state().reactiveForm">
                  <input
                    type="checkbox"
                    [checked]="state().reactiveForm"
                    (change)="toggleBool('reactiveForm')" />
                  <span class="pg-switch-track" aria-hidden="true">
                    <span class="pg-switch-thumb"></span>
                  </span>
                </span>
              </label>
            </div>
          }
        }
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
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 11px 14px;
        border-bottom: 1px solid var(--doc-border);
      }

      .drawer-title {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        font-size: 13px;
        font-weight: 600;
        color: var(--doc-text);
      }

      .head-actions {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }

      .reset-link {
        border: none;
        background: transparent;
        color: var(--doc-text-muted);
        font-size: 11.5px;
        font-weight: 500;
        cursor: pointer;
        padding: 3px 6px;
        border-radius: 5px;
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
        .reset-link:hover,
        .drawer-close:hover {
          background: var(--doc-surface-subtle);
          color: var(--doc-text);
        }
      }

      .drawer-tabs {
        flex-shrink: 0;
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 3px;
        padding: 6px 10px;
        border-bottom: 1px solid var(--doc-border);
        background: var(--doc-surface-subtle);
      }

      .drawer-tab {
        position: relative;
        height: 26px;
        padding: 0 4px;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--doc-text-secondary);
        font-size: 11.5px;
        font-weight: 500;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        transition:
          background-color 140ms var(--ease-out),
          color 140ms var(--ease-out);
      }

      .tab-dot {
        width: 5px;
        height: 5px;
        border-radius: 1.5px;
        background: var(--doc-mark);
        box-shadow: inset 0 0 0 1px rgba(14, 26, 58, 0.25);
        flex-shrink: 0;
      }

      @media (hover: hover) and (pointer: fine) {
        .drawer-tab:not(.active):hover {
          color: var(--doc-text);
          background: var(--doc-hover);
        }
      }

      .drawer-tab.active {
        background: var(--doc-surface);
        color: var(--doc-primary);
        font-weight: 600;
        box-shadow:
          0 1px 2px rgba(14, 26, 58, 0.08),
          inset 0 0 0 1px var(--doc-border);
      }

      .drawer-tab:focus-visible {
        outline: 2px solid var(--doc-primary);
        outline-offset: 1px;
      }

      .drawer-scroll {
        flex: 1 1 0;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 12px 12px 18px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .drawer-scroll > * {
        flex-shrink: 0;
      }

      .tab-stack {
        display: flex;
        flex-direction: column;
        gap: 8px;
        flex-shrink: 0;
      }

      /* ===== Tactile /ATE Switch ===== */
      .pg-switch {
        position: relative;
        display: inline-flex;
        align-items: center;
        width: 32px;
        height: 18px;
        flex-shrink: 0;
      }

      .pg-switch input {
        position: absolute;
        inset: 0;
        opacity: 0;
        margin: 0;
        width: 100%;
        height: 100%;
        cursor: pointer;
        z-index: 2;
      }

      .pg-switch-track {
        width: 100%;
        height: 100%;
        border-radius: 999px;
        background: var(--doc-border-strong);
        box-shadow: inset 0 1px 2px rgba(14, 26, 58, 0.16);
        padding: 2px;
        display: flex;
        align-items: center;
        transition: background-color 150ms var(--ease-out);
      }

      .pg-switch.is-on .pg-switch-track {
        background: var(--doc-primary);
      }

      .pg-switch-thumb {
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: #ffffff;
        box-shadow:
          0 1px 2px rgba(14, 26, 58, 0.25),
          0 1px 0 rgba(14, 26, 58, 0.08);
        transform: translateX(0);
        transition: transform 150ms var(--ease-out);
      }

      .pg-switch.is-on .pg-switch-thumb {
        transform: translateX(14px);
      }

      .pg-switch:has(:focus-visible) .pg-switch-track {
        outline: 2px solid var(--doc-primary);
        outline-offset: 2px;
      }

      .chevron {
        transition: transform 160ms var(--ease-out);
        color: var(--doc-text-muted);
        flex-shrink: 0;
      }

      .chevron.open {
        transform: rotate(90deg);
      }

      .menu-card {
        flex-shrink: 0;
        border: 1px solid var(--doc-border);
        border-radius: 9px;
        padding: 6px 8px;
        background: var(--doc-surface);
        transition:
          border-color 150ms var(--ease-out),
          background-color 150ms var(--ease-out);
      }

      .menu-card-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }

      .menu-expand-btn {
        flex: 1;
        min-width: 0;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 3px 2px;
        border: none;
        background: transparent;
        color: var(--doc-text);
        font-size: 12px;
        font-weight: 550;
        text-align: left;
        cursor: pointer;
      }

      .menu-expand-btn:disabled {
        opacity: 0.55;
        cursor: default;
      }

      .menu-badge-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 20px;
        height: 20px;
        border-radius: 5px;
        background: var(--doc-surface-subtle);
        color: var(--doc-text-secondary);
        flex-shrink: 0;
      }

      .menu-card.enabled .menu-badge-icon {
        background: var(--doc-primary-soft);
        color: var(--doc-primary);
      }

      .mini-kbd {
        font-size: 10.5px;
        min-width: 20px;
        height: 20px;
        padding: 0 4px;
        flex-shrink: 0;
      }

      .menu-name {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .count-pill {
        font-family: var(--doc-font-mono);
        font-size: 10px;
        font-weight: 600;
        padding: 1px 5px;
        border-radius: 999px;
        background: var(--doc-surface-subtle);
        color: var(--doc-text-secondary);
      }

      .sub-toggle {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-top: 6px;
        padding: 6px 4px 2px;
        border-top: 1px dashed var(--doc-border);
        font-size: 11.5px;
        color: var(--doc-text-secondary);
        cursor: pointer;
      }

      .sub-toggle-copy {
        display: flex;
        flex-direction: column;
        gap: 1px;
        min-width: 0;
      }

      /* ===== Keycap Icon Chips ===== */
      .items-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 5px;
        margin-top: 7px;
        padding-top: 8px;
        border-top: 1px solid var(--doc-border);
      }

      .sr-check {
        position: absolute;
        opacity: 0;
        width: 1px;
        height: 1px;
        pointer-events: none;
      }

      .item-chip {
        position: relative;
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 5px 7px;
        border-radius: 7px;
        background: var(--doc-surface-subtle);
        box-shadow:
          inset 0 0 0 1px var(--doc-border),
          0 1px 0 var(--doc-border-strong);
        font-size: 11px;
        font-weight: 500;
        color: var(--doc-text-secondary);
        cursor: pointer;
        min-width: 0;
        user-select: none;
        transition:
          background-color 120ms var(--ease-out),
          color 120ms var(--ease-out),
          box-shadow 120ms var(--ease-out),
          transform 80ms var(--ease-out);
      }

      .item-chip:active {
        transform: translateY(1px);
      }

      .item-chip.is-on {
        background: var(--doc-primary-soft);
        color: var(--doc-primary);
        font-weight: 600;
        box-shadow:
          inset 0 0 0 1px color-mix(in srgb, var(--doc-primary) 45%, transparent),
          0 1px 0 color-mix(in srgb, var(--doc-primary) 25%, transparent);
      }

      .item-chip:has(:focus-visible) {
        outline: 2px solid var(--doc-primary);
        outline-offset: 1px;
      }

      .item-chip-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 14px;
        height: 14px;
        flex-shrink: 0;
      }

      .item-chip-icon ::ng-deep svg {
        width: 13px;
        height: 13px;
        display: block;
      }

      .item-chip-label {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .item-chip.is-custom {
        grid-column: 1 / -1;
      }

      @media (hover: hover) and (pointer: fine) {
        .item-chip:not(.is-on):hover {
          color: var(--doc-text);
          background: var(--doc-surface);
        }
      }

      .magic-box {
        margin-top: 8px;
        padding: 8px;
        border-radius: 7px;
        border: 1px dashed var(--doc-border-strong);
        background: var(--doc-surface-subtle);
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .mini-code {
        margin: 0;
        padding: 6px 8px;
        border-radius: 5px;
        background: var(--doc-code-bg);
        color: var(--doc-code-text);
        font-family: var(--doc-font-mono);
        font-size: 10px;
        white-space: pre-wrap;
        word-break: break-word;
      }

      .switch-list {
        flex-shrink: 0;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .toggle-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 6px;
        border-radius: 7px;
        font-size: 12px;
        color: var(--doc-text);
        cursor: pointer;
        transition: background-color 140ms var(--ease-out);
      }

      .toggle-copy {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }

      .toggle-title {
        font-weight: 500;
        color: var(--doc-text);
      }

      .micro-hint {
        font-size: 10.5px;
        line-height: 1.35;
        color: var(--doc-text-muted);
      }

      .micro-hint kbd {
        font-size: 9.5px;
        height: 1.55em;
        min-width: 1.5em;
        padding: 0 0.35em;
        margin: 0 1px;
      }

      @media (hover: hover) and (pointer: fine) {
        .toggle-row:hover {
          background: var(--doc-surface-subtle);
        }
      }

      .sub-box {
        flex-shrink: 0;
        border: 1px solid var(--doc-border);
        border-radius: 9px;
        padding: 9px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .sub-box-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .sub-box-title {
        font-size: 11.5px;
        font-weight: 600;
        color: var(--doc-text);
      }

      .field-block {
        flex-shrink: 0;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .field-caption {
        font-size: 11px;
        color: var(--doc-text-muted);
      }

      .seg-group {
        display: grid;
        grid-auto-flow: column;
        grid-auto-columns: 1fr;
        gap: 3px;
        padding: 3px;
        border-radius: 7px;
        background: var(--doc-surface-subtle);
        box-shadow: inset 0 0 0 1px var(--doc-border);
      }

      .seg-btn {
        height: 24px;
        border: none;
        border-radius: 5px;
        background: transparent;
        color: var(--doc-text-secondary);
        font-size: 11px;
        font-weight: 500;
        cursor: pointer;
        text-transform: capitalize;
      }

      .seg-btn.active {
        background: var(--doc-surface);
        color: var(--doc-text);
        font-weight: 600;
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
      }

      /* ===== Styled Range Slider ===== */
      .pg-range {
        -webkit-appearance: none;
        appearance: none;
        width: 100%;
        height: 5px;
        border-radius: 999px;
        background: linear-gradient(
          to right,
          var(--doc-primary) var(--range-pct, 50%),
          var(--doc-border-strong) var(--range-pct, 50%)
        );
        outline: none;
        cursor: pointer;
        margin: 4px 0 2px;
      }

      .pg-range::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: var(--doc-surface);
        border: 2px solid var(--doc-primary);
        box-shadow: 0 1px 3px rgba(14, 26, 58, 0.25);
        cursor: pointer;
        transition: transform 100ms var(--ease-out);
      }

      .pg-range::-webkit-slider-thumb:hover {
        transform: scale(1.12);
      }

      .pg-range::-moz-range-thumb {
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: var(--doc-surface);
        border: 2px solid var(--doc-primary);
        box-shadow: 0 1px 3px rgba(14, 26, 58, 0.25);
        cursor: pointer;
      }

      .height-row {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 4px 0;
      }

      .height-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 11.5px;
        color: var(--doc-text-secondary);
      }

      .height-check {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        cursor: pointer;
      }

      .slider-val {
        font-family: var(--doc-font-mono);
        font-size: 11px;
        color: var(--doc-text);
      }

      .number-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 2px 6px;
      }

      .number-input,
      .text-input {
        height: 28px;
        padding: 0 8px;
        border-radius: 6px;
        border: 1px solid var(--doc-border);
        background: var(--doc-surface-subtle);
        color: var(--doc-text);
        font-size: 12px;
      }

      .number-input {
        width: 80px;
        text-align: right;
        font-family: var(--doc-font-mono);
      }

      .text-input {
        width: 100%;
      }

      .inline-note {
        padding: 6px 8px;
        border-radius: 6px;
        background: var(--doc-info-bg);
        border: 1px solid var(--doc-info-border);
        color: var(--doc-info-text);
        font-size: 11px;
        line-height: 1.4;
      }

      .is-disabled {
        opacity: 0.48;
        pointer-events: none;
      }

      @media (max-width: 1160px) {
        .studio-drawer {
          max-height: none;
        }
      }
    `,
  ],
})
export class PlaygroundConfigPanelComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly state = model.required<PlaygroundStudioState>();
  readonly closed = output<void>();
  readonly resetConfig = output<void>();

  private readonly drawerScroll = viewChild<ElementRef<HTMLElement>>("drawerScroll");

  readonly toolbarItems = TOOLBAR_ITEM_LIST;
  readonly bubbleItems = BUBBLE_MENU_ITEM_LIST;
  readonly imageBubbleItems = IMAGE_BUBBLE_MENU_ITEM_LIST;
  readonly tableBubbleItems = TABLE_BUBBLE_MENU_ITEM_LIST;
  readonly cellBubbleItems = CELL_BUBBLE_MENU_ITEM_LIST;
  readonly slashItems = SLASH_COMMAND_ITEM_LIST;

  readonly tabs: { key: ConfigTabKey; label: string }[] = [
    { key: "menus", label: "Menus" },
    { key: "extensions", label: "Extensions" },
    { key: "layout", label: "Layout" },
    { key: "behavior", label: "Behavior" },
  ];

  readonly activeTab = signal<ConfigTabKey>("menus");
  readonly activeTabLabel = computed(
    () => this.tabs.find(t => t.key === this.activeTab())?.label ?? "Menus"
  );

  readonly dirtyTabs = computed(() => getConfigTabDirtyFlags(this.state()));

  readonly itemIconSvgs = computed<Record<PlaygroundItemIcon, SafeHtml>>(() => {
    const iconSet = this.state().iconSet;
    const allItems = [
      ...this.toolbarItems,
      ...this.bubbleItems,
      ...this.imageBubbleItems,
      ...this.tableBubbleItems,
      ...this.cellBubbleItems,
      ...this.slashItems,
    ];
    const map = {} as Record<PlaygroundItemIcon, SafeHtml>;
    for (const item of allItems) {
      if (item.icon in map) {
        continue;
      }
      const raw =
        item.icon in EXTRA_ITEM_SVGS
          ? EXTRA_ITEM_SVGS[item.icon as keyof typeof EXTRA_ITEM_SVGS]
          : getIconPreviewSvg(iconSet, item.icon as AteIconName);
      map[item.icon] = this.sanitizer.bypassSecurityTrustHtml(raw);
    }
    return map;
  });

  readonly blockControlModes: AteBlockControlsMode[] = ["none", "inside", "outside"];
  readonly pasteModes: AtePasteMode[] = ["merge", "clean", "prompt"];
  readonly tocVariants: AteTocVariant[] = ["card", "minimal", "transparent"];
  readonly tocDepths = [1, 2, 3, 4, 5, 6];
  readonly autofocusModes: Extract<AteAutofocusMode, string>[] = ["start", "end", "all"];

  readonly openMenus = signal<Record<MenuDropdownKey, boolean>>({
    toolbar: false,
    bubble: false,
    imageBubble: false,
    tableBubble: false,
    cellBubble: false,
    slash: false,
  });

  readonly editingLocked = computed(() => this.state().disabled || !this.state().editable);

  readonly toolbarCount = computed(
    () => Object.values(this.state().toolbar).filter(Boolean).length
  );
  readonly bubbleCount = computed(
    () =>
      Object.values(this.state().bubbleMenu).filter(Boolean).length +
      (this.state().customBubbleWrapCallout ? 1 : 0)
  );
  readonly imageBubbleCount = computed(
    () => Object.values(this.state().imageBubbleMenu).filter(Boolean).length
  );
  readonly tableBubbleCount = computed(
    () => Object.values(this.state().tableBubbleMenu).filter(Boolean).length
  );
  readonly cellBubbleCount = computed(
    () => Object.values(this.state().cellBubbleMenu).filter(Boolean).length
  );
  readonly slashCount = computed(
    () =>
      Object.values(this.state().slashCommands).filter(Boolean).length +
      (this.state().customSlashDocs ? 1 : 0) +
      (this.state().customSlashMagic ? 1 : 0)
  );

  rangePct(val: number, min: number, max: number): string {
    const pct = Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
    return `${pct}%`;
  }

  setTab(tab: ConfigTabKey) {
    this.activeTab.set(tab);
    const el = this.drawerScroll()?.nativeElement;
    if (el) {
      el.scrollTop = 0;
    }
  }

  toggleMenu(key: MenuDropdownKey) {
    this.openMenus.update(m => ({ ...m, [key]: !m[key] }));
  }

  patch<K extends keyof PlaygroundStudioState>(key: K, value: PlaygroundStudioState[K]) {
    this.state.update(prev => ({ ...prev, [key]: value }));
  }

  toggleBool(
    key: {
      [K in keyof PlaygroundStudioState]-?: PlaygroundStudioState[K] extends boolean ? K : never;
    }[keyof PlaygroundStudioState]
  ) {
    this.state.update(prev => ({ ...prev, [key]: !prev[key] }));
  }

  toggleSeamless() {
    this.state.update(prev => ({
      ...prev,
      seamless: !prev.seamless,
      notionMode: false,
    }));
  }

  toggleMapItem<
    M extends
      | "toolbar"
      | "bubbleMenu"
      | "imageBubbleMenu"
      | "tableBubbleMenu"
      | "cellBubbleMenu"
      | "slashCommands",
  >(mapKey: M, itemKey: keyof PlaygroundStudioState[M] & string) {
    this.state.update(prev => {
      const current = prev[mapKey] as Record<string, boolean>;
      return {
        ...prev,
        [mapKey]: {
          ...current,
          [itemKey]: !current[itemKey],
        },
      };
    });
  }

  patchToc<K extends keyof PlaygroundStudioState["toc"]>(
    key: K,
    value: PlaygroundStudioState["toc"][K]
  ) {
    this.state.update(prev => ({
      ...prev,
      toc: { ...prev.toc, [key]: value },
    }));
  }

  toggleHeight(key: "height" | "minHeight" | "maxHeight", fallback: number) {
    this.state.update(prev => ({
      ...prev,
      [key]: prev[key] !== undefined ? undefined : fallback,
    }));
  }

  onHeightInput(key: "height" | "minHeight" | "maxHeight", event: Event) {
    const val = Number((event.target as HTMLInputElement).value);
    if (Number.isFinite(val)) {
      this.patch(key, val);
    }
  }

  onMaxCharactersInput(event: Event) {
    const raw = (event.target as HTMLInputElement).value;
    const parsed = parseInt(raw, 10);
    this.patch("maxCharacters", Number.isFinite(parsed) && parsed > 0 ? parsed : undefined);
  }

  toggleAutofocus() {
    this.state.update(prev => ({
      ...prev,
      autofocus: prev.autofocus === false ? "end" : false,
    }));
  }

  onPlaceholderInput(event: Event) {
    this.patch("placeholder", (event.target as HTMLInputElement).value);
  }

  onMagicTitleInput(event: Event) {
    this.patch("magicCommandTitle", (event.target as HTMLInputElement).value);
  }
}
