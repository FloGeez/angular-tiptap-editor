# Controlling the editor from code

Your own buttons, shortcuts and services can read and change any editor on the page. Give each editor an `editorId`, and the global registry hands you a reference to it.

## Reach an editor

`AteEditorRegistry` is provided in `root` and tracks every editor on the page, and the one that has the focus:

```typescript
import { inject } from "@angular/core";
import { AteEditorRegistry } from "@flogeez/angular-tiptap-editor";

export class WorkspaceComponent {
  private registry = inject(AteEditorRegistry);

  saveActive() {
    const ref = this.registry.activeEditor(); // the focused editor, a signal
    if (ref) {
      this.api.save(ref.id, ref.getContent("markdown"));
    }
  }

  addTable() {
    this.registry.get("notes")?.insertTable(3, 3);
  }
}
```

`editors()`, `editorIds()` and `activeEditorId()` are signals too, so a template can follow them.

## What a reference can do

An `AteEditorRef` has:

- **Content**: `getContent("html" | "markdown" | "text")`, `getHTML()`, `getJSON()`, `getText()`, `setContent()`, `clearContent()`.
- **Focus**: `focus()`, `blur()`.
- **Formatting**: `toggleBold()`, `toggleHeading(2)`, `toggleBulletList()`, `setTextAlign("center")`, `toggleHighlight(color)`, `insertTable()`, `insertImage()`, `uploadImage(file)`, `undo()`, `redo()` and the other toolbar actions.
- **State**: `state` and `stateSignal`, a snapshot of the selection (active marks, block type, can undo…).
- **Tiptap**: `editor`, the Tiptap `Editor` itself, for anything else.

## Replace the content

`setContent(content, options?)` exists on the component and on a reference. The content is HTML by default:

```typescript
ref.setContent(html, {
  emitUpdate: false, // no contentChange event (default: true)
  preserveSelection: true, // keep the selection where it can be (default: false)
  preserveScroll: true, // keep the scroll position (default: false)
  resetHistory: true, // start a fresh undo history (default: false)
});

ref.setContent(markdown, { contentType: "markdown" });
ref.setContent(json); // JSONContent, e.g. from getJSON()
```

The word and character counts follow the new content, even with `emitUpdate: false`.

## Without an id

Inside a component that holds the editor, take it with `viewChild` and call `setContent()` or `focus()` on it directly. `(editorCreated)` gives you the Tiptap `Editor` as soon as it exists.

In your [Angular components in the document](/docs/angular-nodes), `editor()` is the Tiptap `Editor` of the document they live in.
