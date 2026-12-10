# Angular components in the document

Any standalone Angular component can become a block of the document: a counter, a chart, a callout, a product card. It keeps its signals, its inputs and its dependency injection, and the editor treats it like any other block. People can move it, copy it and undo its changes, and it is saved with the HTML.

:::demo{feature="angular-nodes"}
:::

## 1. Write the component

Extend `AteAngularNodeView` to read and change the block's attributes. `attributes()` is a signal; `updateAttributes()` writes to the document, so the change can be undone:

```typescript
import { Component, computed } from "@angular/core";
import { AteAngularNodeView } from "@flogeez/angular-tiptap-editor";

@Component({
  selector: "app-counter-node",
  standalone: true,
  template: `<button (click)="increment()">Count: {{ count() }}</button>`,
})
export class CounterNodeComponent extends AteAngularNodeView {
  readonly count = computed(() => Number(this.attributes()["count"] ?? 0));

  increment() {
    this.updateAttributes({ count: this.count() + 1 });
  }
}
```

`AteAngularNodeView` also gives you `editor`, `node` and `selected` as signals, plus `getPos()` and `deleteNode()`. A component that does not extend it still works, with its inputs set from `defaultInputs`.

## 2. Register it

```typescript
config: AteEditorConfig = {
  angularNodes: [
    {
      component: CounterNodeComponent,
      name: "counter",
      attributes: { count: { default: 0 } },
    },
  ],
};
```

The block is saved as `<div data-component="counter">` with its attributes, and read back from the same markup. Insert it from a [slash command](/docs/slash-commands) or from code:

```typescript
editor
  .chain()
  .focus()
  .insertContent({ type: "counter", attrs: { count: 3 } })
  .run();
```

## Text inside the component

With `editableContent: true`, part of your template holds rich text that writers edit like the rest of the document. `contentSelector` points to that part, and `contentMode` says whether it holds blocks (paragraphs, lists…) or a single line of text:

```typescript
{
  component: CalloutNodeComponent,
  name: "callout",
  editableContent: true,
  contentSelector: ".callout-body",
  contentMode: "inline", // or "block"
}
```

:::callout{type="info"}
The callouts on this page are built this way: the icon is Angular, the text is part of the document.
:::

## Registration options

| Option                                      | Default   | Description                                                                                  |
| ------------------------------------------- | --------- | -------------------------------------------------------------------------------------------- |
| `component`                                 |           | The Angular component                                                                        |
| `name`                                      |           | Unique name of the block in the document                                                     |
| `attributes`                                |           | Values saved with the block, each with a `default` and optional `parseHTML` and `renderHTML` |
| `defaultInputs`                             |           | Inputs for a component that does not extend `AteAngularNodeView`                             |
| `editableContent`                           | `false`   | Lets part of the template hold editable text                                                 |
| `contentSelector`                           |           | CSS selector of that part                                                                    |
| `contentMode`                               |           | `"block"` or `"inline"`                                                                      |
| `group`                                     | `"block"` | `"inline"` places the component inside a line of text                                        |
| `draggable`                                 | `true`    | Whether the block can be dragged                                                             |
| `onOutput`                                  |           | Called when the component emits one of its outputs                                           |
| `parseHTML`, `renderHTML`, `HTMLAttributes` |           | Override how the block is read from and written to HTML                                      |
