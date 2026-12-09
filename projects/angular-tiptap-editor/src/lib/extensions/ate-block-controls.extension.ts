import { Extension } from "@tiptap/core";
import { EditorState, NodeSelection, Plugin, PluginKey, TextSelection, Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet, EditorView } from "@tiptap/pm/view";
import { Fragment, Node, Slice } from "@tiptap/pm/model";

export const ATE_BLOCK_DRAG_MIME = "application/x-ate-block-drag";

const DRAGGING_CLASS = "ate-block-dragging";
const DROP_BEFORE_CLASS = "ate-block-drop-before";
const DROP_AFTER_CLASS = "ate-block-drop-after";
const DROP_LEFT_CLASS = "ate-block-drop-left";
const DROP_RIGHT_CLASS = "ate-block-drop-right";

const MAX_COLUMNS = 4;

interface PosRange {
  from: number;
  to: number;
}

interface ActiveBlockDrag extends PosRange {
  doc: Node;
  slice: Slice;
}

type DropDirection = "before" | "after" | "left" | "right";

interface DropTarget {
  direction: DropDirection;
  /** Insertion position for `before`/`after` drops */
  insertPos: number;
  /** Decoration range rendered while dragging */
  decoFrom: number;
  decoTo: number;
  /** Target node start position for `left`/`right` lateral drops */
  targetBlockPos?: number;
  /** Target `ateColumn` start position when laterally joining an existing column row */
  targetColPos?: number;
}

interface DropIndicatorState {
  target: DropTarget | null;
}

const blockDragKey = new PluginKey<DropIndicatorState>("ateBlockDrag");
const blockDragResetters = new WeakMap<EditorView, () => void>();

export function endAteBlockDrag(view: EditorView): void {
  blockDragResetters.get(view)?.();
}

export function ateMultiBlockSelection(state: EditorState, blockPos: number): PosRange | null {
  const covered = coveredTopLevelRange(state.doc, state.selection);
  return covered && blockPos >= covered.from && blockPos < covered.to ? covered : null;
}

function coveredTopLevelRange(doc: Node, selection: PosRange): PosRange | null {
  const blocks: PosRange[] = [];
  doc.forEach((node, offset) => {
    const end = offset + node.nodeSize;
    if (offset < selection.to && end > selection.from) {
      blocks.push({ from: offset, to: end });
    }
  });
  const last = blocks.at(-1);
  if (blocks.length < 2 || !last) {
    return null;
  }
  return { from: blocks[0].from, to: last.to };
}

function findColumnContext(
  doc: Node,
  pos: number
): {
  columnsPos: number;
  columnsNode: Node;
  colDepth: number;
  colPos: number;
  colNode: Node;
  colIndex: number;
} | null {
  const clamped = Math.min(Math.max(0, pos), doc.content.size);
  const $pos = doc.resolve(clamped);
  for (let d = $pos.depth; d >= 2; d--) {
    const colNode = $pos.node(d);
    const columnsNode = $pos.node(d - 1);
    if (colNode.type.name === "ateColumn" && columnsNode.type.name === "ateColumns") {
      return {
        columnsPos: $pos.before(d - 1),
        columnsNode,
        colDepth: d,
        colPos: $pos.before(d),
        colNode,
        colIndex: $pos.index(d - 1),
      };
    }
  }
  return null;
}

function sourceSoleColumnContext(
  doc: Node,
  drag: ActiveBlockDrag
): {
  columnsPos: number;
  columnsNode: Node;
  colPos: number;
  colNode: Node;
  colIndex: number;
  colCount: number;
} | null {
  const $from = doc.resolve(Math.min(Math.max(0, drag.from), doc.content.size));
  for (let d = $from.depth; d >= 2; d--) {
    const colNode = $from.node(d);
    const columnsNode = $from.node(d - 1);
    if (
      colNode.type.name === "ateColumn" &&
      columnsNode.type.name === "ateColumns" &&
      drag.from === $from.start(d) &&
      drag.to === $from.end(d)
    ) {
      return {
        columnsPos: $from.before(d - 1),
        columnsNode,
        colPos: $from.before(d),
        colNode,
        colIndex: $from.index(d - 1),
        colCount: columnsNode.childCount,
      };
    }
  }
  return null;
}

