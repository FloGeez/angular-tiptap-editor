# Tables Pro

`/ATE` ships spreadsheet-grade table capabilities out of the box — row and column handles, drag-and-drop reordering, typed column sorting, and multi-column filtering — all free and open source under MIT.

## Enabling Table Features

Each capability is opt-in so you keep full control over the UX:

```typescript
config: AteEditorConfig = {
  enableTableHandles: true, // Row, column & corner handles + drag reorder
  enableTableSort: true,    // Typed sorting (dates, numbers, text)
  enableTableFilter: true,  // Multi-column filters (ranges, checkboxes, search)
};
```

:::callout{type="info"}
Filters only hide rows visually on screen — your saved HTML and exported Markdown remain untouched, and while rows are filtered any structural edit that would affect hidden rows is safely guarded.
:::

## Interactive Table Demo

Hover any row or column edge to grab its handle (drag to reorder, or click for insert/delete/merge actions). Click any header menu to sort or filter columns:

:::demo{feature="tables"}
:::
