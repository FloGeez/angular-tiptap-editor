import { JSONContent, mergeAttributes, Node } from "@tiptap/core";
import { Fragment, Node as PMNode, Schema } from "@tiptap/pm/model";
import { Plugin, PluginKey, TextSelection, Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet, EditorView } from "@tiptap/pm/view";
import { ateNodeToHtml } from "./ate-markdown-html.extension";

export interface AteColumnsOptions {
  /** Schema getter used when serializing columns to lossless HTML inside Markdown */
  schema?: () => Schema | null | undefined;
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    ateColumns: {
      /** Insert a multi-column container with 2, 3, or 4 equal columns */
      insertColumns: (count?: 2 | 3 | 4 | number) => ReturnType;
      /** Insert a new layout column before the current column (max 4 columns) */
      addLayoutColumnBefore: () => ReturnType;
      /** Insert a new layout column after the current column (max 4 columns) */
      addLayoutColumnAfter: () => ReturnType;
      /** Delete the active layout column (unwraps the row if fewer than 2 remain) */
      deleteLayoutColumn: () => ReturnType;
      /** Reset every column in the active row to equal automatic widths */
      equalizeColumns: () => ReturnType;
      /** Unwrap the active multi-column row back into normal blocks */
      unsetColumns: () => ReturnType;
    };
  }
}

interface ResizePreviewState {
  columnsPos: number;
  widths: number[];
}

const ateColumnsNormalizeKey = new PluginKey("ateColumnsNormalize");
const ateColumnsResizeKey = new PluginKey<ResizePreviewState | null>("ateColumnsResize");

const MIN_COLUMN_WIDTH = 15;
const MAX_COLUMN_WIDTH = 85;
const MAX_COLUMNS = 4;

/** Check whether the given resolved position is inside an `ateColumn` node */
export function isInsideAteColumn(doc: PMNode, pos: number): boolean {
  const $pos = doc.resolve(Math.min(Math.max(0, pos), doc.content.size));
  for (let d = $pos.depth; d > 0; d--) {
    if ($pos.node(d).type.name === "ateColumn") {
      return true;
    }
  }
  return false;
}

interface ActiveColumnsContext {
  columnsPos: number;
  columnsNode: PMNode;
  columnDepth: number;
  columnPos: number;
  columnNode: PMNode;
  columnIndex: number;
}

function findActiveColumns(doc: PMNode, pos: number): ActiveColumnsContext | null {
  const $pos = doc.resolve(Math.min(Math.max(0, pos), doc.content.size));
  for (let d = $pos.depth; d >= 2; d--) {
    const colNode = $pos.node(d);
    const parentNode = $pos.node(d - 1);
    if (colNode.type.name === "ateColumn" && parentNode.type.name === "ateColumns") {
      return {
        columnsPos: $pos.before(d - 1),
        columnsNode: parentNode,
        columnDepth: d,
        columnPos: $pos.before(d),
        columnNode: colNode,
        columnIndex: $pos.index(d - 1),
      };
    }
  }
  return null;
}

function roundWidth(value: number): number {
  return Math.round(value * 10) / 10;
}

function flattenColumnsContent(columnsNode: PMNode): PMNode[] {
  const blocks: PMNode[] = [];
  columnsNode.forEach(col => {
    col.forEach(block => {
      blocks.push(block);
    });
  });
  return blocks;
}

