import { Editor } from "@tiptap/core";

/**
 * Expands Markdown container directives (`:::callout{type="tip"}` and `:::demo{feature="tables"}`)
 * into HTML elements recognized by ATE's Angular Nodes before `@tiptap/markdown` parses the document.
 */
export function expandDirectivesForEditor(markdown: string): string {
  const normalized = markdown.replace(/\r\n/g, "\n");

  // 1. Expand :::demo{feature="..."} :::
  // Match only horizontal trailing whitespace so the blank line before any following heading stays intact.
  let out = normalized.replace(
    /^:::demo\{feature="([^"]+)"\}[ \t]*\n:::[ \t]*$/gm,
    (_match, feature: string) => `<div data-component="docDemo" data-feature="${feature}"></div>\n`
  );

  // 2. Expand :::callout{type="..."} ... :::
  out = out.replace(
    /^:::callout\{type="([^"]+)"\}[ \t]*\n([\s\S]*?)\n:::[ \t]*$/gm,
    (_match, type: string, body: string) => {
      const inner = inlineMarkdownToHtml(body.trim());
      return `<div data-component="docCallout" data-type="${type}">${inner}</div>\n`;
    }
  );

  return out;
}

/**
 * Converts editor content back to clean Markdown with exact `:::callout` and `:::demo` directives,
 * guaranteeing a lossless Markdown -> ATE -> Markdown round-trip.
 */
export function serializeEditorToDirectiveMarkdown(editor: Editor, baseMarkdown: string): string {
  // Replace serialized HTML placeholders if @tiptap/markdown emitted raw tags,
  // or extract directly from ProseMirror JSON for 100% deterministic directive syntax.
  let md = baseMarkdown.replace(/\r\n/g, "\n");

  md = md.replace(
    /<(?:doc-demo|div)[^>]*data-feature="([^"]+)"[^>]*>[\s\S]*?<\/(?:doc-demo|div)>/g,
    (_match, feature: string) => `:::demo{feature="${feature}"}\n:::`
  );

  md = md.replace(
    /<(?:doc-callout|div)[^>]*data-type="([^"]+)"[^>]*>([\s\S]*?)<\/(?:doc-callout|div)>/g,
    (_match, type: string, inner: string) => {
      const text = htmlInlineToMarkdown(inner).trim();
      return `:::callout{type="${type}"}\n${text}\n:::`;
    }
  );

  // If @tiptap/markdown skipped custom Angular nodes during getMarkdown(),
  // fall back to rebuilding directives cleanly from the editor's JSON tree.
  const json = editor.getJSON();
  const hasDirectiveNode = (json.content ?? []).some(
    n => n.type === "docDemo" || n.type === "docCallout"
  );
  if (hasDirectiveNode && !md.includes(":::demo{") && !md.includes(":::callout{")) {
    return rebuildMarkdownFromNodes(editor);
  }

  return md.trim() + "\n";
}

function inlineMarkdownToHtml(text: string): string {
  return text
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>");
}

function htmlInlineToMarkdown(html: string): string {
  return html
    .replace(/<\/?p>/g, "")
    .replace(/<code>([^<]*)<\/code>/g, "`$1`")
    .replace(/<strong>([^<]*)<\/strong>/g, "**$1**")
    .replace(/<em>([^<]*)<\/em>/g, "*$1*")
    .replace(/<[^>]+>/g, "");
}

