# How it works

You do not need this page to use the editor. It explains what happens underneath, for when you extend it or debug it.

## State as a snapshot

After every change to the document or the selection, a set of small functions called calculators reads the editor and builds one immutable object: which marks are active, which block holds the cursor, whether undo is possible, and so on. That object is stored in a signal.

The toolbar, the menus and your own components read that signal. With `OnPush` change detection, a component re-renders only when the part of the state it reads has changed, so typing does not redraw the whole interface. You can add your own calculators: see [Tiptap extensions](/docs/custom-extensions).

## Each editor on its own

Every `<angular-tiptap-editor>` provides its own services. Ten editors on one page each have their own state, configuration, language and upload handler, and never interfere. A change of locale on one does not reach the others.

## Services

| Service                    | Scope       | Role                                                                                 |
| -------------------------- | ----------- | ------------------------------------------------------------------------------------ |
| `AteEditorCommandsService` | Per editor  | Runs commands and holds the state signal, used by the editor's own toolbar and menus |
| `AteEditorRegistry`        | Application | Tracks every editor and the focused one                                              |
| `AteIconRegistry`          | Application | The SVG icons, set at startup or at runtime                                          |
| `AteImageService`          | Per editor  | Compression, validation and upload of images                                         |
| `AteI18nService`           | Application | Languages and translations                                                           |

## The documents you get

The document lives in ProseMirror. You read it as HTML (`getHTML()`), as Tiptap JSON (`getJSON()`), as Markdown (`getContent("markdown")`) or as plain text. Angular components inside the document are written as `<div data-component="…">` and rebuilt when the HTML is loaded again.

## These docs

This site is built with the editor. Each page is a Markdown file, prerendered with `<ate-content-viewer>`, then opened in a read-only editor once the page has loaded. The demos and callouts are Angular components inside those documents.
