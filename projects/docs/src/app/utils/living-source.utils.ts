import { Editor, getHTMLFromFragment } from "@tiptap/core";
import { Fragment } from "@tiptap/pm/model";
import {
  AteEditorConfig,
  ATE_DEFAULT_BUBBLE_MENU_CONFIG,
  ATE_DEFAULT_SLASH_COMMANDS_CONFIG,
  ATE_DEFAULT_TOOLBAR_CONFIG,
} from "angular-tiptap-editor";
import { serializeLivingBlockToMarkdown } from "./docs-markdown.utils";

/** The formats a living page can show its source in. */
export type LivingSourceFormat = "markdown" | "json" | "html" | "angular";

/** What the Angular view needs to write the page's component. */
export interface LivingAngularShell {
  selector: string;
  className: string;
  /** The config the page's editor runs with, written out as code. */
  config: AteEditorConfig | null;
}

/** A run of source lines: one top-level block of the page, or fixed code around them. */
export interface LivingSourceBlock {
  /** Position of the block in the document, or null for the code around the content. */
  pos: number | null;
  lang: "markdown" | "json" | "html" | "typescript";
  lines: string[];
  /** Whether a blank line follows, before the next block. */
  gapAfter: boolean;
}

const BLOCK_TAGS = new Set([
  "p",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "ul",
  "ol",
  "li",
  "table",
  "thead",
  "tbody",
  "tr",
  "td",
  "th",
  "colgroup",
  "col",
  "blockquote",
  "pre",
  "div",
  "figure",
  "img",
  "hr",
  "label",
]);
const VOID_TAGS = new Set(["img", "hr", "col", "br", "input"]);

interface HtmlLine {
  depth: number;
  text: string;
  kind: "open" | "close" | "text" | "void";
  tag?: string;
}

/**
 * Puts each block element of an HTML string on its own indented line. A block holding only
 * inline content stays on one line, like `<p>Some <strong>bold</strong> text</p>`: the file
 * view wraps long lines.
 */
export function formatHtmlLines(html: string): string[] {
  const out: HtmlLine[] = [];
  let depth = 0;
  let text = "";
  let inPre = 0;
  const flush = () => {
    if (!text) {
      return;
    }
    if (inPre) {
      text.split("\n").forEach(part => out.push({ depth: 0, text: part, kind: "text" }));
    } else if (text.trim()) {
      out.push({ depth, text: text.trim(), kind: "text" });
    }
    text = "";
  };

  for (const token of html.split(/(<[^>]+>)/)) {
    if (!token) {
      continue;
    }
    const tag = /^<(\/?)([a-zA-Z0-9]+)/.exec(token);
    const name = tag?.[2].toLowerCase() ?? "";
    if (!tag || !BLOCK_TAGS.has(name)) {
      text += token;
      continue;
    }
    flush();
    if (tag[1] === "/") {
      depth = Math.max(0, depth - 1);
      out.push({ depth, text: token, kind: "close", tag: name });
      if (name === "pre") {
        inPre--;
      }
    } else if (VOID_TAGS.has(name) || token.endsWith("/>")) {
      out.push({ depth, text: token, kind: "void" });
    } else {
      out.push({ depth, text: token, kind: "open", tag: name });
      depth++;
      if (name === "pre") {
        inPre++;
      }
    }
  }
  flush();

  // Join "<p>", "text", "</p>" (or "<td>", "</td>") back onto one line
  const joined: HtmlLine[] = [];
  for (let i = 0; i < out.length; i++) {
    const a = out[i];
    const b = out[i + 1];
    const c = out[i + 2];
    if (a.kind === "open" && b?.kind === "close" && b.tag === a.tag) {
      joined.push({ ...a, text: a.text + b.text, kind: "text" });
      i += 1;
    } else if (
      a.kind === "open" &&
      a.tag !== "pre" &&
      b?.kind === "text" &&
      c?.kind === "close" &&
      c.tag === a.tag
    ) {
      joined.push({ ...a, text: a.text + b.text + c.text, kind: "text" });
      i += 2;
    } else {
      joined.push(a);
    }
  }
  return joined.map(line => "  ".repeat(line.depth) + line.text);
}

