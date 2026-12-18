import { Editor } from "@tiptap/core";
import { AteIconKey } from "../services/ate-icon-registry.service";

/**
 * Clés des options du menu bulle de texte
 */
export const ATE_BUBBLE_MENU_KEYS = [
  "blockType",
  "bold",
  "italic",
  "underline",
  "strike",
  "code",
  "superscript",
  "subscript",
  "highlight",
  "highlightPicker",
  "textColor",
  "fontFamily",
  "fontSize",
  "link",
  "separator",
] as const;

export type AteBubbleMenuKey = (typeof ATE_BUBBLE_MENU_KEYS)[number];

export interface AteBubbleMenuConfig extends Partial<Record<AteBubbleMenuKey, boolean>> {
  custom?: AteCustomBubbleMenuItem[];
}

export interface AteCustomBubbleMenuItem {
  key: string;
  label: string;
  icon: AteIconKey;
  command: (editor: Editor) => void | Promise<void>;
}

/**
 * Clés des options du menu bulle d'image
 */
export const ATE_IMAGE_BUBBLE_MENU_KEYS = [
  "changeImage",
  "downloadImage",
  "resizeSmall",
  "resizeMedium",
  "resizeLarge",
  "resizeOriginal",
  "alignLeft",
  "alignCenter",
  "alignRight",
  "deleteImage",
  "separator",
] as const;

export type AteImageBubbleMenuKey = (typeof ATE_IMAGE_BUBBLE_MENU_KEYS)[number];

export interface AteImageBubbleMenuConfig extends Partial<Record<AteImageBubbleMenuKey, boolean>> {
  /** Extra buttons shown before the delete button, only while the editor is editable */
  custom?: AteCustomBubbleMenuItem[];
}

/**
 * Clés des options du menu de table
 */
export const ATE_TABLE_BUBBLE_MENU_KEYS = [
  "addRowBefore",
  "addRowAfter",
  "deleteRow",
  "addColumnBefore",
  "addColumnAfter",
  "deleteColumn",
  "deleteTable",
  "toggleHeaderRow",
  "toggleHeaderColumn",
  "cellBackground",
  "tableBorders",
  "separator",
] as const;

export type AteTableBubbleMenuKey = (typeof ATE_TABLE_BUBBLE_MENU_KEYS)[number];

export type AteTableBubbleMenuConfig = Partial<Record<AteTableBubbleMenuKey, boolean>>;

/**
 * Clés des options du menu de cellule
 */
export const ATE_CELL_BUBBLE_MENU_KEYS = ["mergeCells", "splitCell", "cellBackground"] as const;

export type AteCellBubbleMenuKey = (typeof ATE_CELL_BUBBLE_MENU_KEYS)[number];

export type AteCellBubbleMenuConfig = Partial<Record<AteCellBubbleMenuKey, boolean>>;
