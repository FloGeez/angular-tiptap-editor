# Angular Nodes

Unlike generic JavaScript wrappers, `/ATE` lets you embed **real standalone Angular components** directly inside the document tree. Their state persists in ProseMirror attributes, works with undo/redo, and serializes cleanly to HTML and JSON.

## Creating an Angular Node

Extend `AteAngularNodeView` to access reactive Signals (`attributes`, `updateAttributes`, `editor`, `node`):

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

Register it through `angularNodes` in your editor config:

```typescript
config: AteEditorConfig = {
  angularNodes: [
    {
      component: CounterNodeComponent,
      name: "counterNode",
      attributes: { count: { default: 0 } },
    },
  ],
};
```

:::callout{type="warning"}
Set `editableContent: true` and `contentSelector` when you want ProseMirror to manage rich text right inside your Angular component template (just like this callout box).
:::

## Interactive Angular Nodes Demo

:::demo{feature="angular-nodes"}
:::
