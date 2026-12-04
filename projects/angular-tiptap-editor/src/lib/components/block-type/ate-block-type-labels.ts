import type { AteTranslations } from "../../i18n/ateTranslationsModel";
import type { AteIconKey } from "../../services/ate-icon-registry.service";
import type { AteBlockType } from "../../utils/ate-block-type.utils";

export const ATE_BLOCK_TYPE_ICONS: Record<Exclude<AteBlockType, "paragraph">, AteIconKey> = {
  heading1: "heading1",
  heading2: "heading2",
  heading3: "heading3",
  bulletList: "bulletList",
  orderedList: "orderedList",
  taskList: "taskList",
  blockquote: "blockquote",
  codeBlock: "codeBlock",
};

/** Names of the block types: the slash command titles, and "Text" for the paragraph */
export function ateBlockTypeLabel(
  type: AteBlockType,
  bubbleMenu: AteTranslations["bubbleMenu"],
  slashCommands: AteTranslations["slashCommands"]
): string {
  switch (type) {
    case "paragraph":
      return bubbleMenu.text;
    case "codeBlock":
      return slashCommands.code.title;
    default:
      return slashCommands[type].title;
  }
}
