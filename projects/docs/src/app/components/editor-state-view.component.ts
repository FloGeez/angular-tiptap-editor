import { Component, computed, input, output } from "@angular/core";
import { AteEditorStateSnapshot } from "angular-tiptap-editor";

interface StateChip {
  label: string;
  value?: string;
}

/**
 * Shows the state snapshot an editor exposes as a signal (`AteEditorRef.stateSignal`):
 * where the caret is, the selection, the active marks and what can be done.
 * `panel` is the playground inspector (a drawer along the bottom of the screen), `line` the
 * one-line version of the home page.
 */
@Component({
  selector: "app-editor-state-view",
  standalone: true,
  template: `
    @if (variant() === "line") {
      <div class="state-line" aria-live="polite">
        <span class="line-label">Your toolbar sees</span>
        @for (chip of lineChips(); track chip.label) {
          <span class="chip" [class.chip-strong]="$first">
            {{ chip.label }}
            @if (chip.value) {
              <span class="chip-value">{{ chip.value }}</span>
            }
          </span>
        }
      </div>
    } @else {
      <aside class="inspector" aria-label="Editor state" data-testid="studio-inspector-panel">
        <div class="inspector-head">
          <span class="live-indicator" aria-hidden="true"></span>
          <span class="inspector-title">Inspector</span>
          <span class="focus-badge" [class.is-on]="state()?.isFocused">
            {{ state()?.isFocused ? "Focused" : "Not focused" }}
          </span>
          <span class="focus-badge" [class.is-on]="state()?.isEditable ?? true">
            {{ (state()?.isEditable ?? true) ? "Editable" : "Read-only" }}
          </span>
          <span class="inspector-intro">
            What the editor exposes as a signal, updated as you type and move the caret.
          </span>
          <button
            type="button"
            class="inspector-close"
            aria-label="Close the inspector"
            (click)="closed.emit()">
            ×
          </button>
        </div>

        <div class="inspector-scroll">
          <section class="sec">
            <div class="sec-label">Where the caret is</div>
            <div class="path">
              <span class="path-item">doc</span>
              @for (item of path(); track $index) {
                <span class="path-sep" aria-hidden="true">/</span>
                <span class="path-item" [class.is-last]="$last">{{ item }}</span>
              }
            </div>
            @if (alignment()) {
              <div class="node-meta">
                <span class="chip">align: {{ alignment() }}</span>
              </div>
            }
          </section>

          <section class="sec">
            <div class="sec-label">Selection</div>
            <dl class="pairs">
              <div>
                <dt>type</dt>
                <dd>{{ state()?.selection?.type ?? "none" }}</dd>
              </div>
              <div>
                <dt>from → to</dt>
                <dd>{{ state()?.selection?.from ?? 0 }} → {{ state()?.selection?.to ?? 0 }}</dd>
              </div>
              <div>
                <dt>empty</dt>
                <dd>{{ state()?.selection?.empty ?? true }}</dd>
              </div>
              @if (state()?.selection?.type === "cell") {
                <div>
                  <dt>singleCell</dt>
                  <dd>{{ state()?.selection?.isSingleCell ?? false }}</dd>
                </div>
              }
            </dl>
          </section>

          <section class="sec">
            <div class="sec-label">Marks</div>
            <div class="chips">
              @for (chip of marks(); track chip.label) {
                <span class="chip">
                  {{ chip.label }}
                  @if (chip.value) {
                    <span class="chip-value">{{ chip.value }}</span>
                  }
                </span>
              } @empty {
                <span class="none">None on the selection</span>
              }
            </div>
          </section>

          <section class="sec">
            <div class="sec-label">Can do now</div>
            <div class="chips">
              @for (item of abilities(); track item.label) {
                <span class="chip" [class.is-off]="!item.on">{{ item.label }}</span>
              }
            </div>
          </section>

          <section class="sec sec-code">
            <div class="sec-label">Read it from your code</div>
            <pre class="snippet"><code>{{ snippet() }}</code></pre>
          </section>
        </div>
      </aside>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .chip {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 3px 8px;
        border-radius: 6px;
        background: var(--doc-surface-subtle);
        box-shadow: inset 0 0 0 1px var(--doc-border);
        font-family: var(--doc-font-mono);
        font-size: 11.5px;
        line-height: 1.4;
        color: var(--doc-text);
        white-space: nowrap;
      }

      .chip-value {
        color: var(--doc-text-muted);
        max-width: 14ch;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .chip.is-off {
        color: var(--doc-text-muted);
        background: transparent;
        text-decoration: line-through;
        text-decoration-color: var(--doc-border-strong);
      }

      /* One line on the home page, under the text it describes */
      .state-line {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        min-height: 40px;
        padding: 8px 12px;
        border-radius: 10px;
        background: var(--doc-code-bg);
        box-shadow: inset 0 0 0 1px var(--doc-code-border);
        user-select: none;
      }

      .line-label {
        margin-right: 4px;
        font-family: var(--doc-font-sans);
        font-size: 12.5px;
        font-weight: 600;
        color: var(--doc-text-muted);
      }

      .chip-strong {
        background: var(--doc-primary-soft);
        box-shadow: inset 0 0 0 1px transparent;
        color: var(--doc-primary);
      }

      /* Playground drawer: the sections side by side along the bottom of the screen */
      .inspector {
        display: flex;
        flex-direction: column;
        max-height: 100%;
        background: var(--doc-surface);
      }

      .inspector-head {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 1.5rem;
        border-bottom: 1px solid var(--doc-border);
      }

      .inspector-title {
        font-size: 13px;
        font-weight: 600;
        color: var(--doc-text);
      }

      .live-indicator {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #10b981;
        box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.16);
        flex-shrink: 0;
      }

      .node-meta {
        margin-top: 8px;
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
      }

      .focus-badge {
        font-family: var(--doc-font-mono);
        font-size: 10.5px;
        font-weight: 600;
        padding: 2px 6px;
        border-radius: 999px;
        background: var(--doc-surface-subtle);
        color: var(--doc-text-muted);
      }

      .focus-badge.is-on {
        background: var(--doc-primary-soft);
        color: var(--doc-primary);
      }

      .inspector-close {
        width: 26px;
        height: 26px;
        margin-left: auto;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--doc-text-muted);
        font-size: 17px;
        line-height: 1;
        cursor: pointer;
      }

      @media (hover: hover) and (pointer: fine) {
        .inspector-close:hover {
          background: var(--doc-surface-subtle);
          color: var(--doc-text);
        }
      }

      .inspector-scroll {
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        display: grid;
        grid-template-columns:
          minmax(150px, 0.8fr) minmax(150px, 0.8fr) minmax(170px, 1fr) minmax(200px, 1.2fr)
          minmax(280px, 1.6fr);
        gap: 1.25rem 2rem;
        padding: 14px 1.5rem 18px;
      }

      .inspector-intro {
        font-size: 12.5px;
        color: var(--doc-text-muted);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      @media (max-width: 1100px) {
        .inspector-scroll {
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
        }
        .sec-code {
          grid-column: 1 / -1;
        }
      }

      @media (max-width: 720px) {
        .inspector-intro {
          display: none;
        }
        .inspector-head,
        .inspector-scroll {
          padding-inline: 1rem;
        }
      }

      .sec-label {
        font-size: 12.5px;
        font-weight: 650;
        color: var(--doc-text-muted);
        margin-bottom: 8px;
      }

      .path {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
        font-family: var(--doc-font-mono);
        font-size: 12px;
        color: var(--doc-text-secondary);
      }

      .path-item.is-last {
        padding: 1px 6px;
        border-radius: 5px;
        background: var(--doc-primary-soft);
        color: var(--doc-primary);
        font-weight: 600;
      }

      .path-sep {
        color: var(--doc-text-muted);
      }

      .pairs {
        display: grid;
        gap: 4px;
        margin: 0;
      }

      .pairs div {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        font-size: 12.5px;
      }

      .pairs dt {
        color: var(--doc-text-secondary);
      }

      .pairs dd {
        margin: 0;
        font-family: var(--doc-font-mono);
        color: var(--doc-text);
      }

      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
      }

      .none {
        font-size: 12.5px;
        color: var(--doc-text-muted);
      }

      .snippet {
        margin: 0;
        padding: 10px 12px;
        border-radius: 8px;
        background: var(--doc-code-bg);
        box-shadow: inset 0 0 0 1px var(--doc-code-border);
        overflow-x: auto;
        font-family: var(--doc-font-mono);
        font-size: 11.5px;
        line-height: 1.55;
        color: var(--doc-code-text);
      }
    `,
  ],
})
export class EditorStateViewComponent {
  readonly state = input<AteEditorStateSnapshot | null>(null);
  readonly variant = input<"panel" | "line">("panel");
  readonly editorId = input("my-editor");
  readonly closed = output<void>();