function normalizeColumnsInTransaction(tr: Transaction, schema: Schema): boolean {
  const ateColumnsType = schema.nodes["ateColumns"];
  const ateColumnType = schema.nodes["ateColumn"];
  if (!ateColumnsType || !ateColumnType) {
    return false;
  }

  let modified = false;
  for (let pass = 0; pass < 10; pass++) {
    let targetPos: number | null = null;
    let targetNode: PMNode | null = null;
    let action: "unwrap-nested" | "delete-empty" | "unwrap-single" | "merge-overflow" | null = null;

    tr.doc.descendants((node, pos, parent) => {
      if (targetPos !== null) {
        return false;
      }
      if (node.type === ateColumnsType) {
        if (parent?.type === ateColumnType) {
          targetPos = pos;
          targetNode = node;
          action = "unwrap-nested";
          return false;
        }
        if (node.childCount === 0) {
          targetPos = pos;
          targetNode = node;
          action = "delete-empty";
          return false;
        }
        if (node.childCount === 1) {
          targetPos = pos;
          targetNode = node;
          action = "unwrap-single";
          return false;
        }
        if (node.childCount > MAX_COLUMNS) {
          targetPos = pos;
          targetNode = node;
          action = "merge-overflow";
          return false;
        }
      }
      return true;
    });

    if (targetPos === null || !targetNode || !action) {
      break;
    }

    const pos: number = targetPos;
    const node: PMNode = targetNode;
    modified = true;

    if (action === "delete-empty") {
      tr.delete(pos, pos + node.nodeSize);
    } else if (action === "unwrap-nested" || action === "unwrap-single") {
      const blocks = flattenColumnsContent(node);
      if (blocks.length === 0) {
        const p = schema.nodes["paragraph"]?.create();
        if (p) {
          tr.replaceWith(pos, pos + node.nodeSize, Fragment.from(p));
        } else {
          tr.delete(pos, pos + node.nodeSize);
        }
      } else {
        tr.replaceWith(pos, pos + node.nodeSize, Fragment.fromArray(blocks));
      }
    } else if (action === "merge-overflow") {
      const keptCols: PMNode[] = [];
      const mergedBlocks: PMNode[] = [];
      for (let i = 0; i < node.childCount; i++) {
        const col = node.child(i);
        if (i < MAX_COLUMNS - 1) {
          keptCols.push(ateColumnType.create({ width: null }, col.content));
        } else {
          col.forEach(block => mergedBlocks.push(block));
        }
      }
      keptCols.push(ateColumnType.create({ width: null }, Fragment.fromArray(mergedBlocks)));
      tr.replaceWith(pos, pos + node.nodeSize, ateColumnsType.create(node.attrs, keptCols));
    }
  }

  return modified;
}

function serializeMarkdownFallback(
  node: JSONContent,
  helpers: { renderChildren: (n: JSONContent[]) => string }
): string {
  const tag = node.type === "ateColumns" ? 'data-ate-columns=""' : 'data-ate-column=""';
  const inner = node.content ? helpers.renderChildren(node.content) : "";
  return `<div ${tag}>\n${inner}\n</div>\n`;
}

function resolveColumnsPos(editorView: EditorView, columnsEl: HTMLElement): number {
  const cols = Array.from(columnsEl.children).filter(
    (el): el is HTMLElement => el instanceof HTMLElement && el.hasAttribute("data-ate-column")
  );
  const probeEl = cols[0] ?? columnsEl;
  const pos = editorView.posAtDOM(probeEl, 0);
  if (pos < 0) {
    return -1;
  }
  const $pos = editorView.state.doc.resolve(pos);
  if ($pos.nodeAfter?.type.name === "ateColumns") {
    return pos;
  }
  for (let d = $pos.depth; d >= 0; d--) {
    if ($pos.node(d).type.name === "ateColumns") {
      return $pos.before(d);
    }
  }
  return -1;
}

/**
 * Interactive column resize handle overlay manager.
 * Appends lightweight divider handles inside the editor's relative wrapper (`.ate-content`)
 * and renders live drag previews via ProseMirror Decorations so DOMObserver never interrupts drags.
 */