function isNoOpDrop(
  target: DropTarget,
  drag: ActiveBlockDrag,
  doc: Node,
  suppressAdjacentBoundary = true
): boolean {
  if (suppressAdjacentBoundary && (target.direction === "before" || target.direction === "after")) {
    return target.insertPos >= drag.from && target.insertPos <= drag.to;
  }
  if (target.decoFrom >= drag.from && target.decoTo <= drag.to) {
    return true;
  }
  const srcCol = sourceSoleColumnContext(doc, drag);
  if (srcCol && target.targetColPos !== undefined) {
    const targetColCtx = findColumnContext(doc, target.targetColPos + 1);
    if (targetColCtx && targetColCtx.columnsPos === srcCol.columnsPos) {
      if (targetColCtx.colPos === srcCol.colPos) {
        return true;
      }
      if (target.direction === "right" && targetColCtx.colIndex === srcCol.colIndex - 1) {
        return true;
      }
      if (target.direction === "left" && targetColCtx.colIndex === srcCol.colIndex + 1) {
        return true;
      }
    }
  }
  return false;
}

function resolveColumnsRowPos(view: EditorView, rowEl: HTMLElement): number {
  const firstCol = Array.from(rowEl.children).find(
    (el): el is HTMLElement => el instanceof HTMLElement && el.hasAttribute("data-ate-column")
  );
  const probe = firstCol ?? rowEl;
  try {
    const pos = view.posAtDOM(probe, 0);
    if (pos < 0) {
      return -1;
    }
    const $pos = view.state.doc.resolve(pos);
    if ($pos.nodeAfter?.type.name === "ateColumns") {
      return pos;
    }
    for (let d = $pos.depth; d >= 0; d--) {
      if ($pos.node(d).type.name === "ateColumns") {
        return $pos.before(d);
      }
    }
  } catch {
    return -1;
  }
  return -1;
}

