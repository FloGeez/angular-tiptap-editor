# Table of contents

`<ate-table-of-contents>` lists the headings of an editor and scrolls to them on click, highlighting the one being read. It updates as people write. The panel on the right of this page is one.

```typescript
import { AteTableOfContentsComponent } from "@flogeez/angular-tiptap-editor";

@Component({
  imports: [AngularTiptapEditorComponent, AteTableOfContentsComponent],
  template: `
    <angular-tiptap-editor editorId="article" [content]="html" />

    <!-- Floating, on the right of the page (the default) -->
    <ate-table-of-contents editor="article" position="right" variant="card" />

    <!-- Or inline, wherever you place it -->
    <ate-table-of-contents editor="article" [floating]="false" />
  `,
})
export class ArticleComponent {}
```

Without `editor`, it follows the editor that has the focus (see [the registry](/docs/programmatic-control)).

## Floating or inline

- **Floating** (the default) pins the list to the side of the page. With `hoverExpand` (on by default), it folds into short dashes, one per heading and sized by level, and opens on hover.
- **Inline** (`[floating]="false"`) puts the list where you place the component, in a sidebar for instance.

## Inputs

| Input          | Type                                     | Default                        | Description                                             |
| -------------- | ---------------------------------------- | ------------------------------ | ------------------------------------------------------- |
| `editor`       | `Editor`, `AteEditorRef` or `string`     | The focused editor             | The editor to follow, or its `id`                       |
| `floating`     | `boolean`                                | `true`                         | Pins the list to the side of the page                   |
| `position`     | `"left"` or `"right"`                    | `"right"`                      | Side of the page, in floating mode                      |
| `positionMode` | `"fixed"` or `"absolute"`                | `"fixed"`                      | Pins to the window, or to the nearest positioned parent |
| `variant`      | `"minimal"`, `"card"` or `"transparent"` | `"minimal"`                    | How the container looks                                 |
| `hoverExpand`  | `boolean`                                | `true`                         | Folds into dashes until hovered, in floating mode       |
| `maxDepth`     | `number`                                 | `6`                            | Deepest heading level listed                            |
| `showTitle`    | `boolean`                                | `true`                         | Shows the title above the list                          |
| `title`        | `string`                                 | Translated "Table of contents" | Replaces the title                                      |