function createColumnsResizePlugin(): Plugin<ResizePreviewState | null> {
  let isDragging = false;
  let activeDragColumnsPos: number | null = null;
  let activeColumnsEl: HTMLElement | null = null;
  let handles: HTMLDivElement[] = [];
  let activeDragCleanup: (() => void) | null = null;

  return new Plugin<ResizePreviewState | null>({
    key: ateColumnsResizeKey,
    state: {
      init: () => null,
      apply(tr, value) {
        const meta = tr.getMeta(ateColumnsResizeKey) as ResizePreviewState | null | undefined;
        if (meta !== undefined) {
          return meta;
        }
        return tr.docChanged ? null : value;
      },
    },
    props: {
      decorations(state) {
        const preview = ateColumnsResizeKey.getState(state);
        if (!preview) {
          return null;
        }
        const columnsNode = state.doc.nodeAt(preview.columnsPos);
        if (
          !columnsNode ||
          columnsNode.type.name !== "ateColumns" ||
          columnsNode.childCount !== preview.widths.length
        ) {
          return null;
        }
        const decos: Decoration[] = [
          Decoration.node(preview.columnsPos, preview.columnsPos + columnsNode.nodeSize, {
            class: "is-resizing-columns",
          }),
        ];
        let offset = preview.columnsPos + 1;
        for (let i = 0; i < columnsNode.childCount; i++) {
          const col = columnsNode.child(i);
          decos.push(
            Decoration.node(offset, offset + col.nodeSize, {
              style: `flex: ${preview.widths[i]} 1 0%;`,
            })
          );
          offset += col.nodeSize;
        }
        return DecorationSet.create(state.doc, decos);
      },
    },
    view(editorView: EditorView) {
      if (typeof document === "undefined") {
        return {};
      }

      const clearHandles = () => {
        for (const h of handles) {
          h.remove();
        }
        handles = [];
        activeColumnsEl = null;
      };

      const positionHandlesFor = (columnsEl: HTMLElement) => {
        const container = editorView.dom.parentElement;
        if (!container || !editorView.editable) {
          clearHandles();
          return;
        }
        if (typeof window !== "undefined" && window.innerWidth <= 768) {
          clearHandles();
          return;
        }

        const cols = Array.from(columnsEl.children).filter(
          (el): el is HTMLElement => el instanceof HTMLElement && el.hasAttribute("data-ate-column")
        );
        if (cols.length < 2) {
          clearHandles();
          return;
        }

        if (activeColumnsEl !== columnsEl || handles.length !== cols.length - 1) {
          clearHandles();
          activeColumnsEl = columnsEl;
          for (let i = 0; i < cols.length - 1; i++) {
            const handle = document.createElement("div");
            handle.className = "ate-column-resize-handle";
            handle.setAttribute("role", "separator");
            handle.setAttribute("aria-orientation", "vertical");
            handle.dataset["colIndex"] = String(i);
            attachHandleEvents(handle, columnsEl, i);
            container.appendChild(handle);
            handles.push(handle);
          }
        }

        const containerRect = container.getBoundingClientRect();
        const rowRect = columnsEl.getBoundingClientRect();

        for (let i = 0; i < handles.length; i++) {
          const leftCol = cols[i];
          const rightCol = cols[i + 1];
          const handle = handles[i];
          if (!leftCol || !rightCol || !handle) {
            continue;
          }
          const leftRect = leftCol.getBoundingClientRect();
          const rightRect = rightCol.getBoundingClientRect();
          const midpointX = (leftRect.right + rightRect.left) / 2;
          handle.style.left = `${midpointX - containerRect.left - 6}px`;
          handle.style.top = `${rowRect.top - containerRect.top}px`;
          handle.style.height = `${rowRect.height}px`;
        }
      };

      const commitWidthsAtPos = (columnsPos: number, widths: (number | null)[]) => {
        const columnsNode =
          columnsPos >= 0 && columnsPos < editorView.state.doc.content.size
            ? editorView.state.doc.nodeAt(columnsPos)
            : null;
        if (!columnsNode || columnsNode.type.name !== "ateColumns" || columnsNode.childCount !== widths.length) {
          return;
        }

        const tr = editorView.state.tr.setMeta(ateColumnsResizeKey, null);
        let offset = columnsPos + 1;
        for (let i = 0; i < columnsNode.childCount; i++) {
          const child = columnsNode.child(i);
          const nextWidth = widths[i];
          tr.setNodeMarkup(offset, undefined, {
            ...child.attrs,
            width: nextWidth === null ? null : roundWidth(nextWidth),
          });
          offset += child.nodeSize;
        }
        editorView.dispatch(tr);
      };

      const attachHandleEvents = (
        handle: HTMLDivElement,
        columnsEl: HTMLElement,
        gapIndex: number
      ) => {
        handle.addEventListener("dblclick", e => {
          e.preventDefault();
          e.stopPropagation();
          const currentEl =
            activeDragColumnsPos !== null
              ? ((editorView.nodeDOM(activeDragColumnsPos) as HTMLElement | null) ?? columnsEl)
              : columnsEl;
          const columnsPos = resolveColumnsPos(editorView, currentEl);
          if (columnsPos < 0) {
            return;
          }
          const node = editorView.state.doc.nodeAt(columnsPos);
          if (!node) {
            return;
          }
          commitWidthsAtPos(
            columnsPos,
            Array.from({ length: node.childCount }, () => null)
          );
          requestAnimationFrame(() => {
            const liveEl = editorView.nodeDOM(columnsPos);
            if (liveEl instanceof HTMLElement) {
              positionHandlesFor(liveEl);
            }
          });
        });

        handle.addEventListener("mousedown", e => {
          if (e.button !== 0) {
            return;
          }
          e.preventDefault();
          e.stopPropagation();

          const columnsPos = resolveColumnsPos(editorView, columnsEl);
          if (columnsPos < 0) {
            return;
          }
          const liveColumnsEl = editorView.nodeDOM(columnsPos);
          const targetColumnsEl = liveColumnsEl instanceof HTMLElement ? liveColumnsEl : columnsEl;
          const cols = Array.from(targetColumnsEl.children).filter(
            (el): el is HTMLElement =>
              el instanceof HTMLElement && el.hasAttribute("data-ate-column")
          );
          if (gapIndex >= cols.length - 1) {
            return;
          }

          isDragging = true;
          activeDragColumnsPos = columnsPos;
          handle.classList.add("is-dragging");

          const startX = e.clientX;
          const rects = cols.map(c => c.getBoundingClientRect());
          const totalWidth = rects.reduce((acc, r) => acc + r.width, 0);
          if (totalWidth <= 0) {
            isDragging = false;
            activeDragColumnsPos = null;
            return;
          }

          const initialPcts = rects.map(r => (r.width / totalWidth) * 100);
          const pairSum = initialPcts[gapIndex] + initialPcts[gapIndex + 1];
          let currentPcts = initialPcts.map(roundWidth);

          const onMouseMoveDrag = (moveEvt: MouseEvent) => {
            const dx = moveEvt.clientX - startX;
            const dPct = (dx / totalWidth) * 100;
            const rawLeft = initialPcts[gapIndex] + dPct;
            const minPct = Math.min(MIN_COLUMN_WIDTH, pairSum / 2);
            const maxPct = Math.max(minPct, pairSum - minPct);
            const leftPct = Math.min(maxPct, Math.max(minPct, rawLeft));
            const rightPct = pairSum - leftPct;

            currentPcts = initialPcts.map((p, idx) => {
              if (idx === gapIndex) {
                return roundWidth(leftPct);
              }
              if (idx === gapIndex + 1) {
                return roundWidth(rightPct);
              }
              return roundWidth(p);
            });

            editorView.dispatch(
              editorView.state.tr.setMeta(ateColumnsResizeKey, {
                columnsPos,
                widths: currentPcts,
              })
            );
          };

          const cleanup = () => {
            isDragging = false;
            handle.classList.remove("is-dragging");
            document.removeEventListener("mousemove", onMouseMoveDrag);
            document.removeEventListener("mouseup", onMouseUpDrag);
            activeDragCleanup = null;
          };

          const onMouseUpDrag = () => {
            const posToCommit = activeDragColumnsPos;
            activeDragColumnsPos = null;
            cleanup();
            if (posToCommit !== null) {
              commitWidthsAtPos(posToCommit, currentPcts);
              requestAnimationFrame(() => {
                const liveEl = editorView.nodeDOM(posToCommit);
                if (liveEl instanceof HTMLElement) {
                  positionHandlesFor(liveEl);
                }
              });
            }
          };

          activeDragCleanup = cleanup;
          document.addEventListener("mousemove", onMouseMoveDrag);
          document.addEventListener("mouseup", onMouseUpDrag);
        });
      };

      const onMouseMove = (event: MouseEvent) => {
        if (isDragging || !editorView.editable) {
          return;
        }
        const target = event.target as HTMLElement | null;
        if (!target) {
          return;
        }
        if (target.closest(".ate-column-resize-handle")) {
          return;
        }
        const columnsEl = target.closest("[data-ate-columns]") as HTMLElement | null;
        if (columnsEl && editorView.dom.contains(columnsEl)) {
          positionHandlesFor(columnsEl);
          return;
        }
        if (activeColumnsEl && document.body.contains(activeColumnsEl)) {
          const rect = activeColumnsEl.getBoundingClientRect();
          if (
            event.clientX >= rect.left &&
            event.clientX <= rect.right &&
            event.clientY >= rect.top - 4 &&
            event.clientY <= rect.bottom + 4
          ) {
            positionHandlesFor(activeColumnsEl);
            return;
          }
        }
        clearHandles();
      };

      const onMouseLeave = (event: MouseEvent) => {
        if (isDragging) {
          return;
        }
        const related = event.relatedTarget as HTMLElement | null;
        if (related && related.closest(".ate-column-resize-handle")) {
          return;
        }
        clearHandles();
      };

      const wrapper = editorView.dom.parentElement;
      wrapper?.addEventListener("mousemove", onMouseMove);
      wrapper?.addEventListener("mouseleave", onMouseLeave);

      return {
        update() {
          if (!editorView.editable) {
            clearHandles();
            return;
          }
          if (isDragging && activeDragColumnsPos !== null) {
            const liveEl = editorView.nodeDOM(activeDragColumnsPos);
            if (liveEl instanceof HTMLElement) {
              positionHandlesFor(liveEl);
              return;
            }
          }
          if (activeColumnsEl) {
            if (!document.body.contains(activeColumnsEl)) {
              clearHandles();
            } else {
              positionHandlesFor(activeColumnsEl);
            }
          }
        },
        destroy() {
          activeDragCleanup?.();
          activeDragColumnsPos = null;
          wrapper?.removeEventListener("mousemove", onMouseMove);
          wrapper?.removeEventListener("mouseleave", onMouseLeave);
          clearHandles();
        },
      };
    },
  });
}

