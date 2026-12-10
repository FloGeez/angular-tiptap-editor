# Theming, icons & languages

The editor takes its look from CSS variables, so it can match your design system without overriding its internals. It ships its icons as inline SVG and speaks six languages.

## CSS variables

Every color, radius and spacing is an `--ate-*` variable. Set them on `:root` for every editor, or on one editor's host element:

```css
:root {
  --ate-primary: #2563eb;
  --ate-border-radius: 10px;
  --ate-link-color: #1d4ed8;
  --ate-task-checkbox-color: #2563eb;
}

.release-notes angular-tiptap-editor {
  --ate-primary: #0f766e;
}
```

Links follow `--ate-primary` unless you set `--ate-link-color` and `--ate-link-hover-color`.

## Dark mode

The editor turns dark when `.dark` or `[data-theme="dark"]` is on one of its parents, so it follows your app's own switch. To force it, set `theme: "dark"`, `"light"` or `"auto"` in the config.

## Icons

Library icons are named by what they do, not by what they draw: `bold`, `heading1`, `link`, `mergeCells`, `undo`… (the `AteIconName` type lists them all). Switch to the `/ATE` stroke set, or replace any icon, with `provideAteIcons`:

```typescript
providers: [
  provideAteEditor(),
  provideAteIcons(ATE_STROKE_ICONS),
  provideAteIcons({
    bold: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">…</svg>',
    rocket: '<path d="…"/>', // inner markup uses the Material Symbols viewBox (0 -960 960 960)
  }),
];
```

Icons you register can be used by name in your toolbar items, menu items and slash commands, and in your own templates with `<ate-icon name="rocket" />`. Use `currentColor` so they follow the text color. To register icons after startup, use `inject(AteIconRegistry).register()`.

To use any Material Symbols name without registering it, load the font: names the registry does not know fall back to it.

```json
"styles": ["node_modules/@fontsource/material-symbols-outlined/index.css"]
```

## Languages

English (`en`), French (`fr`), German (`de`), Italian (`it`), Brazilian Portuguese (`pt`) and Spanish (`es`) are built in. The editor picks the browser's language; regional tags like `pt-BR` or `es-MX` resolve to their language.

Set `locale` on one editor to translate that editor only. The others on the page keep theirs:

```typescript
config: AteEditorConfig = { locale: "de" };
```

:::demo{feature="theming"}
:::

To change the language of every editor, or add and override strings, use `AteI18nService` and its `addTranslations()` method.
