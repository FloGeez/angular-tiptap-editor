# Pasting from Word & other apps

Text pasted from Word, Excel, Google Docs or a web page brings its own fonts, colors and spacing. `/ATE` cleans up Office markup on its own, and lets you decide how much of the rest to keep: everything, nothing, or ask the writer after each paste.

:::demo{feature="paste"}
:::

## Pick a mode per source

The editor tells apart two sources: `office` (Word and Excel) and `external` (everything else). Each gets one of three modes:

| Mode              | What is pasted                                                                              |
| ----------------- | ------------------------------------------------------------------------------------------- |
| `merge` (default) | The text keeps its colors and highlights, and blocks take the editor's layout               |
| `clean`           | No colors, highlights, fonts or sizes. Headings, lists, tables, links, bold and italic stay |
| `prompt`          | Everything as in the source, then a **Keep, Merge, Clean up** bar next to the pasted text   |

```typescript
config: AteEditorConfig = {
  paste: {
    office: "prompt", // ask after each paste from Word or Excel
    external: "clean", // web pages and Google Docs arrive without their styling
  },
};
```

The prompt never takes the focus. Typing, moving away, Enter, Escape or waiting 8 seconds keeps the formatting; `Mod+Shift+Backspace` cleans it up; one undo brings it back. It does not show when cleaning up would change nothing.

:::callout{type="tip"}
Content copied from an `/ATE` editor, on this page or in another app, always keeps its formatting.
:::

## Choose what is kept

In `merge` mode, a few keys remove one kind of formatting:

| Key            | Default            | Removes, when `false`            |
| -------------- | ------------------ | -------------------------------- |
| `colors`       | `true`             | Text colors                      |
| `highlights`   | `true`             | Highlights and background colors |
| `fontFamilies` | With the font menu | Fonts                            |
| `fontSizes`    | With the size menu | Font sizes                       |

`fontFamilies` and `fontSizes` follow the font menus: if writers cannot see or change a font, it is not kept. A background color on pasted text becomes a highlight of that color; white and transparent backgrounds are dropped.

`blockStyles: true` also keeps the layout of blocks and tables: spacing, line height, borders and backgrounds of cells, column widths, Word's paragraph spacing included. It is `false` by default, and `true` in `prompt` mode so that Keep keeps the document as it was.

## Pasting Markdown

Plain text with Markdown syntax (headings, lists, tables, code fences, links…) is turned into formatted content, whether it comes from a `.md` file, a terminal, a chat or VS Code. Text without any Markdown is pasted line by line. `paste: { markdown: false }` turns this off.

## Images in pasted HTML

Images that the page cannot load (`file:`, `cid:`, `attachment:`, another site's `blob:`) are dropped instead of showing as broken. Base64 images go through your [upload handler](/docs/images) and are replaced by the hosted URL. Each dropped image emits `(pastedImageRejected)`.

## Your own last step

`transformHTML` runs after the cleanup, for every source, and returns the HTML to insert:

```typescript
config: AteEditorConfig = {
  paste: {
    // Keep images only when they were copied inside the editor
    transformHTML: (html, { source }) =>
      source === "editor" ? html : html.replace(/<img[^>]*>/g, ""),
  },
};
```

`source` is `"editor"`, `"office"` or `"external"`. If the function throws or returns something other than a string, the HTML is inserted unchanged.

Plain-text paste (`Mod+Shift+V`) skips all of this.
