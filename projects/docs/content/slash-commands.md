# Slash commands & blocks

Writers can do most of their work without leaving the keyboard: type `/` to insert a block, turn a paragraph into a heading or a list, and move or duplicate blocks with shortcuts. With the mouse, each block gets a handle to drag it.

:::demo{feature="slash"}
:::

## The slash menu

Typing `/` opens a searchable list of blocks: headings, lists, task lists, quotes, code blocks, tables, images, rules. It is on by default (`enableSlashCommands: false` turns it off). Turn single items off with `slashCommands`:

```typescript
config: AteEditorConfig = {
  slashCommands: { image: false, table: false },
};
```

Items match their English keywords and the keywords of the editor's language at the same time, so `/titre` and `/heading` both find a heading in French.

## Add your own commands

Put your own items in `slashCommands.custom`. `command` receives the Tiptap editor, so it can insert a template, call your API or open a dialog:

```typescript
import { ATE_DEFAULT_SLASH_COMMANDS_CONFIG, AteEditorConfig } from "@flogeez/angular-tiptap-editor";

config: AteEditorConfig = {
  slashCommands: {
    ...ATE_DEFAULT_SLASH_COMMANDS_CONFIG,
    custom: [
      {
        title: "Meeting notes",
        description: "Insert a meeting template",
        icon: "description",
        keywords: ["meeting", "notes", "template"],
        command: editor => {
          editor
            .chain()
            .focus()
            .insertContent("<h2>Meeting notes</h2><ul><li>Agenda</li></ul>")
            .run();
        },
      },
    ],
  },
};
```

`icon` is the name of a library icon, an icon you registered, or any Material Symbols name if you load that font (see [Theming, icons & languages](/docs/theming-i18n)).

## Block handles

`blockControls` adds a `+` button and a `⋮⋮` drag handle next to the block under the pointer. It is off by default.

```typescript
config: AteEditorConfig = {
  blockControls: "inside", // or "outside", in the left margin
};
```

When set to `"outside"`, the editor automatically falls back to `"inside"` if there is not enough clearance on the left (such as near the viewport edge, inside an `overflow: hidden` container, or with a scrollable `height` / `maxHeight` / `fillContainer`). On mobile and touch screens (`<= 768px` or coarse pointer), the floating text bubble menu and block handles switch to a keyboard-docked editing bar (`+`, Turn into, inline formatting, Undo/Redo, and a `⋯` menu for move up/down, duplicate, delete when `blockControls` is enabled).

- `+` opens the slash menu on a new line below the block.
- Dragging `⋮⋮` moves the whole block. When several blocks are selected, they move together and keep their order.
- A click on `⋮⋮` without dragging opens Turn into.

The drop line is drawn with the `.ate-block-drop-before` and `.ate-block-drop-after` classes, which you can restyle.

## Turn into

The first button of the text bubble menu shows the type of the selected block ("Text", "Heading 2"…). It opens a list to turn the selected blocks into text, a heading (1 to 3), a bullet, numbered or task list, a quote or a code block, without retyping. It is on by default; `bubbleMenu: { blockType: false }` hides it.

- Every selected block changes and keeps its text and formatting. Lists and quotes take all the blocks together, one item per block. A code block joins them, one line per block, and keeps only the text.
- One undo brings the blocks back.
- It is not offered inside a table, or when the selection holds an image or another kind of node.

From code:

```typescript
import { ateCanTurnInto, ateTurnInto } from "@flogeez/angular-tiptap-editor";

if (ateCanTurnInto(editor.state)) {
  ateTurnInto(editor, "heading2"); // any AteBlockType, see ATE_BLOCK_TYPES
}
```

## Keyboard shortcuts

`Mod` is `Cmd` on macOS and `Ctrl` elsewhere.

| Shortcut                     | Does                                               |
| ---------------------------- | -------------------------------------------------- |
| `Mod+D`                      | Duplicates the current block right after it        |
| `Mod+Shift+ArrowUp`          | Moves the current block up                         |
| `Mod+Shift+ArrowDown`        | Moves the current block down                       |
| `Mod+K`                      | Opens the link editor on the selected text or link |
| `Mod+Shift+L`, `E`, `R`, `J` | Aligns left, center, right or justified            |

Inside a list, the block is the list item, which moves within its list. At the edges of the document, in a read-only editor or with `enableBlockShortcuts: false`, the keys are left to the browser. `Mod+K` with nothing selected is left alone too, so your app's own `Mod+K` shortcut keeps working.
