import {
  ATE_BUBBLE_MENU_KEYS,
  ATE_CELL_BUBBLE_MENU_KEYS,
  ATE_DEFAULT_BUBBLE_MENU_CONFIG,
  ATE_DEFAULT_CELL_MENU_CONFIG,
  ATE_DEFAULT_IMAGE_BUBBLE_MENU_CONFIG,
  ATE_DEFAULT_SLASH_COMMANDS_CONFIG,
  ATE_DEFAULT_TABLE_MENU_CONFIG,
  ATE_DEFAULT_TOC_CONFIG,
  ATE_DEFAULT_TOOLBAR_CONFIG,
  ATE_IMAGE_BUBBLE_MENU_KEYS,
  ATE_SLASH_COMMAND_KEYS,
  ATE_TABLE_BUBBLE_MENU_KEYS,
  ATE_TOOLBAR_KEYS,
  AteAutofocusMode,
  AteBlockControlsMode,
  AteBubbleMenuKey,
  AteCellBubbleMenuKey,
  AteIconName,
  AteImageBubbleMenuKey,
  AtePasteMode,
  AteSlashCommandKey,
  AteTableBubbleMenuKey,
  AteTocConfig,
  AteToolbarKey,
} from "angular-tiptap-editor";
import { PlaygroundLocale } from "./playground-content";
import { PlaygroundIconSetKey } from "./playground-icons";

export type PlaygroundThemeVarKey =
  | "--ate-primary"
  | "--ate-border"
  | "--ate-surface"
  | "--ate-surface-secondary"
  | "--ate-menu-bg"
  | "--ate-text"
  | "--ate-text-secondary"
  | "--ate-text-muted"
  | "--ate-list-marker-color"
  | "--ate-code-background"
  | "--ate-code-color"
  | "--ate-code-block-background"
  | "--ate-code-block-color"
  | "--ate-highlight-bg"
  | "--ate-blockquote-border-color"
  | "--ate-border-radius"
  | "--ate-border-width"
  | "--ate-content-padding-block"
  | "--ate-content-padding-inline"
  | "--ate-content-gutter";

export interface PlaygroundThemeVariable {
  cssVar: PlaygroundThemeVarKey;
  label: string;
  lightDefault: string;
  darkDefault: string;
  type: "color" | "size";
  min?: number;
  max?: number;
  step?: number;
}

export interface PlaygroundThemeSection {
  key: "accents" | "surfaces" | "typography" | "blocks" | "geometry";
  title: string;
  variables: PlaygroundThemeVariable[];
}

export type PlaygroundThemeModeMap = Partial<Record<PlaygroundThemeVarKey, string>>;

export interface PlaygroundThemeState {
  light: PlaygroundThemeModeMap;
  dark: PlaygroundThemeModeMap;
}

export const EMPTY_THEME_STATE: PlaygroundThemeState = {
  light: {},
  dark: {},
};