function resolveColumnsRowDropTarget(
  view: EditorView,
  point: { clientX: number; clientY: number },
  drag: ActiveBlockDrag | null,
  canLateralDrop: boolean,
  draggingColumnsContainer: boolean
): DropTarget | null {
  const doc = view.state.doc;
  const rows = Array.from(view.dom.querySelectorAll("[data-ate-columns]")) as HTMLElement[];

  for (const rowEl of rows) {
    const rowRect = rowEl.getBoundingClientRect();
    if (
      point.clientY < rowRect.top - 8 ||
      point.clientY > rowRect.bottom + 8 ||
      point.clientX < rowRect.left - 24 ||
      point.clientX > rowRect.right + 24
    ) {
      continue;
    }

    const columnsPos = resolveColumnsRowPos(view, rowEl);
    if (columnsPos < 0) {
      continue;
    }
    const columnsNode = doc.nodeAt(columnsPos);
    if (!columnsNode || columnsNode.type.name !== "ateColumns") {
      continue;
    }
    const columnsEnd = columnsPos + columnsNode.nodeSize;

    const escapeStrip = Math.min(8, Math.max(4, Math.floor(rowRect.height * 0.2)));

    // 1. Escape top edge of column row -> drop before the entire row (or drag columns container)
    if (point.clientY <= rowRect.top + escapeStrip || draggingColumnsContainer) {
      const beforeRow =
        point.clientY <= rowRect.top + escapeStrip ||
        point.clientY < rowRect.top + rowRect.height / 2;
      if (!beforeRow && columnsEnd < doc.content.size) {
        const next = doc.nodeAt(columnsEnd);
        if (next) {
          return {
            direction: "before",
            insertPos: columnsEnd,
            decoFrom: columnsEnd,
            decoTo: columnsEnd + next.nodeSize,
          };
        }
      }
      return {
        direction: beforeRow ? "before" : "after",
        insertPos: beforeRow ? columnsPos : columnsEnd,
        decoFrom: columnsPos,
        decoTo: columnsEnd,
      };
    }

    // 2. Escape bottom edge of column row -> drop after the entire row
    if (point.clientY >= rowRect.bottom - escapeStrip) {
      if (columnsEnd < doc.content.size) {
        const next = doc.nodeAt(columnsEnd);
        if (next) {
          return {
            direction: "before",
            insertPos: columnsEnd,
            decoFrom: columnsEnd,
            decoTo: columnsEnd + next.nodeSize,
          };
        }
      }
      return {
        direction: "after",
        insertPos: columnsEnd,
        decoFrom: columnsPos,
        decoTo: columnsEnd,
      };
    }

    // Build column list with DOM rects and ProseMirror positions
    const cols: { pos: number; node: Node; index: number; dom: HTMLElement; rect: DOMRect }[] = [];
    let offset = columnsPos + 1;
    for (let i = 0; i < columnsNode.childCount; i++) {
      const colNode = columnsNode.child(i);
      const colDom = getDomElement(view, offset);
      if (colDom) {
        cols.push({
          pos: offset,
          node: colNode,
          index: i,
          dom: colDom,
          rect: colDom.getBoundingClientRect(),
        });
      }
      offset += colNode.nodeSize;
    }

    if (cols.length === 0) {
      return null;
    }

    const srcCol = drag ? sourceSoleColumnContext(doc, drag) : null;
    const canInsertColumnInRow =
      canLateralDrop &&
      (columnsNode.childCount < MAX_COLUMNS || (!!srcCol && srcCol.columnsPos === columnsPos));

    // 3. Flex gap between adjacent columns -> lateral drop between them
    for (let i = 0; i < cols.length - 1; i++) {
      const left = cols[i];
      const right = cols[i + 1];
      if (point.clientX > left.rect.right && point.clientX < right.rect.left) {
        if (canInsertColumnInRow) {
          if (srcCol && srcCol.columnsPos === columnsPos && srcCol.colIndex === left.index) {
            return null;
          }
          if (srcCol && srcCol.columnsPos === columnsPos && srcCol.colIndex === right.index) {
            return null;
          }
          return {
            direction: "right",
            insertPos: left.pos + left.node.nodeSize,
            decoFrom: left.pos,
            decoTo: left.pos + left.node.nodeSize,
            targetColPos: left.pos,
          };
        }
        break;
      }
    }

    // 4. Match target column horizontally (including outer 24px buffer for outermost edges)
    let matchedCol = cols.find(
      c => point.clientX >= c.rect.left && point.clientX <= c.rect.right
    );
    if (!matchedCol) {
      let bestDist = Infinity;
      for (const c of cols) {
        const d = point.clientX < c.rect.left ? c.rect.left - point.clientX : point.clientX - c.rect.right;
        if (d < bestDist) {
          bestDist = d;
          matchedCol = c;
        }
      }
    }

    if (!matchedCol) {
      return null;
    }

    if (canInsertColumnInRow) {
      const edgeStrip = Math.min(48, matchedCol.rect.width * 0.24);
      if (point.clientX <= matchedCol.rect.left + edgeStrip) {
        return {
          direction: "left",
          insertPos: matchedCol.pos,
          decoFrom: matchedCol.pos,
          decoTo: matchedCol.pos + matchedCol.node.nodeSize,
          targetColPos: matchedCol.pos,
        };
      }
      if (point.clientX >= matchedCol.rect.right - edgeStrip) {
        return {
          direction: "right",
          insertPos: matchedCol.pos + matchedCol.node.nodeSize,
          decoFrom: matchedCol.pos,
          decoTo: matchedCol.pos + matchedCol.node.nodeSize,
          targetColPos: matchedCol.pos,
        };
      }
    }

    // 5. Vertical before/after child blocks inside matchedCol (works cleanly for Angular NodeViews)
    const blocks: { start: number; end: number; node: Node; rect: DOMRect }[] = [];
    matchedCol.node.forEach((child, childOffset) => {
      const start = matchedCol.pos + 1 + childOffset;
      const dom = getDomElement(view, start);
      if (dom) {
        blocks.push({
          start,
          end: start + child.nodeSize,
          node: child,
          rect: dom.getBoundingClientRect(),
        });
      }
    });

    if (blocks.length === 0) {
      return {
        direction: "before",
        insertPos: matchedCol.pos + 1,
        decoFrom: matchedCol.pos,
        decoTo: matchedCol.pos + matchedCol.node.nodeSize,
      };
    }

    let matchedBlock = blocks.find(
      b => point.clientY >= b.rect.top && point.clientY <= b.rect.bottom
    );
    if (!matchedBlock) {
      matchedBlock =
        point.clientY < blocks[0].rect.top ? blocks[0] : blocks[blocks.length - 1];
    }

    const isBefore = point.clientY < matchedBlock.rect.top + matchedBlock.rect.height / 2;
    const colEnd = matchedCol.pos + 1 + matchedCol.node.content.size;
    if (!isBefore && matchedBlock.end < colEnd) {
      const next = doc.nodeAt(matchedBlock.end);
      if (next) {
        return {
          direction: "before",
          insertPos: matchedBlock.end,
          decoFrom: matchedBlock.end,
          decoTo: matchedBlock.end + next.nodeSize,
        };
      }
    }
    return {
      direction: isBefore ? "before" : "after",
      insertPos: isBefore ? matchedBlock.start : matchedBlock.end,
      decoFrom: matchedBlock.start,
      decoTo: matchedBlock.end,
    };
  }

  return null;
}

