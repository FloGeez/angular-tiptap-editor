# Advanced Usage Guide

This guide covers advanced integration patterns, custom extensions, and the internal architecture of the Angular Tiptap Editor.

## 🧩 Embedding Angular Components (Angular Nodes)

One of the most powerful features of this library is the ability to turn any Angular component into a TipTap node without writing complex extension code.

### 1. Define your component

Your component can optionally inherit from `AteAngularNodeView` to access the full TipTap API (`editor`, `node`, `attributes`, `updateAttributes`) via Signals.

```typescript
import { Component, computed } from "@angular/core";
import { AteAngularNodeView } from "@flogeez/angular-tiptap-editor";

@Component({
  selector: "app-my-counter",
  template: `
    <div class="counter-node">
      <button (click)="increment()">Count: {{ count() }}</button>
    </div>
  `,
})
export class MyCounterComponent extends AteAngularNodeView {
  readonly count = computed<number>(() => (this.attributes()["count"] as number) || 0);

  increment() {
    this.updateAttributes({ count: this.count() + 1 });
  }
}
```

### 2. Register the Node

Map your component to the editor document structure via the `angularNodes` config:

```typescript
editorConfig: AteEditorConfig = {
  angularNodes: [
    {
      component: MyCounterComponent,
      name: "counter",
      attributes: { count: { default: 0 } },
      group: "block",
      draggable: true,
      selectable: true,
    },
  ],
};
```

---

## ⚡ Programmatic Control with `AteEditorCommandsService`

The `AteEditorCommandsService` provides deep programmatic control over editor instances and exposes the reactive state.

```typescript
import { AteEditorCommandsService } from "@flogeez/angular-tiptap-editor";

export class MyToolbarComponent {
  private editorCommands = inject(AteEditorCommandsService);

  // Execute commands on a specific editor instance
  clear(editor: Editor) {
    this.editorCommands.clearContent(editor);
  }

  // Access the live reactive state via Signal
  state = this.editorCommands.editorState; // WritableSignal<AteEditorState>
}
```

### Replacing the content from code (`setContent`)

`setContent(content, options?)` is available on the component, on `AteEditorRef` and on `AteEditorCommandsService.setContent(editor, content, options?)`. The counters follow the new content even with `emitUpdate: false`.

```typescript
editorRef.setContent(html, {
  emitUpdate: false, // no `update` event / `contentChange` (default: true)
  preserveSelection: true, // keep the selection, clamped to the new document (default: false)
  preserveScroll: true, // restore the scroll position of the editor and of the page (default: false)
  resetHistory: true, // drop the undo/redo history (default: false)
});
```

The boolean form `setContent(html, false)` still works and means `{ emitUpdate: false }`. `resetHistory` re-creates the history plugin of the `undoRedo` extension, so it does nothing when `undoRedo` is disabled (for example with collaboration).

`content` is HTML by default. Pass `contentType: "markdown"` to parse Markdown, or a Tiptap `JSONContent` object:

```typescript
editorRef.setContent(markdown, { contentType: "markdown", resetHistory: true });
editorRef.setContent(json); // JSONContent, e.g. from editor.getJSON()
```

---

## 🛠️ Custom Tiptap Extensions

You can still use any standard Tiptap extension. Pass them via the `tiptapExtensions` property.

```typescript
import Highlight from "@tiptap/extension-highlight";

editorConfig: AteEditorConfig = {
  tiptapExtensions: [Highlight.configure({ multicolor: true })],
};
```

### Configuring the StarterKit

The editor builds on Tiptap's `StarterKit`. Use `starterKitOptions` (input or `AteEditorConfig` property) to disable or tune the extensions it bundles. Your options are merged over the library defaults, so the default link behavior is preserved unless you override `link`.

For example, turn off `undoRedo` when using `@tiptap/extension-collaboration` (Yjs), which ships its own undo manager:

```typescript
import Collaboration from "@tiptap/extension-collaboration";

editorConfig: AteEditorConfig = {
  starterKitOptions: { undoRedo: false },
  tiptapExtensions: [Collaboration.configure({ document: ydoc })],
};
```

### Overriding Built-in Extensions

Extensions passed in `tiptapExtensions` take precedence over built-in extensions of the same `name` (both ATE's built-ins such as `highlight`, `textStyle`, `color`, `placeholder`, `superscript`, `subscript`, `taskList`, `taskItem`, `textAlign`, `resizableImage`, `tableExtension`, `ateTableSort`, `ateTableHandles`, `tableOfContents`, and extensions bundled in Tiptap's `StarterKit` such as `codeBlock`, `heading`, `link`, `undoRedo`, ...).

