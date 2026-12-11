import { Component, computed, inject } from "@angular/core";
import { AteAngularNode, AteAngularNodeView, AteEditorRegistry } from "angular-tiptap-editor";
import { EditorStateViewComponent } from "../components/editor-state-view.component";

/**
 * A live line of the home page: the state snapshot the page's own editor exposes as a
 * signal, so the reader sees what their toolbar would get while they select text.
 */
@Component({
  selector: "app-home-state-line-node",
  standalone: true,
  imports: [EditorStateViewComponent],
  template: `
    <div class="state-line-node" contenteditable="false">
      <app-editor-state-view variant="line" [state]="state()" />
    </div>
  `,
  styles: [
    `
      .state-line-node {
        margin: 0.75rem 0 1.25rem;
      }
    `,
  ],
})
export class HomeStateLineNodeComponent extends AteAngularNodeView {
  private registry = inject(AteEditorRegistry);

  /** The reference of the editor this node lives in */
  readonly state = computed(() => {
    const editor = this.editor();
    for (const ref of this.registry.editors().values()) {
      if (ref.editor === editor) {
        return ref.stateSignal();
      }
    }
    return null;
  });
}

export const HOME_STATE_LINE_NODE: AteAngularNode = {
  component: HomeStateLineNodeComponent,
  name: "homeStateLine",
};