function topLevelTargetForNode(
  view: EditorView,
  doc: Node,
  start: number,
  targetNode: Node,
  point: { clientX: number; clientY: number },
  canLateralDrop: boolean
): DropTarget {
  const end = start + targetNode.nodeSize;
  const dom = getDomElement(view, start);
  if (!dom) {
    return {
      direction: "after",
      insertPos: end,
      decoFrom: start,
      decoTo: end,
    };
  }

  const rect = dom.getBoundingClientRect();

  if (canLateralDrop && targetNode.type.name !== "ateColumns") {
    const edgeStrip = Math.min(48, rect.width * 0.24);
    if (point.clientX <= rect.left + edgeStrip) {
      return {
        direction: "left",
        insertPos: start,
        decoFrom: start,
        decoTo: end,
        targetBlockPos: start,
      };
    }
    if (point.clientX >= rect.right - edgeStrip) {
      return {
        direction: "right",
        insertPos: end,
        decoFrom: start,
        decoTo: end,
        targetBlockPos: start,
      };
    }
  }

  const isBefore = point.clientY < rect.top + (rect.bottom - rect.top) / 2;
  if (!isBefore && end < doc.content.size) {
    const next = doc.nodeAt(end);
    if (next) {
      return {
        direction: "before",
        insertPos: end,
        decoFrom: end,
        decoTo: end + next.nodeSize,
      };
    }
  }
  return {
    direction: isBefore ? "before" : "after",
    insertPos: isBefore ? start : end,
    decoFrom: start,
    decoTo: end,
  };
}

function resolveDropTarget(
  view: EditorView,
  point: { clientX: number; clientY: number },
  drag: ActiveBlockDrag | null,
  allowColumns: boolean
): DropTarget | null {
  const doc = view.state.doc;
  const singleDraggedNode =
    drag && drag.slice.content.childCount === 1 ? drag.slice.content.firstChild : null;
  const draggingColumnsContainer = singleDraggedNode?.type.name === "ateColumns";
  const canLateralDrop =
    allowColumns &&
    !!drag &&
    drag.slice.content.childCount >= 1 &&
    !draggingColumnsContainer &&
    !!doc.type.schema.nodes["ateColumns"] &&
    !!doc.type.schema.nodes["ateColumn"];

  // 1. Check multi-column rows directly by geometry (handles gaps, 12px top/bottom escape strips & Angular NodeViews)
  const rowTarget = resolveColumnsRowDropTarget(
    view,
    point,
    drag,
    canLateralDrop,
    draggingColumnsContainer
  );
  if (rowTarget) {
    return drag && isNoOpDrop(rowTarget, drag, doc, false) ? null : rowTarget;
  }

  // 2. Top-level document blocks via posAtCoords, with DOM fallback for NodeViews/padding
  let topTarget: DropTarget | null = null;
  const hit = view.posAtCoords({ left: point.clientX, top: point.clientY });
  if (hit) {
    const $pos = doc.resolve(hit.pos);
    if ($pos.depth === 0) {
      if (hit.pos < doc.content.size) {
        const next = doc.nodeAt(hit.pos);
        if (next) {
          topTarget = topLevelTargetForNode(view, doc, hit.pos, next, point, canLateralDrop);
        }
      }
      if (!topTarget) {
        const last = doc.lastChild;
        if (last) {
          topTarget = {
            direction: "after",
            insertPos: doc.content.size,
            decoFrom: doc.content.size - last.nodeSize,
            decoTo: doc.content.size,
          };
        }
      }
    } else {
      topTarget = topLevelTargetForNode(view, doc, $pos.before(1), $pos.node(1), point, canLateralDrop);
    }
  } else {
    // Fallback vertical scan over top-level children when cursor is in padding or over an opaque NodeView
    const candidates: { start: number; node: Node; rect: DOMRect }[] = [];
    doc.forEach((node, offset) => {
      const dom = getDomElement(view, offset);
      if (dom) {
        candidates.push({ start: offset, node, rect: dom.getBoundingClientRect() });
      }
    });
    const matched = candidates.find(
      c => point.clientY >= c.rect.top - 4 && point.clientY <= c.rect.bottom + 4
    );
    if (matched) {
      topTarget = topLevelTargetForNode(view, doc, matched.start, matched.node, point, canLateralDrop);
    }
  }

  if (topTarget && drag && isNoOpDrop(topTarget, drag, doc, false)) {
    return null;
  }
  return topTarget;
}

function dropIndicatorDecoration(doc: Node, target: DropTarget | null): Decoration | null {
  if (!target || target.decoFrom < 0 || target.decoTo > doc.content.size || target.decoFrom >= target.decoTo) {
    return null;
  }
  let className = DROP_BEFORE_CLASS;
  if (target.direction === "after") {
    className = DROP_AFTER_CLASS;
  } else if (target.direction === "left") {
    className = DROP_LEFT_CLASS;
  } else if (target.direction === "right") {
    className = DROP_RIGHT_CLASS;
  }
  return Decoration.node(target.decoFrom, target.decoTo, { class: className });
}

function deleteDragSource(tr: Transaction, doc: Node, drag: ActiveBlockDrag): void {
  const $from = doc.resolve(drag.from);
  for (let d = $from.depth; d >= 2; d--) {
    if ($from.node(d).type.name === "ateColumn") {
      if (drag.from === $from.start(d) && drag.to === $from.end(d)) {
        tr.delete($from.before(d), $from.after(d));
        return;
      }
      break;
    }
  }
  tr.delete(drag.from, drag.to);
}

