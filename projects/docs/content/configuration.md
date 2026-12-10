# Configuration

Everything about the editor is set through one object, `AteEditorConfig`, passed to `[config]`. Define it once, in a class field.

```typescript
import { AteEditorConfig } from "@flogeez/angular-tiptap-editor";

config: AteEditorConfig = {
  placeholder: "Write your article…",
  locale: "fr",
  minHeight: 240,
  toolbar: { highlight: true, taskList: true },
};
```

```html
<angular-tiptap-editor [config]="config" />
```

Most options also exist as inputs (`[placeholder]`, `[editable]`, `[locale]`…). When both are set, the input wins. The full lists are in [Inputs](/docs/api-inputs) and [AteEditorConfig](/docs/api-config).

## Classic or seamless

`mode: "classic"` (the default) draws a bordered box with a toolbar, like a form field. `mode: "seamless"` removes the border and the background, so the text sits on your page like a document. Pair it with `showToolbar: false` and `blockControls: "inside"` for a Notion-like editor:

```typescript
config: AteEditorConfig = {
  mode: "seamless",
  showToolbar: false,
  blockControls: "inside",
};
```

## Choose the toolbar buttons

`toolbar` takes one `true` or `false` per button. The keys you set are merged over the defaults, so you only list what changes. A few buttons are off by default: `highlight`, `taskList`, `superscript`, `subscript`, the four alignments, `horizontalRule`, `clear`, `fontFamily` and `fontSize`.

```typescript
config: AteEditorConfig = {
  toolbar: {
    highlight: true,
    alignLeft: true,
    alignCenter: true,
    image: false,
    table: false,
  },
};
```

Set `floatingToolbar: true` to show the toolbar only while the editor has focus.

## Choose the menus

Three menus open on their own while people write. Each can be turned off, and each takes a config object of the same shape as `toolbar`.

| Menu              | Shows when           | Turn off with                | Configure with    |
| ----------------- | -------------------- | ---------------------------- | ----------------- |
| Text bubble menu  | Text is selected     | `showBubbleMenu: false`      | `bubbleMenu`      |
| Image bubble menu | An image is selected | `showImageBubbleMenu: false` | `imageBubbleMenu` |
| Slash menu        | `/` is typed         | `enableSlashCommands: false` | `slashCommands`   |

Tables have their own menus, or handles when `enableTableHandles` is on: see [Tables](/docs/tables).

## Size

`height`, `minHeight` and `maxHeight` take a number of pixels or any CSS length. `fillContainer: true` makes the editor take the height of its parent. With a fixed height, the content scrolls inside the editor.

## Read-only, disabled and counters

- `editable: false` shows the content without letting anyone change it. `showEditToggle: true` adds a button to switch between the two.
- `disabled: true` is the disabled state of a form field. With reactive forms, disable the control instead (see [Reactive forms](/docs/forms)).
- `showFooter: true` shows the character and word counts. `maxCharacters` stops typing at a limit.

## Features that are off by default

These change how people work with the document, so you turn them on yourself:

| Option                   | What it adds                                      | Guide                                           |
| ------------------------ | ------------------------------------------------- | ----------------------------------------------- |
| `blockControls`          | A `+` button and a drag handle next to each block | [Slash commands & blocks](/docs/slash-commands) |
| `enableTableSort`        | Sorting rows by column                            | [Tables](/docs/tables)                          |
| `enableTableFilter`      | Filtering rows by column                          | [Tables](/docs/tables)                          |
| `enableTableHandles`     | Row and column handles in tables                  | [Tables](/docs/tables)                          |
| `enableImageMultiSelect` | Ctrl/Cmd + click to select several images         | [Images](/docs/images)                          |
| `enableColumns`          | Layouts of 2 to 4 columns                         | [Columns](/docs/columns)                        |

## Try settings live

The [Playground](/playground) lets you switch every option on a real editor and copy the matching config.
