import type { AteTranslations } from "../../i18n/ateTranslationsModel";
import type { AteBlockType } from "../../utils/ate-block-type.utils";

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
