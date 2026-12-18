import { Extension, type JSONContent } from "@tiptap/core";
import type { Node as PMNode } from "@tiptap/pm/model";
import { EditorState, NodeSelection, type Transaction } from "@tiptap/pm/state";
import { CellSelection, cellAround } from "@tiptap/pm/tables";
import type { EditorView } from "@tiptap/pm/view";
import {
  Table,
  TableCell,
  TableHeader,
  type TableOptions,
  TableRow,
  TableView,
} from "@tiptap/extension-table";
import { ateNodeToHtml, type AteMarkdownHtmlOptions } from "./ate-markdown-html.extension";

export const ATE_TABLE_BORDER_STYLES = ["all", "horizontal", "outer", "none"] as const;
export type AteTableBorderStyle = (typeof ATE_TABLE_BORDER_STYLES)[number];

export const ATE_TABLE_CELL_BG_PRESETS = [
  "gray",
  "accent",
  "blue",
  "green",
  "amber",
  "red",
  "purple",
] as const;
export type AteTableCellBgPreset = (typeof ATE_TABLE_CELL_BG_PRESETS)[number];

export const ATE_TABLE_BORDER_COLOR_PRESETS = [
  "muted",
  "strong",
  "primary",
  "blue",
  "green",
  "amber",
  "red",
  "purple",
] as const;
export type AteTableBorderColorPreset = (typeof ATE_TABLE_BORDER_COLOR_PRESETS)[number];

const BORDER_STYLE_SET = new Set<string>(ATE_TABLE_BORDER_STYLES);
const CELL_BG_PRESET_SET = new Set<string>(ATE_TABLE_CELL_BG_PRESETS);
const BORDER_COLOR_PRESET_SET = new Set<string>(ATE_TABLE_BORDER_COLOR_PRESETS);

export function isTableBorderStyle(value: unknown): value is AteTableBorderStyle {
  return typeof value === "string" && BORDER_STYLE_SET.has(value);
}

export function isTableCellBgPreset(value: unknown): value is AteTableCellBgPreset {
  return typeof value === "string" && CELL_BG_PRESET_SET.has(value);
}

export function isTableBorderColorPreset(value: unknown): value is AteTableBorderColorPreset {
  return typeof value === "string" && BORDER_COLOR_PRESET_SET.has(value);
}

/** Strips a single inline CSS declaration from `style` when an editor attribute replaces it. */
export function stripInlineStyleProperty(
  style: unknown,
  property: string
): string | null {
  if (typeof style !== "string" || !style.trim()) {
    return null;
  }
  const target = property.toLowerCase();
  const kept = style
    .split(";")
    .map(part => part.trim())
    .filter(part => {
      if (!part) {
        return false;
      }
      const colon = part.indexOf(":");
      return colon === -1 || part.slice(0, colon).trim().toLowerCase() !== target;
    });
  return kept.length ? kept.join("; ") : null;
}

/** Applies `backgroundColor` to a cell via `AttrStep` and strips any inline `background-color` override. */
export function applyCellBackground(
  tr: Transaction,
  pos: number,
  attrs: Record<string, unknown>,
  backgroundColor: string | null
): void {
  const normalized = backgroundColor && backgroundColor.trim() ? backgroundColor.trim() : null;
  tr.setNodeAttribute(pos, "backgroundColor", normalized);
  if (typeof attrs["style"] === "string" && attrs["style"].trim()) {
    const nextStyle = stripInlineStyleProperty(attrs["style"], "background-color");
    if (nextStyle !== attrs["style"]) {
      tr.setNodeAttribute(pos, "style", nextStyle);
    }
  }
}

function findEnclosingTable(state: EditorState): { pos: number; node: PMNode } | null {
  const { selection } = state;
  if (selection instanceof NodeSelection && selection.node.type.name === "table") {
    return { pos: selection.from, node: selection.node };
  }
  const { $from } = selection;
  for (let depth = $from.depth; depth >= 0; depth--) {
    const node = $from.node(depth);
    if (node.type.name === "table") {
      return { pos: depth === 0 ? 0 : $from.before(depth), node };
    }
  }
  return null;
}

