import { Component, computed, inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import { AteAngularNode, AteAngularNodeView } from "angular-tiptap-editor";
import { DocsLocaleService } from "../pages/home-content";

/**
 * The "/" key of the home page: pressing it (or the / key of the keyboard outside a field)
 * inserts a line holding "/" right below, which opens the editor's real block menu.
 */
@Component({
  selector: "app-home-slash-key-node",
  standalone: true,
  host: { "(document:keydown)": "onDocumentKeydown($event)" },
  imports: [CommonModule],
  template: `
    <div class="slash-try" contenteditable="false">
      <button
        type="button"
        class="doc-key doc-key-square slash-key"
        [attr.aria-label]="copy().ariaLabel"
        (mousedown)="$event.stopPropagation()"
        (click)="openSlashMenu($event)">
        <span class="doc-key-face" aria-hidden="true">/</span>
      </button>
      <p class="slash-caption">
        {{ copy().beforeKey }} <kbd>/</kbd> {{ copy().afterKey }}
      </p>
    </div>
  `,
  styles: [
    `
      .slash-try {
        display: flex;
        align-items: center;
        gap: 18px;
        margin: 3rem 0 0;
        user-select: none;
      }

      .slash-key .doc-key-face {
        font-size: 30px;
        font-weight: 800;
      }

      /* One press when the page opens, to show the key is real */
      @media (prefers-reduced-motion: no-preference) {
        .slash-key .doc-key-face {
          animation: slashPress 520ms var(--ease-out) 900ms 1 both;
        }
      }

      @keyframes slashPress {
        0%,
        100% {
          transform: translateY(0);
        }
        35%,
        55% {
          transform: translateY(var(--doc-key-travel));
        }
      }

      .slash-caption {
        max-width: 42ch;
        margin: 0;
        font-family: var(--doc-font-sans);
        font-size: 14.5px;
        line-height: 1.5;
        color: var(--doc-text-secondary);
      }
    `,
  ],
})
export class HomeSlashKeyNodeComponent extends AteAngularNodeView {
  private readonly docsLocale = inject(DocsLocaleService);
  protected readonly copy = computed(() => this.docsLocale.homeCopy().slashKey);

  onDocumentKeydown(event: KeyboardEvent) {
    if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target?.closest("input, textarea, select, [contenteditable='true'], .ProseMirror")) {
      return;
    }
    event.preventDefault();
    this.insertSlashLine();
  }

  openSlashMenu(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.insertSlashLine();
  }

  /** Same move as the block + button: a new line holding "/", which opens the slash menu. */
  private insertSlashLine() {
    const editor = this.editor();
    const pos = this.getPos();
    if (!editor || !editor.isEditable || pos === undefined) {
      return;
    }
    const nextPos = pos + this.node().nodeSize;
    editor
      .chain()
      .focus()
      .insertContentAt(nextPos, { type: "paragraph", content: [{ type: "text", text: "/" }] })
      .setTextSelection(nextPos + 2)
      .run();
  }
}

export const HOME_SLASH_KEY_NODE: AteAngularNode = {
  component: HomeSlashKeyNodeComponent,
  name: "homeSlashKey",
};