When a custom extension replaces a built-in one:

- The built-in extension (or `StarterKit` extension) is automatically disabled so your custom extension takes its place.
- If the same `StarterKit` extension is also configured in `starterKitOptions` (for example `starterKitOptions.link` alongside a custom `link` extension in `tiptapExtensions`), the custom extension in `tiptapExtensions` wins and `starterKitOptions.<key>` is ignored.
- In Angular development mode (`isDevMode()`), a one-time `[ATE]` `console.warn` per editor instance lists the replaced extension names, the ATE UI features and state calculators that depend on their commands/attributes, and any ignored `starterKitOptions` keys:

```
[ATE] Custom extension(s) in tiptapExtensions replaced built-in extension(s):
  - "highlight" (used by: Highlight toolbar button, bubble menu highlight button & color picker, marks.highlight state). Ensure your custom extension stays compatible with these features, or extend it under a unique name if you want both.
```

If you want to keep the built-in extension and add a specialized variant alongside it instead of replacing it, extend it under a unique `name`:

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

editorConfig: AteEditorConfig = {
  tiptapExtensions: [MermaidCodeBlock],
};
```

Both nodes are then in the schema, so narrow the parse rules of the new one (above, only `data-lang="mermaid"` blocks) and, if it should be created from Markdown or typing, give it its own input rules and keyboard shortcuts. Otherwise it competes with the original for the same content.

### Extending Reactive State (Calculators)

Any standard Mark or Node you add is automatically tracked by our `DiscoveryCalculator`. However, for complex calculations, you can define your own **Calculator**.

```typescript
import { AteStateCalculator } from "@flogeez/angular-tiptap-editor";

// Called on every editor update
export const MyDepthCalculator: AteStateCalculator = editor => ({
  custom: { selectionDepth: editor.state.selection.$from.depth },
});

// Register it
editorConfig: AteEditorConfig = {
  stateCalculators: [MyDepthCalculator],
};
```

---

## 🖼️ Advanced Image Handling

### Custom Upload Handler

By default, images are converted to base64. Provide a custom handler to upload to your server (S3, Cloudinary, etc.):

```typescript
uploadHandler: AteImageUploadHandler = async ctx => {
  const formData = new FormData();
  formData.append("image", ctx.file);

  const response = await fetch("/api/upload", { method: "POST", body: formData });
  const data = await response.json();

  return { src: data.url }; // Return the final URL
};
```

The `ctx` object provides `file`, `width`, `height`, `type`, and `base64` (fallback).

### Images Behind Authentication (`imageSrcResolver`)

When stored image URLs need credentials (a bearer token, signed cookies), a plain `<img src>` cannot load them. Provide an `imageSrcResolver` to fetch the image yourself and display a `blob:` URL, while the document keeps the original URL:

```typescript
private readonly http = inject(HttpClient);
private readonly blobUrls = new Map<string, Observable<string>>();

imageSrcResolver: AteImageSrcResolver = src => {
  if (!this.blobUrls.has(src)) {
    this.blobUrls.set(
      src,
      this.http.get(src, { responseType: "blob" }).pipe(
        map(blob => URL.createObjectURL(blob)),
        shareReplay(1)
      )
    );
  }
  return this.blobUrls.get(src)!;
};
```

```html
<angular-tiptap-editor [imageSrcResolver]="imageSrcResolver" [content]="content" />
```

- The resolver can also be set as `imageSrcResolver` in `[config]`, and may return a `string`, a `Promise` or an `Observable` (first emission).
- It runs for every image (initial content, upload, paste, replace) and again when an image `src` changes. Return the `src` unchanged for URLs you do not handle.
- On error (throw, rejection, empty result) the original `src` is displayed instead.
- `getHTML()`, `getJSON()`, exports, copy and paste keep the original `src`. "Download Image" and the "Original" size use the resolved URL, which calls the resolver again: cache by `src` as above.
- The editor never revokes the URLs you return. Revoke your `blob:` URLs when you no longer need them (e.g. in `ngOnDestroy`).
- Setting or replacing the resolver later (e.g. once a token is available, or after a token refresh) re-resolves the images already displayed; each image keeps its current URL until the new one is ready. Pass a stable function, like the class field above: an inline arrow recreated on every change detection or `[config]` change re-resolves every image each time.
- For pasting, the stored `src` must still be one the paste cleanup keeps (`http(s)`, root-relative, same-origin `blob:` or base64).

### Markdown

The editor registers the official `@tiptap/markdown` extension: `setContent(md, { contentType: "markdown" })` imports Markdown, and `getContent("markdown")`, the copy and the download export it with the same serializer (headings, marks, `==highlight==`, links, lists, task lists, code blocks, tables, images, rules). Markdown has no syntax for superscript, subscript, text alignment, text colors, highlight colors, fonts and font sizes: a paragraph or heading that uses one of them is written as HTML (`<p>E = mc<sup>2</sup></p>`), which `@tiptap/markdown` reads back and Markdown renderers such as GitHub display. Other blocks stay plain Markdown. A paragraph or heading passed in `tiptapExtensions` replaces the library one and writes its own Markdown: extend the exported `AteParagraph` / `AteHeading` to keep this behavior.

To configure it, pass your own instance in `tiptapExtensions`; it replaces the built-in one without a warning:

```typescript
import { Markdown } from "@tiptap/markdown";

