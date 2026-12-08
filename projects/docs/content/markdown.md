# Lossless Markdown

`/ATE` integrates `@tiptap/markdown` natively for bidirectional **Markdown ↔ Editor** round-trips. Formats that Markdown has no syntax for (colors, highlights, alignment, resized images) fall back cleanly to inline HTML so nothing is ever lost.

## Importing & Exporting Markdown

```typescript
// Import Markdown into the editor
editorRef.setContent(markdownString, {
  contentType: "markdown",
  resetHistory: true,
});

// Export current document as Markdown
const markdown = editorRef.getContent("markdown");
```

:::callout{type="tip"}
In this documentation site, custom directives like `:::callout{type="tip"}` and `:::demo{feature="markdown"}` also survive a full Markdown → Editor → Markdown round-trip without loss.
:::

## Bidirectional Markdown Demo

:::demo{feature="markdown"}
:::
