import { AteBlockControlsMode, AtePasteMode, AteTocVariant } from "angular-tiptap-editor";
import { DocEditorMode, DocLocale } from "../components/doc-control-bar.component";
import { PlaygroundIconSetKey } from "./playground-icons";

export interface PlaygroundThemeTokens {
  primary: string;
  border: string;
  surface: string;
  text: string;
  borderRadius: number;
  contentPadding: number;
}

export interface PlaygroundStudioState {
  mode: DocEditorMode;
  locale: DocLocale;
  iconSet: PlaygroundIconSetKey;
  editable: boolean;
  disabled: boolean;
  blockControls: AteBlockControlsMode;
  floatingToolbar: boolean;
  reactiveForm: boolean;
  showToolbar: boolean;
  showBubbleMenu: boolean;
  enableSlashCommands: boolean;
  fontsAndColors: boolean;
  textAlign: boolean;
  taskList: boolean;
  table: boolean;
  image: boolean;
  codeBlock: boolean;
  enableColumns: boolean;
  enableTableHandles: boolean;
  enableTableSort: boolean;
  enableTableFilter: boolean;
  pasteOffice: AtePasteMode;
  pasteExternal: AtePasteMode;
  pasteMarkdown: boolean;
  tocEnabled: boolean;
  tocFloating: boolean;
  tocVariant: AteTocVariant;
  showFooter: boolean;
  maxCharacters: 0 | 1500 | 3000;
}

export const DEFAULT_STUDIO_STATE: PlaygroundStudioState = {
  mode: "notion",
  locale: "en",
  iconSet: "ate",
  editable: true,
  disabled: false,
  blockControls: "inside",
  floatingToolbar: false,
  reactiveForm: false,
  showToolbar: false,
  showBubbleMenu: true,
  enableSlashCommands: true,
  fontsAndColors: true,
  textAlign: true,
  taskList: true,
  table: true,
  image: true,
  codeBlock: true,
  enableColumns: true,
  enableTableHandles: true,
  enableTableSort: true,
  enableTableFilter: true,
  pasteOffice: "prompt",
  pasteExternal: "prompt",
  pasteMarkdown: true,
  tocEnabled: true,
  tocFloating: true,
  tocVariant: "minimal",
  showFooter: false,
  maxCharacters: 0,
};

export interface ThemeAccentPreset {
  id: string;
  label: string;
  primary: string;
  swatch: string;
}

export const THEME_ACCENT_PRESETS: ThemeAccentPreset[] = [
  { id: "cobalt", label: "Cobalt", primary: "#2563eb", swatch: "#2563eb" },
  { id: "emerald", label: "Emerald", primary: "#059669", swatch: "#10b981" },
  { id: "slate", label: "Graphite", primary: "#334155", swatch: "#475569" },
  { id: "amber", label: "Amber", primary: "#d97706", swatch: "#f59e0b" },
  { id: "rose", label: "Crimson", primary: "#dc2626", swatch: "#ef4444" },
];

export function generateThemeCssSnippet(tokens: Partial<PlaygroundThemeTokens>): string {
  const entries: string[] = [];
  if (tokens.primary) {
    entries.push(`  --ate-primary: ${tokens.primary};`);
  }
  if (tokens.border) {
    entries.push(`  --ate-border: ${tokens.border};`);
  }
  if (tokens.surface) {
    entries.push(`  --ate-surface: ${tokens.surface};`);
  }
  if (tokens.text) {
    entries.push(`  --ate-text: ${tokens.text};`);
  }
  if (tokens.borderRadius !== undefined) {
    entries.push(`  --ate-border-radius: ${tokens.borderRadius}px;`);
  }
  if (tokens.contentPadding !== undefined) {
    entries.push(`  --ate-content-padding-inline: ${tokens.contentPadding}px;`);
  }
  if (!entries.length) {
    return "/* Using default /ATE theme tokens */";
  }
  return `:host {\n${entries.join("\n")}\n}`;
}