export const THEME_SECTIONS: PlaygroundThemeSection[] = [
  {
    key: "accents",
    title: "Accents & Borders",
    variables: [
      {
        cssVar: "--ate-primary",
        label: "Primary accent",
        lightDefault: "#2563eb",
        darkDefault: "#3b82f6",
        type: "color",
      },
      {
        cssVar: "--ate-border",
        label: "Border color",
        lightDefault: "#e2e8f0",
        darkDefault: "#1e293b",
        type: "color",
      },
    ],
  },
  {
    key: "surfaces",
    title: "Surfaces",
    variables: [
      {
        cssVar: "--ate-surface",
        label: "Canvas background",
        lightDefault: "#ffffff",
        darkDefault: "#020617",
        type: "color",
      },
      {
        cssVar: "--ate-surface-secondary",
        label: "Toolbar & footer",
        lightDefault: "#f8f9fa",
        darkDefault: "#0f172a",
        type: "color",
      },
      {
        cssVar: "--ate-menu-bg",
        label: "Floating menus",
        lightDefault: "#ffffff",
        darkDefault: "#0f172a",
        type: "color",
      },
    ],
  },
  {
    key: "typography",
    title: "Typography",
    variables: [
      {
        cssVar: "--ate-text",
        label: "Main text",
        lightDefault: "#2d3748",
        darkDefault: "#f8fafc",
        type: "color",
      },
      {
        cssVar: "--ate-text-secondary",
        label: "Secondary text",
        lightDefault: "#64748b",
        darkDefault: "#94a3b8",
        type: "color",
      },
      {
        cssVar: "--ate-text-muted",
        label: "Muted & placeholder",
        lightDefault: "#a0aec0",
        darkDefault: "#64748b",
        type: "color",
      },
      {
        cssVar: "--ate-list-marker-color",
        label: "List markers",
        lightDefault: "#2d3748",
        darkDefault: "#f8fafc",
        type: "color",
      },
    ],
  },
  {
    key: "blocks",
    title: "Special Blocks",
    variables: [
      {
        cssVar: "--ate-code-background",
        label: "Inline code BG",
        lightDefault: "#f8f9fa",
        darkDefault: "#181825",
        type: "color",
      },
      {
        cssVar: "--ate-code-color",
        label: "Inline code text",
        lightDefault: "#2d3748",
        darkDefault: "#cdd6f4",
        type: "color",
      },
      {
        cssVar: "--ate-code-block-background",
        label: "Code block BG",
        lightDefault: "#0f172a",
        darkDefault: "#0b1120",
        type: "color",
      },
      {
        cssVar: "--ate-code-block-color",
        label: "Code block text",
        lightDefault: "#e2e8f0",
        darkDefault: "#f8fafc",
        type: "color",
      },
      {
        cssVar: "--ate-highlight-bg",
        label: "Highlight",
        lightDefault: "#fef08a",
        darkDefault: "#854d0e",
        type: "color",
      },
      {
        cssVar: "--ate-blockquote-border-color",
        label: "Quote border",
        lightDefault: "#e2e8f0",
        darkDefault: "#3b82f6",
        type: "color",
      },
    ],
  },
  {
    key: "geometry",
    title: "Shapes & Spacing",
    variables: [
      {
        cssVar: "--ate-border-radius",
        label: "Corner radius",
        lightDefault: "12px",
        darkDefault: "12px",
        type: "size",
        min: 0,
        max: 24,
        step: 1,
      },
      {
        cssVar: "--ate-border-width",
        label: "Border width",
        lightDefault: "2px",
        darkDefault: "2px",
        type: "size",
        min: 0,
        max: 6,
        step: 1,
      },
      {
        cssVar: "--ate-content-padding-block",
        label: "Vertical padding",
        lightDefault: "16px",
        darkDefault: "16px",
        type: "size",
        min: 8,
        max: 48,
        step: 2,
      },
      {
        cssVar: "--ate-content-padding-inline",
        label: "Horizontal padding",
        lightDefault: "16px",
        darkDefault: "16px",
        type: "size",
        min: 8,
        max: 56,
        step: 2,
      },
      {
        cssVar: "--ate-content-gutter",
        label: "Extra gutter",
        lightDefault: "0px",
        darkDefault: "0px",
        type: "size",
        min: 0,
        max: 80,
        step: 4,
      },
    ],
  },
];

export const ADVANCED_CSS_VARIABLES = [
  "--ate-line-height",
  "--ate-menu-shadow",
  "--ate-image-border-radius",
  "--ate-error-color",
  "--ate-error-bg",
  "--ate-drag-border-color",
  "--ate-table-resize-handle-color",
  "--ate-counter-background",
  "--ate-focus-color",
] as const;

export type PlaygroundItemIcon =
  | AteIconName
  | "fontFamily"
  | "fontSize"
  | "blockType"
  | "separator";

export interface PlaygroundItemMeta<K extends string = string> {
  key: K;
  label: string;
  icon: PlaygroundItemIcon;
}

export const TOOLBAR_ITEM_LIST: PlaygroundItemMeta<AteToolbarKey>[] = [
  { key: "bold", label: "Bold", icon: "bold" },
  { key: "italic", label: "Italic", icon: "italic" },
  { key: "underline", label: "Underline", icon: "underline" },
  { key: "strike", label: "Strike", icon: "strike" },
  { key: "code", label: "Inline code", icon: "code" },
  { key: "codeBlock", label: "Code block", icon: "codeBlock" },
  { key: "superscript", label: "Superscript", icon: "superscript" },
  { key: "subscript", label: "Subscript", icon: "subscript" },
  { key: "highlight", label: "Highlight", icon: "highlight" },
  { key: "highlightPicker", label: "Background color", icon: "highlightColor" },
  { key: "textColor", label: "Text color", icon: "textColor" },
  { key: "fontFamily", label: "Font family", icon: "fontFamily" },
  { key: "fontSize", label: "Font size", icon: "fontSize" },
  { key: "heading1", label: "Heading 1", icon: "heading1" },
  { key: "heading2", label: "Heading 2", icon: "heading2" },
  { key: "heading3", label: "Heading 3", icon: "heading3" },
  { key: "bulletList", label: "Bullet list", icon: "bulletList" },
  { key: "orderedList", label: "Ordered list", icon: "orderedList" },
  { key: "taskList", label: "Task list", icon: "taskList" },
  { key: "blockquote", label: "Blockquote", icon: "blockquote" },
  { key: "alignLeft", label: "Align left", icon: "alignLeft" },
  { key: "alignCenter", label: "Align center", icon: "alignCenter" },
  { key: "alignRight", label: "Align right", icon: "alignRight" },
  { key: "alignJustify", label: "Justify", icon: "alignJustify" },
  { key: "link", label: "Link", icon: "link" },
  { key: "image", label: "Image", icon: "image" },
  { key: "horizontalRule", label: "Horizontal rule", icon: "horizontalRule" },
  { key: "table", label: "Table", icon: "table" },
  { key: "undo", label: "Undo", icon: "undo" },
  { key: "redo", label: "Redo", icon: "redo" },
  { key: "clear", label: "Clear content", icon: "clearContent" },
  { key: "separator", label: "Separators", icon: "separator" },
];

