import { Editor } from "@tiptap/core";
import { AteSlashCommandItem } from "../models/ate-slash-command.model";
import { AteI18nService } from "../services/ate-i18n.service";
import { AteEditorCommandsService } from "../services/ate-editor-commands.service";
import { isInsideAteColumn } from "../extensions/ate-columns.extension";

/**
 * Clés des commandes natives dans l'ordre d'affichage
 */
export const ATE_SLASH_COMMAND_KEYS = [
  "heading1",
  "heading2",
  "heading3",
  "bulletList",
  "orderedList",
  "taskList",
  "blockquote",
  "code",
  "image",
  "horizontalRule",
  "table",
  "columns2",
  "columns3",
  "columns4",
  "tableOfContents",
] as const;

export type AteSlashCommandKey = (typeof ATE_SLASH_COMMAND_KEYS)[number];

/**
 * Configuration simplifiée pour activer/désactiver les slash commands natives.
 * Permet aussi d'ajouter des commandes personnalisées.
 */
export interface AteSlashCommandsConfig extends Partial<Record<AteSlashCommandKey, boolean>> {
  /**
   * Liste de commandes supplémentaires à ajouter à la fin du menu
   */
  custom?: AteSlashCommandItem[];
}

/**
 * Configuration par défaut : toutes les commandes natives sont activées
 */
export const ATE_DEFAULT_SLASH_COMMANDS_CONFIG: AteSlashCommandsConfig = {
  heading1: true,
  heading2: true,
  heading3: true,
  bulletList: true,
  orderedList: true,
  taskList: true,
  blockquote: true,
  code: true,
  image: true,
  horizontalRule: true,
  table: true,
  columns2: true,
  columns3: true,
  columns4: true,
  tableOfContents: false,
};

/**
 * Factory pour créer les commandes natives avec leurs traductions et leur logique d'exécution.
 * Utilise les services de l'éditeur pour garantir une cohérence de comportement.
 */
export function createDefaultSlashCommands(
  i18n: Pick<AteI18nService, "slashCommands">,
  commands: AteEditorCommandsService,
  imageOptions?: {
    quality?: number;
    maxWidth?: number;
    maxHeight?: number;
    maxSize?: number;
    allowedTypes?: string[];
  }
): AteSlashCommandItem[] {
  const t = i18n.slashCommands();

  return [
    {
      title: t.heading1.title,
      description: t.heading1.description,
      icon: "heading1",
      keywords: t.heading1.keywords,
      command: (editor: Editor) => commands.toggleHeading(editor, 1),
    },
    {
      title: t.heading2.title,
      description: t.heading2.description,
      icon: "heading2",
      keywords: t.heading2.keywords,
      command: (editor: Editor) => commands.toggleHeading(editor, 2),
    },
    {
      title: t.heading3.title,
      description: t.heading3.description,
      icon: "heading3",
      keywords: t.heading3.keywords,
      command: (editor: Editor) => commands.toggleHeading(editor, 3),
    },
    {
      title: t.bulletList.title,
      description: t.bulletList.description,
      icon: "bulletList",
      keywords: t.bulletList.keywords,
      command: (editor: Editor) => commands.toggleBulletList(editor),
    },
    {
      title: t.orderedList.title,
      description: t.orderedList.description,
      icon: "orderedList",
      keywords: t.orderedList.keywords,
      command: (editor: Editor) => commands.toggleOrderedList(editor),
    },
    {
      title: t.taskList.title,
      description: t.taskList.description,
      icon: "taskList",
      keywords: t.taskList.keywords,
      command: (editor: Editor) => commands.toggleTaskList(editor),
    },
    {
      title: t.blockquote.title,
      description: t.blockquote.description,
      icon: "blockquote",
      keywords: t.blockquote.keywords,
      command: (editor: Editor) => commands.toggleBlockquote(editor),
    },
    {
      title: t.code.title,
      description: t.code.description,
      icon: "codeBlock",
      keywords: t.code.keywords,
      command: (editor: Editor) => commands.toggleCodeBlock(editor),
    },
    {
      title: t.image.title,
      description: t.image.description,
      icon: "image",
      keywords: t.image.keywords,
      command: (editor: Editor) =>
        commands.execute(editor, "insertImage", {
          quality: imageOptions?.quality,
          maxWidth: imageOptions?.maxWidth,
          maxHeight: imageOptions?.maxHeight,
          maxSize: imageOptions?.maxSize,
          allowedTypes: imageOptions?.allowedTypes,
        }),
    },
    {
      title: t.horizontalRule.title,
      description: t.horizontalRule.description,
      icon: "horizontalRule",
      keywords: t.horizontalRule.keywords,
      command: (editor: Editor) => commands.insertHorizontalRule(editor),
    },
    {
      title: t.table.title,
      description: t.table.description,
      icon: "table",
      keywords: t.table.keywords,
      command: (editor: Editor) => commands.insertTable(editor),
    },
    {
      title: t.columns2.title,
      description: t.columns2.description,
      icon: "columns",
      keywords: t.columns2.keywords,
      isAvailable: (editor: Editor) =>
        !!editor.schema.nodes["ateColumns"] &&
        !isInsideAteColumn(editor.state.doc, editor.state.selection.from),
      command: (editor: Editor) => editor.chain().focus().insertColumns(2).run(),
    },
    {
      title: t.columns3.title,
      description: t.columns3.description,
      icon: "columns",
      keywords: t.columns3.keywords,
      isAvailable: (editor: Editor) =>
        !!editor.schema.nodes["ateColumns"] &&
        !isInsideAteColumn(editor.state.doc, editor.state.selection.from),
      command: (editor: Editor) => editor.chain().focus().insertColumns(3).run(),
    },
    {
      title: t.columns4.title,
      description: t.columns4.description,
      icon: "columns",
      keywords: t.columns4.keywords,
      isAvailable: (editor: Editor) =>
        !!editor.schema.nodes["ateColumns"] &&
        !isInsideAteColumn(editor.state.doc, editor.state.selection.from),
      command: (editor: Editor) => editor.chain().focus().insertColumns(4).run(),
    },
    {
      title: t.tableOfContents.title,
      description: t.tableOfContents.description,
      icon: "tableOfContents",
      keywords: t.tableOfContents.keywords,
      command: (editor: Editor) =>
        editor.chain().focus().insertContent({ type: "tableOfContents" }).run(),
    },
  ];
}

/**
 * Filtre et assemble les commandes selon la configuration fournie.
 */
export function filterSlashCommands(
  config: AteSlashCommandsConfig,
  i18n: Pick<AteI18nService, "slashCommands">,
  commands: AteEditorCommandsService,
  imageOptions?: {
    quality?: number;
    maxWidth?: number;
    maxHeight?: number;
    maxSize?: number;
    allowedTypes?: string[];
  }
): AteSlashCommandItem[] {
  const allNatives = createDefaultSlashCommands(i18n, commands, imageOptions);
  const activeConfig = { ...ATE_DEFAULT_SLASH_COMMANDS_CONFIG, ...config };

  const filtered = allNatives.filter((_, index) => {
    const key = ATE_SLASH_COMMAND_KEYS[index];
    return key && activeConfig[key] !== false;
  });

  if (config.custom && Array.isArray(config.custom)) {
    return [...filtered, ...config.custom];
  }

  return filtered;
}
