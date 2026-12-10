# Markdown

The editor reads and writes Markdown with the official `@tiptap/markdown` extension. What Markdown has no syntax for, such as colors, alignment or a resized image, is written as inline HTML, which the editor reads back. Nothing is lost on the way.

:::demo{feature="markdown"}
:::

## Load and export

```typescript
// Load Markdown, and start a fresh undo history
editorRef.setContent(markdown, { contentType: "markdown", resetHistory: true });

// Export the document
const markdown = editorRef.getContent("markdown");
```

`editorRef` is the component itself, or the reference you get from the [registry](/docs/programmatic-control).

## What becomes what

| In the editor                                                                    | In the Markdown                                 |
| -------------------------------------------------------------------------------- | ----------------------------------------------- |
| Headings, bold, italic, links, lists, quotes, rules                              | Standard Markdown                               |
| Task lists, tables, code blocks                                                  | GitHub-flavored Markdown                        |
| Highlight                                                                        | `==text==`                                      |
| An image at its natural size                                                     | `![alt](src "title")`                           |
| A resized or aligned image                                                       | `<img>` with its width, height and alignment    |
| A paragraph with a color, an alignment, a font, a size, superscript or subscript | That paragraph as HTML, the rest stays Markdown |
| Columns                                                                          | The row as HTML                                 |

GitHub and most Markdown renderers display the HTML parts as intended.

## Configure the extension

Pass your own instance in `tiptapExtensions` to change its options. It replaces the built-in one:

```typescript
import { Markdown } from "@tiptap/markdown";

config: AteEditorConfig = {
  tiptapExtensions: [Markdown.configure({ indentation: { style: "space", size: 4 } })],
};
```

If you replace the paragraph or heading node, extend the exported `AteParagraph` and `AteHeading` to keep the HTML fallback. The community `tiptap-markdown` package uses the same extension name, so it replaces `@tiptap/markdown` the same way.

:::callout{type="tip"}
These docs are Markdown files. Click **View Markdown** at the top of the page to see what this page saves to.
:::
