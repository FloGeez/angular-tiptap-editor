export interface HighlightTokenRange {
  start: number;
  end: number;
  cls: string;
}

const TS_KEYWORDS = new Set([
  "import",
  "from",
  "export",
  "const",
  "let",
  "var",
  "function",
  "class",
  "extends",
  "implements",
  "interface",
  "type",
  "return",
  "if",
  "else",
  "for",
  "of",
  "in",
  "new",
  "true",
  "false",
  "null",
  "undefined",
  "async",
  "await",
  "readonly",
  "private",
  "public",
  "protected",
  "this",
]);

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function normalizeCodeLanguage(lang?: string): string {
  const clean = (lang || "typescript").toLowerCase().trim();
  if (clean === "ts" || clean === "js" || clean === "javascript") {
    return "typescript";
  }
  if (clean === "sh" || clean === "shell" || clean === "zsh") {
    return "bash";
  }
  if (clean === "md") {
    return "markdown";
  }
  if (clean === "xml" || clean === "svg") {
    return "html";
  }
  return clean;
}

function collectMatches(
  code: string,
  re: RegExp,
  classify: (tok: string, idx: number, code: string) => HighlightTokenRange[] | string | null
): HighlightTokenRange[] {
  const ranges: HighlightTokenRange[] = [];
  for (const m of code.matchAll(re)) {
    const idx = m.index ?? 0;
    const tok = m[0];
    const res = classify(tok, idx, code);
    if (!res) {
      continue;
    }
    if (typeof res === "string") {
      ranges.push({ start: idx, end: idx + tok.length, cls: res });
    } else {
      ranges.push(...res);
    }
  }
  return ranges;
}

export function tokenizeCodeRanges(code: string, lang = "typescript"): HighlightTokenRange[] {
  switch (normalizeCodeLanguage(lang)) {
    case "json":
      return collectMatches(
        code,
        /("(?:\\.|[^"\\])*"(?=\s*:)|"(?:\\.|[^"\\])*"|\b(?:true|false|null)\b|\b-?\d+(?:\.\d+)?\b)/g,
        (tok, idx, src) => {
          if (tok.startsWith('"')) {
            return /^\s*:/.test(src.slice(idx + tok.length)) ? "attr" : "str";
          }
          return /^(true|false|null)$/.test(tok) ? "kw" : "num";
        }
      );
    case "html":
      return collectMatches(
        code,
        /(<!--[\s\S]*?-->|<\/?[a-zA-Z0-9-]+|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b[a-zA-Z_:][\w:.-]*(?==))/g,
        (tok, idx) => {
          if (tok.startsWith("<!--")) {
            return "cm";
          }
          if (tok.startsWith("<")) {
            const offset = tok.startsWith("</") ? 2 : 1;
            return [{ start: idx + offset, end: idx + tok.length, cls: "tag" }];
          }
          if (tok.startsWith('"') || tok.startsWith("'")) {
            return "str";
          }
          return "attr";
        }
      );
    case "css":
      return collectMatches(
        code,
        /(\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|--[\w-]+|\b[a-z-]+(?=\s*:)|#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|rem|em|%|ms|s|deg)?\b)/g,
        tok => {
          if (tok.startsWith("/*")) {
            return "cm";
          }
          if (tok.startsWith('"') || tok.startsWith("'") || tok.startsWith("#")) {
            return "str";
          }
          if (tok.startsWith("--") || /^[a-z-]+$/.test(tok)) {
            return "attr";
          }
          return "num";
        }
      );
    case "bash":
      return collectMatches(
        code,
        /(#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:npm|npx|ng|node|git|install|run|build|add|i)\b|--?[\w-]+)/g,
        tok => {
          if (tok.startsWith("#")) {
            return "cm";
          }
          if (tok.startsWith('"') || tok.startsWith("'")) {
            return "str";
          }
          return tok.startsWith("-") ? "attr" : "kw";
        }
      );
    case "markdown":
      return collectMatches(
        code,
        /(^#{1,6} [^\n]*|^:::[^\n]*|^```[^\n]*|`[^`\n]+`|\*\*[^*\n]+\*\*)/gm,
        tok => {
          if (tok.startsWith("#")) {
            return "kw";
          }
          if (tok.startsWith(":::")) {
            return "attr";
          }
          if (tok.startsWith("```")) {
            return "cm";
          }
          return tok.startsWith("**") ? "type" : "str";
        }
      );
    default:
      return collectMatches(
        code,
        /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|@[A-Za-z_]\w*|\b\d+(?:\.\d+)?\b|\b[A-Z][A-Za-z0-9_]*\b|\b[a-z_$][A-Za-z0-9_$]*\b(?=\s*\()|\b[a-z_$][A-Za-z0-9_$]*\b)/g,
        (tok, idx, src) => {
          if (tok.startsWith("//") || tok.startsWith("/*")) {
            return "cm";
          }
          if (tok.startsWith('"') || tok.startsWith("'") || tok.startsWith("`")) {
            return "str";
          }
          if (tok.startsWith("@")) {
            return "attr";
          }
          if (/^\d/.test(tok)) {
            return "num";
          }
          if (TS_KEYWORDS.has(tok)) {
            return "kw";
          }
          if (/^[A-Z]/.test(tok)) {
            return "type";
          }
          return src[idx + tok.length] === "(" ? "fn" : null;
        }
      );
  }
}

export function highlightCodeToHtml(code: string, lang = "typescript"): string {
  const ranges = tokenizeCodeRanges(code, lang);
  let out = "";
  let cursor = 0;
  for (const r of ranges) {
    if (r.start < cursor) {
      continue;
    }
    if (r.start > cursor) {
      out += escapeHtml(code.slice(cursor, r.start));
    }
    out += `<span class="tok-${r.cls}">${escapeHtml(code.slice(r.start, r.end))}</span>`;
    cursor = r.end;
  }
  if (cursor < code.length) {
    out += escapeHtml(code.slice(cursor));
  }
  return out;
}