function blockHtml(editor: Editor, pos: number): string {
  const node = editor.state.doc.nodeAt(pos);
  return node ? getHTMLFromFragment(Fragment.from(node), editor.schema) : "";
}

const DEFAULT_SPREADS: Record<string, [string, Record<string, unknown>]> = {
  toolbar: ["ATE_DEFAULT_TOOLBAR_CONFIG", ATE_DEFAULT_TOOLBAR_CONFIG as Record<string, unknown>],
  bubbleMenu: [
    "ATE_DEFAULT_BUBBLE_MENU_CONFIG",
    ATE_DEFAULT_BUBBLE_MENU_CONFIG as Record<string, unknown>,
  ],
  slashCommands: [
    "ATE_DEFAULT_SLASH_COMMANDS_CONFIG",
    ATE_DEFAULT_SLASH_COMMANDS_CONFIG as Record<string, unknown>,
  ],
};

/** "docCallout" → "DOC_CALLOUT_NODE", the name the docs give each node's export. */
function nodeConstName(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toUpperCase() + "_NODE";
}

/** "docsCodeHighlight" → "DocsCodeHighlightExtension". */
function extensionName(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1) + "Extension";
}

function literal(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(literal).join(", ")}]`;
  }
  if (value && typeof value === "object") {
    const parts = Object.entries(value).map(([k, v]) => `${k}: ${literal(v)}`);
    return `{ ${parts.join(", ")} }`;
  }
  return JSON.stringify(value);
}

/** The editor config written out as code: defaults spread, only the changes listed. */
function configLines(config: AteEditorConfig): string[] {
  const lines: string[] = [];
  for (const [key, value] of Object.entries(config)) {
    if (key === "theme" || value === undefined) {
      continue;
    }
    if (key === "angularNodes" && Array.isArray(value)) {
      const names = value.map(node => nodeConstName((node as { name: string }).name));
      lines.push(`angularNodes: [`, ...names.map(name => `  ${name},`), `],`);
    } else if (key === "tiptapExtensions" && Array.isArray(value)) {
      const names = value.map(ext => extensionName((ext as { name: string }).name));
      lines.push(`tiptapExtensions: [${names.join(", ")}],`);
    } else if (DEFAULT_SPREADS[key] && value && typeof value === "object") {
      const [spread, defaults] = DEFAULT_SPREADS[key];
      lines.push(`${key}: {`, `  ...${spread},`);
      for (const [k, v] of Object.entries(value)) {
        if (k === "custom" && Array.isArray(v)) {
          lines.push(
            `  custom: [/* ${v.length} ${v.length === 1 ? "item" : "items"} of your own */],`
          );
        } else if (v !== defaults[k]) {
          lines.push(`  ${k}: ${literal(v)},`);
        }
      }
      lines.push(`},`);
    } else {
      lines.push(`${key}: ${literal(value)},`);
    }
  }
  return lines;
}

function angularFile(shell: LivingAngularShell): string[] {
  const config = shell.config ?? {};
  const lines = configLines(config);
  const spreads = Object.keys(DEFAULT_SPREADS)
    .filter(key => (config as Record<string, unknown>)[key])
    .map(key => DEFAULT_SPREADS[key][0]);
  const nodes = (config.angularNodes ?? []).map(node => nodeConstName(node.name ?? "node"));
  const extensions = (config.tiptapExtensions ?? []).map(ext => extensionName(ext.name));
  const libImports = ["AngularTiptapEditorComponent", "AteEditorConfig", ...spreads];
  return [
    `import { Component } from "@angular/core";`,
    `import {`,
    ...libImports.map(name => `  ${name},`),
    `} from "@flogeez/angular-tiptap-editor";`,
    ...(extensions.length ? [`import { ${extensions.join(", ")} } from "./extensions";`] : []),
    ...(nodes.length ? [`import {`, ...nodes.map(name => `  ${name},`), `} from "./nodes";`] : []),
    ``,
    `@Component({`,
    `  selector: "${shell.selector}",`,
    `  imports: [AngularTiptapEditorComponent],`,
    `  template: \``,
    `    <angular-tiptap-editor`,
    `      [content]="content"`,
    `      [config]="config"`,
    `      (contentChange)="save($event)" />`,
    `  \`,`,
    `})`,
    `export class ${shell.className} {`,
    `  config: AteEditorConfig = {`,
    ...lines.map(line => `    ${line}`),
    `  };`,
    ``,
    `  /** The HTML you saved last time */`,
    `  content = "";`,
    ``,
    `  save(html: string) {`,
    `    // Send it to your API, or keep it in a form control`,
    `  }`,
    `}`,
    ...(nodes.length ? ANGULAR_NODE_EXAMPLE : []),
  ];
}

