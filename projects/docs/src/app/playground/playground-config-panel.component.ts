import { Component, computed, ElementRef, model, output, signal, viewChild } from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  AteAutofocusMode,
  AteBlockControlsMode,
  AtePasteMode,
  AteTocVariant,
} from "angular-tiptap-editor";
import {
  BUBBLE_MENU_ITEM_LIST,
  CELL_BUBBLE_MENU_ITEM_LIST,
  IMAGE_BUBBLE_MENU_ITEM_LIST,
  PlaygroundStudioState,
  SLASH_COMMAND_ITEM_LIST,
  TABLE_BUBBLE_MENU_ITEM_LIST,
  TOOLBAR_ITEM_LIST,
} from "./playground-code-gen";

type MenuDropdownKey =
  | "toolbar"
  | "bubble"
  | "imageBubble"
  | "tableBubble"
  | "cellBubble"
  | "slash";
type ConfigTabKey = "menus" | "extensions" | "layout" | "behavior";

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
            {{ tab.label }}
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
                    <span class="menu-name">Toolbar</span>
                    <span class="count-pill">{{ toolbarCount() }}</span>
                  </button>
                  <input
                    type="checkbox"
                    aria-label="Show toolbar"
                    data-testid="toggle-show-toolbar"
                    [checked]="state().showToolbar"
                    (change)="toggleBool('showToolbar')" />
                </div>

                @if (state().showToolbar) {
                  <label class="sub-toggle">
                    <span>Floating toolbar</span>
                    <input
                      type="checkbox"
                      [checked]="state().floatingToolbar"
                      (change)="toggleBool('floatingToolbar')" />
                  </label>

                  @if (openMenus().toolbar) {
                    <div class="items-grid" data-testid="toolbar-items-grid">
                      @for (item of toolbarItems; track item.key) {
                        <label class="item-check">
                          <input
                            type="checkbox"
                            [checked]="state().toolbar[item.key]"
                            (change)="toggleMapItem('toolbar', item.key)" />
                          <span>{{ item.label }}</span>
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
                    <span class="menu-name">Text Bubble Menu</span>
                    <span class="count-pill">{{ bubbleCount() }}</span>
                  </button>
                  <input
                    type="checkbox"
                    aria-label="Show text bubble menu"
                    data-testid="toggle-show-bubble"
                    [checked]="state().showBubbleMenu"
                    (change)="toggleBool('showBubbleMenu')" />
                </div>

                @if (state().showBubbleMenu && openMenus().bubble) {
                  <div class="items-grid" data-testid="bubble-items-grid">
                    @for (item of bubbleItems; track item.key) {
                      <label class="item-check">
                        <input
                          type="checkbox"
                          [checked]="state().bubbleMenu[item.key]"
                          (change)="toggleMapItem('bubbleMenu', item.key)" />
                        <span>{{ item.label }}</span>
                      </label>
                    }
                    <label class="item-check is-custom">
                      <input
                        type="checkbox"
                        [checked]="state().customBubbleWrapCallout"
                        (change)="toggleBool('customBubbleWrapCallout')" />
                      <span>Wrap in Callout (custom)</span>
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
                    <span class="menu-name">Image Bubble Menu</span>
                    <span class="count-pill">{{ imageBubbleCount() }}</span>
                  </button>
                  <input
                    type="checkbox"
                    aria-label="Show image bubble menu"
                    data-testid="toggle-show-image-bubble"
                    [checked]="state().showImageBubbleMenu"
                    (change)="toggleBool('showImageBubbleMenu')" />
                </div>

                <label class="sub-toggle">
                  <span>Multi-select images</span>
                  <input
                    type="checkbox"
                    [checked]="state().enableImageMultiSelect"
                    (change)="toggleBool('enableImageMultiSelect')" />
                </label>

                @if (state().showImageBubbleMenu && openMenus().imageBubble) {
                  <div class="items-grid" data-testid="image-bubble-items-grid">
                    @for (item of imageBubbleItems; track item.key) {
                      <label class="item-check">
                        <input
                          type="checkbox"
                          [checked]="state().imageBubbleMenu[item.key]"
                          (change)="toggleMapItem('imageBubbleMenu', item.key)" />
                        <span>{{ item.label }}</span>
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
                    <span class="menu-name">Table Bubble Menu</span>
                    <span class="count-pill">{{ tableBubbleCount() }}</span>
                  </button>
                  <input
                    type="checkbox"
                    aria-label="Show table bubble menu"
                    data-testid="toggle-show-table-bubble"
                    [checked]="state().showTableMenu"
                    (change)="toggleBool('showTableMenu')" />
                </div>

                @if (state().showTableMenu && openMenus().tableBubble) {
                  <div class="items-grid" data-testid="table-bubble-items-grid">
                    @for (item of tableBubbleItems; track item.key) {
                      <label class="item-check">
                        <input
                          type="checkbox"
                          [checked]="state().tableBubbleMenu[item.key]"
                          (change)="toggleMapItem('tableBubbleMenu', item.key)" />
                        <span>{{ item.label }}</span>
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
                    <span class="menu-name">Cell Bubble Menu</span>
                    <span class="count-pill">{{ cellBubbleCount() }}</span>
                  </button>
                  <input
                    type="checkbox"
                    aria-label="Show cell bubble menu"
                    data-testid="toggle-show-cell-bubble"
                    [checked]="state().showCellMenu"
                    (change)="toggleBool('showCellMenu')" />
                </div>

                @if (state().showCellMenu && openMenus().cellBubble) {
                  <div class="items-grid" data-testid="cell-bubble-items-grid">
                    @for (item of cellBubbleItems; track item.key) {
                      <label class="item-check">
                        <input
                          type="checkbox"
                          [checked]="state().cellBubbleMenu[item.key]"
                          (change)="toggleMapItem('cellBubbleMenu', item.key)" />
                        <span>{{ item.label }}</span>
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
                    <span class="menu-name">Slash Commands ( / )</span>
                    <span class="count-pill">{{ slashCount() }}</span>
                  </button>
                  <input
                    type="checkbox"
                    aria-label="Enable slash commands"
                    data-testid="toggle-slash-commands"
                    [checked]="state().enableSlashCommands"
                    (change)="toggleBool('enableSlashCommands')" />
                </div>

                @if (state().enableSlashCommands && openMenus().slash) {
                  <div class="items-grid" data-testid="slash-items-grid">
                    @for (item of slashItems; track item.key) {
                      <label class="item-check">
                        <input
                          type="checkbox"
                          [checked]="state().slashCommands[item.key]"
                          (change)="toggleMapItem('slashCommands', item.key)" />
                        <span>{{ item.label }}</span>
                      </label>
                    }
                    <label class="item-check is-custom">
                      <input
                        type="checkbox"
                        [checked]="state().customSlashDocs"
                        (change)="toggleBool('customSlashDocs')" />
                      <span>Docs blocks (/callout, /card…)</span>
                    </label>
                    <label class="item-check is-custom">
                      <input
                        type="checkbox"
                        data-testid="toggle-magic-slash"
                        [checked]="state().customSlashMagic"
                        (change)="toggleBool('customSlashMagic')" />
                      <span>Magic Command (custom)</span>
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
                  <span>Block shortcuts (Mod+D, Mod+Shift+↑/↓)</span>
                  <input
                    type="checkbox"
                    [checked]="state().enableBlockShortcuts"
                    (change)="toggleBool('enableBlockShortcuts')" />
                </label>
                <label class="toggle-row">
                  <span>Multi-column layout (/2col – /4col)</span>
                  <input
                    type="checkbox"
                    [checked]="state().enableColumns"
                    (change)="toggleBool('enableColumns')" />
                </label>
              </div>

              <div class="sub-box" [class.is-disabled]="!state().editable">
                <div class="sub-box-title">Tables</div>
                <label class="toggle-row">
                  <span>Sort by column</span>
                  <input
                    type="checkbox"
                    [checked]="state().enableTableSort"
                    (change)="toggleBool('enableTableSort')" />
                </label>
                <label class="toggle-row">
                  <span>Filter by column</span>
                  <input
                    type="checkbox"
                    [checked]="state().enableTableFilter"
                    (change)="toggleBool('enableTableFilter')" />
                </label>
                <label class="toggle-row">
                  <span>Row &amp; column handles</span>
                  <input
                    type="checkbox"
                    [checked]="state().enableTableHandles"
                    (change)="toggleBool('enableTableHandles')" />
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
                  <input
                    type="checkbox"
                    [checked]="state().pasteMarkdown"
                    (change)="toggleBool('pasteMarkdown')" />
                </label>
              </div>

              <div class="sub-box">
                <div class="sub-box-head">
                  <span class="sub-box-title">Table of Contents</span>
                  <input
                    type="checkbox"
                    aria-label="Enable table of contents"
                    [checked]="state().toc.enabled"
                    (change)="patchToc('enabled', !state().toc.enabled)" />
                </div>

                @if (state().toc.enabled) {
                  <label class="toggle-row">
                    <span>Floating rail</span>
                    <input
                      type="checkbox"
                      [checked]="state().toc.floating"
                      (change)="patchToc('floating', !state().toc.floating)" />
                  </label>
                  <label class="toggle-row">
                    <span>Show header title</span>
                    <input
                      type="checkbox"
                      [checked]="state().toc.showTitle"
                      (change)="patchToc('showTitle', !state().toc.showTitle)" />
                  </label>

                  @if (state().toc.floating) {
                    <label class="toggle-row">
                      <span>Hover expand</span>
                      <input
                        type="checkbox"
                        [checked]="state().toc.hoverExpand"
                        (change)="patchToc('hoverExpand', !state().toc.hoverExpand)" />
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
                  <span>Seamless mode</span>
                  <input
                    type="checkbox"
                    data-testid="toggle-seamless"
                    [checked]="state().seamless"
                    (change)="toggleSeamless()" />
                </label>
                <label class="toggle-row">
                  <span>Fill container</span>
                  <input
                    type="checkbox"
                    data-testid="toggle-fill-container"
                    [checked]="state().fillContainer"
                    (change)="toggleBool('fillContainer')" />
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
                  <label class="height-head">
                    <span class="height-check">
                      <input
                        type="checkbox"
                        [disabled]="state().fillContainer"
                        [checked]="state().height !== undefined"
                        (change)="toggleHeight('height', 320)" />
                      <span>Fixed height</span>
                    </span>
                    <span class="slider-val">
                      {{ state().height !== undefined ? state().height + "px" : "auto" }}
                    </span>
                  </label>
                  @if (state().height !== undefined) {
                    <input
                      type="range"
                      min="150"
                      max="600"
                      step="10"
                      [disabled]="state().fillContainer"
                      [value]="state().height"
                      (input)="onHeightInput('height', $event)" />
                  }
                </div>

                <!-- Min height -->
                <div class="height-row">
                  <label class="height-head">
                    <span class="height-check">
                      <input
                        type="checkbox"
                        [checked]="state().minHeight !== undefined"
                        (change)="toggleHeight('minHeight', 240)" />
                      <span>Min height</span>
                    </span>
                    <span class="slider-val">
                      {{ state().minHeight !== undefined ? state().minHeight + "px" : "default" }}
                    </span>
                  </label>
                  @if (state().minHeight !== undefined) {
                    <input
                      type="range"
                      min="120"
                      max="500"
                      step="10"
                      [value]="state().minHeight"
                      (input)="onHeightInput('minHeight', $event)" />
                  }
                </div>

                <!-- Max height -->
                <div class="height-row">
                  <label class="height-head">
                    <span class="height-check">
                      <input
                        type="checkbox"
                        [checked]="state().maxHeight !== undefined"
                        (change)="toggleHeight('maxHeight', 420)" />
                      <span>Max height</span>
                    </span>
                    <span class="slider-val">
                      {{ state().maxHeight !== undefined ? state().maxHeight + "px" : "none" }}
                    </span>
                  </label>
                  @if (state().maxHeight !== undefined) {
                    <input
                      type="range"
                      min="200"
                      max="800"
                      step="10"
                      [value]="state().maxHeight"
                      (input)="onHeightInput('maxHeight', $event)" />
                  }
                </div>
              </div>

              <div class="sub-box" [class.is-disabled]="!state().editable">
                <div class="sub-box-head">
                  <span class="sub-box-title">Footer &amp; Counters</span>
                  <input
                    type="checkbox"
                    aria-label="Show editor footer"
                    data-testid="toggle-show-footer"
                    [checked]="state().showFooter"
                    (change)="toggleBool('showFooter')" />
                </div>

                @if (state().showFooter) {
                  <label class="toggle-row">
                    <span>Word count</span>
                    <input
                      type="checkbox"
                      [checked]="state().showWordCount"
                      (change)="toggleBool('showWordCount')" />
                  </label>
                  <label class="toggle-row">
                    <span>Character count</span>
                    <input
                      type="checkbox"
                      [checked]="state().showCharacterCount"
                      (change)="toggleBool('showCharacterCount')" />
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
                  <input
                    type="checkbox"
                    data-testid="toggle-editable"
                    [checked]="state().editable"
                    (change)="toggleBool('editable')" />
                </label>
                <label class="toggle-row">
                  <span>Show edit toggle button</span>
                  <input
                    type="checkbox"
                    data-testid="toggle-show-edit-toggle"
                    [checked]="state().showEditToggle"
                    (change)="toggleBool('showEditToggle')" />
                </label>
                <label class="toggle-row">
                  <span>Disabled</span>
                  <input
                    type="checkbox"
                    data-testid="toggle-disabled"
                    [checked]="state().disabled"
                    (change)="toggleBool('disabled')" />
                </label>
              </div>

              <div class="sub-box" [class.is-disabled]="state().disabled">
                <div class="sub-box-head">
                  <span class="sub-box-title">Autofocus</span>
                  <input
                    type="checkbox"
                    aria-label="Enable autofocus"
                    data-testid="toggle-autofocus"
                    [checked]="state().autofocus !== false"
                    (change)="toggleAutofocus()" />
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
                <span>Reactive Form (CVA) bar</span>
                <input
                  type="checkbox"
                  [checked]="state().reactiveForm"
                  (change)="toggleBool('reactiveForm')" />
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
        height: 26px;
        padding: 0 4px;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--doc-text-secondary);
        font-size: 11.5px;
        font-weight: 500;
        cursor: pointer;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        transition:
          background-color 140ms var(--ease-out),
          color 140ms var(--ease-out);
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
        border-radius: 8px;
        padding: 6px 8px;
        background: var(--doc-surface);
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
        padding: 5px 6px 2px;
        border-top: 1px dashed var(--doc-border);
        font-size: 11.5px;
        color: var(--doc-text-secondary);
        cursor: pointer;
      }

      .items-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 4px 6px;
        margin-top: 7px;
        padding-top: 7px;
        border-top: 1px solid var(--doc-border);
      }

      .item-check {
        display: flex;
        align-items: center;
        gap: 5px;
        padding: 3px 4px;
        border-radius: 5px;
        font-size: 11px;
        color: var(--doc-text-secondary);
        cursor: pointer;
        min-width: 0;
      }

      .item-check span {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .item-check.is-custom {
        grid-column: 1 / -1;
        color: var(--doc-primary);
      }

      @media (hover: hover) and (pointer: fine) {
        .item-check:hover {
          background: var(--doc-surface-subtle);
          color: var(--doc-text);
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
        padding: 5px 6px;
        border-radius: 6px;
        font-size: 12px;
        color: var(--doc-text-secondary);
        cursor: pointer;
        transition: background-color 140ms var(--ease-out);
      }

      @media (hover: hover) and (pointer: fine) {
        .toggle-row:hover {
          background: var(--doc-surface-subtle);
          color: var(--doc-text);
        }
      }

      input[type="checkbox"] {
        accent-color: var(--doc-primary);
        width: 14px;
        height: 14px;
        cursor: pointer;
        flex-shrink: 0;
      }

      .sub-box {
        flex-shrink: 0;
        border: 1px solid var(--doc-border);
        border-radius: 8px;
        padding: 8px;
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
        cursor: pointer;
      }

      .height-check {
        display: inline-flex;
        align-items: center;
        gap: 6px;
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