/**
 * Container node representing a responsive row of 2 to 4 side-by-side columns (`<div data-ate-columns>`).
 */
export const AteColumns = Node.create<AteColumnsOptions>({
  name: "ateColumns",
  group: "block",
  content: "ateColumn+",
  defining: true,
  priority: 1000,

  addOptions() {
    return {
      schema: () => null,
    };
  },

  parseHTML() {
    return [{ tag: "div[data-ate-columns]", priority: 60 }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-ate-columns": "" }), 0];
  },

  renderMarkdown(node, helpers) {
    const schema = this.options.schema?.();
    if (schema) {
      return `${ateNodeToHtml(schema, node)}\n`;
    }
    return serializeMarkdownFallback(node, helpers);
  },

  addCommands() {
    return {
      insertColumns:
        (count = 2) =>
        ({ state, tr, dispatch }) => {
          const { selection, schema } = state;
          if (isInsideAteColumn(state.doc, selection.from)) {
            return false;
          }
          const ateColumnsType = schema.nodes["ateColumns"];
          const ateColumnType = schema.nodes["ateColumn"];
          const paragraphType = schema.nodes["paragraph"];
          if (!ateColumnsType || !ateColumnType || !paragraphType) {
            return false;
          }

          const clamped = Math.min(MAX_COLUMNS, Math.max(2, Math.round(count)));
          const columns: PMNode[] = [];
          for (let i = 0; i < clamped; i++) {
            columns.push(ateColumnType.create(null, paragraphType.create()));
          }
          const columnsNode = ateColumnsType.create(null, columns);

          const { $from } = selection;
          let insertPos: number;
          if (
            $from.depth === 1 &&
            $from.parent.type.name === "paragraph" &&
            $from.parent.content.size === 0
          ) {
            const from = $from.before(1);
            const to = $from.after(1);
            tr.replaceWith(from, to, columnsNode);
            insertPos = from;
          } else {
            const afterTop = $from.depth >= 1 ? $from.after(1) : selection.to;
            tr.insert(afterTop, columnsNode);
            insertPos = afterTop;
          }

          const targetCursor = Math.min(insertPos + 3, tr.doc.content.size);
          tr.setSelection(TextSelection.near(tr.doc.resolve(targetCursor)));
          if (dispatch) {
            dispatch(tr.scrollIntoView());
          }
          return true;
        },

      addLayoutColumnBefore:
        () =>
        ({ state, tr, dispatch }) => {
          const ctx = findActiveColumns(state.doc, state.selection.from);
          if (!ctx || ctx.columnsNode.childCount >= MAX_COLUMNS) {
            return false;
          }
          const ateColumnType = state.schema.nodes["ateColumn"];
          const paragraphType = state.schema.nodes["paragraph"];
          if (!ateColumnType || !paragraphType) {
            return false;
          }

          const cols: PMNode[] = [];
          let newColOffset = 1;
          for (let i = 0; i < ctx.columnsNode.childCount; i++) {
            const existing = ctx.columnsNode.child(i);
            if (i === ctx.columnIndex) {
              const created = ateColumnType.create({ width: null }, paragraphType.create());
              cols.push(created);
              newColOffset = cols.slice(0, -1).reduce((s, c) => s + c.nodeSize, 1);
            }
            cols.push(ateColumnType.create({ width: null }, existing.content));
          }
          const updated = ctx.columnsNode.type.create(ctx.columnsNode.attrs, cols);
          tr.replaceWith(ctx.columnsPos, ctx.columnsPos + ctx.columnsNode.nodeSize, updated);
          tr.setSelection(
            TextSelection.near(
              tr.doc.resolve(Math.min(ctx.columnsPos + newColOffset + 2, tr.doc.content.size))
            )
          );
          if (dispatch) {
            dispatch(tr.scrollIntoView());
          }
          return true;
        },

      addLayoutColumnAfter:
        () =>
        ({ state, tr, dispatch }) => {
          const ctx = findActiveColumns(state.doc, state.selection.from);
          if (!ctx || ctx.columnsNode.childCount >= MAX_COLUMNS) {
            return false;
          }
          const ateColumnType = state.schema.nodes["ateColumn"];
          const paragraphType = state.schema.nodes["paragraph"];
          if (!ateColumnType || !paragraphType) {
            return false;
          }

          const cols: PMNode[] = [];
          let newColOffset = 1;
          for (let i = 0; i < ctx.columnsNode.childCount; i++) {
            const existing = ctx.columnsNode.child(i);
            cols.push(ateColumnType.create({ width: null }, existing.content));
            if (i === ctx.columnIndex) {
              newColOffset = cols.reduce((s, c) => s + c.nodeSize, 1);
              cols.push(ateColumnType.create({ width: null }, paragraphType.create()));
            }
          }
          const updated = ctx.columnsNode.type.create(ctx.columnsNode.attrs, cols);
          tr.replaceWith(ctx.columnsPos, ctx.columnsPos + ctx.columnsNode.nodeSize, updated);
          tr.setSelection(
            TextSelection.near(
              tr.doc.resolve(Math.min(ctx.columnsPos + newColOffset + 2, tr.doc.content.size))
            )
          );
          if (dispatch) {
            dispatch(tr.scrollIntoView());
          }
          return true;
        },

      deleteLayoutColumn:
        () =>
        ({ state, tr, dispatch }) => {
          const ctx = findActiveColumns(state.doc, state.selection.from);
          if (!ctx) {
            return false;
          }
          tr.delete(ctx.columnPos, ctx.columnPos + ctx.columnNode.nodeSize);
          if (dispatch) {
            dispatch(tr.scrollIntoView());
          }
          return true;
        },

      equalizeColumns:
        () =>
        ({ state, tr, dispatch }) => {
          const ctx = findActiveColumns(state.doc, state.selection.from);
          if (!ctx) {
            return false;
          }
          let offset = ctx.columnsPos + 1;
          for (let i = 0; i < ctx.columnsNode.childCount; i++) {
            const col = ctx.columnsNode.child(i);
            if (col.attrs["width"] !== null) {
              tr.setNodeMarkup(offset, undefined, { ...col.attrs, width: null });
            }
            offset += col.nodeSize;
          }
          if (!tr.docChanged) {
            return false;
          }
          if (dispatch) {
            dispatch(tr);
          }
          return true;
        },

      unsetColumns:
        () =>
        ({ state, tr, dispatch }) => {
          const ctx = findActiveColumns(state.doc, state.selection.from);
          if (!ctx) {
            return false;
          }
          const blocks = flattenColumnsContent(ctx.columnsNode);
          if (blocks.length === 0) {
            tr.delete(ctx.columnsPos, ctx.columnsPos + ctx.columnsNode.nodeSize);
          } else {
            tr.replaceWith(
              ctx.columnsPos,
              ctx.columnsPos + ctx.columnsNode.nodeSize,
              Fragment.fromArray(blocks)
            );
          }
          if (dispatch) {
            dispatch(tr.scrollIntoView());
          }
          return true;
        },
    };
  },

  addKeyboardShortcuts() {
    return {
      Backspace: () => {
        const editor = this.editor;
        const { selection, doc } = editor.state;
        if (!selection.empty) {
          return false;
        }
        const ctx = findActiveColumns(doc, selection.from);
        if (!ctx) {
          return false;
        }
        if (selection.$from.parentOffset !== 0) {
          return false;
        }
        // Only remove the column when it contains a single empty paragraph
        if (
          ctx.columnNode.childCount === 1 &&
          ctx.columnNode.firstChild?.type.name === "paragraph" &&
          ctx.columnNode.firstChild.content.size === 0
        ) {
          return editor.commands.deleteLayoutColumn();
        }
        return false;
      },
    };
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: ateColumnsNormalizeKey,
        appendTransaction(transactions, _oldState, newState) {
          if (!transactions.some(tr => tr.docChanged)) {
            return null;
          }
          const tr = newState.tr;
          if (!normalizeColumnsInTransaction(tr, newState.schema)) {
            return null;
          }
          return tr;
        },
      }),
      createColumnsResizePlugin(),
    ];
  },
});