config = { tiptapExtensions: [Markdown.configure({ indentation: { style: "space", size: 4 } })] };
```

The community `tiptap-markdown` package uses the same extension name, so it replaces `@tiptap/markdown` the same way, and the export then uses its serializer.

#### Images in Markdown

The built-in image node (`resizableImage`, also exported as `AteResizableImage`) serializes to `![alt](src "title")` and reads that syntax back:

```typescript
editorRef.getContent("markdown"); // ![A cat](https://assets.test/cat.png "My cat")
```

- It provides `markdownTokenName`, `parseMarkdown` and `renderMarkdown` for `@tiptap/markdown`, and `storage.markdown` for `tiptap-markdown`.
- A resized or aligned image is written as an HTML `<img>` with its `width`, `height` and alignment, since Markdown images have neither; the others stay `![alt](src "title")`.
- Combine with `imageSrcResolver` for images behind authentication: the Markdown keeps the original `src`.
- To customize the node, extend `AteResizableImage` (`AteResizableImage.extend({...})`) in `tiptapExtensions`: it replaces the built-in one (same `name`), so also pass `srcResolver` in `.configure()` if you use `imageSrcResolver`.

---

## 🔁 Turn Into

A "Turn into" menu, like Notion, enabled by default (`bubbleMenu: { blockType: true }`, set `false` to disable) to change the type of blocks without typing them again:

```typescript
config: AteEditorConfig = {
  bubbleMenu: { blockType: true },
  blockControls: "outside", // optional: a click on the drag handle opens the same menu
};
```

- The text bubble menu starts with the type of the selected block ("Text", "Heading 2"...). It opens a list of Text, Heading 1 to 3, Bullet List, Ordered List, Task List, Blockquote and Code Block, the current one checked. Arrow keys move in the list, Enter picks, Escape closes.
- With `blockControls` on, a click on the drag handle, without dragging, selects the block and opens the same list.
- Every block of the selection changes and keeps its text and marks. Lists and quotes take all the blocks together (one item per block); a code block joins them (one line per block) and keeps only the text. Text or a heading taken from a list item leaves the list.
- One undo brings the blocks back.
- Not offered in a table, or when the selection holds an image or another node than text blocks, lists and quotes.

From code:

```typescript
import { ateCanTurnInto, ateTurnInto } from "@flogeez/angular-tiptap-editor";