export interface AteBlockControlsOptions {
  onHover?: (data: { node: Node; element: HTMLElement; pos: number } | null) => void;
  enableColumns?: () => boolean;
}

function getDomElement(view: EditorView, pos: number): HTMLElement | null {
  const dom = view.nodeDOM(pos);
  if (!dom) {
    return null;
  }
  if (dom instanceof HTMLElement) {
    return dom;
  }
  return dom.parentElement;
}

function findBlockElementAtY(view: EditorView, y: number): HTMLElement | null {
  const editorDom = view.dom as HTMLElement;
  const children = Array.from(editorDom.children) as HTMLElement[];

  return (
    children.find(child => {
      if (getComputedStyle(child).position === "absolute") {
        return false;
      }
      const rect = child.getBoundingClientRect();
      return y >= rect.top - 5 && y <= rect.bottom + 5;
    }) || null
  );
}

function findColumnAtX(columnsEl: HTMLElement, x: number): HTMLElement | null {
  const cols = Array.from(columnsEl.children).filter(
    (el): el is HTMLElement => el instanceof HTMLElement && el.hasAttribute("data-ate-column")
  );
  if (cols.length === 0) {
    return null;
  }
  let best: HTMLElement | null = null;
  let bestDist = Infinity;
  for (const col of cols) {
    const r = col.getBoundingClientRect();
    if (x >= r.left && x <= r.right) {
      return col;
    }
    const dist = x < r.left ? r.left - x : x - r.right;
    if (dist < bestDist) {
      bestDist = dist;
      best = col;
    }
  }
  return best;
}

function findChildInColumnAtY(colEl: HTMLElement, y: number): HTMLElement | null {
  const children = Array.from(colEl.children) as HTMLElement[];
  return (
    children.find(child => {
      if (getComputedStyle(child).position === "absolute") {
        return false;
      }
      const rect = child.getBoundingClientRect();
      return y >= rect.top - 4 && y <= rect.bottom + 4;
    }) ||
    children[0] ||
    null
  );
}

function resolveBlockInsideColumn(
  view: EditorView,
  blockEl: HTMLElement
): { node: Node; element: HTMLElement; pos: number } | null {
  try {
    const pos = view.posAtDOM(blockEl, 0);
    const $pos = view.state.doc.resolve(pos);
    for (let d = $pos.depth; d >= 2; d--) {
      if ($pos.node(d - 1).type.name === "ateColumn") {
        const node = $pos.node(d);
        const nodePos = $pos.before(d);
        return {
          node,
          element: getDomElement(view, nodePos) || blockEl,
          pos: nodePos,
        };
      }
    }
    if ($pos.parent.type.name === "ateColumn") {
      const nodeAfter = $pos.nodeAfter;
      if (nodeAfter) {
        return { node: nodeAfter, element: getDomElement(view, pos) || blockEl, pos };
      }
    }
  } catch {
    // ignore DOM resolution timing misses
  }
  return null;
}

function resolveBlockData(
  view: EditorView,
  x: number,
  y: number,
  targetElement: HTMLElement | null
): { node: Node; element: HTMLElement; pos: number } | null {
  if (targetElement && view.dom.contains(targetElement)) {
    const colEl = targetElement.closest("[data-ate-column]") as HTMLElement | null;
    if (colEl) {
      const directChild = targetElement.closest("[data-ate-column] > *") as HTMLElement | null;
      const blockEl = directChild || findChildInColumnAtY(colEl, y);
      if (blockEl) {
        const resolved = resolveBlockInsideColumn(view, blockEl);
        if (resolved) {
          return resolved;
        }
      }
    }
  }

  let blockEl: HTMLElement | null = null;

  if (targetElement && !targetElement.classList.contains("ProseMirror")) {
    blockEl = targetElement.closest(".ProseMirror > *") as HTMLElement;
  }

  if (!blockEl) {
    blockEl = findBlockElementAtY(view, y);
  }

  if (!blockEl) {
    return null;
  }

  if (blockEl.hasAttribute("data-ate-columns")) {
    const colEl = findColumnAtX(blockEl, x);
    const colChild = colEl ? findChildInColumnAtY(colEl, y) : null;
    if (colChild) {
      const resolved = resolveBlockInsideColumn(view, colChild);
      if (resolved) {
        return resolved;
      }
    }
  }

  try {
    const pos = view.posAtDOM(blockEl, 0);
    const $pos = view.state.doc.resolve(pos);

    if ($pos.depth >= 1) {
      const rootNode = $pos.node(1);
      const rootPos = $pos.before(1);
      const rootElement = getDomElement(view, rootPos);
      if (rootNode && (rootElement || blockEl)) {
        return { node: rootNode, element: rootElement || blockEl, pos: rootPos };
      }
    }

    if ($pos.depth === 0) {
      const nodeAfter = $pos.nodeAfter;
      if (nodeAfter && (nodeAfter.isBlock || nodeAfter.isAtom)) {
        return { node: nodeAfter, element: blockEl, pos };
      }
    }
  } catch {
    // ignore DOM resolution timing misses
  }

  return null;
}

