import { Type } from "@angular/core";
import { AteToolbarConfig } from "./ate-toolbar.model";
import { RegisterAngularComponentOptions } from "../node-view/ate-node-view.models";
import {
  AteBubbleMenuConfig,
  AteImageBubbleMenuConfig,
  AteTableBubbleMenuConfig,
  AteCellBubbleMenuConfig,
} from "./ate-bubble-menu.model";
import { AteSlashCommandsConfig } from "../config/ate-slash-commands.config";
import { AteImageSizesConfig, AteImageSrcResolver, AteImageUploadConfig } from "./ate-image.model";
import { AtePasteConfig } from "./ate-paste.model";
import { AteFontsConfig } from "./ate-font.model";
import { AteTocConfig } from "./ate-toc.model";
import { Extension, Node, Mark, EditorOptions } from "@tiptap/core";
import type { StarterKitOptions } from "@tiptap/starter-kit";
import { AteStateCalculator } from "./ate-editor-state.model";
import { AteCustomSlashCommands } from "./ate-slash-command.model";

/**
 * Type representing an Angular component that can be registered as an editor node.
 * Can be a direct Component class or a full registration options object.
 */
export type AteAngularNode = Type<unknown> | RegisterAngularComponentOptions<unknown>;

/** Possible display modes for block level controls */
export type AteBlockControlsMode = "inside" | "outside" | "none";

/** Possible values for editor autofocus */
export type AteAutofocusMode = "start" | "end" | "all" | boolean | number;

/**
 * Global configuration interface for Angular Tiptap Editor.
 * Uses a flat structure for common settings and objects for complex configurations.
 */
export interface AteEditorConfig {
  // --- 1. Core Settings (First-class citizens) ---

  /** Editor theme: light, dark, or system auto-detection */
  theme?: "light" | "dark" | "auto";
  /** Display mode: classic or seamless (no borders/background) */
  mode?: "classic" | "seamless";
  /** Editor height (e.g., '300px', 300, 'auto') */
  height?: string | number;
  /** Focus position on initialization */
  autofocus?: AteAutofocusMode;
  /** Placeholder text displayed when the editor is empty */
  placeholder?: string;
  /** Initial editing state (if false, the editor is read-only) */
  editable?: boolean;
  /** Minimum editor height (e.g., '200px', 200) */
  minHeight?: string | number;
  /** Maximum editor height (e.g., '500px', 500) */
  maxHeight?: string | number;
  /** If true, the editor takes 100% of the parent container's height */
  fillContainer?: boolean;
  /** Disabled state (often used with forms) */
  disabled?: boolean;
  /** Editor locale (overrides the global i18n service) */
  locale?: string;
  /** Enable browser spellcheck */
  spellcheck?: boolean;
  /** Enable smart cleanup when pasting from Office/Word */
  enableOfficePaste?: boolean;

  // --- 2. Display Options (Simple booleans) ---

