import { Injectable, signal } from "@angular/core";
import type { Editor } from "@tiptap/core";
import { AteBlockType, ateTurnInto } from "../utils/ate-block-type.utils";

/**
 * State of the "Turn into" menu, shared by its triggers (the bubble menu button, the drag handle)
 * and the dropdown that lists the block types.
 */
@Injectable()
export class AteBlockTypeService {
  /** Whether the dropdown is open */
  readonly isOpen = signal(false);

  /** Element that opened the dropdown, to anchor it; null anchors it to the selected text */
  readonly menuTrigger = signal<HTMLElement | null>(null);

  open(trigger: HTMLElement | null = null): void {
    this.menuTrigger.set(trigger);
    this.isOpen.set(true);
  }

  close(): void {
    this.isOpen.set(false);
  }

  /** Forgets the trigger once the dropdown is hidden, to keep the anchor stable during the animation */
  done(): void {
    this.menuTrigger.set(null);
  }

  turnInto(editor: Editor, type: AteBlockType): void {
    ateTurnInto(editor, type);
    this.close();
  }
}
