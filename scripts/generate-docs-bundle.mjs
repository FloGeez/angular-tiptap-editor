import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, "projects", "docs", "content");
const OUT_TS = path.join(ROOT, "projects", "docs", "src", "app", "data", "generated-docs.ts");
const ROUTES_FILE = path.join(ROOT, "projects", "docs", "routes.txt");
const PUBLIC_DIR = path.join(ROOT, "projects", "docs", "public");
const SITE_URL = process.env.DOCS_SITE_URL || "https://ate-docs.example.com";

function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function renderInline(text) {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>");
}

/**
 * Lightweight deterministic Markdown -> semantic HTML converter for SSR/prerendered
 * `<ate-content-viewer>` snapshots before client-side `<angular-tiptap-editor>` hydrates.
 */
function markdownToStaticHtml(markdown) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Code fence
    const fence = line.match(/^```(\w*)\s*$/);
    if (fence) {
      const lang = fence[1] || "";
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      out.push(
        `<pre><code${lang ? ` class="language-${escapeHtml(lang)}"` : ""}>${escapeHtml(codeLines.join("\n"))}</code></pre>`
      );
      continue;
    }

    // :::demo{feature="..."} :::
    const demo = line.match(/^:::demo\{feature="([^"]+)"\}\s*$/);
    if (demo) {
      const feature = demo[1];
      i++;
      while (i < lines.length && lines[i].trim() !== ":::") {
        i++;
      }
      i++;
      out.push(
        `<div class="static-demo-placeholder" data-demo-feature="${escapeHtml(feature)}">Interactive ${escapeHtml(feature)} demo loading…</div>`
      );
      continue;
    }

    // :::callout{type="..."} ... :::
    const callout = line.match(/^:::callout\{type="([^"]+)"\}\s*$/);
    if (callout) {
      const type = callout[1];
      const body = [];
      i++;
      while (i < lines.length && lines[i].trim() !== ":::") {
        body.push(lines[i]);
        i++;
      }
      i++;
      out.push(
        `<blockquote data-callout-type="${escapeHtml(type)}"><p>${renderInline(body.join(" ").trim())}</p></blockquote>`
      );
      continue;
    }

    // Headings
    const heading = line.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length;
      out.push(`<h${level}>${renderInline(heading[2].trim())}</h${level}>`);
      i++;
      continue;
    }

    // Table (GFM)
    if (
      /^\|.*\|\s*$/.test(line) &&
      i + 1 < lines.length &&
      /^\|[\s:|-]+\|\s*$/.test(lines[i + 1])
    ) {
      const splitRow = row =>
        row
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split(/(?<!\\)\|/)
          .map(cell => renderInline(cell.trim().replace(/\\\|/g, "|")));
      const head = splitRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && /^\|.*\|\s*$/.test(lines[i])) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      out.push(
        `<table><thead><tr>${head.map(c => `<th>${c}</th>`).join("")}</tr></thead>` +
          `<tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`
      );
      continue;
    }

    // Blockquote
    if (/^>\s?/.test(line)) {
      const body = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        body.push(lines[i].replace(/^>\s?/, ""));
        i++;
      }
      out.push(`<blockquote><p>${renderInline(body.join(" ").trim())}</p></blockquote>`);
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        items.push(`<li>${renderInline(lines[i].replace(/^\d+\.\s+/, ""))}</li>`);
        i++;
      }
      out.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    // Unordered list
    if (/^-\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^-\s+/.test(lines[i])) {
        items.push(`<li>${renderInline(lines[i].replace(/^-\s+/, ""))}</li>`);
        i++;
      }
      out.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    // Blank line
    if (!line.trim()) {
      i++;
      continue;
    }

    // Paragraph
    const para = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].startsWith("#") &&
      !lines[i].startsWith("```") &&
      !lines[i].startsWith(":::") &&
      !lines[i].startsWith("|") &&
      !lines[i].startsWith(">") &&
      !/^\d+\.\s+/.test(lines[i]) &&
      !/^-\s+/.test(lines[i])
    ) {
      para.push(lines[i].trim());
      i++;
    }
    out.push(`<p>${renderInline(para.join(" "))}</p>`);
  }

  return out.join("\n");
}

const files = fs
  .readdirSync(CONTENT_DIR)
  .filter(f => f.endsWith(".md"))
  .sort();

const entries = {};
const docRoutes = [];

for (const file of files) {
  const slug = file.replace(/\.md$/, "");
  const markdown = fs.readFileSync(path.join(CONTENT_DIR, file), "utf8");
  entries[slug] = {
    markdown,
    staticHtml: markdownToStaticHtml(markdown),
  };
  docRoutes.push(`/docs/${slug}`);
}

fs.mkdirSync(path.dirname(OUT_TS), { recursive: true });
fs.writeFileSync(
  OUT_TS,
  `// Auto-generated by scripts/generate-docs-bundle.mjs — do not edit manually.\n` +
    `export interface GeneratedDocEntry {\n  markdown: string;\n  staticHtml: string;\n}\n\n` +
    `export const GENERATED_DOCS: Record<string, GeneratedDocEntry> = ${JSON.stringify(entries, null, 2)};\n`,
  "utf8"
);

const allRoutes = ["/", "/compare", "/playground", ...docRoutes];
fs.writeFileSync(ROUTES_FILE, allRoutes.join("\n") + "\n", "utf8");

fs.mkdirSync(PUBLIC_DIR, { recursive: true });
const today = new Date().toISOString().slice(0, 10);
const sitemap =
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  allRoutes
    .map(
      r =>
        `  <url>\n    <loc>${SITE_URL}${r === "/" ? "" : r}</loc>\n    <lastmod>${today}</lastmod>\n  </url>`
    )
    .join("\n") +
  `\n</urlset>\n`;

fs.writeFileSync(path.join(PUBLIC_DIR, "sitemap.xml"), sitemap, "utf8");
fs.writeFileSync(
  path.join(PUBLIC_DIR, "robots.txt"),
  `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`,
  "utf8"
);

console.log(
  `Generated ${files.length} docs, ${allRoutes.length} prerender routes, sitemap.xml & robots.txt.`
);
