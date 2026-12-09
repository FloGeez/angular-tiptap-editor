# Images & Media

`/ATE` includes a resizable image node with aspect-ratio locking, percentage size presets, multi-image batch resizing, custom bubble menu actions, and pluggable upload handlers.

## Configuration

```typescript
config: AteEditorConfig = {
  enableImageMultiSelect: true,
  imageSizes: { small: "33%", medium: "66%", large: "100%" },
  imageBubbleMenu: {
    custom: [
      {
        key: "editAlt",
        label: "Edit Alt Text",
        icon: "edit",
        command: editor => {
          const current = editor.getAttributes("resizableImage")["alt"] || "";
          const next = window.prompt("Alt text:", current);
          if (next !== null) {
            editor
              .chain()
              .focus()
              .updateAttributes("resizableImage", { alt: next })
              .run();
          }
        },
      },
    ],
  },
};
```

:::callout{type="tip"}
Hold **Ctrl** (or **Cmd** on macOS) and click multiple images to select them together — dragging a side handle resizes every selected image to the same width in a single undo step.
:::

## Custom Uploader & Auth Resolver

Avoid storing base64 strings by supplying `[imageUploadHandler]` for toolbar uploads, drag-and-drop, and clipboard pastes. When images live behind authenticated APIs, use `[imageSrcResolver]` to display a `blob:` URL while keeping the original `src` in the saved HTML.

## Interactive Media Demo

:::demo{feature="images"}
:::
