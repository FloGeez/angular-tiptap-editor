# Fonts & sizes

Two menus let writers change the font and the size of the selected text. Both are off by default; turn them on in the toolbar, the bubble menu, or both:

```typescript
config: AteEditorConfig = {
  toolbar: { fontFamily: true, fontSize: true },
  bubbleMenu: { fontFamily: true, fontSize: true },
};
```

:::demo{feature="fonts"}
:::

## Font family

An **Aa** button, drawn in the font of the selection, opens a grid of fonts, each name drawn in its own font. **Default** removes the font, so the text uses the editor's font, inherited from your app. A font missing from the list, pasted from Word for instance, shows as an extra choice.

## Font size

At rest the control reads `− 16 +`. Hovering it shows the neighbouring sizes; a click on one makes the selection one pixel larger or smaller, holding repeats, and dragging scrolls through the sizes. A click in the middle opens a row of sizes, a slider and a field to type any size.

`Mod+Shift+.` and `Mod+Shift+,` make the selection one pixel larger or smaller while the size menu is on, as in Google Docs.

With nothing selected, the font or size applies to the text typed next.

## Your own list

```typescript
config: AteEditorConfig = {
  fonts: {
    families: [
      { label: "Inter", value: "Inter, sans-serif" }, // label shown, CSS font-family applied
      { label: "Georgia", value: "Georgia, serif" },
    ],
    sizes: ["12px", "14px", "16px", "20px", "28px"], // any CSS length
  },
};
```

The defaults are `ATE_DEFAULT_FONT_FAMILIES` (8 web-safe fonts) and `ATE_DEFAULT_FONT_SIZES` (12 to 64 px).

:::callout{type="warning"}
The editor does not load fonts. List only the fonts your app loads or that people have on their system.
:::

Fonts and sizes are saved as inline styles (`<span style="font-family: …; font-size: …">`). They are kept when loading HTML, and kept on paste while the matching menu is shown (see [Pasting from Word & other apps](/docs/paste)).
