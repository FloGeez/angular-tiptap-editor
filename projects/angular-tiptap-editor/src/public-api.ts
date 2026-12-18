/*
 * Public API Surface of tiptap-editor
 */

// Main component & Provider
export * from "./lib/components/editor/angular-tiptap-editor.component";
export { AteContentViewerComponent } from "./lib/components/viewer/ate-content-viewer.component";
export { AteTableOfContentsComponent } from "./lib/components/table-of-contents/ate-table-of-contents.component";
export {
  AteTocNodeComponent,
  AteTocNodeOptions,
  getAteTocNodeExtension,
} from "./lib/components/table-of-contents/ate-toc-node.component";
export * from "./lib/ate-editor.provider";

// Icons
export { AteIconComponent } from "./lib/components/ui/ate-icon.component";
export {
  ATE_DEFAULT_ICONS,
  ATE_MATERIAL_SYMBOLS_VIEWBOX,
  type AteIconName,
} from "./lib/icons/ate-default-icons";
export { ATE_STROKE_ICONS } from "./lib/icons/ate-stroke-icons";

// Directives
export * from "./lib/directives/ate-noop-value-accessor.directive";
export * from "./lib/directives/ate-tooltip.directive";

// Services
export * from "./lib/services/ate-i18n.service";
export * from "./lib/services/ate-editor-commands.service";
export * from "./lib/services/ate-image.service";
export * from "./lib/services/ate-color-picker.service";
export * from "./lib/services/ate-link.service";
export * from "./lib/services/ate-export.service";
export * from "./lib/services/ate-editor-registry.service";
export * from "./lib/services/ate-icon-registry.service";
export * from "./lib/models/ate-editor-ref";
export * from "./lib/models/ate-set-content.model";

// State & Calculators (Essential for custom plugins)
export * from "./lib/models/ate-editor-state.model";
export * from "./lib/extensions/calculators/ate-discovery.calculator";
export * from "./lib/extensions/calculators/ate-image.calculator";
export * from "./lib/extensions/calculators/ate-marks.calculator";
export * from "./lib/extensions/calculators/ate-selection.calculator";
export * from "./lib/extensions/calculators/ate-structure.calculator";
export * from "./lib/extensions/calculators/ate-table.calculator";

// Extensions
export {
  AtePastedImage,
  classifyPastedImageSrc,
  dataUriToFile,
  sanitizePastedImages,
  type AtePastedImageOptions,
  type AtePastedImageSource,
} from "./lib/extensions/ate-pasted-image.extension";
export {
  AteImageMultiSelect,
  AteImageSetSelection,
  ateImageSelection,
  ateSelectedImagePositions,
  type AteImageMultiSelectOptions,
} from "./lib/extensions/ate-image-multi-select.extension";
export {
  AteResizableImage,
  type AteResizableImageMarkdownState,
  type AteResizableImageOptions,
  type AteResizableImageStorage,
} from "./lib/extensions/ate-resizable-image.extension";
export {
  AteHeading,
  AteParagraph,
  type AteMarkdownHtmlOptions,
} from "./lib/extensions/ate-markdown-html.extension";
export {
  AteColumns,
  AteColumn,
  isInsideAteColumn,
  type AteColumnsOptions,
} from "./lib/extensions/ate-columns.extension";
export {
  AteLinkShortcut,
  isLinkShortcut,
  type AteLinkShortcutOptions,
} from "./lib/extensions/ate-link-shortcut.extension";
export {
  AteBlockShortcuts,
  type AteBlockShortcutsOptions,
} from "./lib/extensions/ate-block-shortcuts.extension";
export type {
  AteTableSortDirection,
  AteTableFilter,
} from "./lib/extensions/ate-table-sort.extension";
export {
  ATE_TABLE_BORDER_STYLES,
  ATE_TABLE_CELL_BG_PRESETS,
  ATE_TABLE_BORDER_COLOR_PRESETS,
  type AteTableBorderStyle,
  type AteTableCellBgPreset,
  type AteTableBorderColorPreset,
} from "./lib/extensions/ate-table.extension";

// Types and interfaces for configuration
export * from "./lib/models/ate-toolbar.model";
export * from "./lib/models/ate-image.model";
export * from "./lib/models/ate-paste.model";
export * from "./lib/models/ate-font.model";
export * from "./lib/models/ate-bubble-menu.model";
export { ATE_BLOCK_TYPES, ateCanTurnInto, ateTurnInto } from "./lib/utils/ate-block-type.utils";
export type { AteBlockType } from "./lib/utils/ate-block-type.utils";
export * from "./lib/models/ate-editor-config.model";
export * from "./lib/models/ate-slash-command.model";
export * from "./lib/models/ate-toc.model";

// Default configurations
export * from "./lib/config/ate-editor.config";
export * from "./lib/config/ate-global-config.token";
export * from "./lib/config/ate-toc.config";

// Utility functions for slash commands
export * from "./lib/config/ate-slash-commands.config";

// Translations
export type { SupportedLocale } from "./lib/i18n/ateTranslationsModel";

// Angular NodeView Integration
export { AteAngularNodeView } from "./lib/node-view/ate-angular-node-view";
export { AteNodeViewRenderer } from "./lib/node-view/ate-node-view.renderer";
export { createAngularComponentExtension } from "./lib/node-view/ate-node-view.factory";
export { registerAngularComponent } from "./lib/node-view/ate-register-angular-component";

// Node View Types - AteAngularNode is the primary public type
export type { AteAngularNode } from "./lib/models/ate-editor-config.model";
// Advanced: Low-level options for full control over node registration
export type {
  RegisterAngularComponentOptions,
  AteComponentRenderOptions,
} from "./lib/node-view/ate-node-view.models";