function findEnclosingCell(state: EditorState): { pos: number; node: PMNode } | null {
  const $cell = cellAround(state.selection.$from);
  if ($cell) {
    const node = $cell.nodeAfter;
    if (node && (node.type.name === "tableCell" || node.type.name === "tableHeader")) {
      return { pos: $cell.pos, node };
    }
  }
  const { $from } = state.selection;
  for (let depth = $from.depth; depth >= 0; depth--) {
    const node = $from.node(depth);
    if (node.type.name === "tableCell" || node.type.name === "tableHeader") {
      return { pos: $from.before(depth), node };
    }
  }
  return null;
}

function cellHasBackgroundColor(node: JSONContent): boolean {
  if (
    (node.type === "tableCell" || node.type === "tableHeader") &&
    typeof node.attrs?.["backgroundColor"] === "string" &&
    node.attrs["backgroundColor"].trim() !== ""
  ) {
    return true;
  }
  return (node.content ?? []).some(cellHasBackgroundColor);
}

function tableHasCustomStyle(node: JSONContent): boolean {
  const borderStyle = node.attrs?.["borderStyle"];
  if (typeof borderStyle === "string" && borderStyle !== "" && borderStyle !== "all") {
    return true;
  }
  const borderColor = node.attrs?.["borderColor"];
  if (typeof borderColor === "string" && borderColor.trim() !== "") {
    return true;
  }
  return cellHasBackgroundColor(node);
}

/**
 * Built-in `TableView.update()` returns `true` without syncing updated custom attributes onto
 * `this.table`, so border style/color changes must be reflected on `this.table` here.
 */
class AteTableView extends TableView {
  constructor(
    node: PMNode,
    cellMinWidth: number,
    view?: EditorView,
    HTMLAttributes?: Record<string, unknown>
  ) {
    super(node, cellMinWidth, view, HTMLAttributes);
    this.syncTableAttrs(node);
  }

  override update(node: PMNode): boolean {
    const updated = super.update(node);
    if (updated) {
      this.syncTableAttrs(node);
    }
    return updated;
  }

  private syncTableAttrs(node: PMNode): void {
    const borderStyle = node.attrs["borderStyle"];
    if (isTableBorderStyle(borderStyle) && borderStyle !== "all") {
      this.table.setAttribute("data-border-style", borderStyle);
    } else {
      this.table.removeAttribute("data-border-style");
    }

    const borderColor = node.attrs["borderColor"];
    if (typeof borderColor === "string" && borderColor.trim()) {
      const value = borderColor.trim();
      this.table.setAttribute("data-border-color", value);
      if (isTableBorderColorPreset(value)) {
        this.table.style.removeProperty("--ate-table-border-color");
      } else {
        this.table.style.setProperty("--ate-table-border-color", value);
      }
    } else {
      this.table.removeAttribute("data-border-color");
      this.table.style.removeProperty("--ate-table-border-color");
    }
  }
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    ateTableStyling: {
      /** Set the border layout style for the current table (`"all" | "horizontal" | "outer" | "none"`). */
      setTableBorderStyle: (borderStyle: AteTableBorderStyle | null) => ReturnType;
      /** Set a preset name or CSS color for the current table borders, or `null` for theme default. */
      setTableBorderColor: (borderColor: string | null) => ReturnType;
      /** Set a preset name or CSS color for the active or selected cells, or `null` to clear. */
      setCellBackgroundColor: (backgroundColor: string | null) => ReturnType;
    };
  }
}