export const BUBBLE_MENU_ITEM_LIST: PlaygroundItemMeta<AteBubbleMenuKey>[] = [
  { key: "blockType", label: "Turn into", icon: "blockType" },
  { key: "bold", label: "Bold", icon: "bold" },
  { key: "italic", label: "Italic", icon: "italic" },
  { key: "underline", label: "Underline", icon: "underline" },
  { key: "strike", label: "Strike", icon: "strike" },
  { key: "code", label: "Inline code", icon: "code" },
  { key: "superscript", label: "Superscript", icon: "superscript" },
  { key: "subscript", label: "Subscript", icon: "subscript" },
  { key: "highlight", label: "Highlight", icon: "highlight" },
  { key: "highlightPicker", label: "Background color", icon: "highlightColor" },
  { key: "textColor", label: "Text color", icon: "textColor" },
  { key: "fontFamily", label: "Font family", icon: "fontFamily" },
  { key: "fontSize", label: "Font size", icon: "fontSize" },
  { key: "link", label: "Link", icon: "link" },
  { key: "separator", label: "Separators", icon: "separator" },
];

export const IMAGE_BUBBLE_MENU_ITEM_LIST: PlaygroundItemMeta<AteImageBubbleMenuKey>[] = [
  { key: "changeImage", label: "Replace image", icon: "changeImage" },
  { key: "downloadImage", label: "Download", icon: "downloadImage" },
  { key: "resizeSmall", label: "Size: Small", icon: "resizeSmall" },
  { key: "resizeMedium", label: "Size: Medium", icon: "resizeMedium" },
  { key: "resizeLarge", label: "Size: Large", icon: "resizeLarge" },
  { key: "resizeOriginal", label: "Size: Original", icon: "resizeOriginal" },
  { key: "alignLeft", label: "Align left", icon: "alignLeft" },
  { key: "alignCenter", label: "Align center", icon: "alignCenter" },
  { key: "alignRight", label: "Align right", icon: "alignRight" },
  { key: "deleteImage", label: "Delete image", icon: "deleteImage" },
  { key: "separator", label: "Separators", icon: "separator" },
];

export const TABLE_BUBBLE_MENU_ITEM_LIST: PlaygroundItemMeta<AteTableBubbleMenuKey>[] = [
  { key: "addRowBefore", label: "Add row above", icon: "addRowBefore" },
  { key: "addRowAfter", label: "Add row below", icon: "addRowAfter" },
  { key: "deleteRow", label: "Delete row", icon: "deleteRow" },
  { key: "addColumnBefore", label: "Add column left", icon: "addColumnBefore" },
  { key: "addColumnAfter", label: "Add column right", icon: "addColumnAfter" },
  { key: "deleteColumn", label: "Delete column", icon: "deleteColumn" },
  { key: "toggleHeaderRow", label: "Header row", icon: "toggleHeaderRow" },
  { key: "toggleHeaderColumn", label: "Header column", icon: "toggleHeaderColumn" },
  { key: "cellBackground", label: "Cell background", icon: "highlight" },
  { key: "tableBorders", label: "Table borders", icon: "table" },
  { key: "deleteTable", label: "Delete table", icon: "deleteTable" },
  { key: "separator", label: "Separators", icon: "separator" },
];

export const CELL_BUBBLE_MENU_ITEM_LIST: PlaygroundItemMeta<AteCellBubbleMenuKey>[] = [
  { key: "mergeCells", label: "Merge cells", icon: "mergeCells" },
  { key: "splitCell", label: "Split cell", icon: "splitCell" },
  { key: "cellBackground", label: "Cell background", icon: "highlight" },
];

export const SLASH_COMMAND_ITEM_LIST: PlaygroundItemMeta<AteSlashCommandKey>[] = [
  { key: "heading1", label: "Heading 1", icon: "heading1" },
  { key: "heading2", label: "Heading 2", icon: "heading2" },
  { key: "heading3", label: "Heading 3", icon: "heading3" },
  { key: "bulletList", label: "Bullet list", icon: "bulletList" },
  { key: "orderedList", label: "Ordered list", icon: "orderedList" },
  { key: "taskList", label: "Task list", icon: "taskList" },
  { key: "blockquote", label: "Blockquote", icon: "blockquote" },
  { key: "code", label: "Code block", icon: "codeBlock" },
  { key: "image", label: "Image", icon: "image" },
  { key: "horizontalRule", label: "Horizontal rule", icon: "horizontalRule" },
  { key: "table", label: "Table", icon: "table" },
  { key: "columns2", label: "2 Columns", icon: "columns" },
  { key: "columns3", label: "3 Columns", icon: "columns" },
  { key: "columns4", label: "4 Columns", icon: "columns" },
  { key: "tableOfContents", label: "Table of contents", icon: "tableOfContents" },
];