  /** Show or hide the toolbar */
  showToolbar?: boolean;
  /** Show or hide the footer (counters area). Hidden by default */
  showFooter?: boolean;
  /** Show or hide the character count */
  showCharacterCount?: boolean;
  /** Show or hide the word count */
  showWordCount?: boolean;
  /** Show or hide the read-only/edit toggle button */
  showEditToggle?: boolean;
  /** Show or hide the text context menu */
  showBubbleMenu?: boolean;
  /** Show or hide the image context menu */
  showImageBubbleMenu?: boolean;
  /** Show or hide the table menu */
  showTableMenu?: boolean;
  /** Show or hide the cell menu */
  showCellMenu?: boolean;
  /** Whether to allow image downloading from bubble menu */
  downloadImage?: boolean;
  /** Enable or disable slash commands (/) */
  enableSlashCommands?: boolean;
  /**
   * Enable the block keyboard shortcuts: `Mod+D` duplicates the current block,
   * `Mod+Shift+ArrowUp` / `Mod+Shift+ArrowDown` move it up or down.
   */
  enableBlockShortcuts?: boolean;
  /**
   * Enable text alignment. When `false`, the `textAlign` attribute is not part of the schema,
   * `Mod+Shift+L/E/R/J` do nothing, pasted `text-align` styles are dropped, and the toolbar and
   * image bubble menu alignment buttons are hidden whatever their own config says.
   */
  enableTextAlign?: boolean;
  /** Enable sorting table rows by column from the header cells (opt-in, `false` by default) */
  enableTableSort?: boolean;
  /** Enable filtering table rows by column from the header cells (opt-in, `false` by default) */
  enableTableFilter?: boolean;
  /** Row, column and table handles instead of the table menus (opt-in, `false` by default) */
  enableTableHandles?: boolean;
  /**
   * Enable selecting several images with Ctrl/Cmd + click (opt-in, `false` by default). The side handles
   * and the image bubble menu size, alignment and delete buttons then apply to every selected image.
   */
  enableImageMultiSelect?: boolean;
  /**
   * Enable multi-column layout (`2` to `4` responsive columns via `/2col`, `/3col`, `/4col`
   * or dragging blocks laterally) (opt-in, `false` by default).
   */
  enableColumns?: boolean;
  /** Maximum number of characters allowed */
  maxCharacters?: number;
  /**
   * Block level controls (plus button and drag handle) display mode.
   * - 'inside': Elements are placed inside the editor (reserves space via padding).
   * - 'outside': Elements float outside the editor boundary (no layout shift).
   * - 'none': Disabled (not displayed).
   */
  blockControls?: AteBlockControlsMode;

  // --- 3. Complex Configurations (Config Objects) ---

  /** Detailed toolbar configuration (items, groups) */
  toolbar?: AteToolbarConfig;
  /** Text context menu configuration */
  bubbleMenu?: AteBubbleMenuConfig;
  /** Image context menu configuration */
  imageBubbleMenu?: AteImageBubbleMenuConfig;
  /** Widths of the Small, Medium and Large buttons of the image bubble menu, in px or as a percentage of the available width */
  imageSizes?: AteImageSizesConfig;
  /** Table context menu configuration */
  tableBubbleMenu?: AteTableBubbleMenuConfig;
  /** Cell context menu configuration */
  cellBubbleMenu?: AteCellBubbleMenuConfig;
  /** Slash commands configuration (/) */
  slashCommands?: AteSlashCommandsConfig;
  /** Table of Contents configuration */
  tableOfContents?: AteTocConfig;
  /** If true, shows the floating toolbar on focus */
  floatingToolbar?: boolean;
  /** What is kept from HTML pasted or dropped from other apps, and an optional `transformHTML` hook */
  paste?: AtePasteConfig;
  /** Fonts and sizes offered by the font family and font size menus */
  fonts?: AteFontsConfig;

  // --- 4. External Modules ---

  /** Technical configuration for image uploads */
  imageUpload?: AteImageUploadConfig;

  /** Maps the `src` stored in the document to the URL the editor displays and downloads (e.g. a `blob:` fetched with a token) */
  imageSrcResolver?: AteImageSrcResolver;

  /**
   * List of Angular components to automatically register as interactive editor nodes.
   * This is the preferred way to extend the editor with custom Angular logic.
   */
  angularNodes?: AteAngularNode[];

  // --- 5. Low-level & Reactive Extensions ---

  /** Standard TipTap extensions (Nodes, Marks, or Plugins) */
  tiptapExtensions?: (Extension | Node | Mark)[];
  /** Raw TipTap editor options (e.g., enableInputRules, injectCSS, etc.) */
  tiptapOptions?: Partial<EditorOptions>;
  /** Options for Tiptap's StarterKit, merged over the library defaults (e.g. `{ undoRedo: false }` for collaboration) */
  starterKitOptions?: Partial<StarterKitOptions>;
  /** Reactive state calculators to extend the editor's live state */
  stateCalculators?: AteStateCalculator[];
  /**
   * Fully custom slash commands configuration.
   * When provided, it replaces the default groups based on toolbar toggles.
   */
  customSlashCommands?: AteCustomSlashCommands;
}