const AteTable = Table.extend<TableOptions & AteMarkdownHtmlOptions>({
  addOptions() {
    return {
      ...this.parent!(),
      schema: () => null,
    };
  },

  addAttributes() {
    return {
      ...this.parent?.(),
      borderStyle: {
        default: null,
        parseHTML: (element: HTMLElement) => {
          const raw = element.getAttribute("data-border-style");
          return isTableBorderStyle(raw) && raw !== "all" ? raw : null;
        },
        renderHTML: (attributes: Record<string, unknown>) => {
          const style = attributes["borderStyle"];
          return isTableBorderStyle(style) && style !== "all"
            ? { "data-border-style": style }
            : {};
        },
      },
      borderColor: {
        default: null,
        parseHTML: (element: HTMLElement) => {
          const raw = element.getAttribute("data-border-color")?.trim();
          return raw || null;
        },
        renderHTML: (attributes: Record<string, unknown>) => {
          const raw = attributes["borderColor"];
          if (typeof raw !== "string" || !raw.trim()) {
            return {};
          }
          const value = raw.trim();
          return isTableBorderColorPreset(value)
            ? { "data-border-color": value }
            : { "data-border-color": value, style: `--ate-table-border-color: ${value}` };
        },
      },
    };
  },

  renderMarkdown(node, helpers, ctx) {
    const schema = this.options.schema();
    if (schema && tableHasCustomStyle(node)) {
      return ateNodeToHtml(schema, node);
    }
    return this.parent?.(node, helpers, ctx) ?? "";
  },

  addCommands() {
    return {
      ...this.parent?.(),
      setTableBorderStyle:
        (borderStyle: AteTableBorderStyle | null) =>
        ({ state, dispatch }) => {
          const table = findEnclosingTable(state);
          if (!table) {
            return false;
          }
          const normalized = borderStyle && borderStyle !== "all" ? borderStyle : null;
          if (dispatch) {
            dispatch(state.tr.setNodeAttribute(table.pos, "borderStyle", normalized));
          }
          return true;
        },
      setTableBorderColor:
        (borderColor: string | null) =>
        ({ state, dispatch }) => {
          const table = findEnclosingTable(state);
          if (!table) {
            return false;
          }
          const normalized = borderColor && borderColor.trim() ? borderColor.trim() : null;
          if (dispatch) {
            const tr = state.tr.setNodeAttribute(table.pos, "borderColor", normalized);
            if (typeof table.node.attrs["style"] === "string") {
              const nextStyle = stripInlineStyleProperty(
                table.node.attrs["style"],
                "--ate-table-border-color"
              );
              if (nextStyle !== table.node.attrs["style"]) {
                tr.setNodeAttribute(table.pos, "style", nextStyle);
              }
            }
            dispatch(tr);
          }
          return true;
        },
      setCellBackgroundColor:
        (backgroundColor: string | null) =>
        ({ state, dispatch }) => {
          const { selection } = state;
          if (selection instanceof CellSelection) {
            if (dispatch) {
              const tr = state.tr;
              selection.forEachCell((cell, pos) => {
                applyCellBackground(tr, pos, cell.attrs, backgroundColor);
              });
              dispatch(tr);
            }
            return true;
          }
          const cell = findEnclosingCell(state);
          if (!cell) {
            return false;
          }
          if (dispatch) {
            const tr = state.tr;
            applyCellBackground(tr, cell.pos, cell.node.attrs, backgroundColor);
            dispatch(tr);
          }
          return true;
        },
    };
  },
});

const cellBackgroundAttribute = {
  backgroundColor: {
    default: null,
    parseHTML: (element: HTMLElement) => element.getAttribute("data-bg-color")?.trim() || null,
    renderHTML: (attributes: Record<string, unknown>) => {
      const raw = attributes["backgroundColor"];
      if (typeof raw !== "string" || !raw.trim()) {
        return {};
      }
      const value = raw.trim();
      return isTableCellBgPreset(value)
        ? { "data-bg-color": value }
        : { "data-bg-color": value, style: `--ate-cell-bg: ${value}` };
    },
  },
};

const AteTableHeader = TableHeader.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      ...cellBackgroundAttribute,
    };
  },
});

const AteTableCell = TableCell.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      ...cellBackgroundAttribute,
    };
  },
});

export const AteTableExtension = Extension.create<AteMarkdownHtmlOptions>({
  name: "tableExtension",

  addOptions() {
    return {
      schema: () => null,
    };
  },

  addExtensions() {
    return [
      AteTable.configure({
        resizable: true,
        handleWidth: 5,
        // Narrow columns from pasted documents (an icon column) keep their width
        cellMinWidth: 25,
        allowTableNodeSelection: true,
        View: AteTableView,
        schema: this.options.schema,
      }),
      TableRow,
      AteTableHeader.configure({
        HTMLAttributes: {
          class: "table-header",
        },
      }),
      AteTableCell.configure({
        HTMLAttributes: {
          class: "table-cell",
        },
      }),
    ];
  },
});