  /** From the document down to the node holding the caret */
  readonly path = computed(() => {
    const s = this.state();
    if (!s) {
      return ["paragraph"];
    }
    const n = s.nodes;
    const items: string[] = [];
    if (n.isTable) {
      items.push("table");
    }
    if (n.isTableCell) {
      if (n.isTableHeaderRow) {
        items.push("header row cell");
      } else if (n.isTableHeaderColumn) {
        items.push("header col cell");
      } else {
        items.push("cell");
      }
    }
    if (n.isBulletList) {
      items.push("bulletList");
    }
    if (n.isOrderedList) {
      items.push("orderedList");
    }
    if (n.isTaskList) {
      items.push("taskList");
    }
    if (n.isBlockquote) {
      items.push("blockquote");
    }
    const heading = n.h1 ? 1 : n.h2 ? 2 : n.h3 ? 3 : 0;
    if (heading) {
      items.push(`heading ${heading}`);
    } else if (n.isCodeBlock) {
      items.push("codeBlock");
    } else if (n.isImage) {
      items.push("image");
    } else {
      // The head of a text selection sits in a text node: name its block instead
      const name = n.activeNodeName;
      items.push(!name || name === "text" ? "paragraph" : name);
    }
    return items;
  });

  readonly alignment = computed(() => {
    const n = this.state()?.nodes;
    if (!n) {
      return null;
    }
    if (n.alignCenter) {
      return "center";
    }
    if (n.alignRight) {
      return "right";
    }
    if (n.alignJustify) {
      return "justify";
    }
    if (n.alignLeft) {
      return "left";
    }
    return null;
  });