/**
 * Single column cell inside `AteColumns` (`<div data-ate-column>`).
 */
export const AteColumn = Node.create<AteColumnsOptions>({
  name: "ateColumn",
  content: "block+",
  isolating: true,
  defining: true,

  addOptions() {
    return {
      schema: () => null,
    };
  },

  addAttributes() {
    return {
      width: {
        default: null,
        parseHTML: element => {
          const raw = element.getAttribute("data-col-width");
          if (!raw) {
            return null;
          }
          const parsed = Number.parseFloat(raw);
          if (!Number.isFinite(parsed) || parsed < MIN_COLUMN_WIDTH || parsed > MAX_COLUMN_WIDTH) {
            return null;
          }
          return roundWidth(parsed);
        },
        renderHTML: attributes => {
          const w = attributes["width"];
          if (typeof w !== "number" || !Number.isFinite(w)) {
            return {};
          }
          const clamped = roundWidth(Math.min(MAX_COLUMN_WIDTH, Math.max(MIN_COLUMN_WIDTH, w)));
          return {
            "data-col-width": String(clamped),
            style: `flex: ${clamped} 1 0%;`,
          };
        },
      },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-ate-column]", priority: 60 }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-ate-column": "" }), 0];
  },

  renderMarkdown(node, helpers) {
    const schema = this.options.schema?.();
    if (schema) {
      return `${ateNodeToHtml(schema, node)}\n`;
    }
    return serializeMarkdownFallback(node, helpers);
  },
});
