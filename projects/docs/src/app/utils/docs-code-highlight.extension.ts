import { Extension } from "@tiptap/core";
import { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { normalizeCodeLanguage, tokenizeCodeRanges } from "./docs-syntax-highlight.utils";

const docsCodeHighlightKey = new PluginKey<DecorationSet>("docsCodeHighlight");

function buildCodeDecorations(doc: ProseMirrorNode): DecorationSet {
  const decorations: Decoration[] = [];

  doc.descendants((node, pos) => {
    if (node.type.name !== "codeBlock") {
      return;
    }

    const lang = String(node.attrs["language"] ?? "typescript");
    const displayLang = normalizeCodeLanguage(lang).toUpperCase();

    // Header bar widget inside <pre> with language tag & one-click Copy button
    decorations.push(
      Decoration.widget(
        pos + 1,
        view => {
          const bar = document.createElement("div");
          bar.className = "docs-code-bar";
          bar.setAttribute("contenteditable", "false");

          const label = document.createElement("span");
          label.className = "docs-code-lang";
          label.textContent = displayLang;

          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "docs-code-copy";
          btn.textContent = "Copy";
          btn.addEventListener("mousedown", ev => {
            ev.preventDefault();
            ev.stopPropagation();
          });
          btn.addEventListener("click", ev => {
            ev.preventDefault();
            ev.stopPropagation();
            const liveNode = view.state.doc.nodeAt(pos);
            const codeText = liveNode ? liveNode.textContent : node.textContent;
            if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
              navigator.clipboard.writeText(codeText).then(() => {
                btn.textContent = "Copied";
                btn.classList.add("copied");
                setTimeout(() => {
                  btn.textContent = "Copy";
                  btn.classList.remove("copied");
                }, 1600);
              });
            }
          });

          bar.appendChild(label);
          bar.appendChild(btn);
          return bar;
        },
        {
          side: -1,
          ignoreSelection: true,
          key: `bar-${pos}-${displayLang}`,
        }
      )
    );

    const text = node.textContent;
    const tokens = tokenizeCodeRanges(text, lang);
    for (const tok of tokens) {
      decorations.push(
        Decoration.inline(pos + 1 + tok.start, pos + 1 + tok.end, {
          class: `tok-${tok.cls}`,
        })
      );
    }
  });

  return DecorationSet.create(doc, decorations);
}

/**
 * Adds syntax highlighting tokens + non-intrusive [LANG | Copy] header bars
 * to `/ATE` `codeBlock` nodes via ProseMirror view decorations.
 */
export const DocsCodeHighlightExtension = Extension.create({
  name: "docsCodeHighlight",

  addProseMirrorPlugins() {
    return [
      new Plugin<DecorationSet>({
        key: docsCodeHighlightKey,
        state: {
          init: (_config, state) => buildCodeDecorations(state.doc),
          apply: (tr, old) => (tr.docChanged ? buildCodeDecorations(tr.doc) : old),
        },
        props: {
          decorations(state) {
            return docsCodeHighlightKey.getState(state);
          },
        },
      }),
    ];
  },
});
