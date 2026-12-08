# Reactive Forms & Multi-Editor Registry

`<angular-tiptap-editor>` implements Angular's `ControlValueAccessor`, so it works natively with `FormControl`, `FormGroup`, `Validators`, disabled states, and touched/dirty tracking.

## Reactive Forms Integration

```typescript
@Component({
  standalone: true,
  imports: [ReactiveFormsModule, AngularTiptapEditorComponent],
  template: `
    <form [formGroup]="form">
      <angular-tiptap-editor id="summary" formControlName="summary" [config]="summaryConfig" />
      <angular-tiptap-editor id="body" formControlName="body" />
    </form>
  `,
})
export class ReleaseFormComponent {
  form = new FormGroup({
    summary: new FormControl("<p>Short release highlight.</p>", Validators.required),
    body: new FormControl("<p>Detailed notes...</p>", Validators.required),
  });
}
```

## Multi-Instance Coordination (`AteEditorRegistry`)

Inject `AteEditorRegistry` anywhere in your app to inspect the currently focused editor, switch focus programmatically, or read HTML/Markdown from any registered instance by `id`:

```typescript
const registry = inject(AteEditorRegistry);
registry.get("summary")?.focus();
const md = registry.activeEditor()?.getContent("markdown");
```

:::callout{type="tip"}
Setting a unique `id` on each `<angular-tiptap-editor>` lets `AteTableOfContentsComponent` and `AteEditorRegistry` target the exact instance you want.
:::

## Interactive Multi-Editor Demo

:::demo{feature="forms"}
:::