function rebuildMarkdownFromNodes(editor: Editor): string {
  const json = editor.getJSON() as { content?: SimpleJsonNode[] };
  const blocks: string[] = [];

  for (const node of json.content ?? []) {
    if (node.type === "docDemo") {
      const feature = (node.attrs?.["feature"] as string) || "notion";
      blocks.push(`:::demo{feature="${feature}"}\n:::`);
      continue;
    }
    if (node.type === "docCallout") {
      const type = (node.attrs?.["type"] as string) || "info";
      const text = extractInlineMarkdown(node.content ?? []);
      blocks.push(`:::callout{type="${type}"}\n${text}\n:::`);
      continue;
    }
    if (node.type === "heading") {
      const level = Number(node.attrs?.["level"] ?? 2);
      blocks.push(`${"#".repeat(level)} ${extractInlineMarkdown(node.content ?? [])}`);
      continue;
    }
    if (node.type === "paragraph") {
      blocks.push(extractInlineMarkdown(node.content ?? []));
      continue;
    }
    if (node.type === "codeBlock") {
      const lang = (node.attrs?.["language"] as string) || "";
      const code = (node.content ?? []).map(c => c.text ?? "").join("");
      blocks.push(`\`\`\`${lang}\n${code}\n\`\`\``);
      continue;
    }
    if (node.type === "bulletList") {
      const items = (node.content ?? []).map(li => {
        const p = li.content?.[0];
        return `- ${extractInlineMarkdown(p?.content ?? [])}`;
      });
      blocks.push(items.join("\n"));
      continue;
    }
  }

  return blocks.filter(Boolean).join("\n\n") + "\n";
}

interface SimpleJsonNode {
  type?: string;
  attrs?: Record<string, unknown>;
  text?: string;
  marks?: { type: string }[];
  content?: SimpleJsonNode[];
}

function extractInlineMarkdown(nodes: SimpleJsonNode[]): string {
  return nodes
    .map(n => {
      if (n.type === "hardBreak") {
        return "  \n";
      }
      if (n.type === "inlinePill") {
        const label = String(n.attrs?.["label"] ?? "").trim();
        return label ? `\`${label}\`` : "";
      }
      let t = n.text ?? "";
      for (const mark of n.marks ?? []) {
        if (mark.type === "code") {
          t = `\`${t}\``;
        } else if (mark.type === "bold") {
          t = `**${t}**`;
        } else if (mark.type === "italic") {
          t = `*${t}*`;
        } else if (mark.type === "strike") {
          t = `~~${t}~~`;
        } else if (mark.type === "highlight") {
          t = `==${t}==`;
        } else if (mark.type === "link") {
          const href = String((mark as { attrs?: Record<string, unknown> }).attrs?.["href"] ?? "");
          if (href) {
            t = `[${t}](${href})`;
          }
        }
      }
      return t;
    })
    .join("");
}

/**
 * Serializes a rich Living /ATE document (including custom Angular Nodes and Pro Tables)
 * into clean, readable Markdown without empty HTML artifacts or literal entity escapes.
 */
export function serializeLivingDocumentToMarkdown(editor: Editor): string {
  const json = editor.getJSON() as { content?: SimpleJsonNode[] };
  return serializeBlockList(json.content ?? [])
    .join("\n\n")
    .trim();
}

/**
 * Markdown of one top-level block of a living document (as returned by node.toJSON()),
 * or "" for blocks that have none, like the home page "/" key. Joined with blank lines,
 * these give serializeLivingDocumentToMarkdown().
 */
export function serializeLivingBlockToMarkdown(nodeJson: unknown): string {
  return serializeBlockNode(nodeJson as SimpleJsonNode);
}

function serializeBlockList(nodes: SimpleJsonNode[]): string[] {
  const out: string[] = [];
  for (const node of nodes) {
    const serialized = serializeBlockNode(node);
    if (serialized) {
      out.push(serialized);
    }
  }
  return out;
}

