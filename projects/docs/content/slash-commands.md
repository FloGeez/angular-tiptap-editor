# Slash Commands & Turn Into

Give writers a keyboard-first workflow. Typing `/` opens a searchable command palette, and clicking any block's drag handle (or the first button of the text bubble menu) opens **Turn Into** to convert blocks without retyping.

## Custom Slash Commands

Extend the built-in `/` menu with your own templates, blocks, or async actions:

```typescript
config: AteEditorConfig = {
  blockControls: "inside",
  enableSlashCommands: true,
  slashCommands: {
    ...ATE_DEFAULT_SLASH_COMMANDS_CONFIG,
    custom: [
      {
        title: "Meeting Notes",
        description: "Insert a structured meeting template",
        icon: "description",
        keywords: ["meeting", "notes", "template"],
        command: editor => {
          editor.chain().focus().insertContent("<h2>Meeting Notes</h2><ul><li>Agenda</li></ul>").run();
        },
      },
    ],
  },
};
```

:::callout{type="info"}
Every built-in slash command matches both localized keywords (French, German, Italian, Portuguese, Spanish) and English keywords simultaneously.
:::

## Interactive Slash & Block Controls Demo

:::demo{feature="slash"}
:::
