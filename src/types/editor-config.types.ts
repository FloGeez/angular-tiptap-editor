import { AteAutofocusMode, AteBlockControlsMode, AtePasteMode } from "angular-tiptap-editor";
import { IconSetKey } from "../config/icon-sets.config";

export interface ConfigItem {
  key: string;
  label: string;
  icon: string;
}

export type ActivePanel = "none" | "config" | "theme";

export interface EditorState {
  showSidebar: boolean;
  showCodeMode: boolean;
  isTransitioning: boolean;
  showToolbar: boolean;
  showFooter: boolean;
  showBubbleMenu: boolean;
  showCharacterCount: boolean;
  showWordCount: boolean;
  showImageBubbleMenu: boolean;
  showTableBubbleMenu: boolean;
  showCellBubbleMenu: boolean;
  enableSlashCommands: boolean;
  enableBlockShortcuts: boolean;
  enableTableSort: boolean;
  enableTableFilter: boolean;
  enableTableHandles: boolean;
  enableColumns: boolean;
  placeholder: string;
  locale?: string;
  // Height configuration
  minHeight?: number;
  height?: number;
  maxHeight?: number;
  fillContainer: boolean;
  // Autofocus configuration
  autofocus: AteAutofocusMode;
  maxCharacters?: number;
  // Theme
  darkMode: boolean;
  iconSet: IconSetKey;
  // Active panel
  activePanel: ActivePanel;
  showInspector: boolean;
  editable: boolean;
  seamless: boolean;
  notionMode: boolean;
  floatingToolbar: boolean;
  disabled: boolean;
  showEditToggle: boolean;
  blockControls: AteBlockControlsMode;
  /** Paste mode for Word and other apps (`paste.office` and `paste.external`) */
  pasteMode: AtePasteMode;
}

export interface MenuState {
  showToolbarMenu: boolean;
  showBubbleMenuMenu: boolean;
  showSlashCommandsMenu: boolean;
  showHeightMenu: boolean;
}

export interface EditorContent {
  content: string;
}
