import { Component, ChangeDetectionStrategy, computed, inject, input } from "@angular/core";
import type { Editor } from "@tiptap/core";
import { AteBlockTypeService } from "../../services/ate-block-type.service";
import { AteEditorI18n } from "../../services/ate-editor-i18n.service";
import { AteEditorCommandsService } from "../../services/ate-editor-commands.service";
import { AteButtonComponent } from "../ui/ate-button.component";
import { ateBlockTypeOf } from "../../utils/ate-block-type.utils";
import { ATE_BLOCK_TYPE_ICONS, ateBlockTypeLabel } from "./ate-block-type-labels";

/**
 * Trigger of the "Turn into" menu, first in the bubble menu: it shows the icon of the selected
 * block type and opens the list of the other types.
 */
@Component({
  selector: "ate-block-type-button",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AteButtonComponent],
  template: `
    @if (icon(); as iconName) {
      <ate-button
        class="ate-block-type"
        [icon]="iconName"
        [title]="tooltip()"
        [attr.data-block-type]="currentType() ?? 'other'"
        (buttonClick)="onToggle($event)"></ate-button>
    } @else {
      <ate-button
        class="ate-block-type"
        [title]="tooltip()"
        [attr.data-block-type]="currentType() ?? 'other'"
        (buttonClick)="onToggle($event)">
        <span class="ate-block-type-glyph" aria-hidden="true">T</span>
      </ate-button>
    }
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        align-items: center;
      }

      .ate-block-type-glyph {
        position: relative;
        z-index: 1;
        font-size: 16px;
        font-weight: 600;
        line-height: 1;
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

  readonly currentType = computed(() => {
    this.editorCommands.editorState();
    return ateBlockTypeOf(this.editor().state);
  });

  readonly icon = computed(() => {
    const type = this.currentType();
    return type && type !== "paragraph" ? ATE_BLOCK_TYPE_ICONS[type] : null;
  });

  readonly tooltip = computed(() => {
    const type = this.currentType();
    if (!type) {
      return this.t().turnInto;
    }
    const label = ateBlockTypeLabel(
      type,
      this.i18nService.bubbleMenu(),
      this.i18nService.slashCommands()
    );
    return `${this.t().turnInto}: ${label}`;
  });

  onToggle(event: Event) {
    event.stopPropagation();
    this.blockTypeService.open();
  }
}