function createBlockDragPlugin(enableColumnsFn: () => boolean): Plugin<DropIndicatorState> {
  let active: ActiveBlockDrag | null = null;
  let marked: HTMLElement | null = null;
  let stopListening: (() => void) | null = null;

  const targetsEqual = (a: DropTarget | null, b: DropTarget | null): boolean => {
    if (a === b) {
      return true;
    }
    if (!a || !b) {
      return false;
    }
    return (
      a.direction === b.direction &&
      a.insertPos === b.insertPos &&
      a.decoFrom === b.decoFrom &&
      a.decoTo === b.decoTo &&
      a.targetBlockPos === b.targetBlockPos &&
      a.targetColPos === b.targetColPos
    );
  };

  const setIndicator = (view: EditorView, target: DropTarget | null): void => {
    const current = blockDragKey.getState(view.state)?.target ?? null;
    if (!targetsEqual(current, target)) {
      view.dispatch(view.state.tr.setMeta(blockDragKey, target));
    }
  };

  const reset = (view: EditorView): void => {
    if (active && view.dragging?.slice === active.slice) {
      view.dragging = null;
    }
    active = null;
    stopListening?.();
    stopListening = null;
    marked?.classList.remove(DRAGGING_CLASS);
    marked = null;
    if (!view.isDestroyed) {
      setIndicator(view, null);
    }
  };

  const listenForDragEnd = (view: EditorView): void => {
    stopListening?.();
    const onEnd = (): void => reset(view);
    const events = ["dragend", "drop"];
    events.forEach(name => window.addEventListener(name, onEnd));
    stopListening = () => events.forEach(name => window.removeEventListener(name, onEnd));
  };

  const resetOnForeignDrag = (view: EditorView, event: DragEvent): void => {
    if (active && !Array.from(event.dataTransfer?.types ?? []).includes(ATE_BLOCK_DRAG_MIME)) {
      reset(view);
    }
  };

  return new Plugin<DropIndicatorState>({
    key: blockDragKey,
    state: {
      init: () => ({ target: null }),
      apply: (tr, value) => {
        const meta = tr.getMeta(blockDragKey) as DropTarget | null | undefined;
        if (meta !== undefined) {
          return { target: meta };
        }
        return tr.docChanged ? { target: null } : value;
      },
    },
    view: view => {
      blockDragResetters.set(view, () => reset(view));
      return {
        destroy: () => {
          reset(view);
          blockDragResetters.delete(view);
        },
      };
    },
    props: {
      decorations: state => {
        const target = blockDragKey.getState(state)?.target ?? null;
        if (!target) {
          return null;
        }
        const decoration = dropIndicatorDecoration(state.doc, target);
        return decoration ? DecorationSet.create(state.doc, [decoration]) : null;
      },
      handleDOMEvents: {
        dragstart: (view, event) => {
          const transfer = event.dataTransfer;
          if (
            !view.editable ||
            !transfer ||
            !Array.from(transfer.types).includes(ATE_BLOCK_DRAG_MIME)
          ) {
            return false;
          }
          reset(view);
          const { selection, doc } = view.state;
          const range = coveredTopLevelRange(doc, selection) ?? {
            from: selection.from,
            to: selection.to,
          };
          if (range.from === range.to) {
            return false;
          }
          const slice = doc.slice(range.from, range.to);
          active = { ...range, doc, slice };
          view.dragging = { slice, move: true };
          marked =
            view.dom.offsetParent instanceof HTMLElement
              ? view.dom.offsetParent
              : view.dom.parentElement;
          marked?.classList.add(DRAGGING_CLASS);
          listenForDragEnd(view);
          const { dom, text } = view.serializeForClipboard(slice);
          transfer.clearData();
          transfer.setData("text/html", dom.innerHTML);
          transfer.setData("text/plain", text);
          transfer.setData(ATE_BLOCK_DRAG_MIME, "1");
          return true;
        },
        dragleave: (view, event) => {
          const related = event.relatedTarget;
          if (active && !(related instanceof globalThis.Node && view.dom.contains(related))) {
            setIndicator(view, null);
          }
          return false;
        },
        dragenter: (view, event) => {
          resetOnForeignDrag(view, event);
          if (active && !event.dataTransfer?.files?.length) {
            event.preventDefault();
            if (event.dataTransfer) {
              event.dataTransfer.dropEffect = "move";
            }
          }
          return false;
        },
        dragover: (view, event) => {
          resetOnForeignDrag(view, event);
          if (active && !event.dataTransfer?.files?.length) {
            event.preventDefault();
            if (event.dataTransfer) {
              event.dataTransfer.dropEffect = "move";
            }
            setIndicator(view, resolveDropTarget(view, event, active, enableColumnsFn()));
          }
          return false;
        },
      },
      handleDrop: (view, event) => {
        const drag = active;
        if (!drag || event.dataTransfer?.files?.length) {
          return false;
        }
        if (drag.doc !== view.state.doc) {
          event.preventDefault();
          reset(view);
          return true;
        }
        const target = resolveDropTarget(view, event, drag, enableColumnsFn());
        event.preventDefault();
        if (!target || isNoOpDrop(target, drag, drag.doc)) {
          reset(view);
          return true;
        }

        const tr = view.state.tr;
        const schema = view.state.schema;
        const ateColumnsType = schema.nodes["ateColumns"];
        const ateColumnType = schema.nodes["ateColumn"];

        // Case A: Lateral drop onto top-level block -> wrap into 2-col ateColumns
        if (
          (target.direction === "left" || target.direction === "right") &&
          target.targetBlockPos !== undefined &&
          ateColumnsType &&
          ateColumnType
        ) {
          deleteDragSource(tr, drag.doc, drag);
          const mappedBlockPos = tr.mapping.map(target.targetBlockPos);
          const targetNode = tr.doc.nodeAt(mappedBlockPos);
          if (targetNode) {
            const dragCol = ateColumnType.create(null, drag.slice.content);
            const targetCol = ateColumnType.create(null, Fragment.from(targetNode));
            const cols = target.direction === "left" ? [dragCol, targetCol] : [targetCol, dragCol];
            const columnsNode = ateColumnsType.create(null, cols);
            tr.replaceWith(mappedBlockPos, mappedBlockPos + targetNode.nodeSize, columnsNode);
            tr.setSelection(
              TextSelection.near(tr.doc.resolve(Math.min(mappedBlockPos + 2, tr.doc.content.size)))
            );
          }
        }
        // Case B: Lateral drop onto an existing ateColumn -> insert sibling column into row
        else if (
          (target.direction === "left" || target.direction === "right") &&
          target.targetColPos !== undefined &&
          ateColumnType
        ) {
          deleteDragSource(tr, drag.doc, drag);
          const mappedColPos = tr.mapping.map(target.targetColPos);
          const targetColNode = tr.doc.nodeAt(mappedColPos);
          const colParentCtx = findColumnContext(tr.doc, mappedColPos + 1);
          if (targetColNode && colParentCtx && colParentCtx.columnsNode.childCount < MAX_COLUMNS) {
            const newCol = ateColumnType.create(null, drag.slice.content);
            const insertAt =
              target.direction === "left" ? mappedColPos : mappedColPos + targetColNode.nodeSize;
            tr.insert(insertAt, newCol);
            const updatedParent = tr.doc.nodeAt(colParentCtx.columnsPos);
            if (updatedParent) {
              let offset = colParentCtx.columnsPos + 1;
              for (let i = 0; i < updatedParent.childCount; i++) {
                const c = updatedParent.child(i);
                if (c.attrs["width"] !== null) {
                  tr.setNodeMarkup(offset, undefined, { ...c.attrs, width: null });
                }
                offset += c.nodeSize;
              }
            }
            const mappedFocus = tr.mapping.map(insertAt);
            tr.setSelection(
              TextSelection.near(tr.doc.resolve(Math.min(mappedFocus + 2, tr.doc.content.size)))
            );
          }
        }
        // Case C: Vertical before/after drop (top-level or inside an ateColumn)
        else {
          deleteDragSource(tr, drag.doc, drag);
          const at = tr.mapping.map(target.insertPos);
          tr.insert(at, drag.slice.content);
          const { content } = drag.slice;
          const only = content.childCount === 1 ? content.firstChild : null;
          tr.setSelection(
            only && NodeSelection.isSelectable(only)
              ? NodeSelection.create(tr.doc, at)
              : TextSelection.between(tr.doc.resolve(at), tr.doc.resolve(at + content.size))
          );
        }

        tr.setMeta(blockDragKey, null).setMeta("uiEvent", "drop");
        view.dispatch(tr.scrollIntoView());
        reset(view);
        return true;
      },
    },
  });
}

