# Office & External Paste

Pasting from **Microsoft Word**, **Excel**, **Google Docs**, or web pages usually breaks rich-text editors with bloated inline markup or lost table widths. `/ATE` cleans and preserves structure automatically, with an optional interactive paste prompt.

## Paste Modes

Configure `paste.office` and `paste.external` independently:

- `merge` *(default)* — keeps text colors and structure while blocks adopt your editor's layout.
- `clean` — drops colors, highlights, fonts, and sizes while preserving headings, lists, tables, links, bold, and italic.
- `prompt` — pastes with source layout and displays a non-intrusive **Keep | Merge | Clean up** bar without stealing focus.

```typescript
config: AteEditorConfig = {
  paste: {
    office: "prompt",
    external: "prompt",
  },
};
```

:::callout{type="tip"}
Pasting raw Markdown from VS Code or GitHub is also parsed automatically (`paste.markdown: true` by default).
:::

## Try the Paste Prompt

:::demo{feature="paste"}
:::