if (ateCanTurnInto(editor.state)) {
  ateTurnInto(editor, "heading2"); // an AteBlockType, see ATE_BLOCK_TYPES
}
```

---

## 🔤 Font Family and Font Size

Two opt-in menus, for the toolbar and the text bubble menu:

```typescript
config: AteEditorConfig = {
  toolbar: { fontFamily: true, fontSize: true },
  bubbleMenu: { fontFamily: true, fontSize: true },
};
```

- **Font family**: an "Aa" button drawn in the font of the selection (its tooltip names it). It opens a grid of fonts, each name drawn in its font, starting with **Default**, which removes the font: the text then uses the editor's font, inherited from your app. A font of the selection missing from the list (pasted from Word, for instance) shows as an extra, current choice.
- **Font size**: `− 16 +` at rest, which turns into the neighbouring sizes `15 16 17` on hover. A click on a neighbour makes the selection one pixel larger or smaller, holding repeats, and dragging scrolls through the sizes. A click in the middle opens a row of sizes, **Default** (removes the size), a slider and a field to type any size (Enter applies). `Mod+Shift+.` and `Mod+Shift+,` step the size too, as in Google Docs, when the size menu is enabled.
- With an empty selection, the font or size applies to the text typed next.
- As for colors, a choice applies and keeps the dropdown open: the apply button, Enter, Escape or a click outside close it.

The choices are set with `fonts`:

```typescript
config: AteEditorConfig = {
  fonts: {
    families: [
      { label: "Inter", value: "Inter, sans-serif" }, // label shown, CSS font-family applied
      { label: "Georgia", value: "Georgia, serif" },
    ],
    sizes: ["12px", "14px", "16px", "20px", "28px"], // any CSS length
  },
};
```

Defaults: `ATE_DEFAULT_FONT_FAMILIES` (8 web-safe fonts) and `ATE_DEFAULT_FONT_SIZES` (12 to 64 px). The editor does not load fonts: list the ones your app loads or the user's system has. Fonts and sizes are `textStyle` attributes (`<span style="font-family: …; font-size: …">`), kept when pasting from other apps while the matching menu is shown (see `paste.fontFamilies` and `paste.fontSizes` below).

## 📊 Table Sorting

Opt-in via `enableTableSort: true` in `AteEditorConfig` or `[enableTableSort]="true"` (`false` by default). Every table with a header row shows a menu button in each header cell. The menu sorts the rows below the header by that column, ascending or descending:

- The column type comes from its values: dates (`dd/mm/yyyy` or `yyyy-mm-dd`, with an optional time), numbers (`1,234.5`, `1.234,5`, currency symbols, `%`) or text, compared without case or accents. Numbers with a leading zero or all of the same length (ids, postal codes) are compared as text. The decimal separator comes from the column (`1,5` or `0.500` settle it); when no value settles it, it follows the editor language (`,` for French, German, Italian, Portuguese and Spanish, `.` for English), so `1.500` is 1500 in Portuguese and 1.5 in English. Values grouped by thousands with the other separator are read as thousands only when one of them has two groups or more (`1.234.567`).
- Empty cells go last in both directions, and rows with equal values keep their order.
- The header row never moves. A table with a cell spanning several rows is not sorted (the menu options are disabled).
- Sorting replaces only the rows that move, in one step: a single undo (`Mod+Z`) restores the previous order.
- The sorted column shows ▲ or ▼ and `aria-sort` while the rows keep that order: edit a cell out of order and the arrow goes away.
- The button is in the Tab order: Enter opens the menu, Escape closes it and gives the focus back to the button.
- In a read-only editor the button is hidden.

Sorting changes the document (the new order is in `getHTML()` and the exports). From code:

```typescript
editor.commands.sortTableColumn(1, "desc"); // second column of the table holding the selection
editor.commands.sortTableColumn(0, "asc", tablePos); // first column of the table at `tablePos`
```

The command returns `false` when `enableTableSort` is `false`, in a read-only editor, for a table without a header row or body rows, and for a table with a cell spanning rows. Restyle the button with `.ate-table-column-button` and the arrow with `.ate-table-column-sort`.

## 🔎 Table Filtering

Opt-in via `enableTableFilter: true` in `AteEditorConfig` or `[enableTableFilter]="true"` (`false` by default; can be enabled with or without `enableTableSort`). The column menu filters the rows below the header by that column. The filter shown depends on the values of the column:

- Dates: a range from one day to another, both days included (the last day counts until its end, so `02/02/2024 18:30` is in a range ending on `2024-02-02`).
- Numbers: a minimum and a maximum, both included. Numbers are read as for sorting, with the decimal separator of the column (or of the editor language when the column does not settle it); the bounds you type are read, and the placeholders shown, with that same separator.
- Text with at most 20 different values: a checkbox per value with its number of rows, `(empty)` for empty cells and `All`.
- Other text: the rows containing what is typed, without case or accents.

Filters apply as they are typed or ticked, and filters of different columns combine (a row shows when it passes all of them). While a filter is set, a bar above the table says how many rows are shown ("Showing 3 of 10 rows", or a message when none is left) with a button that clears the filters of that table; the menu button of a filtered column is highlighted and "Clear column" removes its filter.

A filter only hides rows on screen (a decoration with `display: none` and `data-ate-table-hidden`): it is not part of the document, so `getHTML()`, the Markdown and JSON exports, the undo history and collaboration are the same with or without it, and it is lost when the content is replaced. The row holding the cursor stays visible while it is edited, even if it no longer passes the filter. When a filter hides the row holding the cursor, the cursor moves to the header cell of that column, so typing never lands in a hidden row. Adding a column, or merging cells across rows, removes the filters of that table.

While rows are hidden, editing reaches the visible rows only:

- Copy and cut take the visible rows; a selection that crosses no hidden row is copied as it is. Cut empties the visible cells and removes no row.
- Typing (including mobile keyboards, input methods and autocorrect), paste, Delete and Backspace over a selection that spans hidden rows change the visible cells only. A table pasted at the cursor fills the visible rows and adds rows for what is left right after the last filled row; those rows stay visible until the filters change. A pasted table wider than the cells right of the cursor is pasted as usual: the table grows, which removes its filters; when its rows would also land on hidden rows, the filters of that table are cleared first so the whole table is pasted.
- ArrowUp, ArrowDown (with or without Shift), Tab and Shift-Tab jump over hidden rows; Tab in the last visible cell adds a row after it. ArrowDown from the last visible row of a table that ends the document keeps the cursor in place.
- While the selection covers hidden rows, deleting rows, merging or splitting cells, dragging the selection and any transaction that would alter hidden rows are blocked. While a table has hidden rows, deleting a column or the table, turning its header row into body cells and turning a column into header cells are blocked wherever the cursor is. The table and cell bubble menu buttons are disabled to match. Dragging a whole table with the block handle keeps all its rows.

From code:

```typescript
editor.commands.setTableColumnFilter(1, { kind: "values", values: ["Paris", ""] }, tablePos);
editor.commands.setTableColumnFilter(2, { kind: "number", min: 10, max: null }, tablePos);
editor.commands.setTableColumnFilter(
  3,
  { kind: "date", from: "2024-01-01", to: "2024-01-31" },
  tablePos
);
editor.commands.setTableColumnFilter(0, { kind: "text", query: "cafe" }, tablePos);
editor.commands.setTableColumnFilter(0, null, tablePos); // removes the filter of the first column
editor.commands.clearTableFilters(tablePos);
editor.commands.revealTableRow(pos); // removes the filters hiding the row at `pos`
```

`tablePos` defaults to the table holding the selection. `setTableColumnFilter` returns `false` for a table without a header row or body rows, for a table with a cell spanning rows and for a malformed filter (with a warning in development). Before scrolling to or selecting content inside a row a filter may hide, call `revealTableRow(pos)`. In an editable editor a selection set inside a hidden row shows that row while the selection stays there; in a read-only editor, a selection set from code with `scrollIntoView()` inside a hidden row removes the filters of that table. Restyle the status bar with `.ate-table-filter-status` and `.ate-table-filter-clear`, and the highlighted button with `.ate-table-column-button.is-filtered`.

## 🔲 Table Handles

Opt-in via `enableTableHandles: true` in `AteEditorConfig` or `[enableTableHandles]="true"` (`false` by default; it can change at runtime). Instead of a menu that opens on every click in a table, you pick the row, the column or the table first, then act on it:

- With the pointer over a table, a handle (`⋮⋮`) shows on the left edge of the row and on the top edge of the column under the pointer, and one at the top left corner of the table. They are drawn outside the document (never in `getHTML()`, the exports or the undo history) and go away when the pointer leaves the table. Clicking a cell to type opens nothing. On a touch screen a tap on a cell shows its handles, which stay until a tap outside the table and its handles. A handle whose row or column is scrolled out of the editor is not shown, and an open menu closes with it.
- The row handle selects the row and opens "Row N": Insert above, Insert below, Merge cells or Split cell when they apply to the row (a row of several cells, a cell as wide as the table), Delete row. Delete or Backspace on a whole selected row deletes it.
- The column handle selects the column and opens "Column X" (X is the header text, else the column number): Sort ascending, Sort descending and Filter… when `enableTableSort` / `enableTableFilter` are on and the table has a header row, then Insert left, Insert right, Merge cells or Split cell when they apply to the column, Delete column. Filter… opens the filter of that column. In an editable editor the header cells no longer show the column menu button (the sort arrow stays); a read-only editor is unchanged.
- With merged cells, a row handle selects every row covered by the first and last cells of its row, and a column handle every column covered by the top and bottom cells of its column: its menu inserts before or after all of them and deletes all of them, as Delete or Backspace on that selection does, and the previews show all of them. A merged cell between those two does not widen the selection: deleting the rows (or columns) shrinks it.
- Each action run from a handle, its menu, `+` or Delete / Backspace on whole rows starts a new undo step: undoing it never also takes back what was typed just before.
- The table handle opens "Table": Header row and Header column, switches showing whether the table has them, and Delete table.
- `+` between the handle of a row and the next one (or of a column and the next one) inserts a row (or a column) there.
- Hovering a delete item paints the row, the column or the table about to go; hovering an insert item or `+` draws a line where the new row or column goes. These previews are an overlay: they never create a transaction, so the document, the history and collaboration never see them.
- Dragging the row or column handle moves that row or column: the source fades, a ghost follows the pointer and a line shows the gap where it lands (the nearest one, never inside a merged cell). Releasing moves it as one undo step and keeps it selected; Escape cancels. A click without dragging still opens the menu. A row or column held by a merged cell does not drag, and while a filter is on nothing drags: the menu shows a disabled "Move row" or "Move column" with the reason. The move rebuilds the table node, so in a collaborative session it replaces the table for the other participants.
- A cell range that is not a whole row or column shows Merge cells and Split cell, each enabled when the range allows it (`can().mergeCells()` / `can().splitCell()`: split only for a merged cell).
- The table and cell bubble menus are not shown (`showTableMenu` and `showCellMenu` do not apply while the handles are on), but their keys still choose the actions: a `tableBubbleMenu` key set to `false` removes its item from the handle menus (`addRowBefore` Insert above, `addRowAfter` Insert below and the row `+`, `deleteRow` Delete row and Delete or Backspace on a whole selected row, `addColumnBefore` Insert left, `addColumnAfter` Insert right and the column `+`, `deleteColumn`, `toggleHeaderRow` Header row, `toggleHeaderColumn` Header column, `deleteTable`; with these last three all `false` the table handle is not shown), and `cellBubbleMenu: { mergeCells: false }` or `{ splitCell: false }` removes Merge cells or Split cell from the menus and the range bar.
- A read-only editor shows no handle, `+`, menu or range bar.
- While a filter hides rows (`enableTableFilter`), an item that would change them or drop the filters is disabled with the reason written under it: Delete column, Delete table, the header switches, inserting above or deleting the header row, Insert left, Insert right and the column `+` (a new column drops the filters), and Merge cells over hidden rows or across rows (a cell spanning rows cannot be filtered); the range bar says why too. Inserting or deleting a visible row still works. A row inserted from a handle, and a row the cursor kept shown although it no longer matches the filters when a handle opens, stay visible until the filters change.
- Keyboard: Shift+F10 in a cell focuses the handle of its row; Tab moves to the table and column handles and the `+` buttons; Enter or Space opens a menu; the arrow keys, Home and End move in it and Enter runs an item; Delete or Backspace in the row menu deletes the row; Escape closes the menu and gives the focus back to its handle, and Escape on a handle goes back to the text. Handles, `+` buttons and menus have an accessible name; the menus are `role="menu"` and the switches `role="menuitemcheckbox"` with `aria-checked`.

Restyle them with these tokens:

| Token                                     | Default                       | Used for                                     |
| ----------------------------------------- | ----------------------------- | -------------------------------------------- |
| `--ate-table-handle-background`           | `var(--ate-surface)`          | Handles and `+`                              |
| `--ate-table-handle-border-color`         | `var(--ate-border)`           | Their border                                 |
| `--ate-table-handle-color`                | `var(--ate-text-secondary)`   | Their icon                                   |
| `--ate-table-handle-active-background`    | `var(--ate-primary)`          | A hovered handle, or one whose menu is open  |
| `--ate-table-handle-active-color`         | `var(--ate-primary-contrast)` | Its icon                                     |
| `--ate-table-preview-remove-background`   | `--ate-error-color` at 12%    | Row, column or table about to be deleted     |
| `--ate-table-preview-remove-border-color` | `var(--ate-error-color)`      | Its outline                                  |
| `--ate-table-preview-insert-color`        | `var(--ate-primary)`          | Line where a row or column will be inserted  |
| `--ate-table-drag-source-background`      | `--ate-surface` at 70%        | Row or column being dragged, left behind     |
| `--ate-table-drag-ghost-background`       | `--ate-primary` at 15%        | The ghost that follows the pointer           |
| `--ate-table-drag-ghost-shadow`           | `0 4px 12px` at 18%           | The shadow of the ghost                      |

The selected row or column uses `--ate-table-cell-selected-background`, like any cell selection.

## 📋 Paste Handling (`paste`)

`paste` (input, or `paste` in `[config]`) decides what is kept from HTML pasted or dropped from other apps:

```html
<angular-tiptap-editor [paste]="{ colors: false, highlights: false }" />
```

| Key             | Default            | Effect when `false`                                                     |
| --------------- | ------------------ | ----------------------------------------------------------------------- |
| `colors`        | `true`             | Removes text colors (`color`, `<font color>`)                           |
| `highlights`    | `true`             | Removes highlights and background colors (`<mark>`, `background-color`) |
| `fontFamilies`  | font family menu\* | Removes fonts (`font-family`, `<font face>`)                            |
| `fontSizes`     | font size menu\*   | Removes font sizes (`font-size`)                                        |
| `blockStyles`   | `false`\*\*        | When `true`, keeps the layout of blocks and tables (see below)          |
| `transformHTML` | none               | Your own last step (see below)                                          |
| `markdown`      | `true`             | Pastes Markdown text as plain text, line by line (see below)            |

\* In `merge` mode, `true` when the matching menu is shown (`toolbar.fontFamily` or `bubbleMenu.fontFamily`, `toolbar.fontSize` or `bubbleMenu.fontSize`), `false` otherwise: without a menu, a font pasted from Word could be neither seen nor removed. In `prompt` mode (below), `true`: Keep keeps the document as it is. Set the key to keep or drop them either way.

\*\* `true` in `prompt` mode, so that Keep keeps the document as it is.

`blockStyles` keeps what the source sets on its blocks: spacing, line height and indent of paragraphs, headings and quotes, list markers, borders, backgrounds and padding of tables and cells, row heights, cell vertical alignment and column widths. Word's paragraph spacing, set in a stylesheet of its own, and its cell widths and `valign` are read as well. These styles show over the editor's own content styles, so a pasted table looks as in its document, and `getHTML()` gives them back; loaded HTML (`setContent`, `content`) keeps them too. The editor has no button to change them: Merge, Clean up, the `clean` mode or `blockStyles: false` remove them. Fonts and colors set on a whole paragraph, Word page layout and floating elements are not kept.

Setting `blockStyles: false` explicitly also leaves the `style` attribute out of the schema of these nodes, so `getJSON()` has no `style` key and the schema matches one built without the editor (a server that validates documents, a collaboration backend). Left unset, the attribute stays in the schema so that `prompt` mode and loaded HTML can keep the layout. Changing the value at runtime re-creates the editor.

A background color on pasted text (how Google Docs, Word and web pages highlight) becomes a highlight of that color, the only background the editor stores; white and transparent backgrounds are dropped.

The editor detects where the HTML comes from:

| Copied from                                                       | `source`   | Format keys                                             |
| ----------------------------------------------------------------- | ---------- | ------------------------------------------------------- |
| An Angular Tiptap Editor (this one or another one, in any app)    | `editor`   | Ignored: what the user formatted is kept                |
| Microsoft Word or Excel                                           | `office`   | Applied, after the Office cleanup (`enableOfficePaste`) |
| Anything else (Google Docs, web pages, Confluence, other editors) | `external` | Applied                                                 |

Plain-text paste (`Ctrl+Shift+V` / `Cmd+Shift+V`) is not affected.

### Keep, clean up or ask: `office` and `external`

`office` (Word, Excel) and `external` (everything else) choose what happens to the formatting of each source:

```typescript
paste: AtePasteConfig = {
  office: "prompt", // ask after each paste from Word or Excel
  external: "clean", // web pages and Google Docs arrive without their colors and fonts
};
```

| Mode              | What is pasted                                                                                                                                                                                                                                                                                                                                                                      |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `merge` (default) | The formatting, minus the format keys turned off above                                                                                                                                                                                                                                                                                                                              |
| `clean`           | Without colors, highlights, fonts and sizes. Headings, lists, tables, links, bold and italic stay                                                                                                                                                                                                                                                                                   |
| `prompt`          | As in the document (only the keys set to `false` remove anything), then **Keep \| Merge \| Clean up** shows next to the pasted text. Merge replaces it with the `merge` version (the text keeps its colors, the blocks take the editor's layout), Clean up with the `clean` version, and a single undo brings it back. Merge only shows when its version differs from the other two |

The prompt never takes the focus: typing, moving the cursor out of the pasted text, a click elsewhere, `Enter` or `Escape` keep the formatting, and so does waiting 8 seconds. `Ctrl+Shift+Backspace` / `Cmd+Shift+Backspace` cleans it up. It does not show when cleaning up would change nothing. `transformHTML` runs on both versions. Content copied from an editor is never affected.

### Pasting Markdown

Plain text that contains Markdown syntax (headings, lists, task lists, quotes, code fences, tables, rules, bold, strikethrough, highlights, inline code, links, images) is parsed with `@tiptap/markdown`. That covers text copied from a `.md` file, a terminal or a chat, and from VS Code, whose colored HTML is set aside for its text. Text without any of this syntax is pasted line by line as before, and so are a paste as plain text and a paste into a code block. HTML on the clipboard (web pages, Google Docs, Word) keeps going through the HTML path above. `markdown: false` turns the parsing off.

### `transformHTML`: your own paste step

`transformHTML(html, { source })` runs last, after the Office cleanup and the format keys, for every source. Return the HTML to insert:

```typescript
paste: AtePasteConfig = {
  // Keep images only when they were copied inside the editor
  transformHTML: (html, { source }) =>
    source === "editor" ? html : html.replace(/<img[^>]*>/g, ""),
};
```

If it throws or does not return a string, the HTML is inserted as it was before this step. The editor only keeps what it can represent: HTML the editor has no extension for (e.g. font sizes) is dropped after this step, whatever you return.

---

## ⌨️ Custom Slash Commands

You can define entirely new commands for the slash menu (`/`):

```typescript
slashCommands: AteSlashCommandsConfig = {
  custom: [
    {
      title: "AI Action",
      description: "Generate content with AI",
      icon: "auto_fix",
      keywords: ["ai", "magic", "generate"],
      command: editor => {
        // Your logic here
        editor.commands.insertContent("✨ Generated content...");
      },
    },
  ],
};
```

---

## 🏗️ Architecture Overview

### Reactive State Management

The library uses a **Snapshot & Signal** pattern:

1. **State Snapshot**: Every transaction triggers "Calculators" that produce an immutable state object.
2. **Signals Integration**: This snapshot is stored in a Signal, ensuring `OnPush` components only re-render when their specific data changes.

### Isolated Instances

Each `AngularTiptapEditorComponent` provides its own services at the component level. You can have 10 editors on the same page; they will all have independent states, configurations, and upload handlers without any interference.

### Core Services

- **`AteEditorCommandsService`**: Centralized API for commands and state.
- **`AteEditorRegistry`**: Global root service tracking all editor instances and the active focused editor.
- **`AteIconRegistry`**: Global root signal-backed registry for SVG icons (configurable at bootstrap via `provideAteIcons()` or at runtime via `inject(AteIconRegistry).register()`).
- **`AteImageService`**: Image processing pipeline (compression, selection).
- **`AteI18nService`**: Reactive translation and locale management.

---

## 📋 Table of Contents Component (`AteTableOfContentsComponent`)

The `AteTableOfContentsComponent` provides a Notion-style, responsive Table of Contents:

```typescript
import { AteTableOfContentsComponent } from "@flogeez/angular-tiptap-editor";

