import { Editor } from "@tiptap/core";

/**
 * Opens the editor's block menu near the top of a living document, the same way the "/" key
 * of the home page does: a new line holding "/" goes below the "/" key if the page has one,
 * else below the paragraph that follows the title. Used after a language change, so the
 * translated menu shows at once.
 */
export function openSlashMenuBelowIntro(editor: Editor): void {
  if (!editor.isEditable) {
    return;
  }
  const doc = editor.state.doc;
  let insertAt: number | null = null;

  doc.forEach((node, offset) => {
    if (insertAt === null && node.type.name === "homeSlashKey") {
      insertAt = offset + node.nodeSize;
    }
  });

  if (insertAt === null) {
    let seenHeading = false;
    doc.forEach((node, offset) => {
      if (insertAt !== null) {
        return;
      }
      if (node.type.name === "heading") {
        seenHeading = true;
      } else if (seenHeading && node.type.name === "paragraph") {
        insertAt = offset + node.nodeSize;
      }
    });
  }

  const at = insertAt ?? doc.firstChild?.nodeSize ?? 0;
  editor
    .chain()
    .focus()
    .insertContentAt(at, { type: "paragraph", content: [{ type: "text", text: "/" }] })
    .setTextSelection(at + 2)
    .scrollIntoView()
    .run();
}