export interface PlaygroundStudioState {
  locale: PlaygroundLocale;
  iconSet: PlaygroundIconSetKey;
  notionMode: boolean;
  seamless: boolean;

  // Toolbar
  showToolbar: boolean;
  floatingToolbar: boolean;
  toolbar: Record<AteToolbarKey, boolean>;

  // Bubble menus
  showBubbleMenu: boolean;
  bubbleMenu: Record<AteBubbleMenuKey, boolean>;
  customBubbleWrapCallout: boolean;

  showImageBubbleMenu: boolean;
  imageBubbleMenu: Record<AteImageBubbleMenuKey, boolean>;
  enableImageMultiSelect: boolean;

  showTableMenu: boolean;
  tableBubbleMenu: Record<AteTableBubbleMenuKey, boolean>;

  showCellMenu: boolean;
  cellBubbleMenu: Record<AteCellBubbleMenuKey, boolean>;

  // Slash commands
  enableSlashCommands: boolean;
  slashCommands: Record<AteSlashCommandKey, boolean>;
  customSlashMagic: boolean;
  magicCommandTitle: string;
  customSlashDocs: boolean;

  // Extensions & tables
  blockControls: AteBlockControlsMode;
  enableBlockShortcuts: boolean;
  enableColumns: boolean;
  enableTableSort: boolean;
  enableTableFilter: boolean;
  enableTableHandles: boolean;

  // Paste
  pasteOffice: AtePasteMode;
  pasteExternal: AtePasteMode;
  pasteMarkdown: boolean;

  // Table of Contents
  toc: Required<AteTocConfig>;

  // Footer & limits
  showFooter: boolean;
  showWordCount: boolean;
  showCharacterCount: boolean;
  maxCharacters?: number;

  // Sizing
  fillContainer: boolean;
  height?: number;
  minHeight?: number;
  maxHeight?: number;

  // Behavior & forms
  editable: boolean;
  showEditToggle: boolean;
  disabled: boolean;
  autofocus: AteAutofocusMode;
  placeholder: string;
  reactiveForm: boolean;
}

function buildBoolMap<K extends string>(
  keys: readonly K[],
  source: Partial<Record<K, boolean>>,
  overrides?: Partial<Record<K, boolean>>
): Record<K, boolean> {
  const result = {} as Record<K, boolean>;
  for (const key of keys) {
    result[key] = overrides?.[key] ?? source[key] === true;
  }
  return result;
}

export function createDefaultStudioState(): PlaygroundStudioState {
  return {
    locale: "en",
    iconSet: "material",
    notionMode: false,
    seamless: false,

    showToolbar: true,
    floatingToolbar: false,
    toolbar: buildBoolMap(ATE_TOOLBAR_KEYS, ATE_DEFAULT_TOOLBAR_CONFIG),

    showBubbleMenu: true,
    bubbleMenu: buildBoolMap(ATE_BUBBLE_MENU_KEYS, ATE_DEFAULT_BUBBLE_MENU_CONFIG),
    customBubbleWrapCallout: false,

    showImageBubbleMenu: true,
    imageBubbleMenu: buildBoolMap(ATE_IMAGE_BUBBLE_MENU_KEYS, ATE_DEFAULT_IMAGE_BUBBLE_MENU_CONFIG),
    enableImageMultiSelect: false,

    showTableMenu: true,
    tableBubbleMenu: buildBoolMap(ATE_TABLE_BUBBLE_MENU_KEYS, ATE_DEFAULT_TABLE_MENU_CONFIG),

    showCellMenu: true,
    cellBubbleMenu: buildBoolMap(ATE_CELL_BUBBLE_MENU_KEYS, ATE_DEFAULT_CELL_MENU_CONFIG),

    enableSlashCommands: true,
    slashCommands: buildBoolMap(ATE_SLASH_COMMAND_KEYS, ATE_DEFAULT_SLASH_COMMANDS_CONFIG, {
      tableOfContents: true,
    }),
    customSlashMagic: false,
    magicCommandTitle: "Magic Template",
    customSlashDocs: true,

    blockControls: "none",
    enableBlockShortcuts: true,
    enableColumns: false,
    enableTableSort: false,
    enableTableFilter: false,
    enableTableHandles: false,

    pasteOffice: "merge",
    pasteExternal: "merge",
    pasteMarkdown: true,

    toc: { ...ATE_DEFAULT_TOC_CONFIG },

    showFooter: false,
    showWordCount: true,
    showCharacterCount: true,
    maxCharacters: undefined,

    fillContainer: false,
    height: undefined,
    minHeight: undefined,
    maxHeight: undefined,

    editable: true,
    showEditToggle: false,
    disabled: false,
    autofocus: false,
    placeholder: "",
    reactiveForm: false,
  };
}

const BASELINE_STUDIO_STATE = createDefaultStudioState();

