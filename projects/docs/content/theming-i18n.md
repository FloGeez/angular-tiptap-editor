# Theming, Icons & i18n

`/ATE` adapts to your design system through CSS custom properties, ships inline SVG icons with zero icon-font requirement, and includes 6 built-in locales.

## CSS Variables & Dark Mode

Override any `--ate-*` token at `:root` or on a single editor host. Dark mode activates automatically when `.dark` or `[data-theme="dark"]` is present:

```css
:root {
  --ate-primary: #2563eb;
  --ate-border-radius: 10px;
  --ate-task-checkbox-color: #2563eb;
  --ate-link-color: #1d4ed8;
}
```

## Built-in Stroke Icons & Custom Icons

Switch every library icon to the stroke set with one provider, or register your own SVG keys:

```typescript
providers: [
  provideAteEditor(),
  provideAteIcons(ATE_STROKE_ICONS),
]
```

## Per-Instance Internationalization

English (`en`), French (`fr`), German (`de`), Italian (`it`), Portuguese (`pt`), and Spanish (`es`) are built in. Set `locale` globally via `AteI18nService` or per-instance in `[config]` without affecting other editors on the page.

:::callout{type="info"}
Extend or override any translation string at runtime using `AteI18nService.addTranslations()`.
:::

## Live Locale & Theme Demo

:::demo{feature="theming"}
:::