  readonly marks = computed<StateChip[]>(() => {
    const m = this.state()?.marks;
    if (!m) {
      return [];
    }
    const chips: StateChip[] = [];
    const flags = [
      "bold",
      "italic",
      "underline",
      "strike",
      "code",
      "highlight",
      "superscript",
      "subscript",
    ] as const;
    for (const flag of flags) {
      if (m[flag]) {
        chips.push({ label: flag });
      }
    }
    if (m.link) {
      chips.push({ label: "link", value: m.linkHref ?? undefined });
    }
    if (m.color) {
      chips.push({ label: "color", value: m.color });
    } else if (m.computedColor) {
      chips.push({ label: "computedColor", value: m.computedColor });
    }
    if (m.background) {
      chips.push({ label: "bg", value: m.background });
    } else if (m.computedBackground) {
      chips.push({ label: "computedBg", value: m.computedBackground });
    }
    if (m.fontFamily) {
      chips.push({ label: "font", value: m.fontFamily });
    }
    if (m.fontSize) {
      chips.push({ label: "size", value: m.fontSize });
    } else if (m.computedFontSize) {
      chips.push({ label: "computedSize", value: `${m.computedFontSize}px` });
    }
    return chips;
  });

  readonly abilities = computed(() => {
    const s = this.state();
    const can = s?.can;
    const base = [
      { label: "undo", on: !!can?.undo },
      { label: "redo", on: !!can?.redo },
      { label: "bold", on: !!can?.toggleBold },
      { label: "italic", on: !!can?.toggleItalic },
      { label: "link", on: !!can?.toggleLink },
      { label: "insertTable", on: !!can?.insertTable },
    ];
    if (s?.nodes.isTable) {
      base.push(
        { label: "addRow", on: !!can?.addRowAfter },
        { label: "addCol", on: !!can?.addColumnAfter },
        { label: "mergeCells", on: !!can?.mergeCells },
        { label: "splitCell", on: !!can?.splitCell },
        { label: "deleteTable", on: !!can?.deleteTable }
      );
    }
    return base;
  });

  readonly lineChips = computed<StateChip[]>(() => {
    const s = this.state();
    const path = this.path();
    const chips: StateChip[] = [{ label: path[path.length - 1] }];
    chips.push(...this.marks());
    if (s && !s.selection.empty) {
      chips.push({ label: "selection", value: `${s.selection.from} → ${s.selection.to}` });
    }
    return chips;
  });

  readonly snippet = computed(
    () => `private registry = inject(AteEditorRegistry);

state = computed(() =>
  this.registry.get("${this.editorId()}")?.stateSignal()
);

// state()?.marks.bold, state()?.selection.from, state()?.can.undo…`
  );
}
