import {
  ATE_DEFAULT_ICONS,
  ATE_MATERIAL_SYMBOLS_VIEWBOX,
  ATE_STROKE_ICONS,
  AteIconName,
  AteIcons,
} from "angular-tiptap-editor";
import {
  BetweenHorizontalEnd,
  BetweenHorizontalStart,
  BetweenVerticalEnd,
  BetweenVerticalStart,
  Baseline,
  Bold,
  Check,
  Code,
  Columns2,
  Download,
  ExternalLink,
  Eye,
  GripVertical,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  Image,
  ImagePlus,
  ImageUp,
  Italic,
  Link,
  List,
  ListChecks,
  ListOrdered,
  Maximize,
  Minus,
  PaintBucket,
  PanelLeft,
  PanelTop,
  Pencil,
  Pipette,
  Plus,
  Redo2,
  RemoveFormatting,
  Square,
  SquareTerminal,
  Strikethrough,
  Subscript,
  Superscript,
  Table,
  TableCellsMerge,
  TableCellsSplit,
  TableOfContents,
  TextAlignCenter,
  TextAlignEnd,
  TextAlignJustify,
  TextAlignStart,
  TextQuote,
  Trash2,
  Underline,
  Undo2,
  Unlink,
  X,
} from "lucide-static";
import { DOCS_EXTRA_ICONS } from "../app.config";

export type PlaygroundIconSetKey = "material" | "ate" | "lucide";

export interface PlaygroundIconSetMeta {
  key: PlaygroundIconSetKey;
  name: string;
  description: string;
  icons: AteIcons;
  preview: AteIconName[];
}

const LUCIDE_ICONS = {
  bold: Bold,
  italic: Italic,
  underline: Underline,
  strike: Strikethrough,
  code: Code,
  superscript: Superscript,
  subscript: Subscript,
  highlight: Highlighter,
  link: Link,
  heading1: Heading1,
  heading2: Heading2,
  heading3: Heading3,
  bulletList: List,
  orderedList: ListOrdered,
  taskList: ListChecks,
  blockquote: TextQuote,
  codeBlock: SquareTerminal,
  horizontalRule: Minus,
  image: Image,
  table: Table,
  columns: Columns2,
  tableOfContents: TableOfContents,
  alignLeft: TextAlignStart,
  alignCenter: TextAlignCenter,
  alignRight: TextAlignEnd,
  alignJustify: TextAlignJustify,
  textColor: Baseline,
  highlightColor: PaintBucket,
  customColor: Pipette,
  unsetColor: RemoveFormatting,
  openLink: ExternalLink,
  unsetLink: Unlink,
  changeImage: ImageUp,
  downloadImage: Download,
  resizeSmall: Square,
  resizeMedium: Square,
  resizeLarge: Square,
  resizeOriginal: Maximize,
  deleteImage: Trash2,
  imageUpload: ImagePlus,
  addRowBefore: BetweenHorizontalStart,
  addRowAfter: BetweenHorizontalEnd,
  deleteRow: Trash2,
  addColumnBefore: BetweenVerticalStart,
  addColumnAfter: BetweenVerticalEnd,
  deleteColumn: Trash2,
  toggleHeaderRow: PanelTop,
  toggleHeaderColumn: PanelLeft,
  deleteTable: Trash2,
  mergeCells: TableCellsMerge,
  splitCell: TableCellsSplit,
  undo: Undo2,
  redo: Redo2,
  clearContent: Trash2,
  blockAdd: Plus,
  blockDrag: GripVertical,
  edit: Pencil,
  preview: Eye,
  apply: Check,
  clear: X,
  fontSizeDecrease: Minus,
  fontSizeIncrease: Plus,
} satisfies Record<AteIconName, string>;

const PREVIEW_ICONS: AteIconName[] = ["bold", "italic", "heading1", "bulletList", "link", "undo"];

export const PLAYGROUND_ICON_SETS: Record<PlaygroundIconSetKey, PlaygroundIconSetMeta> = {
  material: {
    key: "material",
    name: "Material Symbols",
    description: "Default library SVG paths derived from Material Symbols.",
    icons: {},
    preview: PREVIEW_ICONS,
  },
  ate: {
    key: "ate",
    name: "/ATE Stroke",
    description: "Built-in geometric stroke icons shipped with the library.",
    icons: ATE_STROKE_ICONS,
    preview: PREVIEW_ICONS,
  },
  lucide: {
    key: "lucide",
    name: "Lucide Static",
    description: "Drop-in external SVG replacement from lucide-static.",
    icons: LUCIDE_ICONS,
    preview: PREVIEW_ICONS,
  },
};

export function resolvePlaygroundIcons(key: PlaygroundIconSetKey): AteIcons {
  return {
    ...ATE_DEFAULT_ICONS,
    ...(PLAYGROUND_ICON_SETS[key] ?? PLAYGROUND_ICON_SETS.material).icons,
    ...DOCS_EXTRA_ICONS,
  };
}

export function getIconPreviewSvg(key: PlaygroundIconSetKey, name: AteIconName): string {
  const icon = resolvePlaygroundIcons(key)[name] ?? "";
  return icon.trimStart().startsWith("<svg")
    ? icon
    : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${ATE_MATERIAL_SYMBOLS_VIEWBOX}" fill="currentColor">${icon}</svg>`;
}