/** One of the angularNodes, cut down to what makes it a node. */
const ANGULAR_NODE_EXAMPLE = [
  ``,
  `// nodes/callout.ts: an Angular component that lives inside the text`,
  `import { Component, computed } from "@angular/core";`,
  `import { AteAngularNode, AteAngularNodeView } from "@flogeez/angular-tiptap-editor";`,
  ``,
  `@Component({`,
  `  selector: "app-callout",`,
  `  template: \``,
  `    <div class="callout" [attr.data-type]="type()">`,
  `      <button contenteditable="false" (click)="nextType()">{{ type() }}</button>`,
  `      <div class="callout-body"></div>`,
  `    </div>`,
  `  \`,`,
  `})`,
  `export class CalloutComponent extends AteAngularNodeView {`,
  `  type = computed(() => this.attributes()["type"] as string);`,
  ``,
  `  nextType() {`,
  `    // Saved in the document, and undone with Ctrl+Z`,
  `    this.updateAttributes({ type: this.type() === "tip" ? "warning" : "tip" });`,
  `  }`,
  `}`,
  ``,
  `export const DOC_CALLOUT_NODE: AteAngularNode = {`,
  `  component: CalloutComponent,`,
  `  name: "docCallout",`,
  `  // The text people write goes in .callout-body`,
  `  editableContent: true,`,
  `  contentSelector: ".callout-body",`,
  `  attributes: { type: { default: "info" } },`,
  `};`,
];

/** The source of a living page, block by block, in the given format. */
export function buildLivingSource(
  editor: Editor,
  format: LivingSourceFormat,
  shell: LivingAngularShell
): LivingSourceBlock[] {
  if (format === "angular") {
    return [{ pos: null, lang: "typescript", lines: angularFile(shell), gapAfter: false }];
  }
  const blocks: LivingSourceBlock[] = [];
  editor.state.doc.forEach((node, pos) => {
    let lines: string[];
    if (format === "markdown") {
      lines = serializeLivingBlockToMarkdown(node.toJSON()).split("\n");
    } else if (format === "json") {
      lines = JSON.stringify(node.toJSON(), null, 2).split("\n");
    } else {
      lines = formatHtmlLines(blockHtml(editor, pos));
    }
    if (lines.join("").trim()) {
      blocks.push({
        pos,
        lang: format,
        lines,
        gapAfter: true,
      });
    }
  });
  if (blocks.length) {
    blocks[blocks.length - 1].gapAfter = false;
  }
  return blocks;
}

/** The whole file, as copied to the clipboard. */
export function livingSourceText(
  editor: Editor,
  format: LivingSourceFormat,
  blocks: LivingSourceBlock[]
): string {
  if (format === "json") {
    return JSON.stringify(editor.getJSON(), null, 2);
  }
  return blocks
    .map(block => block.lines.join("\n") + (block.gapAfter ? "\n" : ""))
    .join("\n")
    .trim();
}
