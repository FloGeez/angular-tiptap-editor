# Tables

Tables work out of the box: insert one from the toolbar or with `/table`, then add rows, merge cells and resize columns. Three options turn them into something closer to a spreadsheet: sorting, filtering and handles. They are off by default and work alone or together.

```typescript
config: AteEditorConfig = {
  enableTableSort: true, // sort rows by a column
  enableTableFilter: true, // filter rows by a column
  enableTableHandles: true, // pick a row or a column, then act on it
};
```

:::demo{feature="tables"}
:::

## Sort rows

With `enableTableSort`, each header cell of a table that has a header row gets a menu that sorts the rows below it, ascending or descending.

- The editor reads the type of the column from its values: dates (`dd/mm/yyyy` or `yyyy-mm-dd`), numbers (with thousands separators, currency symbols or `%`) or text, compared without case or accents.
- Values with a leading zero, or all of the same length, such as ids and postal codes, are sorted as text.
- When a column does not settle the decimal separator, it follows the editor's language: `1.500` is 1500 in Portuguese and 1.5 in English.
- Empty cells go last, the header row never moves, and one undo restores the previous order.
- A table with a cell spanning several rows cannot be sorted.

Sorting changes the document: the new order is saved. From code:

```typescript
editor.commands.sortTableColumn(1, "desc"); // 2nd column of the table holding the selection
editor.commands.sortTableColumn(0, "asc", tablePos); // 1st column of the table at tablePos
```

## Filter rows

With `enableTableFilter`, the same column menu filters the rows. The filter depends on the values of the column:

| Column holds                 | Filter offered                                 |
| ---------------------------- | ---------------------------------------------- |
| Dates                        | A range from one day to another, both included |
| Numbers                      | A minimum and a maximum, both included         |
| Text with 20 values or fewer | A checkbox per value, with its number of rows  |
| Other text                   | A search box, without case or accents          |

Filters of several columns combine. A bar above the table says how many rows are shown, with a button to clear the filters.

:::callout{type="info"}
A filter only hides rows on screen. It is not saved, not exported and not part of the undo history, so `getHTML()` and the Markdown export are the same with or without it.
:::

While rows are hidden, editing only reaches the visible ones: copy, cut, paste, typing and Delete skip the hidden rows, the arrow keys and Tab jump over them, and actions that would change a hidden row (deleting a column, merging across rows…) are disabled with the reason shown. From code:

```typescript
editor.commands.setTableColumnFilter(1, { kind: "values", values: ["Paris", ""] });
editor.commands.setTableColumnFilter(2, { kind: "number", min: 10, max: null });
editor.commands.setTableColumnFilter(3, { kind: "date", from: "2026-01-01", to: "2026-01-31" });
editor.commands.setTableColumnFilter(0, { kind: "text", query: "cafe" });
editor.commands.setTableColumnFilter(0, null); // removes the filter of the 1st column
editor.commands.clearTableFilters();
editor.commands.revealTableRow(pos); // removes the filters hiding the row at pos
```

## Row and column handles

With `enableTableHandles`, hovering a table shows a `⋮⋮` handle for the row and the column under the pointer, and one for the whole table. You pick what to change first, then act on it, instead of a menu opening on every click.

- The row handle opens: Insert above, Insert below, Merge or Split cells when they apply, Delete row.
- The column handle opens: Sort and Filter (when those options are on), Insert left, Insert right, Merge or Split cells, Delete column.
- The table handle switches the header row and header column on or off, and deletes the table.
- `+` between two handles inserts a row or a column there.
- Dragging a row or column handle moves it. Escape cancels.
- Hovering Delete paints what is about to go; hovering Insert draws a line where the new row or column will appear.

The handles replace the table and cell bubble menus. To remove an action, set its key to `false` in `tableBubbleMenu` or `cellBubbleMenu`:

```typescript
config: AteEditorConfig = {
  enableTableHandles: true,
  tableBubbleMenu: { deleteTable: false },
  cellBubbleMenu: { splitCell: false },
};
```

Everything works from the keyboard: `Shift+F10` in a cell focuses its row handle, Tab moves between handles, Enter opens a menu and Escape goes back to the text.

## Restyle the handles

| Token                                     | Used for                                        |
| ----------------------------------------- | ----------------------------------------------- |
| `--ate-table-handle-background`           | Handles and `+` buttons                         |
| `--ate-table-handle-border-color`         | Their border                                    |
| `--ate-table-handle-color`                | Their icon                                      |
| `--ate-table-handle-active-background`    | A hovered handle, or one with its menu open     |
| `--ate-table-handle-active-color`         | Its icon                                        |
| `--ate-table-preview-remove-background`   | What is about to be deleted                     |
| `--ate-table-preview-remove-border-color` | Its outline                                     |
| `--ate-table-preview-insert-color`        | The line where a row or column will be inserted |
| `--ate-table-drag-source-background`      | The row or column being dragged                 |
| `--ate-table-drag-ghost-background`       | The ghost that follows the pointer              |

## Cell backgrounds and table borders

Tables support theme-aware cell background tints (`gray`, `accent`, `blue`, `green`, `amber`, `red`, `purple`, or any custom CSS color) and table border layouts (`all`, `horizontal`, `outer`, `none`) with custom border colors (`muted`, `strong`, `primary`, `blue`, `green`, `amber`, `red`, `purple`, or any custom CSS color).

- **From the UI**: use the Background swatches in row/column handle menus, cell range bars, or the table bubble menu, and the Borders controls in the table handle menu or table bubble menu.
- **From code**: call `editor.commands.setCellBackgroundColor("accent")`, `editor.commands.setTableBorderStyle("horizontal")`, and `editor.commands.setTableBorderColor("primary")`.
- **Rendering & Markdown**: styling renders identically in `<ate-content-viewer>` and automatically switches between light and dark theme tokens (`--ate-table-cell-bg-*` and `--ate-table-border-*`). Styled tables serialize as HTML during Markdown export so their appearance round-trips cleanly.
