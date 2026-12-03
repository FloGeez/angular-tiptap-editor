import { Component, ChangeDetectionStrategy, computed, inject, input } from "@angular/core";
import type { Editor } from "@tiptap/core";
import { AteBlockTypeService } from "../../services/ate-block-type.service";
import { AteEditorI18n } from "../../services/ate-editor-i18n.service";
import { AteEditorCommandsService } from "../../services/ate-editor-commands.service";
import { AteButtonComponent } from "../ui/ate-button.component";
import { ateBlockTypeOf } from "../../utils/ate-block-type.utils";
import { ateBlockTypeLabel } from "./ate-block-type-labels";

/**
 * Trigger of the "Turn into" menu, first in the bubble menu as in Notion: it names the type of the
 * selected block ("Text", "Heading 1"...) and opens the list of the other types.
 */
@Component({
  selector: "ate-block-type-button",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AteButtonComponent],
  template: `
    <ate-button
      class="ate-block-type"
      variant="text"
      [title]="t().turnInto"
      (buttonClick)="onToggle($event)">
      <span class="ate-block-type-label">{{ label() }}</span>
      <span class="ate-block-type-chevron" aria-hidden="true"></span>
    </ate-button>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        align-items: center;
      }

      :host ::ng-deep .ate-button.text-button {
        padding: 0 8px;
        gap: 6px;
        font-size: 13px;
        white-space: nowrap;
      }

      .ate-block-type-label {
        position: relative;
        z-index: 1;
      }

      .ate-block-type-chevron {
        position: relative;
        z-index: 1;
        width: 6px;
        height: 6px;
        margin-top: -3px;
        border-right: 1.5px solid currentColor;
        border-bottom: 1.5px solid currentColor;
        transform: rotate(45deg);
        opacity: 0.7;
      }
    `,
  ],
})
export class AteBlockTypeButtonComponent {
  editor = input.required<Editor>();

  private readonly blockTypeService = inject(AteBlockTypeService);
  private readonly i18nService = inject(AteEditorI18n);
  private readonly editorCommands = inject(AteEditorCommandsService);

  readonly t = this.i18nService.bubbleMenu;

  readonly label = computed(() => {
    this.editorCommands.editorState();
    const type = ateBlockTypeOf(this.editor().state);
    return type
      ? ateBlockTypeLabel(type, this.i18nService.bubbleMenu(), this.i18nService.slashCommands())
      : this.t().turnInto;
  });

  onToggle(event: Event) {
    event.stopPropagation();
    this.blockTypeService.open();
  }
}
