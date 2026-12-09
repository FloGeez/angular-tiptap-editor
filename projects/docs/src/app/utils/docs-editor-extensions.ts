import { AteCustomBubbleMenuItem, AteSlashCommandItem } from "angular-tiptap-editor";

/**
 * Custom Slash Commands shared across Home, Compare, and Playground editors
 * so visitors can insert /ATE's Angular Nodes directly by typing `/`.
 */
export function createDocsSlashCommands(): AteSlashCommandItem[] {
  return [
    {
      title: "Callout",
      description: "Editable tip, info, or warning Angular Node (click icon to cycle)",
      icon: "callout",
      keywords: ["callout", "tip", "info", "warning", "note"],
      command: editor => {
        editor
          .chain()
          .focus()
          .insertContent({
            type: "docCallout",
            attrs: { type: "tip" },
            content: [{ type: "text", text: "Click the icon on the left to switch callout style." }],
          })
          .run();
      },
    },
    {
      title: "Status Row",
      description: "Interactive Angular Node with status pill, upvote counter & inline text",
      icon: "status",
      keywords: ["status", "metric", "vote", "node", "roadmap"],
      command: editor => {
        editor
          .chain()
          .focus()
          .insertContent({
            type: "homeMetric",
            attrs: { status: "shipped", votes: 1 },
            content: [{ type: "text", text: "New milestone — edit this text or click status." }],
          })
          .run();
      },
    },
    {
      title: "Editable Card",
      description: "Full block-editable Angular container (supports headings, lists & tasks)",
      icon: "card",
      keywords: ["card", "container", "block", "box", "section"],
      command: editor => {
        editor
          .chain()
          .focus()
          .insertContent({
            type: "editableCard",
            attrs: { kicker: "Angular Node", tone: "surface" },
            content: [
              {
                type: "heading",
                attrs: { level: 3 },
                content: [{ type: "text", text: "Editable Angular container" }],
              },
              {
                type: "paragraph",
                content: [
                  {
                    type: "text",
                    text: "Type headings, task lists, or code blocks inside this component.",
                  },
                ],
              },
            ],
          })
          .run();
      },
    },
    {
      title: "Inline Pill",
      description: "Insert a clickable inline Angular badge inside any paragraph",
      icon: "inlinePill",
      keywords: ["pill", "badge", "tag", "inline", "chip"],
      command: editor => {
        editor
          .chain()
          .focus()
          .insertContent([
            { type: "inlinePill", attrs: { label: "Angular Node", tone: "blue" } },
            { type: "text", text: " " },
          ])
          .run();
      },
    },
    {
      title: "Office Paste Lab",
      description: "Interactive zone to test Word & Google Docs paste prompt",
      icon: "pasteLab",
      keywords: ["paste", "word", "excel", "office", "clipboard"],
      command: editor => {
        editor
          .chain()
          .focus()
          .insertContent({
            type: "pasteLab",
            content: [
              {
                type: "paragraph",
                content: [
                  {
                    type: "text",
                    text: "Copy the Word sample above, click here, and press Ctrl+V.",
                  },
                ],
              },
            ],
          })
          .run();
      },
    },
  ];
}

/**
 * Custom text bubble-menu action that wraps the current selection into a live `docCallout` Angular Node.
 */
export function createDocsBubbleMenuCustomItems(): AteCustomBubbleMenuItem[] {
  return [
    {
      key: "wrapCallout",
      label: "Wrap in Callout",
      icon: "callout",
      command: editor => {
        const { from, to } = editor.state.selection;
        const selectedText = editor.state.doc.textBetween(from, to, " ").trim();
        if (!selectedText) {
          return;
        }
        editor
          .chain()
          .focus()
          .insertContentAt(
            { from, to },
            {
              type: "docCallout",
              attrs: { type: "info" },
              content: [{ type: "text", text: selectedText }],
            }
          )
          .run();
      },
    },
  ];
}