function mapsDiffer<K extends string>(a: Record<K, boolean>, b: Record<K, boolean>): boolean {
  return (Object.keys(b) as K[]).some(k => Boolean(a[k]) !== Boolean(b[k]));
}

export interface ConfigTabDirtyFlags {
  menus: boolean;
  extensions: boolean;
  layout: boolean;
  behavior: boolean;
  any: boolean;
}

export function getConfigTabDirtyFlags(state: PlaygroundStudioState): ConfigTabDirtyFlags {
  const d = BASELINE_STUDIO_STATE;

  const menus =
    state.showToolbar !== d.showToolbar ||
    state.floatingToolbar !== d.floatingToolbar ||
    mapsDiffer(state.toolbar, d.toolbar) ||
    state.showBubbleMenu !== d.showBubbleMenu ||
    mapsDiffer(state.bubbleMenu, d.bubbleMenu) ||
    state.customBubbleWrapCallout !== d.customBubbleWrapCallout ||
    state.showImageBubbleMenu !== d.showImageBubbleMenu ||
    mapsDiffer(state.imageBubbleMenu, d.imageBubbleMenu) ||
    state.enableImageMultiSelect !== d.enableImageMultiSelect ||
    state.showTableMenu !== d.showTableMenu ||
    mapsDiffer(state.tableBubbleMenu, d.tableBubbleMenu) ||
    state.showCellMenu !== d.showCellMenu ||
    mapsDiffer(state.cellBubbleMenu, d.cellBubbleMenu) ||
    state.enableSlashCommands !== d.enableSlashCommands ||
    mapsDiffer(state.slashCommands, d.slashCommands) ||
    state.customSlashMagic !== d.customSlashMagic ||
    (state.customSlashMagic && state.magicCommandTitle !== d.magicCommandTitle) ||
    state.customSlashDocs !== d.customSlashDocs;

  const extensions =
    state.blockControls !== d.blockControls ||
    state.enableBlockShortcuts !== d.enableBlockShortcuts ||
    state.enableColumns !== d.enableColumns ||
    state.enableTableSort !== d.enableTableSort ||
    state.enableTableFilter !== d.enableTableFilter ||
    state.enableTableHandles !== d.enableTableHandles ||
    state.pasteOffice !== d.pasteOffice ||
    state.pasteExternal !== d.pasteExternal ||
    state.pasteMarkdown !== d.pasteMarkdown ||
    state.toc.enabled !== d.toc.enabled ||
    state.toc.floating !== d.toc.floating ||
    state.toc.showTitle !== d.toc.showTitle ||
    state.toc.hoverExpand !== d.toc.hoverExpand ||
    state.toc.positionMode !== d.toc.positionMode ||
    state.toc.position !== d.toc.position ||
    state.toc.variant !== d.toc.variant ||
    state.toc.maxDepth !== d.toc.maxDepth;

  const layout =
    state.seamless !== d.seamless ||
    state.fillContainer !== d.fillContainer ||
    state.height !== d.height ||
    state.minHeight !== d.minHeight ||
    state.maxHeight !== d.maxHeight ||
    state.showFooter !== d.showFooter ||
    state.showWordCount !== d.showWordCount ||
    state.showCharacterCount !== d.showCharacterCount ||
    state.maxCharacters !== d.maxCharacters;

  const behavior =
    state.editable !== d.editable ||
    state.showEditToggle !== d.showEditToggle ||
    state.disabled !== d.disabled ||
    state.autofocus !== d.autofocus ||
    state.placeholder !== d.placeholder ||
    state.reactiveForm !== d.reactiveForm;

  return {
    menus,
    extensions,
    layout,
    behavior,
    any: menus || extensions || layout || behavior,
  };
}

export function cloneThemeState(theme: PlaygroundThemeState): PlaygroundThemeState {
  return {
    light: { ...theme.light },
    dark: { ...theme.dark },
  };
}

export function hasThemeOverrides(theme: PlaygroundThemeState): boolean {
  return Object.keys(theme.light).length > 0 || Object.keys(theme.dark).length > 0;
}

export function generateThemeCssSnippet(theme: PlaygroundThemeState): string {
  const lightEntries = Object.entries(theme.light).filter(([, v]) => Boolean(v));
  const darkEntries = Object.entries(theme.dark).filter(([, v]) => Boolean(v));

  if (!lightEntries.length && !darkEntries.length) {
    return "/* Using default /ATE theme tokens */";
  }

  const blocks: string[] = [];
  if (lightEntries.length) {
    const body = lightEntries.map(([k, v]) => `  ${k}: ${v};`).join("\n");
    blocks.push(`/* Light mode */\nangular-tiptap-editor {\n${body}\n}`);
  }
  if (darkEntries.length) {
    const body = darkEntries.map(([k, v]) => `  ${k}: ${v};`).join("\n");
    blocks.push(
      `/* Dark mode */\nangular-tiptap-editor.dark,\nangular-tiptap-editor[data-theme="dark"] {\n${body}\n}`
    );
  }
  return blocks.join("\n\n");
}

