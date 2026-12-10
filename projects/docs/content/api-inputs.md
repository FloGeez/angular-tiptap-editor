# Inputs

Inputs of `<angular-tiptap-editor>`. Most of them also exist in [AteEditorConfig](/docs/api-config); when both are set, the input wins.

## Content and state

| Input         | Type                                             | Default             | Description                                                      |
| ------------- | ------------------------------------------------ | ------------------- | ---------------------------------------------------------------- |
| `config`      | `AteEditorConfig`                                | `{}`                | All settings in one object (recommended)                         |
| `content`     | `string`                                         | `""`                | Initial HTML content                                             |
| `editorId`    | `string`                                         | Generated           | Name of the editor in the [registry](/docs/programmatic-control) |
| `placeholder` | `string`                                         | `"Start typing..."` | Text shown while the editor is empty                             |
| `editable`    | `boolean`                                        | `true`              | Whether the content can be changed                               |
| `disabled`    | `boolean`                                        | `false`             | Disabled state, outside of reactive forms                        |
| `locale`      | `"en" \| "fr" \| "de" \| "it" \| "pt" \| "es"`   | Browser language    | Language of this editor only                                     |
| `autofocus`   | `boolean \| "start" \| "end" \| "all" \| number` | `false`             | Where to put the cursor on load                                  |
| `spellcheck`  | `boolean`                                        | `true`              | Browser spellcheck                                               |

## Layout

| Input           | Type                      | Default     | Description                                  |
| --------------- | ------------------------- | ----------- | -------------------------------------------- |
| `mode`          | `"classic" \| "seamless"` | `"classic"` | `seamless` removes the border and background |
| `seamless`      | `boolean`                 | `false`     | Shortcut for `mode="seamless"`               |
| `height`        | `string \| number`        |             | Fixed height, the content scrolls inside     |
| `minHeight`     | `string \| number`        |             | Minimum height                               |
| `maxHeight`     | `string \| number`        |             | Maximum height                               |
| `fillContainer` | `boolean`                 | `false`     | Takes the height of its parent               |

## Toolbar, menus and footer

| Input                 | Type                       | Default  | Description                                          |
| --------------------- | -------------------------- | -------- | ---------------------------------------------------- |
| `showToolbar`         | `boolean`                  | `true`   | Shows the toolbar                                    |
| `toolbar`             | `AteToolbarConfig`         | Defaults | One `true` or `false` per button                     |
| `floatingToolbar`     | `boolean`                  | `false`  | Shows the toolbar only while the editor has focus    |
| `showBubbleMenu`      | `boolean`                  | `true`   | Shows the menu over selected text                    |
| `bubbleMenu`          | `AteBubbleMenuConfig`      | Defaults | Its buttons                                          |
| `showImageBubbleMenu` | `boolean`                  | `true`   | Shows the menu over a selected image                 |
| `imageBubbleMenu`     | `AteImageBubbleMenuConfig` | Defaults | Its buttons, and `custom` ones                       |
| `showTableBubbleMenu` | `boolean`                  | `true`   | Shows the table menu (`showTableMenu` in the config) |
| `tableBubbleMenu`     | `AteTableBubbleMenuConfig` | Defaults | Its actions                                          |
| `showCellBubbleMenu`  | `boolean`                  | `true`   | Shows the cell menu (`showCellMenu` in the config)   |
| `cellBubbleMenu`      | `AteCellBubbleMenuConfig`  | Defaults | Its actions                                          |
| `enableSlashCommands` | `boolean`                  | `true`   | Opens a menu of blocks on `/`                        |
| `slashCommands`       | `AteSlashCommandsConfig`   | Defaults | Its items, and `custom` ones                         |
| `customSlashCommands` | `AteCustomSlashCommands`   |          | A list of commands that replaces the built-in menu   |
| `showEditToggle`      | `boolean`                  | `false`  | Adds a button to switch between reading and editing  |
| `showFooter`          | `boolean`                  | `false`  | Shows the footer with the counts                     |
| `showCharacterCount`  | `boolean`                  | `true`   | Character count in the footer                        |
| `showWordCount`       | `boolean`                  | `true`   | Word count in the footer                             |
| `maxCharacters`       | `number`                   |          | Stops typing at this length                          |

## Features

| Input                    | Type                              | Default         | Description                                              |
| ------------------------ | --------------------------------- | --------------- | -------------------------------------------------------- |
| `blockControls`          | `"inside" \| "outside" \| "none"` | `"none"`        | `+` button and drag handle next to each block            |
| `enableBlockShortcuts`   | `boolean`                         | `true`          | `Mod+D` to duplicate, `Mod+Shift+Arrow` to move a block  |
| `enableTextAlign`        | `boolean`                         | `true`          | Text alignment, its shortcuts and buttons                |
| `enableTableSort`        | `boolean`                         | `false`         | [Sorting rows](/docs/tables) by column                   |
| `enableTableFilter`      | `boolean`                         | `false`         | [Filtering rows](/docs/tables) by column                 |
| `enableTableHandles`     | `boolean`                         | `false`         | Row, column and table [handles](/docs/tables)            |
| `enableImageMultiSelect` | `boolean`                         | `false`         | Ctrl/Cmd + click [selects several images](/docs/images)  |
| `enableColumns`          | `boolean`                         | `false`         | [Layouts of 2 to 4 columns](/docs/columns)               |
| `enableOfficePaste`      | `boolean`                         | `true`          | Cleans up Word and Excel markup on paste                 |
| `paste`                  | `AtePasteConfig`                  | Everything kept | [What is kept](/docs/paste) when pasting from other apps |

## Images

| Input                | Type                    | Default          | Description                                                        |
| -------------------- | ----------------------- | ---------------- | ------------------------------------------------------------------ |
| `imageUploadHandler` | `AteImageUploadHandler` |                  | [Uploads](/docs/images) picked, dropped and pasted files           |
| `imageUpload`        | `AteImageUploadOptions` |                  | `allowedTypes`, `maxSize` (MB), `quality`, `maxWidth`, `maxHeight` |
| `imageSrcResolver`   | `AteImageSrcResolver`   |                  | Maps a stored `src` to the URL to display                          |
| `imageSizes`         | `AteImageSizesConfig`   | 300, 500, 800 px | Widths of the Small, Medium and Large buttons                      |

## Tiptap

| Input               | Type                            | Default | Description                                                                    |
| ------------------- | ------------------------------- | ------- | ------------------------------------------------------------------------------ |
| `tiptapExtensions`  | `(Extension \| Node \| Mark)[]` | `[]`    | [Extra extensions](/docs/custom-extensions), or replacements for built-in ones |
| `tiptapOptions`     | `Partial<EditorOptions>`        | `{}`    | Options passed to the Tiptap editor                                            |
| `starterKitOptions` | `Partial<StarterKitOptions>`    | `{}`    | Options passed to `StarterKit.configure()`                                     |
| `stateCalculators`  | `AteStateCalculator[]`          | `[]`    | Extra reactive state                                                           |

Changing `starterKitOptions`, `enableTextAlign` or `paste.blockStyles` at runtime re-creates the editor.
