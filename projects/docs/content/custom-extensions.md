# Tiptap extensions

`/ATE` is a Tiptap editor, so any Tiptap extension works with it: add yours in `tiptapExtensions`.

```typescript
import Mention from "@tiptap/extension-mention";

config: AteEditorConfig = {
  tiptapExtensions: [Mention.configure({ suggestion })],
};
```

## Tune the StarterKit

The editor builds on Tiptap's `StarterKit`. `starterKitOptions` is merged over the library's defaults and passed to `StarterKit.configure()`, to turn off or tune what it bundles. For example, collaboration with Yjs brings its own undo manager, so turn off the built-in one:

```typescript
import Collaboration from "@tiptap/extension-collaboration";

config: AteEditorConfig = {
  starterKitOptions: { undoRedo: false },
  tiptapExtensions: [Collaboration.configure({ document: ydoc })],
};
```

The default link options (`openOnClick: false` and the `ate-link` class) stay unless you set `link`; `link: false` removes links. Changing `starterKitOptions` at runtime re-creates the editor.

## Replace a built-in extension

An extension in `tiptapExtensions` with the same `name` as a built-in one replaces it. That covers the library's own extensions (`highlight`, `textStyle`, `placeholder`, `taskList`, `textAlign`, `resizableImage`, `tableExtension`…) and those of the StarterKit (`link`, `heading`, `codeBlock`, `undoRedo`…). It also wins over the matching `starterKitOptions` key.

Some buttons and menus rely on the extension you replace. In development, the editor logs one `[ATE]` warning per editor listing what you replaced and what depends on it:

```text
[ATE] Custom extension(s) in tiptapExtensions replaced built-in extension(s):
  - "highlight" (used by: Highlight toolbar button, bubble menu highlight button & color picker, marks.highlight state).
```

To keep the built-in extension and add a variant next to it, extend it under a new `name`, and narrow its parse rules so the two do not compete for the same content:

```typescript
import CodeBlock from "@tiptap/extension-code-block";

const MermaidCodeBlock = CodeBlock.extend({
  name: "mermaidCodeBlock",
  priority: 200,
  parseHTML() {
    return [
      {
        tag: "pre",
        preserveWhitespace: "full",
        getAttrs: el => ((el as HTMLElement).dataset["lang"] === "mermaid" ? null : false),
      },
    ];
  },
});
```

## Add to the reactive state

The toolbar and menus read a state snapshot rebuilt after every change. Marks and nodes you add are tracked in it automatically. For anything else, add a calculator, a function that returns extra state:

```typescript
import { AteStateCalculator } from "@flogeez/angular-tiptap-editor";

export const selectionDepth: AteStateCalculator = editor => ({
  custom: { selectionDepth: editor.state.selection.$from.depth },
});

config: AteEditorConfig = {
  stateCalculators: [selectionDepth],
};
```

Read it back from `stateSignal()` on an [editor reference](/docs/programmatic-control).