function formatDiffObjectBlock<K extends string>(
  keys: readonly K[],
  current: Record<K, boolean>,
  defaults: Partial<Record<K, boolean>>,
  spreadConstant: string,
  extraLines: string[] = []
): { code: string; usedSpread: boolean } | null {
  const changedEntries = keys
    .filter(k => Boolean(current[k]) !== (defaults[k] === true))
    .map(k => `      ${k}: ${Boolean(current[k])},`);

  if (!changedEntries.length && !extraLines.length) {
    return null;
  }

  const lines = [`      ...${spreadConstant},`, ...changedEntries, ...extraLines];
  return {
    code: `{\n${lines.join("\n")}\n    }`,
    usedSpread: true,
  };
}

export function generatePlaygroundAngularCode(
  state: PlaygroundStudioState,
  contentHtml: string,
  theme: PlaygroundThemeState
): string {
  const libImports = new Set<string>(["AngularTiptapEditorComponent", "AteEditorConfig"]);
  const angularCore = new Set<string>(["Component"]);
  const needsEditorType = state.customSlashMagic || state.customBubbleWrapCallout;

  if (!state.reactiveForm) {
    angularCore.add("signal");
  }
  if (state.toc.enabled) {
    libImports.add("AteTableOfContentsComponent");
    libImports.add("provideAteEditor");
  }
  if (state.iconSet !== "material") {
    libImports.add("provideAteIcons");
  }
  if (state.iconSet === "ate") {
    libImports.add("ATE_STROKE_ICONS");
  }

  const configLines: string[] = [];

  if (state.seamless) {
    configLines.push('    mode: "seamless",');
  }
  if (state.locale !== "en") {
    configLines.push(`    locale: "${state.locale}",`);
  }
  if (state.height !== undefined) {
    configLines.push(`    height: "${state.height}px",`);
  }
  if (state.minHeight !== undefined) {
    configLines.push(`    minHeight: "${state.minHeight}px",`);
  }
  if (state.maxHeight !== undefined) {
    configLines.push(`    maxHeight: "${state.maxHeight}px",`);
  }
  if (state.fillContainer) {
    configLines.push("    fillContainer: true,");
  }
  if (state.autofocus !== false) {
    const val =
      typeof state.autofocus === "string" ? `"${state.autofocus}"` : String(state.autofocus);
    configLines.push(`    autofocus: ${val},`);
  }
  if (state.placeholder.trim()) {
    const escaped = state.placeholder.trim().replace(/\\/g, "\\\\").replace(/"/g, '\\"');
    configLines.push(`    placeholder: "${escaped}",`);
  }
  if (!state.editable) {
    configLines.push("    editable: false,");
  }
  if (state.showEditToggle) {
    configLines.push("    showEditToggle: true,");
  }
  if (state.disabled) {
    configLines.push("    disabled: true,");
  }
  if (!state.showToolbar) {
    configLines.push("    showToolbar: false,");
  }
  if (state.floatingToolbar) {
    configLines.push("    floatingToolbar: true,");
  }

  // Toolbar diff
  const toolbarBlock = formatDiffObjectBlock(
    ATE_TOOLBAR_KEYS,
    state.toolbar,
    ATE_DEFAULT_TOOLBAR_CONFIG,
    "ATE_DEFAULT_TOOLBAR_CONFIG"
  );
  if (toolbarBlock) {
    libImports.add("ATE_DEFAULT_TOOLBAR_CONFIG");
    configLines.push(`    toolbar: ${toolbarBlock.code},`);
  }

  // Bubble menu
  if (!state.showBubbleMenu) {
    configLines.push("    showBubbleMenu: false,");
  }
  const customBubbleLines = state.customBubbleWrapCallout
    ? [
        `      custom: [\n        {\n          key: "wrapCallout",\n          label: "Wrap in Callout",\n          icon: "blockquote",\n          command: (editor: Editor) => {\n            editor.chain().focus().toggleBlockquote().run();\n          },\n        },\n      ],`,
      ]
    : [];
  const bubbleBlock = formatDiffObjectBlock(
    ATE_BUBBLE_MENU_KEYS,
    state.bubbleMenu,
    ATE_DEFAULT_BUBBLE_MENU_CONFIG,
    "ATE_DEFAULT_BUBBLE_MENU_CONFIG",
    customBubbleLines
  );
  if (bubbleBlock) {
    libImports.add("ATE_DEFAULT_BUBBLE_MENU_CONFIG");
    configLines.push(`    bubbleMenu: ${bubbleBlock.code},`);
  }

  // Image bubble menu
  if (!state.showImageBubbleMenu) {
    configLines.push("    showImageBubbleMenu: false,");
  }
  const imageBubbleBlock = formatDiffObjectBlock(
    ATE_IMAGE_BUBBLE_MENU_KEYS,
    state.imageBubbleMenu,
    ATE_DEFAULT_IMAGE_BUBBLE_MENU_CONFIG,
    "ATE_DEFAULT_IMAGE_BUBBLE_MENU_CONFIG"
  );
  if (imageBubbleBlock) {
    libImports.add("ATE_DEFAULT_IMAGE_BUBBLE_MENU_CONFIG");
    configLines.push(`    imageBubbleMenu: ${imageBubbleBlock.code},`);
  }
  if (state.enableImageMultiSelect) {
    configLines.push("    enableImageMultiSelect: true,");
  }

  // Table bubble menu
  if (!state.showTableMenu) {
    configLines.push("    showTableMenu: false,");
  }
  const tableBubbleBlock = formatDiffObjectBlock(
    ATE_TABLE_BUBBLE_MENU_KEYS,
    state.tableBubbleMenu,
    ATE_DEFAULT_TABLE_MENU_CONFIG,
    "ATE_DEFAULT_TABLE_MENU_CONFIG"
  );
  if (tableBubbleBlock) {
    libImports.add("ATE_DEFAULT_TABLE_MENU_CONFIG");
    configLines.push(`    tableBubbleMenu: ${tableBubbleBlock.code},`);
  }

  // Cell bubble menu
  if (!state.showCellMenu) {
    configLines.push("    showCellMenu: false,");
  }
  const cellBubbleBlock = formatDiffObjectBlock(
    ATE_CELL_BUBBLE_MENU_KEYS,
    state.cellBubbleMenu,
    ATE_DEFAULT_CELL_MENU_CONFIG,
    "ATE_DEFAULT_CELL_MENU_CONFIG"
  );
  if (cellBubbleBlock) {
    libImports.add("ATE_DEFAULT_CELL_MENU_CONFIG");
    configLines.push(`    cellBubbleMenu: ${cellBubbleBlock.code},`);
  }

  // Slash commands
  if (!state.enableSlashCommands) {
    configLines.push("    enableSlashCommands: false,");
  }
  const magicTitle = (state.magicCommandTitle.trim() || "Magic Template")
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"');
  const customSlashLines = state.customSlashMagic
    ? [
        `      custom: [\n        {\n          title: "${magicTitle}",\n          description: "Insert structured template",\n          icon: "sparkles",\n          keywords: ["magic", "template"],\n          command: (editor: Editor) => {\n            editor.commands.insertContent(\n              "<h3>${magicTitle}</h3><p>Inserted by a custom slash command.</p>"\n            );\n          },\n        },\n      ],`,
      ]
    : [];
  const slashBlock = formatDiffObjectBlock(
    ATE_SLASH_COMMAND_KEYS,
    state.slashCommands,
    ATE_DEFAULT_SLASH_COMMANDS_CONFIG,
    "ATE_DEFAULT_SLASH_COMMANDS_CONFIG",
    customSlashLines
  );
  if (slashBlock) {
    libImports.add("ATE_DEFAULT_SLASH_COMMANDS_CONFIG");
    configLines.push(`    slashCommands: ${slashBlock.code},`);
  }

  // Extensions & tables
  if (state.blockControls !== "none") {
    configLines.push(`    blockControls: "${state.blockControls}",`);
  }
  if (!state.enableBlockShortcuts) {
    configLines.push("    enableBlockShortcuts: false,");
  }
  if (state.enableColumns) {
    configLines.push("    enableColumns: true,");
  }
  if (state.enableTableSort) {
    configLines.push("    enableTableSort: true,");
  }
  if (state.enableTableFilter) {
    configLines.push("    enableTableFilter: true,");
  }
  if (state.enableTableHandles) {
    configLines.push("    enableTableHandles: true,");
  }

  // Paste
  if (state.pasteOffice !== "merge" || state.pasteExternal !== "merge" || !state.pasteMarkdown) {
    const pasteParts: string[] = [];
    if (state.pasteOffice !== "merge") {
      pasteParts.push(`office: "${state.pasteOffice}"`);
    }
    if (state.pasteExternal !== "merge") {
      pasteParts.push(`external: "${state.pasteExternal}"`);
    }
    if (!state.pasteMarkdown) {
      pasteParts.push("markdown: false");
    }
    configLines.push(`    paste: { ${pasteParts.join(", ")} },`);
  }

  // Footer & limits
  if (state.showFooter) {
    configLines.push("    showFooter: true,");
  }
  if (!state.showWordCount) {
    configLines.push("    showWordCount: false,");
  }
  if (!state.showCharacterCount) {
    configLines.push("    showCharacterCount: false,");
  }
  if (state.maxCharacters && state.maxCharacters > 0) {
    configLines.push(`    maxCharacters: ${state.maxCharacters},`);
  }

  const lines: string[] = [];
  lines.push(`import { ${Array.from(angularCore).sort().join(", ")} } from "@angular/core";`);
  if (state.reactiveForm) {
    lines.push('import { FormControl, ReactiveFormsModule, Validators } from "@angular/forms";');
  }
  if (needsEditorType) {
    lines.push('import { Editor } from "@tiptap/core";');
  }
  lines.push(
    `import {\n  ${Array.from(libImports).sort().join(",\n  ")},\n} from "@flogeez/angular-tiptap-editor";`
  );
  if (state.iconSet === "lucide") {
    lines.push(
      'import { Bold, Italic, Underline, Heading1, List, Link, Undo2 } from "lucide-static";'
    );
  }

  // App config comment when global providers are relevant
  const providerComments: string[] = [];
  if (state.toc.enabled) {
    providerComments.push("provideAteEditor()");
  }
  if (state.iconSet === "ate") {
    providerComments.push("provideAteIcons(ATE_STROKE_ICONS)");
  } else if (state.iconSet === "lucide") {
    providerComments.push(
      "provideAteIcons({ bold: Bold, italic: Italic, underline: Underline, heading1: Heading1, bulletList: List, link: Link, undo: Undo2 })"
    );
  }
  if (providerComments.length) {
    lines.push("", "// In app.config.ts providers:");
    for (const p of providerComments) {
      lines.push(`// ${p}`);
    }
  }

  const componentImports = ["AngularTiptapEditorComponent"];
  if (state.reactiveForm) {
    componentImports.push("ReactiveFormsModule");
  }
  if (state.toc.enabled) {
    componentImports.push("AteTableOfContentsComponent");
  }

  const editorInputs = state.reactiveForm
    ? `    <angular-tiptap-editor\n      editorId="my-editor"\n      [formControl]="contentControl"\n      [config]="editorConfig" />`
    : `    <angular-tiptap-editor\n      editorId="my-editor"\n      [content]="initialHtml"\n      [config]="editorConfig"\n      (contentChange)="onContentChange($event)" />`;

  let tocTag = "";
  if (state.toc.enabled) {
    const tocAttrs: string[] = ['editor="my-editor"'];
    if (!state.toc.floating) {
      tocAttrs.push('[floating]="false"');
    }
    if (state.toc.floating && state.toc.positionMode !== ATE_DEFAULT_TOC_CONFIG.positionMode) {
      tocAttrs.push(`positionMode="${state.toc.positionMode}"`);
    }
    if (state.toc.floating && state.toc.position !== ATE_DEFAULT_TOC_CONFIG.position) {
      tocAttrs.push(`position="${state.toc.position}"`);
    }
    if (state.toc.variant !== ATE_DEFAULT_TOC_CONFIG.variant) {
      tocAttrs.push(`variant="${state.toc.variant}"`);
    }
    if (state.toc.floating && !state.toc.hoverExpand) {
      tocAttrs.push('[hoverExpand]="false"');
    }
    if (!state.toc.showTitle) {
      tocAttrs.push('[showTitle]="false"');
    }
    if (state.toc.maxDepth !== ATE_DEFAULT_TOC_CONFIG.maxDepth) {
      tocAttrs.push(`[maxDepth]="${state.toc.maxDepth}"`);
    }
    tocTag =
      tocAttrs.length <= 2
        ? `\n\n    <ate-table-of-contents ${tocAttrs.join(" ")} />`
        : `\n\n    <ate-table-of-contents\n      ${tocAttrs.join("\n      ")} />`;
  }

  const sanitizedPreview = contentHtml.replace(/`/g, "\\`").slice(0, 220);
  const ellipsis = contentHtml.length > 220 ? "\n    <!-- ...trimmed for preview -->" : "";

  const themeCss = generateThemeCssSnippet(theme);
  const hasTheme = hasThemeOverrides(theme);

  lines.push(
    "",
    "@Component({",
    '  selector: "app-editor-demo",',
    "  standalone: true,",
    `  imports: [${componentImports.join(", ")}],`,
    "  template: `",
    state.toc.enabled && !state.toc.floating
      ? `${tocTag.trimStart()}\n\n${editorInputs}`
      : `${editorInputs}${tocTag}`,
    "  `,",
    ...(hasTheme ? [`  styles: [\`\n${themeCss}\n  \`],`] : []),
    "})",
    "export class EditorDemoComponent {",
    ...(state.reactiveForm
      ? [
          `  readonly contentControl = new FormControl(\`${sanitizedPreview}${ellipsis}\`, Validators.required);`,
        ]
      : [
          `  readonly initialHtml = \`${sanitizedPreview}${ellipsis}\`;`,
          "  readonly savedHtml = signal(this.initialHtml);",
        ]),
    "",
    configLines.length
      ? `  readonly editorConfig: AteEditorConfig = {\n${configLines.join("\n")}\n  };`
      : "  readonly editorConfig: AteEditorConfig = {};",
    ...(!state.reactiveForm
      ? ["", "  onContentChange(html: string) {", "    this.savedHtml.set(html);", "  }"]
      : []),
    "}"
  );

  return lines.join("\n");
}
