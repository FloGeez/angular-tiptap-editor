# Getting Started

`@flogeez/angular-tiptap-editor` (`/ATE`) is a Signal-based rich-text editor for **Angular 18+**, built directly on **Tiptap v3** with `ChangeDetectionStrategy.OnPush` and zero jQuery or legacy dependencies.

:::callout{type="tip"}
This entire documentation page is written in Markdown and rendered by `/ATE` itself. Click **Edit page in /ATE** above to edit it live and inspect the lossless Markdown round-trip.
:::

## Installation

Install the package from npm:

```bash
npm install @flogeez/angular-tiptap-editor
```

Add the library stylesheet to your `angular.json`:

```json
{
  "styles": [
    "node_modules/@flogeez/angular-tiptap-editor/styles/index.css"
  ]
}
```

## Global Setup

Register the editor provider in `app.config.ts`. Optionally enable the built-in stroke icon set (`ATE_STROKE_ICONS`):

```typescript
import { ApplicationConfig } from "@angular/core";
import { provideAteEditor, provideAteIcons, ATE_STROKE_ICONS } from "@flogeez/angular-tiptap-editor";

export const appConfig: ApplicationConfig = {
  providers: [
    provideAteEditor(),
    provideAteIcons(ATE_STROKE_ICONS),
  ],
};
```

## Basic Usage

Drop `<angular-tiptap-editor>` into any standalone component or Angular Reactive Form (`[formControl]` / `formControlName`):

```typescript
import { Component } from "@angular/core";
import { AngularTiptapEditorComponent } from "@flogeez/angular-tiptap-editor";

@Component({
  selector: "app-article-editor",
  standalone: true,
  imports: [AngularTiptapEditorComponent],
  template: `<angular-tiptap-editor [(content)]="html" />`,
})
export class ArticleEditorComponent {
  html = "<p>Hello from /ATE!</p>";
}
```

## Live Preview

:::demo{feature="notion"}
:::
