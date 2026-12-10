# Installation

`/ATE` is a rich-text editor for Angular 18 and later, built on Tiptap 3. You add one component to a template and get a toolbar, a `/` menu, tables, images and Markdown export. It is MIT licensed, with no API key and no paid tier.

:::callout{type="tip"}
This page is a document open in `/ATE`. Click **Edit page** above to change it, then **View Markdown** to see the Markdown it saves to.
:::

## Install the package

```bash
npm install @flogeez/angular-tiptap-editor
```

Then add the stylesheet to the `styles` array of `angular.json`:

```json
{
  "styles": ["node_modules/@flogeez/angular-tiptap-editor/styles/index.css"]
}
```

## Register the provider

Add `provideAteEditor()` to the providers of your application, in `app.config.ts`:

```typescript
import { ApplicationConfig } from "@angular/core";
import { provideAteEditor } from "@flogeez/angular-tiptap-editor";

export const appConfig: ApplicationConfig = {
  providers: [provideAteEditor()],
};
```

## Render your first editor

Import `AngularTiptapEditorComponent`, pass the initial content with `[content]` and listen to `(contentChange)`. Both are HTML:

```typescript
import { Component } from "@angular/core";
import { AngularTiptapEditorComponent } from "@flogeez/angular-tiptap-editor";

@Component({
  selector: "app-article-editor",
  standalone: true,
  imports: [AngularTiptapEditorComponent],
  template: `<angular-tiptap-editor [content]="html" (contentChange)="html = $event" />`,
})
export class ArticleEditorComponent {
  html = "<p>Hello!</p>";
}
```

That is the whole setup. The editor below uses the same component, without its toolbar:

:::demo{feature="notion"}
:::

## Icons

Every icon the editor uses ships as inline SVG, so you do not need an icon font. To switch to the thinner `/ATE` stroke set, add one provider:

```typescript
import {
  provideAteEditor,
  provideAteIcons,
  ATE_STROKE_ICONS,
} from "@flogeez/angular-tiptap-editor";

providers: [provideAteEditor(), provideAteIcons(ATE_STROKE_ICONS)];
```

To use your own icons, see [Theming, icons & languages](/docs/theming-i18n).

## Next steps

- [Configuration](/docs/configuration): choose the toolbar, the menus and the look of the editor.
- [Reactive forms](/docs/forms): use the editor as a form field.
- [Inputs](/docs/api-inputs): every option, with its default value.
