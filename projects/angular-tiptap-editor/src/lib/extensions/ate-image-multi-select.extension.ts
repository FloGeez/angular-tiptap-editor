import { Extension } from "@tiptap/core";
import { Fragment, type Node as ProseMirrorNode, Slice } from "@tiptap/pm/model";
import {
  NodeSelection,
  Plugin,
  PluginKey,
  Selection,
  SelectionRange,
  TextSelection,
  type Transaction,
} from "@tiptap/pm/state";
import type { Mappable } from "@tiptap/pm/transform";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

export const ATE_IMAGE_NODE_NAME = "resizableImage";
export const ATE_IMAGE_SET_SELECTED_CLASS = "ate-image-set-selected";

function isImageAt(doc: ProseMirrorNode, pos: number): boolean {
  return pos >= 0 && pos < doc.content.size && doc.nodeAt(pos)?.type.name === ATE_IMAGE_NODE_NAME;
}

function imagesOnly(doc: ProseMirrorNode, positions: readonly number[]): number[] {
  return [...new Set(positions)].filter(pos => isImageAt(doc, pos)).sort((a, b) => a - b);
}

/**
 * Maps image positions through a change and drops the deleted images: mapped as is, the position of a
 * deleted image lands on the node that follows it, which can be another, unselected, image.
 * An image counts as deleted when its whole range collapses. `mapResult().deleted` is not enough:
 * `setNodeMarkup` (resize, alignment) replaces the node's tokens and reports it as deleted too.
 */
function mapImagePositions(
  oldDoc: ProseMirrorNode,
  positions: readonly number[],
  mapping: Mappable
): number[] {
  return positions.flatMap(pos => {
    const size = oldDoc.nodeAt(pos)?.nodeSize ?? 0;
    const from = mapping.map(pos, 1);
    return from < mapping.map(pos + size, -1) ? [from] : [];
  });
}

/** A selection of several images that are not next to each other, one range per image (like `CellSelection`) */
export class AteImageSetSelection extends Selection {
  readonly positions: readonly number[];

  constructor(doc: ProseMirrorNode, positions: readonly number[]) {
    const ranges = positions.map(
      pos => new SelectionRange(doc.resolve(pos), doc.resolve(pos + doc.nodeAt(pos)!.nodeSize))
    );
    // anchor and head meet at the last image, so the browser does not paint the text between the images as selected
    const $last = ranges[ranges.length - 1].$from;
    super($last, $last, ranges);
    this.positions = positions;
    this.visible = false;
  }

  override map(doc: ProseMirrorNode, mapping: Mappable): Selection {
    return ateImageSelection(
      doc,
      mapImagePositions(this.$anchor.doc, this.positions, mapping),
      mapping.map(this.$head.pos, 1)
    );
  }

  override content(): Slice {
    const nodes = this.positions.map(pos => this.$anchor.doc.nodeAt(pos)!);
    return new Slice(Fragment.from(nodes), 0, 0);
  }

  override eq(other: Selection): boolean {
    return (
      other instanceof AteImageSetSelection &&
      other.positions.length === this.positions.length &&
      other.positions.every((pos, index) => pos === this.positions[index])
    );
  }

  override toJSON(): { type: string; positions: number[] } {
    return { type: "ateImageSet", positions: [...this.positions] };
  }

  override getBookmark(): AteImageSetBookmark {
    return new AteImageSetBookmark(this.positions);
  }

  static override fromJSON(doc: ProseMirrorNode, json: { positions?: unknown }): Selection {
    const positions = Array.isArray(json.positions) ? json.positions.filter(Number.isInteger) : [];
    return ateImageSelection(doc, positions, 0);
  }
}

Selection.jsonID("ateImageSet", AteImageSetSelection);

class AteImageSetBookmark {
  constructor(private readonly positions: readonly number[]) {}

  map(mapping: Mappable): AteImageSetBookmark {
    // No document here to measure the images: resolve() keeps only the positions that still hold one
    return new AteImageSetBookmark(this.positions.map(pos => mapping.map(pos, 1)));
  }

  resolve(doc: ProseMirrorNode): Selection {
    return ateImageSelection(doc, this.positions, 0);
  }
}

/**
 * The selection that covers exactly these images: a cursor when none is left, a `NodeSelection` for one,
 * an `AteImageSetSelection` for two or more
 */
export function ateImageSelection(
  doc: ProseMirrorNode,
  positions: readonly number[],
  fallbackPos: number
): Selection {
  const images = imagesOnly(doc, positions);
  if (images.length === 0) {
    return TextSelection.near(doc.resolve(Math.min(Math.max(fallbackPos, 0), doc.content.size)));
  }
  if (images.length === 1) {
    return NodeSelection.create(doc, images[0]);
  }
  return new AteImageSetSelection(doc, images);
}

/** Positions of the images the selection covers: every image of a set, or the one selected image */
export function ateSelectedImagePositions(selection: Selection): number[] {
  if (selection instanceof AteImageSetSelection) {
    return [...selection.positions];
  }
  if (selection instanceof NodeSelection && selection.node.type.name === ATE_IMAGE_NODE_NAME) {
    return [selection.from];
  }
  return [];
}

export interface AteImageMultiSelectOptions {
  /** Whether Ctrl/Cmd + click adds an image to the selection (read on every click) */
  enabled: () => boolean;
}

export const AteImageMultiSelect = Extension.create<AteImageMultiSelectOptions>({
  name: "ateImageMultiSelect",

  addOptions() {
    return {
      enabled: () => false,
    };
  },

  addProseMirrorPlugins() {
    const options = this.options;
    return [
      new Plugin({
        key: new PluginKey("ateImageMultiSelect"),
        props: {
          handleClickOn: (view, _pos, node, nodePos, event, direct) => {
            if (
              !direct ||
              !(event.ctrlKey || event.metaKey) ||
              node.type.name !== ATE_IMAGE_NODE_NAME ||
              !view.editable ||
              !options.enabled()
            ) {
              return false;
            }
            const current = ateSelectedImagePositions(view.state.selection);
            const next = current.includes(nodePos)
              ? current.filter(pos => pos !== nodePos)
              : [...current, nodePos];
            const transaction: Transaction = view.state.tr.setSelection(
              ateImageSelection(view.state.doc, next, nodePos)
            );
            view.dispatch(transaction);
            return true;
          },
          handleDOMEvents: {
            // ProseMirror only drags the whole selection when the drag starts in its first range
            dragstart: (view, event) => {
              const { selection } = view.state;
              const target = view.posAtCoords({ left: event.clientX, top: event.clientY });
              if (
                !(selection instanceof AteImageSetSelection) ||
                !event.dataTransfer ||
                !target ||
                !selection.positions.includes(target.inside)
              ) {
                return false;
              }
              const { dom, text, slice } = view.serializeForClipboard(selection.content());
              event.dataTransfer.clearData();
              event.dataTransfer.setData("text/html", dom.innerHTML);
              event.dataTransfer.setData("text/plain", text);
              event.dataTransfer.effectAllowed = "copyMove";
              view.dragging = { slice, move: true };
              return true;
            },
          },
          decorations: state => {
            const { selection } = state;
            if (!(selection instanceof AteImageSetSelection)) {
              return null;
            }
            return DecorationSet.create(
              state.doc,
              selection.positions.map(pos =>
                Decoration.node(pos, pos + state.doc.nodeAt(pos)!.nodeSize, {
                  class: ATE_IMAGE_SET_SELECTED_CLASS,
                })
              )
            );
          },
        },
      }),
    ];
  },
});
