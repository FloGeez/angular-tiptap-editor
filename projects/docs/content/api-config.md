# AteEditorConfig

The object passed to `[config]`. Every key is optional. The meaning and default of each key are in [Inputs](/docs/api-inputs), where most of them also exist.

```typescript
export interface AteEditorConfig {
  // Content and state
  theme?: "light" | "dark" | "auto";
  placeholder?: string;
  editable?: boolean;
  disabled?: boolean;
  locale?: string;
  autofocus?: AteAutofocusMode; // boolean | "start" | "end" | "all" | number
  spellcheck?: boolean;

  // Layout
  mode?: "classic" | "seamless";
  height?: string | number;
  minHeight?: string | number;
  maxHeight?: string | number;
  fillContainer?: boolean;

  // Toolbar, menus and footer
  showToolbar?: boolean;
  toolbar?: AteToolbarConfig;
  floatingToolbar?: boolean;
  showBubbleMenu?: boolean;
  bubbleMenu?: AteBubbleMenuConfig;
  showImageBubbleMenu?: boolean;
  imageBubbleMenu?: AteImageBubbleMenuConfig; // one boolean per button, plus custom?: AteCustomBubbleMenuItem[]
  downloadImage?: boolean; // Download button in the image menu
  showTableMenu?: boolean;
  tableBubbleMenu?: AteTableBubbleMenuConfig;
  showCellMenu?: boolean;
  cellBubbleMenu?: AteCellBubbleMenuConfig;
  enableSlashCommands?: boolean;
  slashCommands?: AteSlashCommandsConfig; // one boolean per item, plus custom?: AteSlashCommandItem[]
  customSlashCommands?: AteCustomSlashCommands; // replaces the built-in menu
  showEditToggle?: boolean;
  showFooter?: boolean;
  showCharacterCount?: boolean;
  showWordCount?: boolean;
  maxCharacters?: number;
  tableOfContents?: AteTocConfig;

  // Features
  blockControls?: "inside" | "outside" | "none";
  enableBlockShortcuts?: boolean;
  enableTextAlign?: boolean;
  enableTableSort?: boolean;
  enableTableFilter?: boolean;
  enableTableHandles?: boolean;
  enableImageMultiSelect?: boolean;
  enableColumns?: boolean;
  enableOfficePaste?: boolean;
  paste?: AtePasteConfig;
  fonts?: AteFontsConfig; // { families?, sizes? }

  // Images
  imageUpload?: AteImageUploadConfig; // handler, allowedTypes, maxSize, quality, maxWidth, maxHeight
  imageSrcResolver?: AteImageSrcResolver;
  imageSizes?: AteImageSizesConfig; // { small?, medium?, large? }: px or "50%"

  // Extending
  angularNodes?: AteAngularNode[];
  tiptapExtensions?: (Extension | Node | Mark)[];
  tiptapOptions?: Partial<EditorOptions>;
  starterKitOptions?: Partial<StarterKitOptions>;
  stateCalculators?: AteStateCalculator[];
}
```

## Names that differ from the inputs

| In the config         | As an input                     |
| --------------------- | ------------------------------- |
| `showTableMenu`       | `showTableBubbleMenu`           |
| `showCellMenu`        | `showCellBubbleMenu`            |
| `imageUpload.handler` | `imageUploadHandler`            |
| `mode: "seamless"`    | `mode="seamless"` or `seamless` |

## Defaults you can spread

Each menu has an exported default, useful to start from the full list:

- `ATE_DEFAULT_TOOLBAR_CONFIG`
- `ATE_DEFAULT_BUBBLE_MENU_CONFIG`
- `ATE_DEFAULT_IMAGE_BUBBLE_MENU_CONFIG`
- `ATE_DEFAULT_SLASH_COMMANDS_CONFIG`
- `ATE_DEFAULT_FONT_FAMILIES` and `ATE_DEFAULT_FONT_SIZES`

`toolbar`, `bubbleMenu` and `slashCommands` are already merged over these defaults, so you only need to spread them when you want to see every key in your code.
