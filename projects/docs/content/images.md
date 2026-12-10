# Images

People add images from the toolbar, the `/` menu, by dropping a file or by pasting one. A selected image can be resized from its side handles or with the Small, Medium and Large buttons, aligned, replaced or downloaded.

:::demo{feature="images"}
:::

## Upload to your server

By default an image is stored in the document as base64. To store a URL instead, give the editor an upload function. It runs for every file, whether picked, dropped or pasted:

```typescript
import { AteImageUploadHandler } from "@flogeez/angular-tiptap-editor";

uploadHandler: AteImageUploadHandler = async ctx => {
  const body = new FormData();
  body.append("image", ctx.file);

  const response = await fetch("/api/upload", { method: "POST", body });
  const { url } = await response.json();
  return { src: url };
};
```

```html
<angular-tiptap-editor [imageUploadHandler]="uploadHandler" />
```

`ctx` also gives you `width`, `height`, `type` and `base64`. The handler can return a `Promise` or an `Observable`, so `HttpClient` works too.

## Limit file types and sizes

Before your handler runs, each file is checked against `imageUpload.allowedTypes` and `imageUpload.maxSize` (in MB, 5 by default). A file that fails is not inserted, and `(imageRejected)` tells you why: `invalid-type`, `too-large` or `upload-failed`.

```html
<angular-tiptap-editor (imageRejected)="notify($event.reason)" />
```

Images inside pasted HTML follow their own path: see [Pasting from Word & other apps](/docs/paste) and [Outputs & events](/docs/api-outputs).

## Image sizes

The Small, Medium and Large buttons set 300, 500 and 800 px. Change any of them with `imageSizes`. A number is a width in pixels; a percentage is a share of the width of the block holding the image, so the three sizes stay distinct on narrow editors.

```typescript
config: AteEditorConfig = {
  imageSizes: { small: "33%", medium: "66%", large: "100%" },
};
```

## Resize several images at once

With `enableImageMultiSelect: true`, Ctrl + click (Cmd + click on macOS) adds an image to the selection. Dragging a side handle then gives every selected image the same width, each keeping its own proportions, and the size, alignment and delete buttons apply to all of them. One undo restores them all.

## Images behind authentication

When images need a token to load, a plain `<img src>` cannot show them. `imageSrcResolver` lets you fetch each image yourself and display a `blob:` URL, while the document keeps the original URL:

```typescript
private readonly http = inject(HttpClient);
private readonly blobUrls = new Map<string, Observable<string>>();

imageSrcResolver: AteImageSrcResolver = src => {
  if (!this.blobUrls.has(src)) {
    this.blobUrls.set(
      src,
      this.http.get(src, { responseType: "blob" }).pipe(
        map(blob => URL.createObjectURL(blob)),
        shareReplay(1)
      )
    );
  }
  return this.blobUrls.get(src)!;
};
```

```html
<angular-tiptap-editor [imageSrcResolver]="imageSrcResolver" [content]="content" />
```

- The resolver runs for every image, so return `src` unchanged for the URLs you do not handle. It may return a `string`, a `Promise` or an `Observable`.
- If it fails or returns an empty string, the original URL is shown.
- `getHTML()`, the exports, copy and paste always keep the original URL.
- The editor never revokes the URLs you return: revoke them yourself, for example in `ngOnDestroy`.
- Pass a stable function, like the class field above. An arrow function recreated on every change detection re-resolves every image each time.
- Setting the resolver later, once a token is available, re-resolves the images already shown.

## Add buttons to the image menu

`imageBubbleMenu.custom` adds your own buttons before the delete button. `command` runs with the image selected:

```typescript
config: AteEditorConfig = {
  imageBubbleMenu: {
    custom: [
      {
        key: "editAlt",
        label: "Edit alt text",
        icon: "edit",
        command: editor => {
          const current = editor.getAttributes("resizableImage")["alt"] || "";
          const next = window.prompt("Alt text", current);
          if (next !== null) {
            editor.chain().focus().updateAttributes("resizableImage", { alt: next }).run();
          }
        },
      },
    ],
  },
};
```
