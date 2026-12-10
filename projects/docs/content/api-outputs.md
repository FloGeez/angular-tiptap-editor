# Outputs & events

Outputs of `<angular-tiptap-editor>`.

| Output                | Payload                   | Emitted when                                |
| --------------------- | ------------------------- | ------------------------------------------- |
| `contentChange`       | `string`                  | The content changes, with the new HTML      |
| `editorCreated`       | `Editor`                  | The Tiptap editor is ready                  |
| `editorUpdate`        | `{ editor, transaction }` | Any change to the document or the selection |
| `editorFocus`         | `{ editor, event }`       | The editor gets the focus                   |
| `editorBlur`          | `{ editor, event }`       | The editor loses the focus                  |
| `editableChange`      | `boolean`                 | The edit toggle button is clicked           |
| `imageUploaded`       | `AteImageUploadResult`    | An image was uploaded and inserted          |
| `imageRejected`       | `AteImageRejection`       | An image file was not inserted              |
| `pastedImageRejected` | `AtePastedImageRejection` | An image inside pasted HTML was dropped     |

## Rejected images

Two outputs report images that were not inserted, depending on where they came from.

`imageRejected` is about **files**: picked from the toolbar or the menus, dropped, pasted as a file, or passed to `uploadImage()`. You get the `File` back.

`pastedImageRejected` is about **`<img>` tags inside pasted HTML**, from Notion, Google Docs, Word or a web page. You get the `src` back.

```typescript
type AteImageValidationReason = "invalid-type" | "too-large";
type AteImageSource = "paste" | "drop" | "picker" | "api";

interface AteImageRejection {
  reason: AteImageValidationReason | "upload-failed";
  file: File;
  source: AteImageSource;
}

interface AtePastedImageRejection {
  reason: "unreachable" | AteImageValidationReason | "upload-failed";
  src: string;
}
```

| Reason          | Means                                                                                    |
| --------------- | ---------------------------------------------------------------------------------------- |
| `invalid-type`  | The type is not in `imageUpload.allowedTypes`                                            |
| `too-large`     | The file is bigger than `imageUpload.maxSize`                                            |
| `upload-failed` | Processing failed or your upload handler threw                                           |
| `unreachable`   | The page cannot load the source (`file:`, `cid:`, `attachment:`, another site's `blob:`) |

Code that awaits `uploadImage()` also receives the rejection, an `AteImageValidationError` for validation failures, whose `message` is translated.