export function generatePlaygroundAngularCode(
  state: PlaygroundStudioState,
  contentHtml: string,
  tokens: Partial<PlaygroundThemeTokens>
): string {
  const libImports = ["AngularTiptapEditorComponent", "AteEditorConfig"];
  if (state.tocEnabled) {
    libImports.push("AteTableOfContentsComponent");
  }
  if (state.iconSet !== "material") {
    libImports.push("provideAteIcons");
  }
  if (state.iconSet === "ate") {
    libImports.push("ATE_STROKE_ICONS");
  }

  const lines: string[] = [];
  lines.push('import { Component, signal } from "@angular/core";');
  if (state.reactiveForm) {
    lines.push('import { FormControl, ReactiveFormsModule, Validators } from "@angular/forms";');
  }
  lines.push(`import {\n  ${libImports.join(",\n  ")},\n} from "@flogeez/angular-tiptap-editor";`);
  if (state.iconSet === "lucide") {
    lines.push(
      'import { Bold, Italic, Underline, Heading1, List, Link, Undo2 } from "lucide-static";'
    );
  }

  if (state.iconSet === "ate") {
    lines.push("", "// Register ATE Stroke icons in app.config.ts:");
    lines.push("// provideAteIcons(ATE_STROKE_ICONS)");
  } else if (state.iconSet === "lucide") {
    lines.push("", "// Register custom SVG icons in app.config.ts:");
    lines.push(
      "// provideAteIcons({ bold: Bold, italic: Italic, underline: Underline, heading1: Heading1, bulletList: List, link: Link, undo: Undo2 })"
    );
  }

  const componentImports = ["AngularTiptapEditorComponent"];
  if (state.reactiveForm) {
    componentImports.push("ReactiveFormsModule");
  }
  if (state.tocEnabled) {
    componentImports.push("AteTableOfContentsComponent");
  }

  const editorTag = state.reactiveForm
    ? `    <angular-tiptap-editor\n      editorId="my-editor"\n      [formControl]="contentControl"\n      [config]="editorConfig" />`
    : `    <angular-tiptap-editor\n      editorId="my-editor"\n      [content]="initialHtml"\n      [config]="editorConfig"\n      (contentChange)="onContentChange($event)" />`;

  const tocTag = state.tocEnabled
    ? `\n\n    <ate-table-of-contents\n      editor="my-editor"\n      [floating]="${state.tocFloating}"\n      variant="${state.tocVariant}" />`
    : "";

  const sanitizedPreview = contentHtml.replace(/`/g, "\\`").slice(0, 240);
  const ellipsis = contentHtml.length > 240 ? "\n    <!-- ...trimmed for preview -->" : "";

  const isNotion = state.mode === "notion";
  const showToolbar = !isNotion || state.showToolbar;

  const configObj = [
    `    mode: "${isNotion ? "seamless" : "classic"}",`,
    `    locale: "${state.locale}",`,
    `    editable: ${state.editable},`,
    ...(state.disabled ? [`    disabled: true,`] : []),
    `    showToolbar: ${showToolbar},`,
    ...(state.floatingToolbar && showToolbar ? [`    floatingToolbar: true,`] : []),
    `    toolbar: {`,
    `      fontFamily: ${state.fontsAndColors},`,
    `      fontSize: ${state.fontsAndColors},`,
    `      highlight: ${state.fontsAndColors},`,
    `      textColor: ${state.fontsAndColors},`,
    `      alignLeft: ${state.textAlign},`,
    `      taskList: ${state.taskList},`,
    `      table: ${state.table},`,
    `      image: ${state.image},`,
    `      codeBlock: ${state.codeBlock},`,
    `    },`,
    `    showBubbleMenu: ${state.showBubbleMenu},`,
    `    enableSlashCommands: ${state.enableSlashCommands},`,
    `    blockControls: "${state.blockControls}",`,
    `    enableColumns: ${state.enableColumns},`,
    `    enableTableHandles: ${state.enableTableHandles},`,
    `    enableTableSort: ${state.enableTableSort},`,
    `    enableTableFilter: ${state.enableTableFilter},`,
    `    paste: { office: "${state.pasteOffice}", external: "${state.pasteExternal}", markdown: ${state.pasteMarkdown} },`,
    ...(state.showFooter || state.maxCharacters > 0
      ? [
          `    showFooter: true,`,
          `    showWordCount: true,`,
          `    showCharacterCount: true,`,
          ...(state.maxCharacters > 0 ? [`    maxCharacters: ${state.maxCharacters},`] : []),
        ]
      : []),
  ].join("\n");

  const themeCss = generateThemeCssSnippet(tokens);
  const hasThemeCss = !themeCss.startsWith("/*");

  lines.push(
    "",
    "@Component({",
    '  selector: "app-editor-demo",',
    "  standalone: true,",
    `  imports: [${componentImports.join(", ")}],`,
    "  template: `",
    editorTag + tocTag,
    "  `,",
    ...(hasThemeCss ? [`  styles: [\`\n${themeCss}\n  \`],`] : []),
    "})",
    "export class EditorDemoComponent {",
    ...(state.reactiveForm
      ? [
          `  readonly contentControl = new FormControl(\`${sanitizedPreview}${ellipsis}\`, Validators.required);`,
        ]
      : [
          `  readonly initialHtml = \`${sanitizedPreview}${ellipsis}\`;`,
          "  readonly savedHtml = signal(this.initialHtml);",
        ]),
    "",
    "  readonly editorConfig: AteEditorConfig = {",
    configObj,
    "  };",
    ...(!state.reactiveForm
      ? ["", "  onContentChange(html: string) {", "    this.savedHtml.set(html);", "  }"]
      : []),
    "}"
  );

  return lines.join("\n");
}
