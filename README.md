<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo/svg/logo-keys-dark.svg">
    <img src="assets/logo/svg/logo-keys.svg" alt="/ATE — Angular Tiptap Editor" height="72">
  </picture>
</p>

# Angular Tiptap Editor

A modern, customizable Angular rich-text editor built on **Tiptap v3** — native Signals, `OnPush`, zoneless, with a polished Notion-like UX out of the box.

[![NPM Version](https://img.shields.io/npm/v/@flogeez/angular-tiptap-editor?style=for-the-badge&logo=npm)](https://www.npmjs.com/package/@flogeez/angular-tiptap-editor) [![NPM Downloads](https://img.shields.io/npm/dm/@flogeez/angular-tiptap-editor?style=for-the-badge&logo=npm)](https://www.npmjs.com/package/@flogeez/angular-tiptap-editor) [![Demo](https://img.shields.io/badge/Demo-Live-brightgreen?style=for-the-badge&logo=google-chrome)](https://flogeez.github.io/angular-tiptap-editor/) [![Try it on StackBlitz](https://img.shields.io/badge/Try%20it-StackBlitz-blue?style=for-the-badge&logo=stackblitz)](https://stackblitz.com/edit/angular-tiptap-editor)

<p align="center">
  <img src="assets/demo/demo.gif" alt="Angular Tiptap Editor demo: slash commands, Markdown shortcuts, Notion mode, dark mode, block controls, bubble menu and table of contents" width="800">
</p>

---

## Why ATE?

- 📎 **Office-ready**: Paste from Word and Excel and keep clean HTML, with fine-grained control over what is preserved (colors, highlights, `transformHTML` hook).
- 🧩 **Angular components inside your content**: Embed any Angular component as an interactive editor node.
- ✨ **Notion-grade UX, no assembly required**: Slash commands (`/`), context-aware bubble menus, drag handle, "Turn into" menu, and table of contents.

## ✨ Features

- ⚡ **Modern Angular**: Native Signals, `ChangeDetectionStrategy.OnPush`, zoneless, standalone. Angular 18+.
- 📊 **Table Power**: Cell selection and merging, sorting and filtering by column, and opt-in row/column handles.
- 📋 **Table of Contents**: Notion-style floating or inline TOC component with level-adapted dash collapse.
- ✅ **Task Lists**: GFM-style checklists with nested sub-tasks, `/` slash command, optional toolbar button, and themable checkbox CSS tokens.
- 🖼️ **Media**: Image resizing, auto-compression, custom uploaders, and authenticated URL resolution.
- 🗂️ **Global Editor Registry**: Centralized `AteEditorRegistry` service to track, control, and switch between multi-editor instances.
- 🌍 **Built-in i18n**: English, French, German, Italian, Brazilian Portuguese, and Spanish out of the box.
- 🎨 **Highly Customizable**: Configure toolbars, bubble menus, slash commands, and icons; theme with CSS variables; dark mode built in.
- 🛠️ **Extensible**: Add any custom Tiptap extension and reactive state calculators.

## 📦 Installation

```bash
npm install @flogeez/angular-tiptap-editor
```

> [!NOTE]
> `v3` uses Tiptap v3. To stay on Tiptap v2, install `^2.4.1`.

Add the styles to your `angular.json`:

```json
{
  "styles": ["node_modules/@flogeez/angular-tiptap-editor/styles/index.css"]
}
```

> Icons are bundled as inline SVGs — no icon font is required. See [Customizing Icons](#icons) below if you want to override or add icons.

## 🚀 Quick Start

### 1. Global Setup

Initialize the library in `app.config.ts`:

```typescript
export const appConfig: ApplicationConfig = {
  providers: [provideAteEditor()],
};
```

### 2. Basic Usage

```typescript
import { AngularTiptapEditorComponent } from "@flogeez/angular-tiptap-editor";

@Component({
  selector: "app-example",
  standalone: true,
  imports: [AngularTiptapEditorComponent],
  template: `<angular-tiptap-editor
    [content]="content"
    (contentChange)="onContentChange($event)" />`,
})
export class ExampleComponent {
  content = "<p>Hello World!</p>";
  onContentChange(html: string) {
    console.log(html);
  }
}
```

### 3. Reactive Forms Integration

```typescript
import { FormControl, ReactiveFormsModule } from "@angular/forms";

@Component({
  standalone: true,
  imports: [AngularTiptapEditorComponent, ReactiveFormsModule],
  template: `<angular-tiptap-editor [formControl]="contentControl" />`,
})
export class FormComponent {
  contentControl = new FormControl("<p>Initial content</p>");
}
```

## ⚙️ Configuration

The editor is fully configurable via the `[config]` input:

```typescript
editorConfig: AteEditorConfig = {
  locale: "fr",
  placeholder: "Commencez à rédiger...",
  toolbar: { ...ATE_DEFAULT_TOOLBAR_CONFIG, highlight: true },
  slashCommands: { heading1: true, table: true },
};
```

| Input        | Type              | Description                        |
| ------------ | ----------------- | ---------------------------------- |
| `[config]`   | `AteEditorConfig` | Global config object (recommended) |
| `[content]`  | `string`          | Initial HTML content               |
| `[editable]` | `boolean`         | Read-only toggle                   |
| `[disabled]` | `boolean`         | Disabled toggle                    |

_See the [API reference](./API.md) for the full list of inputs and configuration options._

## 🧩 Advanced Features

### Image Upload Handler

Avoid base64 by providing a custom uploader (S3, Cloudinary, etc.). The same handler is used for all file-based image insertions: toolbar picker, drag-and-drop, and clipboard paste.

```typescript
uploadHandler: AteImageUploadHandler = ctx => {
  return this.http.post<any>("/api/upload", ctx.file).pipe(map(res => ({ src: res.url })));
};
```

### Image URL Resolver

Images behind authentication? Use `[imageSrcResolver]` (or `imageSrcResolver` in `[config]`) to display a resolved URL (e.g. a `blob:` fetched with a token) while keeping the original `src` in the document. See [Images Behind Authentication](./ADVANCED.md#images-behind-authentication-imagesrcresolver).

---

### 🚀 More Advanced Capabilities

Looking for deeper integration patterns? Explore the **[Advanced Usage Guide](./ADVANCED.md)**:

- 🧩 **[Custom Angular Nodes](./ADVANCED.md#-embedding-angular-components-angular-nodes)**: Embed any Angular component as an interactive editor node.
- 📋 **[Table of Contents](./ADVANCED.md#-table-of-contents-component-atetableofcontentscomponent)**: Responsive, Notion-style floating or inline TOC.
- 🗂️ **[Global Editor Registry](./ADVANCED.md#-global-editor-registry-ateeditorregistry)**: Track and control multi-editor instances via DI.
- ⚡ **[Programmatic Control](./ADVANCED.md#-programmatic-control-with-ateeditorcommandsservice)**: Execute commands remotely via `AteEditorCommandsService`.
- 🔁 **[Turn Into](./ADVANCED.md#-turn-into)**: Notion-style menu to turn blocks into text, a heading, a list, a quote, or a code block from the bubble menu or drag handle.
- ⌨️ **[Custom Slash Commands](./ADVANCED.md#%EF%B8%8F-custom-slash-commands)**: Add custom actions and templates to the `/` menu.
- 🛠️ **[Tiptap Extensions & State Calculators](./ADVANCED.md#%EF%B8%8F-custom-tiptap-extensions)**: Extend the schema and add custom reactive state.

## 🌍 i18n, 🎨 Styling & Icons

- **Languages**: English (`en`), French (`fr`), German (`de`), Italian (`it`), Portuguese (`pt`, Brazilian wording), and Spanish (`es`) built in. Detects browser language automatically (regional tags like `pt-BR` or `es-MX` resolve to their language). Set `locale` on a single editor (input or config) to translate that instance only, or extend with `AteI18nService.addTranslations()`.
- **Styling**: Customize via CSS variables (e.g., `--ate-primary`, `--ate-border-radius`, etc.). Links follow `--ate-primary` and `--ate-primary-hover` by default, or can be overridden independently with `--ate-link-color` and `--ate-link-hover-color`.
- **Dark Mode**: Works natively by adding `.dark` or `[data-theme="dark"]`.

### Icons

The library ships every icon it uses as inline SVG ([Material Symbols](https://fonts.google.com/icons), Apache 2.0) — no icon font is required.

To use **any** Material Symbols name in your own toolbar items, bubble menus, or slash commands, load the font so unregistered names fall back to it:

```json
"node_modules/@fontsource/material-symbols-outlined/index.css"
```

Library icons are keyed by what they do (`bold`, `heading1`, `bulletList`, `link`, `unsetLink`, `addRowBefore`, `mergeCells`, `deleteTable`, `undo`… — see `AteIconName`). Override any of them, switch to the built-in `/ATE` stroke set (`ATE_STROKE_ICONS`), or register your own icons via `provideAteIcons` at bootstrap (or `inject(AteIconRegistry).register(...)` at runtime):

```typescript
providers: [
  provideAteEditor(),
  provideAteIcons(ATE_STROKE_ICONS), // or pass a custom AteIcons map:
  provideAteIcons({
    bold: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="…"/></svg>', // full <svg>: any viewBox, keeps its own fill/stroke
    rocket: '<path d="…"/>', // inner markup: Material Symbols viewBox (0 -960 960 960), filled with currentColor
  }),
];
```

Custom toolbar items, bubble menu items, and slash commands can then use `icon: "rocket"`. Icons are sized to `1em` — use `currentColor` in custom `<svg>` elements so they inherit text color, and use `<ate-icon name="…" />` to render them in your own components.

## 🔧 Development

```bash
npm install
npm run build:lib  # Build library
npm start          # Run demo
```

## 📝 License

MIT License — see [LICENSE](LICENSE) for details.

## 🤝 Contributing

Contributions are welcome! See [CONTRIBUTING.md](./CONTRIBUTING.md) for setup, checks, and conventions.

## 🔗 Links

- 📖 [Tiptap Documentation](https://tiptap.dev/)
- 📦 [NPM Package](https://www.npmjs.com/package/@flogeez/angular-tiptap-editor)
- 🚀 [Live Demo](https://flogeez.github.io/angular-tiptap-editor/)
- 🐛 [Report Issues / Feature Requests](https://github.com/FloGeez/angular-tiptap-editor/issues)

Made with ❤️ by [FloGeez](https://github.com/FloGeez)