export const AteBlockControlsExtension = Extension.create<AteBlockControlsOptions>({
  name: "ateBlockControls",

  addOptions() {
    return {
      onHover: undefined,
      enableColumns: () => false,
    };
  },

  addProseMirrorPlugins() {
    let lastHoveredElement: HTMLElement | null = null;
    let lastHoveredPos: number | null = null;
    let rafId: number | null = null;
    let lastMouseX = 0;
    let lastMouseY = 0;

    // `force` re-resolves the hovered block even if the pointer is still over the last one (after a document change)
    const update = (view: EditorView, force = false) => {
      if (!this.editor.isEditable) {
        return;
      }

      const editorRect = view.dom.getBoundingClientRect();
      const gutterWidth = 80;

      // Boundary check (left gutter + editor)
      if (
        lastMouseY < editorRect.top ||
        lastMouseY > editorRect.bottom ||
        lastMouseX > editorRect.right ||
        lastMouseX < editorRect.left - gutterWidth
      ) {
        if (lastHoveredElement) {
          reset();
        }
        return;
      }

      const target = document.elementFromPoint(lastMouseX, lastMouseY) as HTMLElement | null;

      // Stay sticky while cursor is directly over the controls popup itself
      if (!force && target?.closest(".ate-block-controls") && lastHoveredElement?.isConnected) {
        return;
      }

      // STICKY CORRIDOR LOCK + 2D ANTI-FLICKER
      // Keep hovered block locked while moving horizontally toward its own handle (even across column gaps)
      if (!force && lastHoveredElement && lastHoveredElement.isConnected) {
        const blockRect = lastHoveredElement.getBoundingClientRect();
        const controlsEl = (view.dom.parentElement?.querySelector(".ate-block-controls") ??
          document.querySelector(".ate-block-controls")) as HTMLElement | null;
        const controlsRect = controlsEl?.getBoundingClientRect();
        if (controlsRect && controlsRect.width > 0) {
          const inCorridorX =
            lastMouseX >= controlsRect.left - 6 && lastMouseX <= blockRect.left + 12;
          const inCorridorY =
            lastMouseY >= Math.min(blockRect.top, controlsRect.top) - 6 &&
            lastMouseY <= Math.max(blockRect.bottom, controlsRect.bottom) + 6;
          if (inCorridorX && inCorridorY) {
            return;
          }
        }

        const inRowY = lastMouseY >= blockRect.top && lastMouseY <= blockRect.bottom;
        const inColX = lastMouseX >= blockRect.left - gutterWidth && lastMouseX <= blockRect.right;
        if (inRowY && inColX) {
          const prevCol = lastHoveredElement.closest("[data-ate-column]");
          const targetCol = target?.closest("[data-ate-column]") ?? null;
          if (!targetCol || targetCol === prevCol) {
            return;
          }
        }
      }

      const data = resolveBlockData(view, lastMouseX, lastMouseY, target);

      if (data && (data.element !== lastHoveredElement || data.pos !== lastHoveredPos)) {
        lastHoveredElement = data.element;
        lastHoveredPos = data.pos;
        this.options.onHover?.(data);
      } else if (!data) {
        if (!lastHoveredElement || !lastHoveredElement.isConnected) {
          reset();
        }
      }
    };

    const reset = () => {
      this.options.onHover?.(null);
      lastHoveredElement = null;
      lastHoveredPos = null;
    };

    return [
      new Plugin({
        key: new PluginKey("ateBlockControls"),
        view: () => ({
          update: (view, prevState) => {
            if (lastHoveredElement && !view.state.doc.eq(prevState.doc)) {
              update(view, true);
            }
          },
        }),
        props: {
          handleDOMEvents: {
            mousemove: (view: EditorView, event: MouseEvent) => {
              lastMouseX = event.clientX;
              lastMouseY = event.clientY;

              if (rafId === null) {
                rafId = requestAnimationFrame(() => {
                  update(view);
                  rafId = null;
                });
              }
              return false;
            },
            mouseleave: (view: EditorView, event: MouseEvent) => {
              const related = event.relatedTarget as HTMLElement | null;
              const controlsWrapper = (related?.closest?.("[data-tippy-root]") ??
                related?.closest?.(".ate-block-controls")) as HTMLElement | null;
              if (controlsWrapper && lastHoveredElement?.isConnected) {
                controlsWrapper.addEventListener(
                  "mouseleave",
                  (leaveEv: MouseEvent) => {
                    const nextTarget = leaveEv.relatedTarget as globalThis.Node | null;
                    if (
                      !nextTarget ||
                      (!view.dom.contains(nextTarget) &&
                        !(
                          nextTarget instanceof HTMLElement &&
                          nextTarget.closest(".ate-block-controls, [data-tippy-root]")
                        ))
                    ) {
                      reset();
                    }
                  },
                  { once: true }
                );
                return false;
              }
              if (rafId) {
                cancelAnimationFrame(rafId);
                rafId = null;
              }
              reset();
              return false;
            },
          },
        },
      }),
      createBlockDragPlugin(() => this.options.enableColumns?.() ?? false),
    ];
  },
});
