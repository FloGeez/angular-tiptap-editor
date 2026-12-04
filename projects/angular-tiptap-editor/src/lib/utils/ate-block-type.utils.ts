import type { Editor } from "@tiptap/core";
import type { Node as PMNode, ResolvedPos } from "@tiptap/pm/model";
import { NodeSelection, TextSelection, type EditorState } from "@tiptap/pm/state";

/** Block types offered by the "Turn into" menu, in display order */
export const ATE_BLOCK_TYPES = [
  "paragraph",
  "heading1",
  "heading2",
  "heading3",
  "bulletList",
  "orderedList",
  "taskList",
  "blockquote",
  "codeBlock",
] as const;

export type AteBlockType = (typeof ATE_BLOCK_TYPES)[number];

const TEXTBLOCKS = new Set(["paragraph", "heading", "codeBlock"]);
const LISTS = new Set(["bulletList", "orderedList", "taskList"]);
const CONTAINERS = new Set([...LISTS, "listItem", "taskItem", "blockquote"]);

function textblocksInSelection(state: EditorState): { node: PMNode; pos: number }[] {
  const { from, to } = state.selection;
  const blocks: { node: PMNode; pos: number }[] = [];
  state.doc.nodesBetween(from, to, (node, pos) => {
    if (node.isTextblock) {
      blocks.push({ node, pos });
      return false;
    }
    return true;
  });
  return blocks;
}

function insideContainersOnly($pos: ResolvedPos): boolean {
  for (let depth = 1; depth <= $pos.depth; depth++) {
    const node = $pos.node(depth);
    if (!node.isTextblock && !CONTAINERS.has(node.type.name)) {
      return false;
    }
  }
  return true;
}

/**
 * Whether the selection can be turned into another block type: it covers text blocks (paragraphs,
 * headings, code blocks), possibly in lists or quotes, and nothing else (no table, image or custom node).
 */
export function ateCanTurnInto(state: EditorState): boolean {
  const { selection, doc } = state;
  if ("$anchorCell" in selection) {
    return false;
  }
  let onlyText = true;
  doc.nodesBetween(selection.from, selection.to, node => {
    if (!onlyText) {
      return false;
    }
    if (node.isTextblock) {
      onlyText = TEXTBLOCKS.has(node.type.name);
      return false;
    }
    if (node.isBlock && !CONTAINERS.has(node.type.name)) {
      onlyText = false;
    }
    return onlyText;
  });
  const blocks = textblocksInSelection(state);
  return (
    onlyText &&
    blocks.length > 0 &&
    blocks.every(({ pos }) => insideContainersOnly(doc.resolve(pos + 1)))
  );
}

/** Type of the first block of the selection, null for a type the menu does not offer (heading 4) */
export function ateBlockTypeOf(state: EditorState): AteBlockType | null {
  const [first] = textblocksInSelection(state);
  if (!first) {
    return null;
  }
  const $pos = state.doc.resolve(first.pos + 1);
  if (first.node.type.name === "codeBlock") {
    return "codeBlock";
  }
  for (let depth = $pos.depth - 1; depth > 0; depth--) {
    const name = $pos.node(depth).type.name;
    if (LISTS.has(name)) {
      return name as AteBlockType;
    }
    if (name === "blockquote") {
      return "blockquote";
    }
  }
  if (first.node.type.name === "heading") {
    const level = first.node.attrs["level"];
    return level >= 1 && level <= 3 ? (`heading${level}` as AteBlockType) : null;
  }
  return "paragraph";
}

/** Block types the editor can produce: the task list only with its extension */
export function ateAvailableBlockTypes(editor: Editor): AteBlockType[] {
  const { nodes } = editor.schema;
  return ATE_BLOCK_TYPES.filter(type => {
    if (type.startsWith("heading")) {
      return !!nodes["heading"];
    }
    return !!nodes[type];
  });
}

/**
 * Turns every block of the selection into `type`, keeping the text. Lists, quotes and code blocks
 * take all the blocks together (one item per block, one line per block in the code block); a code
 * block keeps only the text, as its content cannot hold marks.
 */
export function ateTurnInto(editor: Editor, type: AteBlockType): boolean {
  if (!ateCanTurnInto(editor.state) || !ateAvailableBlockTypes(editor).includes(type)) {
    return false;
  }
  const blocks = textblocksInSelection(editor.state);
  const wasNodeSelection = editor.state.selection instanceof NodeSelection;
  const first = blocks[0];
  const last = blocks[blocks.length - 1];
  let chain = editor
    .chain()
    .focus()
    .setTextSelection({ from: first.pos + 1, to: last.pos + last.node.nodeSize - 1 })
    .setNode("paragraph")
    .clearNodes();

  switch (type) {
    case "paragraph":
      break;
    case "heading1":
    case "heading2":
    case "heading3":
      chain = chain.setNode("heading", { level: Number(type.slice(-1)) });
      break;
    case "bulletList":
      chain = chain.toggleBulletList();
      break;
    case "orderedList":
      chain = chain.toggleOrderedList();
      break;
    case "taskList":
      chain = chain.toggleTaskList();
      break;
    case "blockquote":
      chain = chain.setBlockquote();
      break;
    case "codeBlock":
      chain = chain.command(({ tr, state }) => joinIntoCodeBlock(tr, state));
      break;
  }

  if (wasNodeSelection) {
    // Coming from a drag-handle NodeSelection: collapse the cursor at the end so the text bubble menu does not pop up
    chain = chain.command(({ tr }) => {
      tr.setSelection(TextSelection.near(tr.doc.resolve(tr.selection.to)));
      return true;
    });
  }

  return chain.run();
}

function leafText(node: PMNode): string {
  if (node.type.name === "hardBreak") {
    return "\n";
  }
  return node.type.spec.leafText?.(node) ?? "";
}

function joinIntoCodeBlock(tr: EditorState["tr"], state: EditorState): boolean {
  const { $from, $to } = tr.selection;
  const range = $from.blockRange($to);
  const codeBlock = state.schema.nodes["codeBlock"];
  if (!range || !codeBlock) {
    return false;
  }
  const lines: string[] = [];
  tr.doc.nodesBetween(range.start, range.end, node => {
    if (node.isTextblock) {
      lines.push(node.textBetween(0, node.content.size, undefined, leafText));
      return false;
    }
    return true;
  });
  const text = lines.join("\n");
  tr.replaceWith(
    range.start,
    range.end,
    codeBlock.create(null, text ? state.schema.text(text) : null)
  );
  tr.setSelection(TextSelection.create(tr.doc, range.start + 1, range.start + 1 + text.length));
  return true;
}