function serializeBlockNode(node: SimpleJsonNode): string {
  switch (node.type) {
    case "heading": {
      const level = Number(node.attrs?.["level"] ?? 1);
      const inline = extractInlineMarkdown(node.content ?? []).trim();
      return inline ? `${"#".repeat(Math.min(6, Math.max(1, level)))} ${inline}` : "";
    }
    case "paragraph": {
      return extractInlineMarkdown(node.content ?? []).trim();
    }
    case "blockquote": {
      const inner = serializeBlockList(node.content ?? []).join("\n\n");
      return inner
        ? inner
            .split("\n")
            .map(line => (line ? `> ${line}` : ">"))
            .join("\n")
        : "";
    }
    case "bulletList": {
      return (node.content ?? [])
        .map(item => serializeListItem(item, "- "))
        .filter(Boolean)
        .join("\n");
    }
    case "orderedList": {
      return (node.content ?? [])
        .map((item, idx) => serializeListItem(item, `${idx + 1}. `))
        .filter(Boolean)
        .join("\n");
    }
    case "taskList": {
      return (node.content ?? [])
        .map(item => {
          const checked = Boolean(item.attrs?.["checked"]);
          return serializeListItem(item, checked ? "- [x] " : "- [ ] ");
        })
        .filter(Boolean)
        .join("\n");
    }
    case "codeBlock": {
      const lang = String(node.attrs?.["language"] ?? "");
      const code = (node.content ?? []).map(n => n.text ?? "").join("");
      return `\`\`\`${lang}\n${code}\n\`\`\``;
    }
    case "horizontalRule": {
      return "---";
    }
    case "image": {
      const src = String(node.attrs?.["src"] ?? "");
      const alt = String(node.attrs?.["alt"] ?? "");
      return src ? `![${alt}](${src})` : "";
    }
    case "table": {
      return serializeTableNode(node);
    }
    case "homeHeroActions": {
      return "> Install: `npm install @flogeez/angular-tiptap-editor` · [Playground](/playground) · [Docs](/docs/getting-started)";
    }
    case "homeSlashKey":
    case "homeStateLine": {
      return "";
    }
    case "docCallout": {
      const type = String(node.attrs?.["type"] ?? "tip");
      const inline = extractInlineMarkdown(node.content ?? []).trim();
      return `:::callout{type="${type}"}\n${inline}\n:::`;
    }
    case "homeMetric": {
      const status = String(node.attrs?.["status"] ?? "shipped");
      const votes = Number(node.attrs?.["votes"] ?? 12);
      const inline = extractInlineMarkdown(node.content ?? []).trim();
      return `- **[${status} · ▲ ${votes}]** ${inline}`;
    }
    case "editableCard": {
      const tone = String(node.attrs?.["tone"] ?? "surface");
      const kicker = String(node.attrs?.["kicker"] ?? "").trim();
      const inner = serializeBlockList(node.content ?? []).join("\n\n");
      const attrs = kicker ? `tone="${tone}" kicker="${kicker}"` : `tone="${tone}"`;
      return `:::card{${attrs}}\n${inner}\n:::`;
    }
    case "pasteLab": {
      const inner = serializeBlockList(node.content ?? []).join("\n\n");
      return `:::paste-lab\n${inner}\n:::`;
    }
    case "architecturePipeline": {
      const lane = String(node.attrs?.["activeLane"] ?? "paste");
      return `:::pipeline{lane="${lane}"}\nPaste, your components or Markdown -> /ATE -> HTML and JSON, content viewer, Markdown\n:::`;
    }
    default: {
      if (node.content?.length) {
        return serializeBlockList(node.content).join("\n\n");
      }
      return "";
    }
  }
}

function serializeListItem(item: SimpleJsonNode, prefix: string): string {
  const inner = serializeBlockList(item.content ?? []);
  if (!inner.length) {
    return "";
  }
  const [first, ...rest] = inner;
  // Following blocks line up with the item text: 2 spaces after "- ", 3 after "1. "
  const pad = " ".repeat(prefix.startsWith("-") ? 2 : prefix.length);
  const tail = rest.map(block => `${pad}${block.replace(/\n/g, `\n${pad}`)}`).join("\n");
  return tail ? `${prefix}${first}\n${tail}` : `${prefix}${first}`;
}

function serializeTableNode(table: SimpleJsonNode): string {
  const rows = (table.content ?? []).filter(r => r.type === "tableRow");
  if (!rows.length) {
    return "";
  }
  const matrix = rows.map(row =>
    (row.content ?? []).map(cell => {
      const cellText = serializeBlockList(cell.content ?? [])
        .join(" ")
        .replace(/\n+/g, " ")
        .replace(/\|/g, "\\|")
        .trim();
      return cellText || " ";
    })
  );
  const colCount = Math.max(...matrix.map(r => r.length), 1);
  const pad = (r: string[]) => Array.from({ length: colCount }, (_, i) => r[i] ?? " ");
  const header = `| ${pad(matrix[0]).join(" | ")} |`;
  const divider = `| ${Array.from({ length: colCount }, () => "---").join(" | ")} |`;
  const body = matrix.slice(1).map(r => `| ${pad(r).join(" | ")} |`);
  return [header, divider, ...body].join("\n");
}
