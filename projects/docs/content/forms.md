# Reactive forms

`<angular-tiptap-editor>` is a form control: bind it with `[formControl]` or `formControlName` and it behaves like any other field, with validators, the disabled state and touched and dirty tracking. The value is HTML.

```typescript
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { AngularTiptapEditorComponent } from "@flogeez/angular-tiptap-editor";

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, AngularTiptapEditorComponent],
  template: `
    <form [formGroup]="form">
      <angular-tiptap-editor
        editorId="summary"
        formControlName="summary"
        [config]="summaryConfig" />
      <angular-tiptap-editor editorId="body" formControlName="body" />
    </form>
  `,
})
export class ReleaseFormComponent {
  form = new FormGroup({
    summary: new FormControl("<p>A short highlight.</p>", Validators.required),
    body: new FormControl("", Validators.required),
  });

  summaryConfig: AteEditorConfig = {
    showToolbar: false,
    maxCharacters: 180,
    showFooter: true,
  };
}
```

:::demo{feature="forms"}
:::

## Disabling the field

Disable the control, not the editor: `this.form.controls.body.disable()`. The editor becomes read-only and comes back when the control is enabled. Use the `disabled` input only when the editor is not bound to a form.

## Limiting the length

`maxCharacters` stops typing at a limit, and `showFooter: true` shows the counts to the writer. For a validator, read the text length yourself: the value is HTML, so `Validators.maxLength` would count the tags.

## Several editors in one form

Give each editor an `editorId`. The [registry](/docs/programmatic-control) then reaches any of them by name, to focus the first invalid one for example:

```typescript
const registry = inject(AteEditorRegistry);
registry.get("summary")?.focus();
```
