# Columns

Columns let writers put blocks side by side: a comparison, a before and after, a short text next to an image. A row holds 2 to 4 columns, each column holds any blocks, and on screens narrower than 768 px the columns stack.

```typescript
config: AteEditorConfig = {
  enableColumns: true,
  blockControls: "inside", // optional: lets writers drag blocks into columns
};
```

:::demo{feature="columns"}
:::

## Create columns

- Type `/2col`, `/3col` or `/4col` on an empty line.
- With `blockControls` on, drag a block by its handle to the left or right edge of another block: the two end up side by side.

## Change the layout

- Drag the line between two columns to resize them. Each column stays between 15% and 85% of the row.
- Double-click that line to make the columns equal again.
- When a column is emptied of its last block, the row closes around the remaining columns. A row left with one column turns back into normal blocks.

From code:

```typescript
editor.commands.insertColumns(3); // a row of 3 equal columns
editor.commands.addLayoutColumnAfter(); // max 4 columns
editor.commands.addLayoutColumnBefore();
editor.commands.deleteLayoutColumn();
editor.commands.equalizeColumns();
editor.commands.unsetColumns(); // back to normal blocks
```

## In the saved HTML

A row is a `<div data-ate-columns>` holding one `<div data-ate-column>` per column. Markdown has no syntax for columns, so the Markdown export writes the row as HTML and reads it back as columns. [`<ate-content-viewer>`](/docs/ssr-viewer) displays them, stacking included.

The space between columns is the `--ate-columns-gap` token (1.5rem by default).