@Component({
  imports: [AteTableOfContentsComponent],
  template: `
    <!-- Floating Notion-style TOC (auto-connects to active editor) -->
    <ate-table-of-contents [floating]="true" position="right" variant="card" />

    <!-- Or inline TOC targeting a specific editor by ID -->
    <ate-table-of-contents [editor]="'doc-editor'" variant="minimal" />
  `
})
```

### Options & Inputs

| Input           | Type                                   | Default     | Description                                                                      |
| --------------- | -------------------------------------- | ----------- | -------------------------------------------------------------------------------- |
| `[editor]`      | `Editor \| AteEditorRef \| string`     | `undefined` | Target editor instance, ref, or ID. Fallback: `AteEditorRegistry.activeEditor()` |
| `[floating]`    | `boolean`                              | `false`     | Floating fixed positioning mode                                                  |
| `[position]`    | `'left' \| 'right'`                    | `'right'`   | Floating alignment position                                                      |
| `[variant]`     | `'card' \| 'minimal' \| 'transparent'` | `'card'`    | Visual container variant                                                         |
| `[hoverExpand]` | `boolean`                              | `true`      | Collapses into dashes until hovered (floating mode)                              |
| `[showTitle]`   | `boolean`                              | `true`      | Toggle header title visibility                                                   |

---

## 🗂️ Global Editor Registry (`AteEditorRegistry`)

The `AteEditorRegistry` service is provided in `root` and tracks all editor instances:

```typescript
import { inject } from "@angular/core";
import { AteEditorRegistry } from "@flogeez/angular-tiptap-editor";

export class WorkspaceComponent {
  private registry = inject(AteEditorRegistry);

  // Access the currently active (focused) editor facade
  getActiveContent() {
    const activeRef = this.registry.activeEditor();
    if (activeRef) {
      console.log("Active Editor ID:", activeRef.id);
      console.log("Markdown:", activeRef.getContent("markdown"));
      activeRef.commands.toggleBold();
    }
  }

  // Access a specific editor by ID
  targetEditor() {
    const editorRef = this.registry.get("my-editor-id");
    editorRef?.commands.insertTable();
  }
}
```
