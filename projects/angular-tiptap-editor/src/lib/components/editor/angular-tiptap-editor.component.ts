import {
  Component,
  ElementRef,
  input,
  output,
  OnDestroy,
  viewChild,
  effect,
  signal,
  computed,
  AfterViewInit,
  inject,
  DestroyRef,
  ChangeDetectionStrategy,
  untracked,
  booleanAttribute,
  isDevMode,
  PLATFORM_ID,
} from "@angular/core";
import { isPlatformBrowser } from "@angular/common";
import { DomSanitizer } from "@angular/platform-browser";

function transformBooleanInput(val: unknown): boolean | undefined {
  if (val === undefined || val === null) {
    return undefined;
  }
  return booleanAttribute(val);
}
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { Editor, EditorOptions, Extension, Node, Mark, JSONContent } from "@tiptap/core";
import StarterKit, { type StarterKitOptions } from "@tiptap/starter-kit";
import { Placeholder, CharacterCount } from "@tiptap/extensions";
import { Superscript } from "@tiptap/extension-superscript";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { Subscript } from "@tiptap/extension-subscript";
import { TextAlign } from "@tiptap/extension-text-align";
import { Highlight } from "@tiptap/extension-highlight";
import { Markdown } from "@tiptap/markdown";
import { FontFamily, FontSize, TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import OfficePaste from "@intevation/tiptap-extension-office-paste";
import { Node as PMNode } from "@tiptap/pm/model";

import { AteResizableImage } from "../../extensions/ate-resizable-image.extension";
import { AteHeading, AteParagraph } from "../../extensions/ate-markdown-html.extension";
import { AteColumns, AteColumn } from "../../extensions/ate-columns.extension";
import { AteIconRegistry } from "../../services/ate-icon-registry.service";
import { AteUploadProgress } from "../../extensions/ate-upload-progress.extension";
import { AtePastedImage } from "../../extensions/ate-pasted-image.extension";
import { AteLinkShortcut } from "../../extensions/ate-link-shortcut.extension";
import { AteBlockShortcuts } from "../../extensions/ate-block-shortcuts.extension";
import { AtePaste } from "../../extensions/ate-paste.extension";
import { AteTableExtension } from "../../extensions/ate-table.extension";
import { AteSourceStyles } from "../../extensions/ate-source-styles.extension";
import { AteTableSort, refreshTableSort } from "../../extensions/ate-table-sort.extension";
import { AteTableHandles } from "../../extensions/ate-table-handles.extension";
import { AteImageMultiSelect } from "../../extensions/ate-image-multi-select.extension";
import { AteTocNodeOptions } from "../table-of-contents/ate-toc-node.component";
import { AteTiptapStateExtension } from "../../extensions/ate-tiptap-state.extension";
import { AteToolbarComponent } from "../toolbar/ate-toolbar.component";
import { AteBubbleMenuComponent } from "../bubble-menus/text/ate-bubble-menu.component";
import { AteImageBubbleMenuComponent } from "../bubble-menus/image/ate-image-bubble-menu.component";
import { AteTableBubbleMenuComponent } from "../bubble-menus/table/ate-table-bubble-menu.component";
import { AteCellBubbleMenuComponent } from "../bubble-menus/table/ate-cell-bubble-menu.component";
import { AteTableColumnMenuComponent } from "../bubble-menus/table/ate-table-column-menu.component";
import { AteTableHandlesComponent } from "../bubble-menus/table/ate-table-handles.component";
import { AteTableRangeBarComponent } from "../bubble-menus/table/ate-table-range-bar.component";
import { AteLinkBubbleMenuComponent } from "../bubble-menus/link/ate-link-bubble-menu.component";
import { AteColorBubbleMenuComponent } from "../bubble-menus/color/ate-color-bubble-menu.component";
import { AteFontBubbleMenuComponent } from "../bubble-menus/font/ate-font-bubble-menu.component";
import { AtePasteBubbleMenuComponent } from "../bubble-menus/paste/ate-paste-bubble-menu.component";
import { AteFontService } from "../../services/ate-font.service";
import { AteBlockTypeService } from "../../services/ate-block-type.service";
import { AteBlockTypeBubbleMenuComponent } from "../bubble-menus/block-type/ate-block-type-bubble-menu.component";
import { AteFontSizeShortcuts } from "../../extensions/ate-font-size-shortcuts.extension";
import { currentFontSizePx } from "../../utils/ate-font.utils";
import { AteSlashCommandsComponent } from "../slash-commands/ate-slash-commands.component";
import { AteBlockControlsComponent } from "./ate-block-controls.component";
import { AteMobileBlockBarComponent } from "./ate-mobile-block-bar.component";
import { AteCustomSlashCommands } from "../../models/ate-slash-command.model";
import { AteEditToggleComponent } from "../edit-toggle/ate-edit-toggle.component";
import { AteImageService } from "../../services/ate-image.service";
import { AteI18nService } from "../../services/ate-i18n.service";
import { AteEditorI18n } from "../../services/ate-editor-i18n.service";
import { AteEditorCommandsService } from "../../services/ate-editor-commands.service";
import { AteColorPickerService } from "../../services/ate-color-picker.service";
import { AteLinkService } from "../../services/ate-link.service";
import { AteExportService } from "../../services/ate-export.service";
import { AteEditorRegistry } from "../../services/ate-editor-registry.service";
import { AteNoopValueAccessorDirective } from "../../directives/ate-noop-value-accessor.directive";
import { AteStateCalculator } from "../../models/ate-editor-state.model";
import { NgControl } from "@angular/forms";
import {
  filterSlashCommands,
  AteSlashCommandsConfig,
} from "../../config/ate-slash-commands.config";
import { registerAngularComponent } from "../../node-view/ate-register-angular-component";
import { RegisterAngularComponentOptions } from "../../node-view/ate-node-view.models";
import { ATE_GLOBAL_CONFIG } from "../../config/ate-global-config.token";
import { Type, Injector } from "@angular/core";

import { AteSelectionCalculator } from "../../extensions/calculators/ate-selection.calculator";
import { AteMarksCalculator } from "../../extensions/calculators/ate-marks.calculator";
import { AteTableCalculator } from "../../extensions/calculators/ate-table.calculator";
import { AteImageCalculator } from "../../extensions/calculators/ate-image.calculator";
import { AteStructureCalculator } from "../../extensions/calculators/ate-structure.calculator";
import { AteDiscoveryCalculator } from "../../extensions/calculators/ate-discovery.calculator";

import { AteToolbarConfig } from "../../models/ate-toolbar.model";
import {
  AteBubbleMenuConfig,
  AteImageBubbleMenuConfig,
  AteTableBubbleMenuConfig,
  AteCellBubbleMenuConfig,
} from "../../models/ate-bubble-menu.model";
import {
  AteEditorConfig,
  AteAngularNode,
  AteBlockControlsMode,
  AteAutofocusMode,
} from "../../models/ate-editor-config.model";
import { AteLinkClickBehavior } from "../../extensions/ate-link-click-behavior.extension";
import { AteBlockControlsExtension } from "../../extensions/ate-block-controls.extension";
import { AteDragAutoScroll } from "../../extensions/ate-drag-auto-scroll.extension";
import {
  ATE_DEFAULT_TOOLBAR_CONFIG,
  ATE_DEFAULT_BUBBLE_MENU_CONFIG,
  ATE_DEFAULT_IMAGE_BUBBLE_MENU_CONFIG,
  ATE_DEFAULT_IMAGE_UPLOAD_CONFIG,
  ATE_DEFAULT_PASTE_CONFIG,
  ATE_DEFAULT_FONT_FAMILIES,
  ATE_DEFAULT_FONT_SIZES,
  ATE_DEFAULT_TABLE_MENU_CONFIG,
  ATE_DEFAULT_CELL_MENU_CONFIG,
  ATE_DEFAULT_CONFIG,
} from "../../config/ate-editor.config";
import { concat, defer, Observable, of, tap } from "rxjs";
import {
  AteImageUploadHandler,
  AteImageSrcResolver,
  AteImageSizesConfig,
  AteImageUploadOptions,
  AteImageUploadResult,
  AteImageRejection,
  AtePastedImageRejection,
} from "../../models/ate-image.model";
import { AtePasteConfig } from "../../models/ate-paste.model";
import { AteSetContentOptions } from "../../models/ate-set-content.model";
import { SupportedLocale } from "../../i18n/ateTranslationsModel";
import { shallowArrayEqual, shallowObjectEqual } from "../../utils/ate-equality.utils";
import {
  ATE_BUILTIN_UI_DEPENDENCIES,
  STARTER_KIT_NAME_TO_OPTION,
  getExtensionName,
} from "../../utils/ate-extensions.utils";
import { ATE_EFFECT_OPTIONS } from "../../utils/ate-effect.utils";
import { shouldFallbackBlockControlsInside } from "../../utils/ate-block-controls-space.utils";

// Slash commands configuration is handled dynamically via slashCommandsConfigComputed

/**
 * The main rich-text editor component for Angular.
 *
 * Powered by Tiptap and built with a native Signal-based architecture, it provides
 * a seamless, high-performance editing experience. Supports automatic registration
 * of Angular components as interactive nodes ('Angular Nodes'), full Reactive Forms
 * integration, and extensive customization via the AteEditorConfig.
 */
@Component({
  selector: "angular-tiptap-editor",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [AteNoopValueAccessorDirective],
  host: {
    "[class.fill-container]": "finalFillContainer()",
    "[class.floating-toolbar]": "finalFloatingToolbar()",
    "[class.is-readonly]": "!finalEditable() && !mergedDisabled()",
    "[class.is-disabled]": "mergedDisabled()",
    "[style.--ate-border-width]": "finalSeamless() || mergedDisabled() ? '0' : null",
    "[style.--ate-background]":
      "finalSeamless() ? 'transparent' : (mergedDisabled() ? 'var(--ate-surface-tertiary)' : null)",
    "[style.--ate-toolbar-border-color]": "finalSeamless() ? 'transparent' : null",
    "[style.--ate-counter-background]": "finalSeamless() ? 'transparent' : null",
    "[style.--ate-counter-border-color]": "finalSeamless() ? 'transparent' : null",
    "[class.dark]": "config().theme === 'dark'",
    "[class.ate-blocks-inside]": "effectiveBlockControls() === 'inside'",
    "[class.ate-blocks-outside]": "effectiveBlockControls() === 'outside'",
    "[attr.data-theme]": "config().theme",
  },
  imports: [
    AteToolbarComponent,
    AteBubbleMenuComponent,
    AteImageBubbleMenuComponent,
    AteTableBubbleMenuComponent,
    AteCellBubbleMenuComponent,
    AteTableColumnMenuComponent,
    AteTableHandlesComponent,
    AteTableRangeBarComponent,
    AteSlashCommandsComponent,
    AteLinkBubbleMenuComponent,
    AteColorBubbleMenuComponent,
    AteFontBubbleMenuComponent,
    AteBlockTypeBubbleMenuComponent,
    AtePasteBubbleMenuComponent,
    AteEditToggleComponent,
    AteBlockControlsComponent,
    AteMobileBlockBarComponent,
  ],
  providers: [
    AteEditorCommandsService,
    AteImageService,
    AteColorPickerService,
    AteFontService,
    AteBlockTypeService,
    AteLinkService,
    AteExportService,
    AteEditorI18n,
  ],
  template: `
    <div class="ate-editor">
      <!-- Toolbar -->
      @if (finalEditable() && !mergedDisabled() && finalShowToolbar() && editor()) {
        <ate-toolbar
          [editor]="editor()!"
          [config]="finalToolbarConfig()"
          [imageUpload]="finalImageUploadConfig()"
          [floating]="finalFloatingToolbar()"
          (mouseenter)="hideBubbleMenus()"
          (mouseleave)="showBubbleMenus()" />
      }

      @if (finalShowEditToggle() && !mergedDisabled()) {
        <ate-edit-toggle
          [editable]="finalEditable()"
          [translations]="currentTranslations()"
          (editToggle)="toggleEditMode($event)" />
      }

      <!-- Editor Content -->
      @if (!editor() && ssrPreviewHtml()) {
        <div class="ate-content ate-ssr-preview">
          <div class="ProseMirror" [innerHTML]="ssrPreviewHtml()"></div>
        </div>
      }
      <div
        #editorElement
        class="ate-content"
        [hidden]="!editor() && !!ssrPreviewHtml()"
        [class.drag-over]="isDragOver()"
        (dragover)="onDragOver($event)"
        (drop)="onDrop($event)"
        (click)="onEditorClick($event)"
        (keydown.enter)="onEditorClick($event)"
        (keydown.space)="onEditorClick($event)"
        tabindex="0"
        role="application"
        [attr.aria-label]="currentTranslations().editor.placeholder"></div>

      <!-- Block Controls (Plus + Drag) -->
      @if (finalEditable() && !mergedDisabled() && editor() && finalBlockControls() !== "none") {
        <ate-block-controls
          [editor]="editor()!"
          [hoveredData]="hoveredBlock()"
          [turnInto]="!!finalBubbleMenuConfig().blockType"
          [style.display]="editorFullyInitialized() ? 'block' : 'none'"></ate-block-controls>
      }

      <!-- Mobile Editing Bar -->
      @if (
        editorFullyInitialized() &&
        finalEditable() &&
        !mergedDisabled() &&
        editor() &&
        (finalBlockControls() !== "none" || !finalShowToolbar() || finalShowBubbleMenu())
      ) {
        <ate-mobile-block-bar
          [editor]="editor()!"
          [bubbleMenuConfig]="finalBubbleMenuConfig()"
          [showFormatting]="finalShowBubbleMenu() || !finalShowToolbar()"
          [showAdd]="finalEnableSlashCommands()"
          [showBlockActions]="finalBlockControls() !== 'none'" />
      }

      <!-- Text Bubble Menu -->
      @if (finalEditable() && finalShowBubbleMenu() && editor()) {
        <ate-bubble-menu
          [editor]="editor()!"
          [config]="finalBubbleMenuConfig()"
          [style.display]="editorFullyInitialized() ? 'block' : 'none'"></ate-bubble-menu>
      }

      <!-- Image Bubble Menu -->
      @if (finalShowImageBubbleMenu() && editor()) {
        <ate-image-bubble-menu
          [editor]="editor()!"
          [config]="finalImageBubbleMenuConfig()"
          [imageUpload]="finalImageUploadConfig()"
          [sizes]="finalImageSizesConfig()"
          [style.display]="editorFullyInitialized() ? 'block' : 'none'"></ate-image-bubble-menu>
      }

      <!-- Link Bubble Menu -->
      @if (finalEditable() && editor()) {
        <ate-link-bubble-menu
          [editor]="editor()!"
          [style.display]="editorFullyInitialized() ? 'block' : 'none'"></ate-link-bubble-menu>
      }

      <!-- Color Bubble Menu -->
      @if (finalEditable() && editor()) {
        <ate-color-bubble-menu
          [editor]="editor()!"
          [style.display]="editorFullyInitialized() ? 'block' : 'none'"></ate-color-bubble-menu>
      }

      <!-- Font Family / Font Size Dropdown -->
      @if (finalEditable() && editor()) {
        <ate-font-bubble-menu
          [editor]="editor()!"
          [style.display]="editorFullyInitialized() ? 'block' : 'none'"></ate-font-bubble-menu>
      }

      <!-- "Turn into" Dropdown -->
      @if (finalEditable() && editor()) {
        <ate-block-type-bubble-menu
          [editor]="editor()!"
          [style.display]="
            editorFullyInitialized() ? 'block' : 'none'
          "></ate-block-type-bubble-menu>
      }

      <!-- "Keep | Merge | Clean up" after a paste in prompt mode -->
      @if (finalEditable() && editor()) {
        <ate-paste-bubble-menu
          [editor]="editor()!"
          [style.display]="editorFullyInitialized() ? 'block' : 'none'"></ate-paste-bubble-menu>
      }

      <!-- Slash Commands -->
      @if (finalEditable() && finalEnableSlashCommands() && editor()) {
        <ate-slash-commands
          [editor]="editor()!"
          [config]="finalSlashCommandsConfig()"
          [style.display]="editorFullyInitialized() ? 'block' : 'none'"></ate-slash-commands>
      }

      <!-- Table Menu -->
      @if (
        finalEditable() && finalShowTableBubbleMenu() && !finalEnableTableHandles() && editor()
      ) {
        <ate-table-bubble-menu
          [editor]="editor()!"
          [config]="finalTableBubbleMenuConfig()"
          [style.display]="editorFullyInitialized() ? 'block' : 'none'"></ate-table-bubble-menu>
      }

      <!-- Cell Menu -->
      @if (finalEditable() && finalShowCellBubbleMenu() && !finalEnableTableHandles() && editor()) {
        <ate-cell-bubble-menu
          [editor]="editor()!"
          [config]="finalCellBubbleMenuConfig()"
          [style.display]="editorFullyInitialized() ? 'block' : 'none'"></ate-cell-bubble-menu>
      }

      @if (finalEditable() && !mergedDisabled() && finalEnableTableHandles() && editor()) {
        <ate-table-handles
          [editor]="editor()!"
          [enableSort]="finalEnableTableSort()"
          [enableFilter]="finalEnableTableFilter()"
          [tableMenu]="finalTableBubbleMenuConfig()"
          [cellMenu]="finalCellBubbleMenuConfig()" />
        <ate-table-range-bar
          [editor]="editor()!"
          [config]="finalCellBubbleMenuConfig()"
          [style.display]="editorFullyInitialized() ? 'block' : 'none'"></ate-table-range-bar>
      }

      <!-- Table Column Menu -->
      @if (editor() && (finalEnableTableSort() || finalEnableTableFilter())) {
        <ate-table-column-menu
          [editor]="editor()!"
          [enableSort]="finalEnableTableSort() && !finalEnableTableHandles()"
          [enableFilter]="finalEnableTableFilter()" />
      }

      <!-- Counters -->
      @if (
        finalEditable() &&
        !mergedDisabled() &&
        finalShowFooter() &&
        (finalShowCharacterCount() || finalShowWordCount())
      ) {
        <div
          class="character-count"
          [class.limit-reached]="finalMaxCharacters() && characterCount() >= finalMaxCharacters()!">
          @if (finalShowCharacterCount()) {
            {{ characterCount() }}
            {{
              characterCount() > 1
                ? currentTranslations().editor.characterPlural
                : currentTranslations().editor.character
            }}
            @if (finalMaxCharacters()) {
              / {{ finalMaxCharacters() }}
            }
          }

          @if (finalShowCharacterCount() && finalShowWordCount()) {
            ,
          }

          @if (finalShowWordCount()) {
            {{ wordCount() }}
            {{
              wordCount() > 1
                ? currentTranslations().editor.wordPlural
                : currentTranslations().editor.word
            }}
          }
        </div>
      }
    </div>
  `,

  styles: [
    `
      /* ========================================
         CSS Custom Properties (Variables)
         Override these to customize the editor
         ======================================== */
      :host {
        /* ===== BASE TOKENS ===== */
        --ate-primary: #2563eb;
        --ate-primary-hover: #153ca9;
        --ate-primary-contrast: #ffffff;
        --ate-primary-light: color-mix(in srgb, var(--ate-primary), transparent 90%);
        --ate-primary-lighter: color-mix(in srgb, var(--ate-primary), transparent 95%);
        --ate-primary-light-alpha: color-mix(in srgb, var(--ate-primary), transparent 85%);

        --ate-surface: #ffffff;
        --ate-surface-secondary: #f8f9fa;
        --ate-surface-tertiary: #f1f5f9;

        --ate-text: #2d3748;
        --ate-text-secondary: #64748b;
        --ate-text-muted: #a0aec0;

        --ate-border: #e2e8f0;

        --ate-highlight-bg: #fef08a;
        --ate-highlight-color: #854d0e;

        --ate-button-hover: #f1f5f9;
        --ate-button-active: #e2e8f0;

        --ate-selection-bg: var(--ate-primary-light-alpha);

        --ate-error-color: #c53030;
        --ate-error-bg: #fed7d7;
        --ate-error-border: #feb2b2;

        /* ===== COMPONENT TOKENS ===== */
        --ate-border-color: var(--ate-border);
        --ate-border-width: 2px;
        --ate-border-radius: 12px;
        --ate-sub-border-radius: 8px;
        --ate-focus-color: var(--ate-primary);
        --ate-background: var(--ate-surface);

        /* Content */
        --ate-text-color: var(--ate-text, #2d3748);
        --ate-placeholder-color: var(--ate-text-muted, #a0aec0);
        --ate-list-marker-color: var(--ate-text-color);
        --ate-task-checkbox-size: 1.1em;
        --ate-task-checkbox-color: var(--ate-primary);
        --ate-task-gap: 0.5em;
        --ate-task-checked-text-color: var(--ate-text-muted, #a0aec0);
        --ate-link-color: var(--ate-primary);
        --ate-link-hover-color: var(--ate-primary-hover);

        /* ===== MENUS (Slash/Bubble) ===== */
        --ate-menu-bg: var(--ate-surface, #ffffff);
        --ate-menu-border-radius: var(--ate-border-radius, 12px);
        --ate-menu-border: var(--ate-border, #e2e8f0);
        --ate-menu-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
        --ate-menu-padding: 4px;
        --ate-menu-gap: 2px;

        /* Toolbar */
        --ate-toolbar-padding: var(--ate-menu-padding);
        --ate-toolbar-gap: var(--ate-menu-gap);
        --ate-toolbar-background: var(--ate-surface-secondary, #f8f9fa);
        --ate-toolbar-border-color: var(--ate-border, #e2e8f0);
        --ate-toolbar-button-color: var(--ate-text-secondary, #64748b);
        --ate-toolbar-button-hover-background: transparent;
        --ate-toolbar-button-active-background: color-mix(
          in srgb,
          var(--ate-primary, #2563eb),
          transparent 90%
        );
        --ate-toolbar-button-active-color: var(--ate-primary, #2563eb);

        /* Counter */
        --ate-counter-color: var(--ate-text-secondary, #64748b);
        --ate-counter-background: var(--ate-surface-secondary, #f8f9fa);
        --ate-counter-border-color: var(--ate-border, #e2e8f0);

        /* Drag & Drop */
        --ate-drag-background: #f0f8ff;
        --ate-drag-border-color: var(--ate-primary, #2563eb);

        /* Blockquote */
        --ate-blockquote-border-color: var(--ate-border, #e2e8f0);
        --ate-blockquote-background: var(--ate-surface-secondary, #f8f9fa);

        /* Code */
        --ate-code-background: var(--ate-surface-secondary, #f8f9fa);
        --ate-code-color: var(--ate-text, #2d3748);
        --ate-code-border-color: var(--ate-border, #e2e8f0);

        --ate-code-block-background: #0f172a;
        --ate-code-block-color: #e2e8f0;
        --ate-code-block-border-color: var(--ate-border, #e2e8f0);

        /* Images */
        --ate-image-border-radius: 16px;
        --ate-image-selected-color: var(--ate-primary, #2563eb);

        /* Scrollbars */
        --ate-scrollbar-width: 10px;
        --ate-scrollbar-thumb: var(--ate-border, #e2e8f0);
        --ate-scrollbar-thumb-hover: var(--ate-text-muted, #a0aec0);
        --ate-scrollbar-track: transparent;

        /* Tables */
        --ate-table-border-color: var(--ate-border, #e2e8f0);
        --ate-table-header-background: var(--ate-surface-secondary, #f8f9fa);
        --ate-table-header-color: var(--ate-text, #2d3748);
        --ate-table-cell-background: var(--ate-surface, #ffffff);
        --ate-table-cell-selected-background: color-mix(
          in srgb,
          var(--ate-primary, #2563eb),
          transparent 90%
        );
        --ate-table-cell-bg-gray: rgba(100, 116, 139, 0.08);
        --ate-table-cell-bg-accent: color-mix(in srgb, var(--ate-primary, #2563eb) 7%, transparent);
        --ate-table-cell-bg-blue: rgba(59, 130, 246, 0.1);
        --ate-table-cell-bg-green: rgba(34, 197, 94, 0.1);
        --ate-table-cell-bg-amber: rgba(245, 158, 11, 0.12);
        --ate-table-cell-bg-red: rgba(239, 68, 68, 0.1);
        --ate-table-cell-bg-purple: rgba(168, 85, 247, 0.1);
        --ate-table-border-muted: color-mix(in srgb, var(--ate-border, #e2e8f0) 55%, transparent);
        --ate-table-border-strong: color-mix(in srgb, var(--ate-text, #2d3748) 28%, transparent);
        --ate-table-border-primary: color-mix(
          in srgb,
          var(--ate-primary, #2563eb) 45%,
          var(--ate-border, #e2e8f0)
        );
        --ate-table-border-blue: rgba(59, 130, 246, 0.45);
        --ate-table-border-green: rgba(34, 197, 94, 0.45);
        --ate-table-border-amber: rgba(245, 158, 11, 0.5);
        --ate-table-border-red: rgba(239, 68, 68, 0.45);
        --ate-table-border-purple: rgba(168, 85, 247, 0.45);
        --ate-table-resize-handle-color: var(--ate-primary, #2563eb);
        --ate-table-row-hover-background: color-mix(
          in srgb,
          var(--ate-primary, #2563eb),
          transparent 95%
        );
        --ate-table-handle-background: var(--ate-surface, #ffffff);
        --ate-table-handle-border-color: var(--ate-border, #e2e8f0);
        --ate-table-handle-color: var(--ate-text-secondary, #64748b);
        --ate-table-handle-active-background: var(--ate-primary, #2563eb);
        --ate-table-handle-active-color: var(--ate-primary-contrast, #ffffff);
        --ate-table-preview-remove-background: color-mix(
          in srgb,
          var(--ate-error-color, #c53030),
          transparent 88%
        );
        --ate-table-preview-remove-border-color: var(--ate-error-color, #c53030);
        --ate-table-preview-insert-color: var(--ate-primary, #2563eb);

        /* Floating UI & Tooltips */
        --ate-tooltip-bg: var(--ate-code-block-background, #0f172a);
        --ate-tooltip-color: var(--ate-code-block-color, #e2e8f0);
      }

      /* Manual dark mode with class or data attribute */
      :host(.dark),
      :host([data-theme="dark"]) {
        /* ===== DARK BASE TOKENS ===== */
        --ate-primary: #3b82f6;
        --ate-primary-contrast: #ffffff;
        --ate-primary-light: color-mix(in srgb, var(--ate-primary), transparent 85%);
        --ate-primary-lighter: color-mix(in srgb, var(--ate-primary), transparent 92%);
        --ate-primary-light-alpha: color-mix(in srgb, var(--ate-primary), transparent 80%);

        --ate-surface: #020617;
        --ate-surface-secondary: #0f172a;
        --ate-surface-tertiary: #1e293b;

        --ate-text: #f8fafc;
        --ate-text-secondary: #94a3b8;
        --ate-text-muted: #64748b;

        --ate-border: #1e293b;

        --ate-highlight-bg: #854d0e;
        --ate-highlight-color: #fef08a;

        --ate-button-hover: #1e293b;
        --ate-button-active: #0f172a;

        /* ===== MENUS (Slash/Bubble) ===== */
        --ate-menu-border: rgba(255, 255, 255, 0.1);
        --ate-menu-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.3), 0 10px 10px -5px rgba(0, 0, 0, 0.2);

        --ate-error-color: #f87171;
        --ate-error-bg: #450a0a;
        --ate-error-border: #7f1d1d;

        /* ===== DARK COMPONENT OVERRIDES ===== */
        --ate-drag-background: var(--ate-surface-tertiary);
        --ate-drag-border-color: var(--ate-primary);
        --ate-blockquote-border-color: var(--ate-primary);
        --ate-toolbar-button-active-background: var(--ate-primary-light);
        --ate-toolbar-button-active-color: var(--ate-primary);
        --ate-button-hover: var(--ate-surface-tertiary);
        --ate-button-active: var(--ate-surface-secondary);
        --ate-scrollbar-thumb: var(--ate-surface-tertiary);
        --ate-scrollbar-thumb-hover: var(--ate-text-muted);

        --ate-table-cell-bg-gray: rgba(148, 163, 184, 0.14);
        --ate-table-cell-bg-accent: color-mix(in srgb, var(--ate-primary) 16%, transparent);
        --ate-table-cell-bg-blue: rgba(59, 130, 246, 0.2);
        --ate-table-cell-bg-green: rgba(34, 197, 94, 0.2);
        --ate-table-cell-bg-amber: rgba(245, 158, 11, 0.22);
        --ate-table-cell-bg-red: rgba(239, 68, 68, 0.2);
        --ate-table-cell-bg-purple: rgba(168, 85, 247, 0.2);
        --ate-table-border-muted: color-mix(in srgb, var(--ate-border) 55%, transparent);
        --ate-table-border-strong: color-mix(in srgb, var(--ate-text) 34%, transparent);
        --ate-table-border-primary: color-mix(in srgb, var(--ate-primary) 55%, var(--ate-border));
        --ate-table-border-blue: rgba(96, 165, 250, 0.5);
        --ate-table-border-green: rgba(74, 222, 128, 0.5);
        --ate-table-border-amber: rgba(251, 191, 36, 0.55);
        --ate-table-border-red: rgba(248, 113, 113, 0.5);
        --ate-table-border-purple: rgba(192, 132, 252, 0.5);
      }

      /* Host styles pour fillContainer */
      :host(.fill-container) {
        display: block;
        height: 100%;
      }

      /* Main editor container */
      .ate-editor {
        border: var(--ate-border-width) solid var(--ate-border-color);
        border-radius: var(--ate-border-radius);
        background: var(--ate-background);
        overflow: visible;
        transition: border-color 0.2s ease;
        position: relative;
      }

      /* Floating Toolbar Mode */
      :host(.floating-toolbar) .ate-editor {
        overflow: visible;
      }

      /* Fill container mode - editor fills its parent */
      :host(.fill-container) .ate-editor {
        display: flex;
        flex-direction: column;
        height: 100%;
      }

      :host(.fill-container) .ate-content-wrapper {
        flex: 1;
        min-height: 0;
      }

      :host(.fill-container) .ate-content {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
      }

      .ate-editor:focus-within {
        border-color: var(--ate-focus-color);
      }

      /* Editor content area */
      .ate-content {
        min-height: var(--editor-min-height, 200px);
        height: var(--editor-height, auto);
        max-height: var(--editor-max-height, none);
        overflow-y: var(--editor-overflow, visible);
        outline: none;
        position: relative;
        scrollbar-width: thin;
        scrollbar-color: var(--ate-scrollbar-thumb) var(--ate-scrollbar-track);
      }

      :host(.is-disabled) .ate-content {
        cursor: not-allowed;
        opacity: 0.7;
        user-select: none;
        pointer-events: none;
        background-color: var(--ate-surface-tertiary);
      }

      :host(.is-readonly) .ate-content {
        cursor: default;
        user-select: text;
      }

      :host(.is-readonly) .ate-content ::ng-deep .ate-link {
        cursor: pointer;
        pointer-events: auto;
      }

      .ate-content::-webkit-scrollbar {
        width: var(--ate-scrollbar-width);
      }

      .ate-content-wrapper {
        position: relative;
        display: flex;
        flex-direction: column;
        min-height: 0;
      }

      .ate-content-wrapper .ate-content {
        flex: 1;
      }

      .ate-content::-webkit-scrollbar-track {
        background: var(--ate-scrollbar-track);
      }

      .ate-content::-webkit-scrollbar-thumb {
        background: var(--ate-scrollbar-thumb);
        border: 3px solid transparent;
        background-clip: content-box;
        border-radius: 10px;
      }

      .ate-content::-webkit-scrollbar-thumb:hover {
        background: var(--ate-scrollbar-thumb-hover);
        background-clip: content-box;
      }

      .ate-content.drag-over {
        background: var(--ate-drag-background);
        border: 2px dashed var(--ate-drag-border-color);
      }

      /* Compteur de caractères */
      .character-count {
        padding: 6px 8px;
        font-size: 12px;
        color: var(--ate-counter-color);
        text-align: right;
        border-top: 1px solid var(--ate-counter-border-color);
        background: var(--ate-counter-background);
        transition: color 0.2s ease;
        border-bottom-left-radius: calc(var(--ate-border-radius) - var(--ate-border-width));
        border-bottom-right-radius: calc(var(--ate-border-radius) - var(--ate-border-width));
      }

      .character-count.limit-reached {
        color: var(--ate-error-color, #ef4444);
        font-weight: 600;
      }

      :host.ate-blocks-inside {
        --ate-content-gutter: max(54px, calc(70px - var(--ate-content-padding-inline, 16px)));
      }

      @media (max-width: 768px), (hover: none) and (pointer: coarse) {
        :host.ate-blocks-inside {
          --ate-content-gutter: 0px;
        }

        ate-block-controls {
          display: none !important;
        }
      }

      /* Styles ProseMirror avec :host ::ng-deep */
      :host ::ng-deep .ProseMirror {
        max-width: var(--ate-content-max-width, none);
        margin-inline: auto;
        padding-inline-start: calc(var(--ate-content-padding-inline, 16px) + var(--ate-content-gutter, 0px));
        padding-inline-end: var(--ate-content-padding-inline, 16px);
        padding-block: var(--ate-content-padding-block, 16px);
        outline: none;
        line-height: var(--ate-line-height, 1.6);
        color: var(--ate-text-color);
        min-height: 100%;
        /* S'assurer que le contenu s'étend correctement dans un conteneur scrollable */
        word-wrap: break-word;
        overflow-wrap: break-word;
      }

      :host ::ng-deep .ProseMirror > h1,
      :host ::ng-deep .ProseMirror > h2,
      :host ::ng-deep .ProseMirror > h3,
      :host ::ng-deep .ProseMirror > h4,
      :host ::ng-deep .ProseMirror > h5,
      :host ::ng-deep .ProseMirror > h6,
      :host ::ng-deep .ProseMirror > p,
      :host ::ng-deep .ProseMirror > ul,
      :host ::ng-deep .ProseMirror > ol,
      :host ::ng-deep .ProseMirror > blockquote,
      :host ::ng-deep .ProseMirror > pre {
        max-width: var(--ate-prose-max-width, none);
      }

      :host ::ng-deep .ProseMirror ::selection {
        background-color: var(--ate-selection-bg);
        color: inherit;
      }

      :host ::ng-deep .ProseMirror ::-moz-selection {
        background-color: var(--ate-selection-bg);
        color: inherit;
      }

      /* Titres */
      :host ::ng-deep .ProseMirror h1 {
        font-size: var(--ate-h1-size, 2em);
        font-weight: var(--ate-h1-weight, bold);
        line-height: var(--ate-h1-line-height, 1.2);
        letter-spacing: var(--ate-h1-letter-spacing, normal);
        margin: var(--ate-h1-margin, 0 0 0.5em 0);
      }

      :host ::ng-deep .ProseMirror h2 {
        font-size: var(--ate-h2-size, 1.5em);
        font-weight: var(--ate-h2-weight, bold);
        line-height: var(--ate-h2-line-height, 1.3);
        letter-spacing: var(--ate-h2-letter-spacing, normal);
        margin: var(--ate-h2-margin, 1em 0 0.5em 0);
      }

      :host ::ng-deep .ProseMirror h3 {
        font-size: var(--ate-h3-size, 1.25em);
        font-weight: var(--ate-h3-weight, bold);
        margin: var(--ate-h3-margin, 1em 0 0.5em 0);
      }

      :host ::ng-deep .ProseMirror h4 {
        font-size: 1.1em;
        font-weight: bold;
        margin-top: 1em;
        margin-bottom: 0.5em;
      }

      :host ::ng-deep .ProseMirror h5,
      :host ::ng-deep .ProseMirror h6 {
        font-size: 1em;
        font-weight: bold;
        margin-top: 1em;
        margin-bottom: 0.5em;
      }

      /* Paragraphes et listes (Normalisation contre les CSS Resets globaux type Tailwind) */
      :host ::ng-deep .ProseMirror p {
        font-size: var(--ate-p-size, 1em);
        margin: var(--ate-p-margin, 0.5em 0);
      }

      :host ::ng-deep .ProseMirror ul {
        list-style-type: disc;
        list-style-position: outside;
        padding-left: 2em;
        margin: 0.5em 0;
      }

      :host ::ng-deep .ProseMirror ol {
        list-style-type: decimal;
        list-style-position: outside;
        padding-left: 2em;
        margin: 0.5em 0;
      }

      :host ::ng-deep .ProseMirror ul ul {
        list-style-type: circle;
      }

      :host ::ng-deep .ProseMirror ul ul ul {
        list-style-type: square;
      }

      :host ::ng-deep .ProseMirror ol ol {
        list-style-type: lower-alpha;
      }

      :host ::ng-deep .ProseMirror ol ol ol {
        list-style-type: lower-roman;
      }

      :host ::ng-deep .ProseMirror li::marker {
        color: var(--ate-list-marker-color);
      }

      :host ::ng-deep .ProseMirror ul[data-type="taskList"] {
        list-style-type: none;
        padding-left: 0;
      }

      :host ::ng-deep .ProseMirror ul[data-type="taskList"] ul[data-type="taskList"] {
        padding-left: 0;
        margin: 0.25em 0 0;
      }

      :host ::ng-deep .ProseMirror ul[data-type="taskList"] > li {
        display: flex;
        align-items: flex-start;
        gap: var(--ate-task-gap);
        margin: 0.35em 0;
      }

      :host ::ng-deep .ProseMirror ul[data-type="taskList"] > li > label {
        display: flex;
        align-items: center;
        height: calc(var(--ate-line-height, 1.6) * 1em);
        flex-shrink: 0;
        user-select: none;
      }

      :host ::ng-deep .ProseMirror ul[data-type="taskList"] > li > label > input[type="checkbox"] {
        font-size: inherit;
        width: var(--ate-task-checkbox-size);
        height: var(--ate-task-checkbox-size);
        margin: 0;
        accent-color: var(--ate-task-checkbox-color);
        cursor: pointer;
      }

      :host ::ng-deep .ProseMirror ul[data-type="taskList"] > li > div {
        flex: 1;
        min-width: 0;
      }

      :host ::ng-deep .ProseMirror ul[data-type="taskList"] > li > div > p {
        margin: 0;
      }

      :host ::ng-deep .ProseMirror ul[data-type="taskList"] > li > div > p + p {
        margin-top: 0.5em;
      }

      :host ::ng-deep .ProseMirror ul[data-type="taskList"] > li[data-checked="true"] > div {
        color: var(--ate-task-checked-text-color);
        text-decoration: line-through;
      }

      :host ::ng-deep .ProseMirror hr {
        border: none;
        border-top: 1px solid var(--ate-border);
        margin: 1.5em 0;
      }

      /* Citations */
      :host ::ng-deep .ProseMirror blockquote {
        border-left: 4px solid var(--ate-blockquote-border-color);
        padding-left: 1em;
        margin: 1em 0;
        background: var(--ate-blockquote-background);
        padding: 0.5em 1em;
        border-radius: 0 4px 4px 0;
      }

      /* Code */
      :host ::ng-deep .ProseMirror code {
        background: var(--ate-code-background);
        color: var(--ate-code-color);
        border: 1px solid var(--ate-code-border-color);
        padding: 0.15em 0.4em;
        border-radius: 4px;
        font-family: "JetBrains Mono", "Fira Code", "Monaco", "Consolas", monospace;
        font-size: 0.85em;
        font-weight: 500;
      }

      :host ::ng-deep .ProseMirror pre {
        background: var(--ate-code-block-background);
        color: var(--ate-code-block-color);
        border: 1px solid var(--ate-code-block-border-color);
        padding: 1em;
        border-radius: var(--ate-border-radius);
        overflow-x: auto;
        margin: 1em 0;
      }

      :host ::ng-deep .ProseMirror pre code {
        background: none;
        color: inherit;
        border: none;
        padding: 0;
      }

      /* Placeholder */
      :host ::ng-deep .ProseMirror p.is-editor-empty:first-child::before {
        content: attr(data-placeholder);
        color: var(--ate-placeholder-color);
        pointer-events: none;
        float: left;
        height: 0;
      }

      /* Mode lecture seule */
      :host ::ng-deep .ProseMirror[contenteditable="false"] {
        /* Allow interaction in read-only mode (links, node selection) */
      }

      :host ::ng-deep .ProseMirror[contenteditable="false"] img {
        cursor: pointer;
      }

      :host ::ng-deep .ProseMirror[contenteditable="false"] a {
        cursor: pointer;
      }

      :host ::ng-deep .ProseMirror[contenteditable="false"] img:hover {
        transform: none;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
      }

      :host ::ng-deep .ProseMirror[contenteditable="false"] img.ProseMirror-selectednode {
        outline: none;
      }

      /* Styles pour les images */
      :host ::ng-deep .ProseMirror img {
        position: relative;
        display: inline-block;
        max-width: 100%;
        height: auto;
        cursor: pointer;
        transition: all 0.2s ease;
        border: 2px solid transparent;
        border-radius: var(--ate-image-border-radius);
      }

      :host ::ng-deep .ProseMirror img:hover {
        border-color: var(--ate-border-color);
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
      }

      :host ::ng-deep .ProseMirror img.ProseMirror-selectednode,
      :host ::ng-deep .resizable-image-container.selected img,
      :host ::ng-deep .ate-image-set-selected img {
        border-color: var(--ate-image-selected-color);
        transition: all 0.2s ease;
      }

      /* Alignment Support (ProseMirror / ATE Wrapper) */
      :host ::ng-deep .ProseMirror [data-text-align="center"],
      :host ::ng-deep .ProseMirror [data-align="center"] {
        text-align: center;
      }

      :host ::ng-deep .ProseMirror [data-text-align="right"],
      :host ::ng-deep .ProseMirror [data-align="right"] {
        text-align: right;
      }

      :host ::ng-deep .ProseMirror [data-text-align="left"],
      :host ::ng-deep .ProseMirror [data-align="left"] {
        text-align: left;
      }

      /* Conteneur pour les images redimensionnables */
      :host ::ng-deep .resizable-image-wrapper {
        display: block;
        width: 100%;
        margin: 0.5em 0;
      }

      :host ::ng-deep .resizable-image-container {
        position: relative;
        display: inline-block;
        max-width: 100%;
      }

      /* Conteneur des contrôles de redimensionnement */
      :host ::ng-deep .resize-controls {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        pointer-events: none;
        z-index: 1000;
        opacity: 0;
        transition: opacity 0.2s ease;
      }

      /* Styles pour le SlashCommandComponent */
      ::ng-deep .ate-slash-decoration {
        background: var(
          --ate-primary-light,
          color-mix(in srgb, var(--ate-primary, #2563eb), transparent 90%)
        );
        padding: 4px 8px;
        border-radius: var(--ate-sub-border-radius, 8px);
      }

      ::ng-deep .ate-slash-decoration.is-empty::after {
        content: attr(data-decoration-content);
        color: var(--ate-text-secondary);
        font-weight: 400;
        opacity: 0.7;
      }

      /* Afficher les poignées au hover (même si non sélectionné) - Uniquement si éditable */
      :host:not(.is-readonly):not(.is-disabled)
        ::ng-deep
        .resizable-image-container:hover
        .resize-controls,
      :host:not(.is-readonly):not(.is-disabled) ::ng-deep body.resizing .resize-controls {
        opacity: 1;
      }

      /* Poignées de redimensionnement */
      :host ::ng-deep .resize-handle {
        position: absolute;
        width: 0.35rem;
        height: 2rem;
        background: var(--ate-primary);
        border: 2px solid var(--ate-surface);
        border-radius: var(--ate-border-radius);
        pointer-events: all;
        cursor: pointer;
        z-index: 1001;
        transition: all 0.15s ease;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
      }

      :host ::ng-deep .resize-handle:hover {
        background: var(--ate-primary);
        box-shadow: 0 3px 8px rgba(0, 0, 0, 0.3);
      }

      :host ::ng-deep .resize-handle:active {
        background: var(--ate-primary);
      }

      /* Poignées des côtés avec scale séparé pour centrage */
      :host ::ng-deep .resize-handle-w:hover,
      :host ::ng-deep .resize-handle-e:hover {
        background: var(--ate-primary-hover);
      }

      :host ::ng-deep .resize-handle-w:active,
      :host ::ng-deep .resize-handle-e:active {
        transform: translateY(-50%) scale(0.9);
        background: var(--ate-primary-hover);
      }

      /* Positions spécifiques pour chaque poignée */
      :host ::ng-deep .resize-handle-w {
        top: 50%;
        left: 0.35rem;
        transform: translateY(-50%);
        cursor: w-resize;
      }
      :host ::ng-deep .resize-handle-e {
        top: 50%;
        right: 0.35rem;
        transform: translateY(-50%);
        cursor: e-resize;
      }

      /* Styles pour le redimensionnement en cours */
      :host ::ng-deep body.resizing {
        user-select: none;
        cursor: crosshair;
      }

      :host ::ng-deep body.resizing .ProseMirror {
        pointer-events: none;
      }

      :host ::ng-deep body.resizing .ProseMirror .resizable-image-container {
        pointer-events: none;
      }

      /* Styles pour les informations de taille d'image */
      :host ::ng-deep .image-size-info {
        position: absolute;
        bottom: -20px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(0, 0, 0, 0.8);
        color: white;
        padding: 2px 6px;
        border-radius: 3px;
        font-size: 11px;
        white-space: nowrap;
        opacity: 0;
        transition: opacity 0.2s ease;
      }

      :host ::ng-deep .resizable-image-container:hover .image-size-info {
        opacity: 1;
      }
      /* Styles pour les tables */
      :host ::ng-deep .ProseMirror table {
        border-collapse: separate;
        border-spacing: 0;
        margin: 0;
        table-layout: fixed;
        width: 100%;
        border-radius: 8px;
        overflow: hidden;
      }

      :host ::ng-deep .ProseMirror table td,
      :host ::ng-deep .ProseMirror table th {
        border: none;
        border-right: 1px solid var(--ate-table-border-color);
        border-bottom: 1px solid var(--ate-table-border-color);
        box-sizing: border-box;
        min-width: 1em;
        padding: 8px 12px;
        position: relative;
        vertical-align: top;
        text-align: left;
      }

      :host ::ng-deep .ProseMirror table td {
        background: var(--ate-table-cell-background);
      }

      /* Ajouter les bordures externes manquantes pour former la bordure du tableau */
      :host ::ng-deep .ProseMirror table td:first-child,
      :host ::ng-deep .ProseMirror table th:first-child {
        border-left: 1px solid var(--ate-table-border-color);
      }

      :host ::ng-deep .ProseMirror table tr:first-child td,
      :host ::ng-deep .ProseMirror table tr:first-child th {
        border-top: 1px solid var(--ate-table-border-color);
      }

      /* Coins arrondis */
      :host ::ng-deep .ProseMirror table tr:first-child th:first-child {
        border-top-left-radius: 8px;
      }

      :host ::ng-deep .ProseMirror table tr:first-child th:last-child {
        border-top-right-radius: 8px;
      }

      :host ::ng-deep .ProseMirror table tr:last-child td:first-child {
        border-bottom-left-radius: 8px;
      }

      :host ::ng-deep .ProseMirror table tr:last-child td:last-child {
        border-bottom-right-radius: 8px;
      }

      /* En-têtes de table */
      :host ::ng-deep .ProseMirror table th {
        background: var(--ate-table-header-background);
        font-weight: 600;
        color: var(--ate-table-header-color);
      }

      /* Cell background presets and custom CSS colors */
      :host ::ng-deep .ProseMirror table td[data-bg-color],
      :host ::ng-deep .ProseMirror table th[data-bg-color] {
        background: var(--ate-cell-bg);
      }

      :host ::ng-deep .ProseMirror table td[data-bg-color="gray"],
      :host ::ng-deep .ProseMirror table th[data-bg-color="gray"] {
        background: var(--ate-table-cell-bg-gray);
      }

      :host ::ng-deep .ProseMirror table td[data-bg-color="accent"],
      :host ::ng-deep .ProseMirror table th[data-bg-color="accent"] {
        background: var(--ate-table-cell-bg-accent);
      }

      :host ::ng-deep .ProseMirror table td[data-bg-color="blue"],
      :host ::ng-deep .ProseMirror table th[data-bg-color="blue"] {
        background: var(--ate-table-cell-bg-blue);
      }

      :host ::ng-deep .ProseMirror table td[data-bg-color="green"],
      :host ::ng-deep .ProseMirror table th[data-bg-color="green"] {
        background: var(--ate-table-cell-bg-green);
      }

      :host ::ng-deep .ProseMirror table td[data-bg-color="amber"],
      :host ::ng-deep .ProseMirror table th[data-bg-color="amber"] {
        background: var(--ate-table-cell-bg-amber);
      }

      :host ::ng-deep .ProseMirror table td[data-bg-color="red"],
      :host ::ng-deep .ProseMirror table th[data-bg-color="red"] {
        background: var(--ate-table-cell-bg-red);
      }

      :host ::ng-deep .ProseMirror table td[data-bg-color="purple"],
      :host ::ng-deep .ProseMirror table th[data-bg-color="purple"] {
        background: var(--ate-table-cell-bg-purple);
      }

      /* Table border color presets */
      :host ::ng-deep .ProseMirror table[data-border-color="muted"] {
        --ate-table-border-color: var(--ate-table-border-muted);
      }

      :host ::ng-deep .ProseMirror table[data-border-color="strong"] {
        --ate-table-border-color: var(--ate-table-border-strong);
      }

      :host ::ng-deep .ProseMirror table[data-border-color="primary"] {
        --ate-table-border-color: var(--ate-table-border-primary);
      }

      :host ::ng-deep .ProseMirror table[data-border-color="blue"] {
        --ate-table-border-color: var(--ate-table-border-blue);
      }

      :host ::ng-deep .ProseMirror table[data-border-color="green"] {
        --ate-table-border-color: var(--ate-table-border-green);
      }

      :host ::ng-deep .ProseMirror table[data-border-color="amber"] {
        --ate-table-border-color: var(--ate-table-border-amber);
      }

      :host ::ng-deep .ProseMirror table[data-border-color="red"] {
        --ate-table-border-color: var(--ate-table-border-red);
      }

      :host ::ng-deep .ProseMirror table[data-border-color="purple"] {
        --ate-table-border-color: var(--ate-table-border-purple);
      }

      /* Table border styles (explicit td/th selectors so ShadowCss never adds _ngcontent attributes) */
      :host ::ng-deep .ProseMirror table[data-border-style="horizontal"] {
        border-radius: 0;
      }

      :host ::ng-deep .ProseMirror table[data-border-style="horizontal"] td,
      :host ::ng-deep .ProseMirror table[data-border-style="horizontal"] th,
      :host ::ng-deep .ProseMirror table[data-border-style="horizontal"] tr:first-child td,
      :host ::ng-deep .ProseMirror table[data-border-style="horizontal"] tr:first-child th,
      :host ::ng-deep .ProseMirror table[data-border-style="horizontal"] td:first-child,
      :host ::ng-deep .ProseMirror table[data-border-style="horizontal"] th:first-child {
        border-left-color: transparent;
        border-right-color: transparent;
        border-top-color: transparent;
        border-radius: 0;
      }

      :host ::ng-deep .ProseMirror table[data-border-style="outer"] td,
      :host ::ng-deep .ProseMirror table[data-border-style="outer"] th,
      :host ::ng-deep .ProseMirror table[data-border-style="outer"] tr:first-child td,
      :host ::ng-deep .ProseMirror table[data-border-style="outer"] tr:first-child th,
      :host ::ng-deep .ProseMirror table[data-border-style="outer"] td:first-child,
      :host ::ng-deep .ProseMirror table[data-border-style="outer"] th:first-child {
        border-color: transparent;
      }

      :host ::ng-deep .ProseMirror table[data-border-style="outer"] tr:first-child td,
      :host ::ng-deep .ProseMirror table[data-border-style="outer"] tr:first-child th {
        border-top-color: var(--ate-table-border-color);
      }

      :host ::ng-deep .ProseMirror table[data-border-style="outer"] tr:last-child td,
      :host ::ng-deep .ProseMirror table[data-border-style="outer"] tr:last-child th {
        border-bottom-color: var(--ate-table-border-color);
      }

      :host ::ng-deep .ProseMirror table[data-border-style="outer"] td:first-child,
      :host ::ng-deep .ProseMirror table[data-border-style="outer"] th:first-child {
        border-left-color: var(--ate-table-border-color);
      }

      :host ::ng-deep .ProseMirror table[data-border-style="outer"] td:last-child,
      :host ::ng-deep .ProseMirror table[data-border-style="outer"] th:last-child {
        border-right-color: var(--ate-table-border-color);
      }

      :host ::ng-deep .ProseMirror table[data-border-style="none"] {
        border-radius: 0;
      }

      :host ::ng-deep .ProseMirror table[data-border-style="none"] td,
      :host ::ng-deep .ProseMirror table[data-border-style="none"] th,
      :host ::ng-deep .ProseMirror table[data-border-style="none"] tr:first-child td,
      :host ::ng-deep .ProseMirror table[data-border-style="none"] tr:first-child th,
      :host ::ng-deep .ProseMirror table[data-border-style="none"] td:first-child,
      :host ::ng-deep .ProseMirror table[data-border-style="none"] th:first-child {
        border-color: transparent;
        border-radius: 0;
      }

      /* Cellules sélectionnées */
      :host ::ng-deep .ProseMirror table .selectedCell:after {
        background: var(--ate-table-cell-selected-background);
        content: "";
        left: 0;
        right: 0;
        top: 0;
        bottom: 0;
        pointer-events: none;
        position: absolute;
        z-index: 2;
      }

      /* Poignées de redimensionnement */
      :host ::ng-deep .ProseMirror table .column-resize-handle {
        position: absolute;
        right: -2px;
        top: 0;
        bottom: 0;
        width: 4px;
        background-color: var(--ate-table-resize-handle-color);
        opacity: 0;
        transition: opacity 0.2s ease;
      }

      :host ::ng-deep .ProseMirror table:hover .column-resize-handle {
        opacity: 1;
      }

      :host ::ng-deep .ProseMirror table .column-resize-handle:hover {
        background-color: var(--ate-focus-color);
      }

      /* Column menu button of the header cells */
      :host ::ng-deep .ProseMirror table .ate-table-column {
        float: right;
        display: inline-flex;
        align-items: center;
        gap: 2px;
        margin-left: 6px;
        user-select: none;
      }

      :host ::ng-deep .ProseMirror table .ate-table-column-sort {
        font-size: 0.7em;
        color: var(--ate-primary);
      }

      :host ::ng-deep .ProseMirror table .ate-table-column-button {
        display: inline-grid;
        place-items: center;
        width: 20px;
        height: 20px;
        padding: 0;
        border: 1px solid transparent;
        border-radius: 4px;
        background: transparent;
        color: var(--ate-text-secondary);
        cursor: pointer;
      }

      :host ::ng-deep .ProseMirror table .ate-table-column-button:hover,
      :host ::ng-deep .ProseMirror table .ate-table-column-button[aria-expanded="true"] {
        border-color: var(--ate-table-border-color);
        background: var(--ate-table-cell-background);
        color: var(--ate-text);
      }

      :host ::ng-deep .ProseMirror table .ate-table-column-button:focus-visible {
        outline: 2px solid var(--ate-primary);
        outline-offset: 1px;
      }

      :host ::ng-deep .ProseMirror table .ate-table-column-button.is-filtered {
        position: relative;
        border-color: var(--ate-primary);
        color: var(--ate-primary);
      }

      :host ::ng-deep .ProseMirror table .ate-table-column-button.is-filtered::after {
        content: "";
        position: absolute;
        top: -3px;
        right: -3px;
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: var(--ate-primary);
      }

      :host ::ng-deep .ProseMirror tr[data-ate-table-hidden] {
        display: none;
      }

      /* Filter status shown above a filtered table */
      :host ::ng-deep .ProseMirror .ate-table-filter-status {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
        margin: 8px 0 -4px;
        color: var(--ate-text-secondary);
        font-size: 0.85em;
        user-select: none;
      }

      :host ::ng-deep .ProseMirror .ate-table-filter-status.is-empty {
        color: var(--ate-text);
      }

      :host ::ng-deep .ProseMirror .ate-table-filter-clear {
        padding: 0;
        border: none;
        background: none;
        color: var(--ate-primary);
        font: inherit;
        text-decoration: underline;
        cursor: pointer;
      }

      :host ::ng-deep .ProseMirror .ate-table-filter-clear:focus-visible {
        outline: 2px solid var(--ate-primary);
        outline-offset: 1px;
      }

      /* Container avec scroll horizontal */
      :host ::ng-deep .ProseMirror .tableWrapper {
        overflow-x: auto;
        margin: 1em 0;
        border-radius: 8px;
      }

      :host ::ng-deep .ProseMirror .tableWrapper table {
        margin: 0;
        border-radius: 8px;
        min-width: 600px;
        overflow: hidden;
      }

      /* Paragraphes dans les tables */
      :host ::ng-deep .ProseMirror table p {
        margin: 0;
      }

      /* Styles pour les lignes avec hover */
      :host ::ng-deep .ProseMirror table tbody tr:hover td:not([data-bg-color]) {
        background-color: var(--ate-table-row-hover-background);
      }
    `,
  ],
})
export class AngularTiptapEditorComponent implements AfterViewInit, OnDestroy {
  /** Configuration globale de l'éditeur */
  config = input<AteEditorConfig>({});

  content = input<string>("");
  placeholder = input<string | undefined>(undefined);
  editable = input<boolean | undefined, unknown>(undefined, { transform: transformBooleanInput });
  disabled = input<boolean | undefined, unknown>(undefined, { transform: transformBooleanInput });
  minHeight = input<number | string | undefined>(undefined);
  height = input<number | string | undefined>(undefined);
  maxHeight = input<number | string | undefined>(undefined);
  fillContainer = input<boolean | undefined, unknown>(undefined, {
    transform: transformBooleanInput,
  });
  showToolbar = input<boolean | undefined, unknown>(undefined, {
    transform: transformBooleanInput,
  });
  showFooter = input<boolean | undefined, unknown>(undefined, { transform: transformBooleanInput });
  showCharacterCount = input<boolean | undefined, unknown>(undefined, {
    transform: transformBooleanInput,
  });
  showWordCount = input<boolean | undefined, unknown>(undefined, {
    transform: transformBooleanInput,
  });
  maxCharacters = input<number | undefined>(undefined);
  enableOfficePaste = input<boolean | undefined, unknown>(undefined, {
    transform: transformBooleanInput,
  });
  enableSlashCommands = input<boolean | undefined, unknown>(undefined, {
    transform: transformBooleanInput,
  });
  enableBlockShortcuts = input<boolean | undefined, unknown>(undefined, {
    transform: transformBooleanInput,
  });
  enableTextAlign = input<boolean | undefined, unknown>(undefined, {
    transform: transformBooleanInput,
  });
  enableTableSort = input<boolean | undefined, unknown>(undefined, {
    transform: transformBooleanInput,
  });
  enableImageMultiSelect = input<boolean | undefined, unknown>(undefined, {
    transform: transformBooleanInput,
  });
  enableTableFilter = input<boolean | undefined, unknown>(undefined, {
    transform: transformBooleanInput,
  });
  enableTableHandles = input<boolean | undefined, unknown>(undefined, {
    transform: transformBooleanInput,
  });
  enableColumns = input<boolean | undefined, unknown>(undefined, {
    transform: transformBooleanInput,
  });
  slashCommands = input<AteSlashCommandsConfig | undefined>(undefined);
  customSlashCommands = input<AteCustomSlashCommands | undefined>(undefined);
  blockControls = input<AteBlockControlsMode>();
  locale = input<SupportedLocale | undefined>(undefined);
  autofocus = input<AteAutofocusMode | undefined>(undefined);
  mode = input<"classic" | "seamless" | undefined>(undefined);
  seamless = input<boolean | undefined, unknown>(undefined, { transform: transformBooleanInput });
  floatingToolbar = input<boolean | undefined, unknown>(undefined, {
    transform: transformBooleanInput,
  });
  showEditToggle = input<boolean | undefined, unknown>(undefined, {
    transform: transformBooleanInput,
  });
  spellcheck = input<boolean | undefined, unknown>(undefined, { transform: transformBooleanInput });

  tiptapExtensions = input<(Extension | Node | Mark)[] | undefined>(undefined);
  tiptapOptions = input<Partial<EditorOptions> | undefined>(undefined);
  starterKitOptions = input<Partial<StarterKitOptions> | undefined>(undefined);

  // Nouveaux inputs pour les bubble menus
  showBubbleMenu = input<boolean | undefined, unknown>(undefined, {
    transform: transformBooleanInput,
  });
  bubbleMenu = input<Partial<AteBubbleMenuConfig> | undefined>(undefined);
  showImageBubbleMenu = input<boolean | undefined, unknown>(undefined, {
    transform: transformBooleanInput,
  });
  imageBubbleMenu = input<Partial<AteImageBubbleMenuConfig> | undefined>(undefined);
  /** Widths of the Small, Medium and Large buttons of the image bubble menu, in px or as a percentage */
  imageSizes = input<AteImageSizesConfig | undefined>(undefined);

  // Configuration de la toolbar
  toolbar = input<Partial<AteToolbarConfig> | undefined>(undefined);

  // Configuration des menus de table
  showTableBubbleMenu = input<boolean | undefined, unknown>(undefined, {
    transform: transformBooleanInput,
  });
  tableBubbleMenu = input<Partial<AteTableBubbleMenuConfig> | undefined>(undefined);
  showCellBubbleMenu = input<boolean | undefined, unknown>(undefined, {
    transform: transformBooleanInput,
  });
  cellBubbleMenu = input<Partial<AteCellBubbleMenuConfig> | undefined>(undefined);

  /**
   * Additionnal state calculators to extend the reactive editor state.
   */
  stateCalculators = input<AteStateCalculator[] | undefined>(undefined);

  // Nouveau input pour la configuration de l'upload d'images
  imageUpload = input<Partial<AteImageUploadOptions> | undefined>(undefined);

  /**
   * What is kept from HTML pasted or dropped from other apps (`colors`, `highlights`),
   * and an optional `transformHTML` hook. Merged over `config.paste`.
   */
  paste = input<AtePasteConfig | undefined>(undefined);

  /**
   * Custom handler for image uploads.
   * When provided, images will be processed through this handler instead of being converted to base64.
   * This allows you to upload images to your own server/storage and use the returned URL.
   *
   * @example
   * ```typescript
   * myUploadHandler: ImageUploadHandler = async (context) => {
   *   const formData = new FormData();
   *   formData.append('image', context.file);
   *   const response = await fetch('/api/upload', { method: 'POST', body: formData });
   *   const data = await response.json();
   *   return { src: data.imageUrl };
   * };
   *
   * // In template:
   * // <angular-tiptap-editor [imageUploadHandler]="myUploadHandler" />
   * ```
   */
  imageUploadHandler = input<AteImageUploadHandler | undefined>(undefined);

  /**
   * Maps the `src` stored in the document to the URL the editor displays and downloads.
   * The document, `getHTML()` and exports keep the original `src`.
   */
  imageSrcResolver = input<AteImageSrcResolver | undefined>(undefined);

  /**
   * Optional unique identifier for the editor instance in the registry.
   * If not specified, a unique ID is automatically generated.
   */
  editorId = input<string | undefined>(undefined);

  // Nouveaux outputs
  contentChange = output<string>();
  editorCreated = output<Editor>();
  editorUpdate = output<{ editor: Editor; transaction: unknown }>();
  editorFocus = output<{ editor: Editor; event: FocusEvent }>();
  editorBlur = output<{ editor: Editor; event: FocusEvent }>();
  editableChange = output<boolean>();
  imageUploaded = output<AteImageUploadResult>();
  /** Emitted when an image file is rejected (disallowed type, too large or failed upload) */
  imageRejected = output<AteImageRejection>();
  /** Emitted when an image from pasted HTML is dropped (unreachable source or failed upload) */
  pastedImageRejected = output<AtePastedImageRejection>();

  // ViewChild with signal
  editorElement = viewChild.required<ElementRef>("editorElement");

  // ============================================
  // Toolbar / Bubble Menu Coordination
  // ============================================
  hideBubbleMenus(): void {
    this.editorCommandsService.setToolbarInteracting(true);
  }

  showBubbleMenus(): void {
    this.editorCommandsService.setToolbarInteracting(false);
  }

  // Private signals for internal state
  private _editor = signal<Editor | null>(null);
  private _characterCount = signal<number>(0);
  private _wordCount = signal<number>(0);
  private _isDragOver = signal<boolean>(false);
  private draggingFromEditor = false;
  private _editorFullyInitialized = signal<boolean>(false);
  /** Technical config the current editor was created with, see `technicalConfig()` */
  private editorTechnicalConfig: unknown[] | null = null;
  private _hoveredBlock = signal<{ node: PMNode; element: HTMLElement; pos: number } | null>(null);

  // Anti-echo: track last emitted HTML to prevent cursor reset on parent echo
  private lastEmittedHtml: string | null = null;

  // Read-only access to signals
  readonly editor = this._editor.asReadonly();
  readonly characterCount = this._characterCount.asReadonly();
  readonly wordCount = this._wordCount.asReadonly();
  readonly isDragOver = this._isDragOver.asReadonly();
  readonly editorFullyInitialized = this._editorFullyInitialized.asReadonly();
  readonly hoveredBlock = this._hoveredBlock.asReadonly();

  private _isFormControlDisabled = signal<boolean>(false);
  readonly isFormControlDisabled = this._isFormControlDisabled.asReadonly();

  // Combined disabled state (Input + FormControl)
  readonly mergedDisabled = computed(
    () => (this.disabled() ?? this.effectiveConfig().disabled) || this.isFormControlDisabled()
  );

  // Computed for editor states
  isEditorReady = computed(() => this.editor() !== null);

  // ============================================
  // UNIFIED CONFIGURATION COMPUTED PROPERTIES
  // ============================================

  // Appearance & Fundamentals
  readonly finalSeamless = computed(() => {
    const inputVal = this.seamless();
    if (inputVal !== undefined) {
      return inputVal;
    }

    const modeVal = this.mode();
    if (modeVal !== undefined) {
      return modeVal === "seamless";
    }

    const fromConfig = this.effectiveConfig().mode;
    return fromConfig === "seamless";
  });

  readonly finalEditable = computed(
    () => this.editable() ?? this.effectiveConfig().editable ?? true
  );
  readonly finalPlaceholder = computed(
    () =>
      this.placeholder() ??
      this.effectiveConfig().placeholder ??
      this.currentTranslations().editor.placeholder
  );
  readonly finalFillContainer = computed(
    () => this.fillContainer() ?? this.effectiveConfig().fillContainer
  );
  readonly finalShowFooter = computed(
    () => this.showFooter() ?? this.effectiveConfig().showFooter ?? false
  );
  readonly finalShowEditToggle = computed(
    () => this.showEditToggle() ?? this.effectiveConfig().showEditToggle ?? false
  );

  readonly finalHeight = computed(() => {
    const h = this.height() ?? this.effectiveConfig().height;
    return typeof h === "number" ? `${h}px` : h;
  });
  readonly finalMinHeight = computed(() => {
    const mh = this.minHeight() ?? this.effectiveConfig().minHeight;
    return typeof mh === "number" ? `${mh}px` : mh;
  });
  readonly finalMaxHeight = computed(() => {
    const mh = this.maxHeight() ?? this.effectiveConfig().maxHeight;
    return typeof mh === "number" ? `${mh}px` : mh;
  });

  readonly finalSpellcheck = computed(
    () => this.spellcheck() ?? this.effectiveConfig().spellcheck ?? true
  );
  readonly finalEnableOfficePaste = computed(
    () => this.enableOfficePaste() ?? this.effectiveConfig().enableOfficePaste ?? true
  );

  // Features
  readonly finalShowToolbar = computed(
    () => this.showToolbar() ?? this.effectiveConfig().showToolbar ?? true
  );

  readonly finalToolbarConfig = computed(() => {
    const fromInput = this.toolbar();
    const fromConfig = this.effectiveConfig().toolbar;
    const base = ATE_DEFAULT_TOOLBAR_CONFIG;

    let merged = base;
    if (fromInput && Object.keys(fromInput).length > 0) {
      merged = { ...base, ...fromInput };
    } else if (fromConfig) {
      merged = { ...base, ...fromConfig };
    }
    if (this.finalEnableTextAlign()) {
      return merged;
    }
    return {
      ...merged,
      alignLeft: false,
      alignCenter: false,
      alignRight: false,
      alignJustify: false,
    };
  });

  readonly finalFloatingToolbar = computed(
    () => this.floatingToolbar() ?? this.effectiveConfig().floatingToolbar ?? false
  );

  readonly finalShowBubbleMenu = computed(
    () => this.showBubbleMenu() ?? this.effectiveConfig().showBubbleMenu ?? true
  );

  readonly finalBubbleMenuConfig = computed(() => {
    const fromInput = this.bubbleMenu();
    const fromConfig = this.effectiveConfig().bubbleMenu;
    const base = ATE_DEFAULT_BUBBLE_MENU_CONFIG;

    if (fromInput && Object.keys(fromInput).length > 0) {
      return { ...base, ...fromInput };
    }
    if (fromConfig) {
      return { ...base, ...fromConfig };
    }
    return base;
  });

  readonly finalShowImageBubbleMenu = computed(
    () => this.showImageBubbleMenu() ?? this.effectiveConfig().showImageBubbleMenu ?? true
  );

  readonly finalImageSizesConfig = computed<AteImageSizesConfig>(() => ({
    ...this.effectiveConfig().imageSizes,
    ...this.imageSizes(),
  }));

  readonly finalImageBubbleMenuConfig = computed(() => {
    const fromInput = this.imageBubbleMenu();
    const fromConfig = this.effectiveConfig().imageBubbleMenu;
    const base = ATE_DEFAULT_IMAGE_BUBBLE_MENU_CONFIG;

    let merged = base;
    if (fromInput && Object.keys(fromInput).length > 0) {
      merged = { ...base, ...fromInput };
    } else if (fromConfig) {
      merged = { ...base, ...fromConfig };
    }
    if (this.finalEnableTextAlign()) {
      return merged;
    }
    return { ...merged, alignLeft: false, alignCenter: false, alignRight: false };
  });

  readonly finalShowTableBubbleMenu = computed(
    () => this.showTableBubbleMenu() ?? this.effectiveConfig().showTableMenu ?? true
  );

  readonly finalTableBubbleMenuConfig = computed(() => {
    const fromInput = this.tableBubbleMenu();
    const fromConfig = this.effectiveConfig().tableBubbleMenu;
    const base = ATE_DEFAULT_TABLE_MENU_CONFIG;

    if (fromInput && Object.keys(fromInput).length > 0) {
      return { ...base, ...fromInput };
    }
    if (fromConfig) {
      return { ...base, ...fromConfig };
    }
    return base;
  });

  readonly finalShowCellBubbleMenu = computed(
    () => this.showCellBubbleMenu() ?? this.effectiveConfig().showCellMenu ?? true
  );

  readonly finalCellBubbleMenuConfig = computed(() => {
    const fromInput = this.cellBubbleMenu();
    const fromConfig = this.effectiveConfig().cellBubbleMenu;
    const base = ATE_DEFAULT_CELL_MENU_CONFIG;

    if (fromInput && Object.keys(fromInput).length > 0) {
      return { ...base, ...fromInput };
    }
    if (fromConfig) {
      return { ...base, ...fromConfig };
    }
    return base;
  });

  readonly finalEnableSlashCommands = computed(
    () => this.enableSlashCommands() ?? this.effectiveConfig().enableSlashCommands ?? true
  );

  readonly finalSlashCommandsConfig = computed(() => {
    const fromInputComponent = this.customSlashCommands();
    const fromConfigComponent = this.effectiveConfig().customSlashCommands;
    const customConfig = fromInputComponent ?? fromConfigComponent;

    if (customConfig) {
      return customConfig;
    }

    const fromInputOptions = this.slashCommands();
    const fromConfigOptions = this.effectiveConfig().slashCommands;
    const baseConfig =
      fromInputOptions && Object.keys(fromInputOptions).length > 0
        ? fromInputOptions
        : fromConfigOptions;

    const effectiveConfig = this.finalEnableColumns()
      ? baseConfig || {}
      : {
          ...(baseConfig || {}),
          columns2: false,
          columns3: false,
          columns4: false,
        };

    return {
      commands: filterSlashCommands(
        effectiveConfig,
        this.editorI18n,
        this.editorCommandsService,
        this.finalImageUploadConfig()
      ),
    };
  });

  // Behavior
  readonly finalAutofocus = computed(() => this.autofocus() ?? this.effectiveConfig().autofocus);
  readonly finalMaxCharacters = computed(
    () => this.maxCharacters() ?? this.effectiveConfig().maxCharacters
  );
  readonly finalEnableBlockShortcuts = computed(
    () => this.enableBlockShortcuts() ?? this.effectiveConfig().enableBlockShortcuts ?? true
  );
  readonly finalEnableTextAlign = computed(
    () => this.enableTextAlign() ?? this.effectiveConfig().enableTextAlign ?? true
  );
  readonly finalEnableTableSort = computed(
    () => this.enableTableSort() ?? this.effectiveConfig().enableTableSort ?? false
  );
  readonly finalEnableTableFilter = computed(
    () => this.enableTableFilter() ?? this.effectiveConfig().enableTableFilter ?? false
  );
  readonly finalEnableTableHandles = computed(
    () => this.enableTableHandles() ?? this.effectiveConfig().enableTableHandles ?? false
  );
  readonly finalEnableImageMultiSelect = computed(
    () => this.enableImageMultiSelect() ?? this.effectiveConfig().enableImageMultiSelect ?? false
  );
  readonly finalEnableColumns = computed(
    () => this.enableColumns() ?? this.effectiveConfig().enableColumns ?? false
  );
  readonly finalBlockControls = computed(
    () => this.blockControls() ?? this.effectiveConfig().blockControls ?? "none"
  );
  private readonly _blockControlsFallbackInside = signal(false);
  readonly effectiveBlockControls = computed<AteBlockControlsMode>(() => {
    const mode = this.finalBlockControls();
    if (mode === "outside" && this._blockControlsFallbackInside()) {
      return "inside";
    }
    return mode;
  });
  readonly finalShowCharacterCount = computed(
    () => this.showCharacterCount() ?? this.effectiveConfig().showCharacterCount ?? true
  );
  readonly finalShowWordCount = computed(
    () => this.showWordCount() ?? this.effectiveConfig().showWordCount ?? true
  );
  readonly finalLocale = computed(
    () => (this.locale() as SupportedLocale) ?? (this.effectiveConfig().locale as SupportedLocale)
  );

  // Extensions & Options
  readonly finalTiptapExtensions = computed(
    () => this.tiptapExtensions() ?? this.effectiveConfig().tiptapExtensions ?? [],
    { equal: shallowArrayEqual }
  );

  readonly finalTiptapOptions = computed(
    () => this.tiptapOptions() ?? this.effectiveConfig().tiptapOptions ?? {},
    { equal: shallowObjectEqual }
  );

  readonly finalStarterKitOptions = computed(
    () => this.starterKitOptions() ?? this.effectiveConfig().starterKitOptions ?? {},
    { equal: shallowObjectEqual }
  );

  readonly finalStateCalculators = computed(
    () => this.stateCalculators() ?? this.effectiveConfig().stateCalculators ?? []
  );

  readonly finalAngularNodesConfig = computed(() => this.effectiveConfig().angularNodes ?? [], {
    equal: shallowArrayEqual,
  });

  // Paste
  readonly finalPasteConfig = computed<AtePasteConfig>(() => ({
    ...ATE_DEFAULT_PASTE_CONFIG,
    ...this.effectiveConfig().paste,
    ...this.paste(),
  }));

  readonly finalKeepsBlockStyles = computed(() => this.finalPasteConfig().blockStyles !== false);

  /** Whether a font family menu and a font size menu are shown, in the toolbar or the bubble menu */
  readonly finalFontMenus = computed(() => {
    const toolbar = this.finalShowToolbar() ? this.finalToolbarConfig() : null;
    const bubbleMenu = this.finalShowBubbleMenu() ? this.finalBubbleMenuConfig() : null;
    return {
      family: !!(toolbar?.fontFamily || bubbleMenu?.fontFamily),
      size: !!(toolbar?.fontSize || bubbleMenu?.fontSize),
    };
  });

  // Fonts of the font family and font size menus
  readonly finalFontsConfig = computed(() => ({
    families: this.effectiveConfig().fonts?.families ?? ATE_DEFAULT_FONT_FAMILIES,
    sizes: this.effectiveConfig().fonts?.sizes ?? ATE_DEFAULT_FONT_SIZES,
  }));

  // Image Upload
  readonly finalImageUploadConfig = computed(() => {
    const fromInput = this.imageUpload();
    const fromConfig = this.effectiveConfig().imageUpload;
    const base = ATE_DEFAULT_IMAGE_UPLOAD_CONFIG;

    const merged = {
      ...base,
      ...fromConfig,
      ...fromInput,
    };

    return {
      ...merged,
      maxSize: (merged.maxSize ?? 5) * 1024 * 1024, // Convert MB to bytes for internal service
    };
  });

  readonly finalImageSrcResolver = computed(
    () => this.imageSrcResolver() ?? this.effectiveConfig().imageSrcResolver
  );

  readonly finalImageUploadHandler = computed(
    () => this.imageUploadHandler() ?? this.effectiveConfig().imageUpload?.handler
  );

  private readonly editorI18n = inject(AteEditorI18n);
  private readonly fontService = inject(AteFontService);
  // Current translations (per-instance override via config or input, else the global locale)
  readonly currentTranslations = this.editorI18n.translations;

  /** Decimal separator of the editor language ("," for pt, fr, de, es), for table sorting */
  readonly tableDecimalSeparator = computed<"," | ".">(() => {
    const locale = this.finalLocale() ?? this.i18nService.currentLocale();
    try {
      const parts = new Intl.NumberFormat(locale).formatToParts(1.5);
      return parts.find(part => part.type === "decimal")?.value === "," ? "," : ".";
    } catch {
      return ".";
    }
  });

  private _destroyRef = inject(DestroyRef);
  // NgControl for management of FormControls
  private ngControl = inject(NgControl, { self: true, optional: true });

  readonly i18nService = inject(AteI18nService);
  readonly editorCommandsService = inject(AteEditorCommandsService);
  // Access editor state via service
  readonly editorState = this.editorCommandsService.editorState;

  private editorRegistry = inject(AteEditorRegistry);
  private readonly warnedExtensionOverrides = new Set<string>();
  private iconRegistry = inject(AteIconRegistry);
  private _registeredId = signal<string | null>(null);
  readonly registeredId = this._registeredId.asReadonly();

  private injector = inject(Injector);
  private hostElement = inject<ElementRef<HTMLElement>>(ElementRef);
  private platformId = inject(PLATFORM_ID);
  private sanitizer = inject(DomSanitizer);
  private globalConfig = inject(ATE_GLOBAL_CONFIG, { optional: true });

  readonly ssrPreviewHtml = computed(() => {
    const raw = this.content() || "";
    return raw ? this.sanitizer.bypassSecurityTrustHtml(raw) : null;
  });

  /**
   * Final merged configuration.
   * Priority: Input [config] > Global config via provideAteEditor()
   */
  readonly effectiveConfig = computed(() => {
    const fromInput = this.config();
    const fromGlobal = this.globalConfig || {};
    return { ...ATE_DEFAULT_CONFIG, ...fromGlobal, ...fromInput };
  });

  constructor() {
    this.editorI18n.bindLocale(this.finalLocale);
    // Effect to update editor content (with anti-echo)
    effect(() => {
      const content = this.content(); // Sole reactive dependency

      untracked(() => {
        const editor = this.editor();
        const hasFormControl = !!(this.ngControl as { control?: unknown })?.control;

        if (!editor || content === undefined) {
          return;
        }

        // Anti-écho : on ignore ce qu'on vient d'émettre nous-mêmes
        if (content === this.lastEmittedHtml) {
          return;
        }

        // Double sécurité : on vérifie le contenu actuel de l'éditeur
        if (content === editor.getHTML()) {
          return;
        }

        // Do not overwrite content if we have a FormControl and content is empty
        if (hasFormControl && !content) {
          return;
        }

        editor.commands.setContent(content, { emitUpdate: false });
      });
    }, ATE_EFFECT_OPTIONS);

    // Effect to update height properties
    effect(() => {
      const minHeight = this.finalMinHeight();
      const height = this.finalHeight();
      const maxHeight = this.finalMaxHeight();
      const element = this.editorElement()?.nativeElement;

      // Automatically calculate if scroll is needed
      const needsScroll = height !== undefined || maxHeight !== undefined;

      if (element) {
        element.style.setProperty("--editor-min-height", minHeight ?? "auto");
        element.style.setProperty("--editor-height", height ?? "auto");
        element.style.setProperty("--editor-max-height", maxHeight ?? "none");
        element.style.setProperty("--editor-overflow", needsScroll ? "auto" : "visible");
      }
    }, ATE_EFFECT_OPTIONS);

    // Effect to automatically fall back blockControls="outside" -> "inside" when left space is insufficient
    effect(onCleanup => {
      const mode = this.finalBlockControls();
      this.editor();
      this.finalHeight();
      this.finalMaxHeight();
      this.finalFillContainer();
      this.finalSeamless();

      if (mode !== "outside" || !isPlatformBrowser(this.platformId)) {
        this._blockControlsFallbackInside.set(false);
        return;
      }

      const contentEl = this.editorElement()?.nativeElement as HTMLElement | undefined;
      const hostEl = this.hostElement.nativeElement;
      if (!contentEl) {
        return;
      }

      let rafId: number | null = null;
      const updateSpace = () => {
        const current = untracked(() => this._blockControlsFallbackInside());
        const next = shouldFallbackBlockControlsInside(contentEl, current);
        if (next !== current) {
          this._blockControlsFallbackInside.set(next);
        }
      };

      const scheduleUpdate = () => {
        if (rafId !== null) {
          return;
        }
        rafId = requestAnimationFrame(() => {
          rafId = null;
          updateSpace();
        });
      };

      scheduleUpdate();

      const resizeObserver =
        typeof ResizeObserver === "undefined" ? null : new ResizeObserver(scheduleUpdate);
      if (resizeObserver) {
        resizeObserver.observe(hostEl);
        resizeObserver.observe(contentEl);
        if (hostEl.parentElement) {
          resizeObserver.observe(hostEl.parentElement);
        }
      }

      const onTransitionEnd = (event: TransitionEvent) => {
        if (event.target instanceof globalThis.Node && event.target.contains(hostEl)) {
          scheduleUpdate();
        }
      };

      window.addEventListener("resize", scheduleUpdate, { passive: true });
      window.addEventListener("transitionend", onTransitionEnd, { passive: true });
      contentEl.addEventListener("pointerenter", scheduleUpdate, { passive: true });

      onCleanup(() => {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
        }
        resizeObserver?.disconnect();
        window.removeEventListener("resize", scheduleUpdate);
        window.removeEventListener("transitionend", onTransitionEnd);
        contentEl.removeEventListener("pointerenter", scheduleUpdate);
      });
    }, ATE_EFFECT_OPTIONS);

    // Effect to monitor editability changes
    effect(() => {
      const currentEditor = this.editor();
      // An editor is "editable" if it's not disabled and editable mode is ON
      const isEditable = this.finalEditable() && !this.mergedDisabled();
      // An editor is "readonly" if it's explicitly non-editable and not disabled
      // const isReadOnly = !this.finalEditable() && !this.mergedDisabled(); // Unused variable

      if (currentEditor) {
        this.editorCommandsService.setEditable(currentEditor, isEditable);
      }
    }, ATE_EFFECT_OPTIONS);

    // Effect to give the font menus their choices
    effect(() => {
      this.fontService.fonts.set(this.finalFontsConfig());
    }, ATE_EFFECT_OPTIONS);

    // Effect to synchronize image upload handler with the service
    effect(() => {
      const handler = this.finalImageUploadHandler();
      this.editorCommandsService.uploadHandler = handler || null;
    }, ATE_EFFECT_OPTIONS);

    // Effect to refresh the placeholder decoration when its resolved text changes
    effect(() => {
      const editor = this.editor();
      this.finalPlaceholder();

      if (editor && !editor.isDestroyed) {
        untracked(() => editor.view.dispatch(editor.state.tr));
      }
    });

    // Effect to redraw the table column buttons when the language or a table column flag changes
    effect(() => {
      const editor = this.editor();
      this.currentTranslations();
      this.tableDecimalSeparator();
      this.finalEnableTableSort();
      this.finalEnableTableFilter();
      this.finalEnableTableHandles();

      if (editor) {
        untracked(() => refreshTableSort(editor));
      }
    });

    // Effect to re-apply the image src resolver to the displayed images when it changes
    // (e.g. a resolver set after the editor was created, or a new one after a token refresh)
    effect(() => {
      this.editorCommandsService.srcResolver = this.finalImageSrcResolver() ?? null;
      const editor = untracked(() => this.editor());
      if (editor && !editor.isDestroyed) {
        editor.storage.resizableImage?.srcRefreshers.forEach(refresh => refresh());
      }
    });

    // Effect to update character count limit dynamically
    effect(() => {
      const editor = this.editor();
      const limit = this.finalMaxCharacters();

      if (editor && editor.extensionManager) {
        const characterCountExtension = editor.extensionManager.extensions.find(
          ext => ext.name === "characterCount"
        );

        if (characterCountExtension) {
          characterCountExtension.options.limit = limit;
        }
      }
    }, ATE_EFFECT_OPTIONS);

    // Effect to re-initialize editor when technical configuration changes
    effect(() => {
      const technicalConfig = this.technicalConfig();

      untracked(() => {
        const currentEditor = this.editor();
        // Before the first initEditor (AfterViewInit) there is nothing to re-create: it reads the latest config.
        // Compare with the config the editor was created with, so a change is never missed, however soon it comes.
        if (
          !currentEditor ||
          !this.editorTechnicalConfig ||
          technicalConfig.every((value, index) => value === this.editorTechnicalConfig![index])
        ) {
          return;
        }
        currentEditor.destroy();
        this._editorFullyInitialized.set(false);
        this.initEditor();
      });
    }, ATE_EFFECT_OPTIONS);

    this.editorCommandsService.onImageUploaded = result => {
      this.imageUploaded.emit(result);
    };
    this.editorCommandsService.onImageRejected = rejection => {
      this.imageRejected.emit(rejection);
    };
  }

  ngAfterViewInit() {
    if (isPlatformBrowser(this.platformId)) {
      this.initEditor();
    }

    // S'abonner aux changements du FormControl
    this.setupFormControlSubscription();
  }

  ngOnDestroy() {
    const currentEditor = this.editor();
    if (currentEditor) {
      currentEditor.destroy();
    }
    this._editorFullyInitialized.set(false);

    // Unregister from the global registry
    const id = this.registeredId();
    if (id) {
      this.editorRegistry.unregister(id);
    }
  }

  /**
   * Settings that require re-creating the editor when they change.
   * Each computed compares by value, so a new reference means a real change.
   */
  private technicalConfig(): unknown[] {
    return [
      this.finalTiptapExtensions(),
      this.finalTiptapOptions(),
      this.finalStarterKitOptions(),
      this.finalAngularNodesConfig(),
      this.finalBlockControls(),
      this.finalEnableTextAlign(),
      this.finalKeepsBlockStyles(),
      this.finalEnableColumns(),
    ];
  }

  private initEditor() {
    this.editorTechnicalConfig = this.technicalConfig();
    this.editorCommandsService.srcResolver = this.finalImageSrcResolver() ?? null;
    const starterKitOptions = this.finalStarterKitOptions();
    const customExtensions = this.finalTiptapExtensions();
    const customNames = new Set(
      customExtensions.map(getExtensionName).filter((name): name is string => !!name)
    );

    const defaultLinkOptions = {
      openOnClick: false,
      HTMLAttributes: {
        class: "ate-link",
      },
    };

    const effectiveStarterKitOptions: Partial<StarterKitOptions> = {
      ...starterKitOptions,
      link:
        starterKitOptions.link === false
          ? false
          : {
              ...defaultLinkOptions,
              ...starterKitOptions.link,
              HTMLAttributes: {
                ...defaultLinkOptions.HTMLAttributes,
                ...starterKitOptions.link?.HTMLAttributes,
              },
            },
    };

    const replacedNames: string[] = [];
    const ignoredStarterKitOptionKeys: string[] = [];

    for (const customName of customNames) {
      const optionKey = STARTER_KIT_NAME_TO_OPTION[customName];
      if (!optionKey) {
        continue;
      }
      const userStarterKitValue = starterKitOptions[optionKey];
      if (userStarterKitValue !== undefined && userStarterKitValue !== false) {
        ignoredStarterKitOptionKeys.push(optionKey);
      }
      if (userStarterKitValue !== false) {
        replacedNames.push(customName);
      }
      (effectiveStarterKitOptions as Record<string, unknown>)[optionKey] = false;
    }

    // Paragraph and heading come from the library rather than StarterKit, with the same options:
    // their Markdown keeps what Markdown has no syntax for (alignment, colors...) as HTML
    const schema = () => this.editor()?.schema;
    const markdownHtmlNodes: Node[] = [];
    if (effectiveStarterKitOptions.paragraph !== false) {
      markdownHtmlNodes.push(
        AteParagraph.configure({ ...effectiveStarterKitOptions.paragraph, schema })
      );
      effectiveStarterKitOptions.paragraph = false;
    }
    if (effectiveStarterKitOptions.heading !== false) {
      markdownHtmlNodes.push(
        AteHeading.configure({ ...effectiveStarterKitOptions.heading, schema })
      );
      effectiveStarterKitOptions.heading = false;
    }

    const extensions: (Extension | Node | Mark)[] = [
      StarterKit.configure(effectiveStarterKitOptions),
      ...markdownHtmlNodes,
      TextStyle,
      Color.configure({
        types: ["textStyle"],
      }),
      FontFamily,
      FontSize,
      AteFontSizeShortcuts.configure({
        enabled: () => this.finalFontMenus().size,
        step: (editor, delta) =>
          this.fontService.stepFontSize(
            editor,
            currentFontSizePx(this.editorCommandsService.editorState().marks),
            delta
          ),
      }),
      Placeholder.configure({
        placeholder: () => this.finalPlaceholder(),
      }),
      Superscript,
      Subscript,
      ...(this.finalEnableTextAlign()
        ? [TextAlign.configure({ types: ["heading", "paragraph", "resizableImage"] })]
        : []),
      AteLinkClickBehavior,
      AteDragAutoScroll,
      AteBlockShortcuts.configure({
        enabled: () => this.finalEnableBlockShortcuts(),
      }),
      AtePaste.configure({
        config: () => this.finalPasteConfig(),
        fontMenus: () => this.finalFontMenus(),
      }),
      AteLinkShortcut.configure({
        canOpen: () => this.editorCommandsService.editorState().can.toggleLink,
        open: editor => this.editorCommandsService.execute(editor, "toggleLink"),
      }),
      Highlight.configure({
        multicolor: true,
        HTMLAttributes: {
          class: "ate-highlight",
        },
      }),
      AteResizableImage.configure({
        inline: false,
        allowBase64: true,
        HTMLAttributes: {
          class: "ate-image",
        },
        srcResolver: () => this.editorCommandsService.srcResolver,
      }),
      AteImageMultiSelect.configure({
        enabled: () => untracked(() => this.finalEnableImageMultiSelect()),
      }),
      AtePastedImage.configure({
        shouldRehost: () => this.editorCommandsService.hasUploadHandler,
        rehost: file => this.editorCommandsService.rehostImage(file, this.getImageUploadOptions()),
        onRejected: rejection => this.pastedImageRejected.emit(rejection),
      }),
      AteUploadProgress.configure({
        isUploading: () => this.editorCommandsService.isUploading(),
        uploadProgress: () => this.editorCommandsService.uploadProgress(),
        uploadMessage: () => this.editorCommandsService.uploadMessage(),
        iconHtml: () => this.iconRegistry.html("imageUpload", "spinning"),
      }),
      TaskList,
      TaskItem.configure({ nested: true }),
      ...(this.finalEnableColumns()
        ? [AteColumns.configure({ schema }), AteColumn.configure({ schema })]
        : []),
      AteTableExtension.configure({ schema }),
      AteSourceStyles.configure({ styleAttribute: this.finalKeepsBlockStyles() }),
      AteTableSort.configure({
        enableSort: () => untracked(() => this.finalEnableTableSort()),
        enableFilter: () => untracked(() => this.finalEnableTableFilter()),
        labels: () => untracked(() => this.currentTranslations().table),
        decimalSeparator: () => untracked(() => this.tableDecimalSeparator()),
        columnButtons: () => untracked(() => !this.finalEnableTableHandles()),
      }),
      AteTableHandles.configure({
        enabled: () =>
          untracked(
            () =>
              this.finalEnableTableHandles() &&
              this.finalTableBubbleMenuConfig().deleteRow !== false
          ),
      }),
      Markdown,
      registerAngularComponent(this.injector, AteTocNodeOptions),
      AteTiptapStateExtension.configure({
        onUpdate: state => this.editorCommandsService.updateState(state),
        calculators: [
          AteSelectionCalculator,
          AteMarksCalculator,
          AteTableCalculator,
          AteImageCalculator,
          AteStructureCalculator,
          AteDiscoveryCalculator,
          ...this.finalStateCalculators(),
        ],
      }),
    ];

    if (this.finalBlockControls() !== "none") {
      extensions.push(
        AteBlockControlsExtension.configure({
          onHover: data => this._hoveredBlock.set(data),
          enableColumns: () => this.finalEnableColumns(),
        })
      );
    }

    // Ajouter l'extension Office Paste si activée
    if (this.finalEnableOfficePaste()) {
      extensions.push(
        OfficePaste.configure({
          // Configuration par défaut pour une meilleure compatibilité
          transformPastedHTML: true,
          transformPastedText: true,
        })
      );
    }

    if (this.finalShowCharacterCount() || this.finalShowWordCount()) {
      extensions.push(
        CharacterCount.configure({
          limit: this.finalMaxCharacters(),
        })
      );
    }

    // Register automatic node views from config
    const autoNodeViews = this.finalAngularNodesConfig();
    autoNodeViews.forEach((reg: AteAngularNode) => {
      const options =
        typeof reg === "function"
          ? { component: reg as Type<unknown> }
          : (reg as RegisterAngularComponentOptions<unknown>);

      try {
        const extension = registerAngularComponent(this.injector, options);
        extensions.push(extension);
      } catch (e) {
        console.error("[ATE] Failed to auto-register node view:", e);
      }
    });

    // Custom extensions in tiptapExtensions take precedence over built-in extensions of the same name
    if (customExtensions.length > 0) {
      for (let i = extensions.length - 1; i >= 0; i--) {
        const name = getExtensionName(extensions[i]);
        if (name && customNames.has(name)) {
          // A custom Markdown (own serializer options) is an expected setup, not worth a warning
          if (name !== "markdown") {
            replacedNames.push(name);
          }
          extensions.splice(i, 1);
        }
      }

      extensions.push(...customExtensions);

      if (isDevMode()) {
        const newlyReplaced = replacedNames.filter(
          name => !this.warnedExtensionOverrides.has(`override:${name}`)
        );
        const newlyIgnoredOptions = ignoredStarterKitOptionKeys.filter(
          key => !this.warnedExtensionOverrides.has(`conflict:${key}`)
        );

        if (newlyReplaced.length > 0 || newlyIgnoredOptions.length > 0) {
          newlyReplaced.forEach(name => this.warnedExtensionOverrides.add(`override:${name}`));
          newlyIgnoredOptions.forEach(key => this.warnedExtensionOverrides.add(`conflict:${key}`));

          const parts: string[] = [];
          if (newlyReplaced.length > 0) {
            const details = newlyReplaced
              .map(name => {
                const deps = ATE_BUILTIN_UI_DEPENDENCIES[name];
                return deps ? `${name} (used by: ${deps})` : name;
              })
              .join("; ");
            parts.push(
              `Custom extension(s) in tiptapExtensions replaced built-in extension(s): ${details}.`
            );
          }
          if (newlyIgnoredOptions.length > 0) {
            const ignoredList = newlyIgnoredOptions
              .map(key => `starterKitOptions.${key}`)
              .join(", ");
            parts.push(
              `${ignoredList} was ignored because the custom extension in tiptapExtensions takes precedence.`
            );
          }

          console.warn(`[ATE] ${parts.join(" ")}`);
        }
      }
    }

    // Also allow any tiptap user options
    const userOptions = this.finalTiptapOptions();
    const userEditorProps = userOptions.editorProps;
    const userHandlePaste = userEditorProps?.handlePaste;
    const userHandleDOMPaste = userEditorProps?.handleDOMEvents?.paste;

    type EditorHandlePaste = NonNullable<NonNullable<EditorOptions["editorProps"]>["handlePaste"]>;
    type EditorDOMPasteHandler = NonNullable<
      NonNullable<NonNullable<EditorOptions["editorProps"]>["handleDOMEvents"]>["paste"]
    >;

    const handleDOMPaste: EditorDOMPasteHandler = (view, event) => {
      const currentEditor = this.editor();
      if (
        currentEditor &&
        this.editorCommandsService.handleImagePaste(
          currentEditor,
          event,
          this.getImageUploadOptions()
        )
      ) {
        return true;
      }

      if (!userHandleDOMPaste) {
        return false;
      }

      const userResult = userHandleDOMPaste(view, event);
      return userResult === true;
    };

    const handlePaste: EditorHandlePaste = (view, event, slice) => {
      const currentEditor = this.editor();
      if (
        currentEditor &&
        this.editorCommandsService.handleImagePaste(
          currentEditor,
          event,
          this.getImageUploadOptions()
        )
      ) {
        return true;
      }

      if (!userHandlePaste) {
        return false;
      }

      const userResult = userHandlePaste(view, event, slice);
      return userResult === true;
    };

    const newEditor = new Editor({
      ...userOptions,
      element: this.editorElement().nativeElement,
      extensions: extensions,
      content: this.content(),
      editable: this.finalEditable() && !this.mergedDisabled(),
      autofocus: this.finalAutofocus(),
      editorProps: {
        ...userEditorProps,
        attributes: {
          ...userEditorProps?.attributes,
          spellcheck: this.finalSpellcheck().toString(),
        },
        handleDOMEvents: {
          ...userEditorProps?.handleDOMEvents,
          paste: handleDOMPaste,
        },
        handlePaste,
      },
      onUpdate: ({ editor, transaction }) => {
        const html = editor.getHTML();

        // Anti-écho : mémoriser ce qu'on émet pour éviter la boucle
        this.lastEmittedHtml = html;

        this.contentChange.emit(html);
        // Mettre à jour le FormControl si il existe
        if (
          (
            this.ngControl as {
              control?: { setValue: (value: string, options: { emitEvent: boolean }) => void };
            }
          )?.control
        ) {
          (
            this.ngControl as {
              control: { setValue: (value: string, options: { emitEvent: boolean }) => void };
            }
          ).control.setValue(html, {
            emitEvent: false,
          });
        }
        this.editorUpdate.emit({ editor, transaction });
        this.updateCharacterCount(editor);
      },
      onTransaction: ({ editor, transaction }) => {
        if (transaction.docChanged && transaction.getMeta("preventUpdate")) {
          this.updateCharacterCount(editor);
        }
      },
      onCreate: ({ editor }) => {
        this.editorCreated.emit(editor);
        this.updateCharacterCount(editor);

        // Tiptap emits create once every extension and plugin is mounted: the menus can show
        this._editorFullyInitialized.set(true);
      },
      onFocus: ({ editor, event }) => {
        const id = this.registeredId();
        if (id) {
          this.editorRegistry.setActive(id);
        }
        this.editorFocus.emit({ editor, event });
      },
      onBlur: ({ editor, event }) => {
        // Marquer le FormControl comme touché si il existe
        if ((this.ngControl as { control?: { markAsTouched: () => void } })?.control) {
          (this.ngControl as { control: { markAsTouched: () => void } }).control.markAsTouched();
        }
        this.editorBlur.emit({ editor, event });
      },
    });

    // Stocker la référence de l'éditeur immédiatement
    this._editor.set(newEditor);

    // Register editor in the global registry
    const registeredId = this.editorRegistry.register(
      this.editorId(),
      () => this.editor(),
      this.editorCommandsService
    );
    this._registeredId.set(registeredId);
  }

  toggleEditMode(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    const newEditable = !this.finalEditable();
    this.editableChange.emit(newEditable);
  }

  private updateCharacterCount(editor: Editor) {
    if (
      (this.finalShowCharacterCount() || this.finalShowWordCount()) &&
      editor.storage["characterCount"]
    ) {
      const storage = editor.storage["characterCount"];
      this._characterCount.set(storage.characters());
      this._wordCount.set(storage.words());
    }
  }

  onDragOver(event: DragEvent) {
    // Content dragged from this editor is moved by ProseMirror, never uploaded.
    this.draggingFromEditor = !!this.editor()?.view.dragging;
    if (this.draggingFromEditor) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this._isDragOver.set(true);
  }

  onDrop(event: DragEvent) {
    const editor = this.editor();
    if (!editor) {
      return;
    }
    // ProseMirror clears view.dragging in its own drop handler, before the event bubbles up here.
    const fromEditor = this.draggingFromEditor || !!editor.view.dragging;
    this.draggingFromEditor = false;
    this._isDragOver.set(false);
    // Chromium also puts a dragged <img> in dataTransfer.files: uploading it would add a copy.
    if (fromEditor) {
      return;
    }
    this.editorCommandsService.handleImageDrop(editor, event, this.getImageUploadOptions());
  }

  private getImageUploadOptions(): AteImageUploadOptions {
    const config = this.finalImageUploadConfig();
    return {
      quality: config.quality,
      maxWidth: config.maxWidth,
      maxHeight: config.maxHeight,
      maxSize: config.maxSize,
      allowedTypes: config.allowedTypes,
    };
  }

  // Public methods
  getHTML(): string {
    return this.editor()?.getHTML() || "";
  }

  getJSON(): JSONContent | undefined {
    return this.editor()?.getJSON();
  }

  getText(): string {
    return this.editor()?.getText() || "";
  }

  setContent(
    content: string | JSONContent,
    emitUpdateOrOptions: boolean | AteSetContentOptions = true
  ) {
    const editor = this.editor();
    if (editor) {
      this.editorCommandsService.setContent(editor, content, emitUpdateOrOptions);
    }
  }

  focus() {
    const editor = this.editor();
    if (editor) {
      this.editorCommandsService.focus(editor);
    }
  }

  blur() {
    const editor = this.editor();
    if (editor) {
      this.editorCommandsService.blur(editor);
    }
  }

  clearContent() {
    const editor = this.editor();
    if (editor) {
      this.editorCommandsService.clearContent(editor);
    }
  }

  // Méthode publique pour obtenir l'éditeur
  getEditor(): Editor | null {
    return this.editor();
  }

  private setupFormControlSubscription(): void {
    const control = (
      this.ngControl as {
        control?: {
          value: string;
          valueChanges: Observable<string>;
          status: string;
          statusChanges: Observable<string>;
        };
      }
    )?.control;
    if (control) {
      // Synchronize form control value with editor content
      const formValue$: Observable<string> = concat(
        defer(() => of(control.value)),
        control.valueChanges
      );

      formValue$
        .pipe(
          tap((value: string) => {
            const editor = this.editor();
            if (editor) {
              this.setContent(value, false);
            }
          }),
          takeUntilDestroyed(this._destroyRef)
        )
        .subscribe();

      // Synchronize form control status with editor disabled state
      const formStatus$: Observable<string> = concat(
        defer(() => of(control.status)),
        control.statusChanges
      );

      formStatus$
        .pipe(
          tap((status: string) => {
            this._isFormControlDisabled.set(status === "DISABLED");
          }),
          takeUntilDestroyed(this._destroyRef)
        )
        .subscribe();
    }
  }

  onEditorClick(event: Event) {
    const editor = this.editor();
    if (!editor) {
      return;
    }

    // In read-only mode, handle clearing of node selection
    if (!this.finalEditable()) {
      const target = event.target as HTMLElement;
      const editorElement = this.editorElement()?.nativeElement;
      if (target === editorElement || target.classList.contains("ate-content")) {
        // Clear selection to hide bubble menus
        editor.commands.setTextSelection(0);
      }
      return;
    }

    // Verify if interaction is on the container element and not on the content
    const target = event.target as HTMLElement;
    const editorElement = this.editorElement()?.nativeElement;

    if (target === editorElement || target.classList.contains("ate-content")) {
      // Interaction in the empty space, position the cursor at the end
      setTimeout(() => {
        const { doc } = editor.state;
        const endPos = doc.content.size;
        editor.commands.setTextSelection(endPos);
        editor.commands.focus();
      }, 0);
    }
  }

  // Methods for table edit button - Removed as replaced by bubble menu
}
