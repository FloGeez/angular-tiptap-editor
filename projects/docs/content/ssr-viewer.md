# Displaying saved content

Pages that only show content, such as a published article or a preview, do not need an editor. `<ate-content-viewer>` renders saved HTML with the same typography, lists, tables, code blocks and columns as the editor, without loading Tiptap or ProseMirror. It works with server-side rendering and prerendering.

```typescript
import { AteContentViewerComponent } from "@flogeez/angular-tiptap-editor";

@Component({
  imports: [AteContentViewerComponent],
  template: `<ate-content-viewer [html]="article.html" />`,
})
export class ArticlePageComponent {}
```

## Inputs

| Input     | Type                  | Default   | Description                                  |
| --------- | --------------------- | --------- | -------------------------------------------- |
| `html`    | `string`              | `""`      | The HTML to display, as saved by the editor  |
| `theme`   | `"light"` or `"dark"` | Inherited | Forces a theme instead of following the page |
| `trusted` | `boolean`             | `false`   | Skips Angular's sanitizer                    |

## Sanitizing

By default the HTML goes through Angular's sanitizer, which removes scripts and event handlers, and also inline styles such as colors and fonts. Set `trusted` only for HTML you produced yourself or cleaned on your server: it keeps the styles, and also anything harmful the HTML contains.

## Same look as the editor

The viewer reads the same `--ate-*` variables as the editor (see [Theming](/docs/theming-i18n)), so a page styled once looks the same while editing and while reading.

:::callout{type="tip"}
These docs use it: each page is first prerendered with `<ate-content-viewer>`, then the editor takes over once the page has loaded.
:::
