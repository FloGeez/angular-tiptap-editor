import { Component, computed, model, output } from "@angular/core";
import { CommonModule } from "@angular/common";
import { AteBlockControlsMode, AtePasteMode, AteTocVariant } from "angular-tiptap-editor";
import { PlaygroundStudioState } from "./playground-code-gen";

@Component({
  selector: "app-playground-config-panel",
  standalone: true,
  imports: [CommonModule],
  template: `
    <aside
      class="studio-drawer right"
      aria-label="Editor configuration"
      data-testid="studio-config-panel">
      <div class="drawer-head">
        <div class="drawer-title">
          <svg
            viewBox="0 0 24 24"
            width="15"
            height="15"
            fill="none"
            stroke="currentColor"
            stroke-width="1.9"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true">
            <line x1="4" x2="4" y1="21" y2="14" />
            <line x1="4" x2="4" y1="10" y2="3" />
            <line x1="12" x2="12" y1="21" y2="12" />
            <line x1="12" x2="12" y1="8" y2="3" />
            <line x1="20" x2="20" y1="21" y2="16" />
            <line x1="20" x2="20" y1="12" y2="3" />
            <line x1="2" x2="6" y1="14" y2="14" />
            <line x1="10" x2="14" y1="8" y2="8" />
            <line x1="18" x2="22" y1="16" y2="16" />
          </svg>
          <span>Configuration</span>
          <span class="active-badge">{{ activeCount() }} on</span>
        </div>

        <div class="head-actions">
          <button type="button" class="reset-link" (click)="resetConfig.emit()">Reset</button>
          <button
            type="button"
            class="drawer-close"
            aria-label="Close config panel"
            (click)="closed.emit()">
            ×
          </button>
        </div>
      </div>

      <div class="drawer-scroll">
        <!-- Mode & Editing -->
        <section class="panel-sec">
          <div class="sec-label">Mode &amp; Form Integration</div>
          <div class="switch-list">
            <label class="toggle-row">
              <span>Editable</span>
              <input
                type="checkbox"
                [checked]="state().editable"
                (change)="toggleBool('editable')" />
            </label>
            <label class="toggle-row">
              <span>Disabled state</span>
              <input
                type="checkbox"
                [checked]="state().disabled"
                (change)="toggleBool('disabled')" />
            </label>
            <label class="toggle-row">
              <span>Floating toolbar</span>
              <input
                type="checkbox"
                [checked]="state().floatingToolbar"
                (change)="toggleBool('floatingToolbar')" />
            </label>
            <label class="toggle-row">
              <span>Reactive Form (CVA) bar</span>
              <input
                type="checkbox"
                [checked]="state().reactiveForm"
                (change)="toggleBool('reactiveForm')" />
            </label>
          </div>

          <div class="field-block">
            <span class="field-caption">Block handles</span>
            <div class="seg-group" role="group" aria-label="Block controls mode">
              @for (opt of blockControlModes; track opt) {
                <button
                  type="button"
                  class="seg-btn"
                  [class.active]="state().blockControls === opt"
                  (click)="patch('blockControls', opt)">
                  {{ opt }}
                </button>
              }
            </div>
          </div>
        </section>

        <!-- Menus & Extensions -->
        <section class="panel-sec">
          <div class="sec-label">Menus &amp; Extensions</div>
          <div class="switch-list">
            <label class="toggle-row">
              <span>Force toolbar in Notion</span>
              <input
                type="checkbox"
                [checked]="state().showToolbar"
                (change)="toggleBool('showToolbar')" />
            </label>
            <label class="toggle-row">
              <span>Bubble Menu</span>
              <input
                type="checkbox"
                [checked]="state().showBubbleMenu"
                (change)="toggleBool('showBubbleMenu')" />
            </label>
            <label class="toggle-row">
              <span>Slash Commands ( / )</span>
              <input
                type="checkbox"
                [checked]="state().enableSlashCommands"
                (change)="toggleBool('enableSlashCommands')" />
            </label>
            <label class="toggle-row">
              <span>Fonts, Sizes &amp; Colors</span>
              <input
                type="checkbox"
                [checked]="state().fontsAndColors"
                (change)="toggleBool('fontsAndColors')" />
            </label>
            <label class="toggle-row">
              <span>Text Align</span>
              <input
                type="checkbox"
                [checked]="state().textAlign"
                (change)="toggleBool('textAlign')" />
            </label>
            <label class="toggle-row">
              <span>Task Lists</span>
              <input
                type="checkbox"
                [checked]="state().taskList"
                (change)="toggleBool('taskList')" />
            </label>
            <label class="toggle-row">
              <span>Tables</span>
              <input
                type="checkbox"
                [checked]="state().table"
                (change)="toggleBool('table')" />
            </label>
            <label class="toggle-row">
              <span>Images &amp; Multi-select</span>
              <input
                type="checkbox"
                [checked]="state().image"
                (change)="toggleBool('image')" />
            </label>
            <label class="toggle-row">
              <span>Code Blocks</span>
              <input
                type="checkbox"
                [checked]="state().codeBlock"
                (change)="toggleBool('codeBlock')" />
            </label>
            <label class="toggle-row">
              <span>Multi-column layout (/2col – /4col)</span>
              <input
                type="checkbox"
                [checked]="state().enableColumns"
                (change)="toggleBool('enableColumns')" />
            </label>
          </div>
        </section>

        <!-- Pro Tables -->
        <section class="panel-sec">
          <div class="sec-label">Tables Pro</div>
          <div class="switch-list">
            <label class="toggle-row">
              <span>Row &amp; col drag handles</span>
              <input
                type="checkbox"
                [checked]="state().enableTableHandles"
                (change)="toggleBool('enableTableHandles')" />
            </label>
            <label class="toggle-row">
              <span>Typed column sort</span>
              <input
                type="checkbox"
                [checked]="state().enableTableSort"
                (change)="toggleBool('enableTableSort')" />
            </label>
            <label class="toggle-row">
              <span>Multi-column filter</span>
              <input
                type="checkbox"
                [checked]="state().enableTableFilter"
                (change)="toggleBool('enableTableFilter')" />
            </label>
          </div>
        </section>

        <!-- Paste Behavior -->
        <section class="panel-sec">
          <div class="sec-label">Paste Handling</div>
          <div class="field-block">
            <span class="field-caption">Word / Excel (office)</span>
            <div class="seg-group">
              @for (mode of pasteModes; track mode) {
                <button
                  type="button"
                  class="seg-btn"
                  [class.active]="state().pasteOffice === mode"
                  (click)="patch('pasteOffice', mode)">
                  {{ mode }}
                </button>
              }
            </div>
          </div>

          <div class="field-block">
            <span class="field-caption">Google Docs / Web (external)</span>
            <div class="seg-group">
              @for (mode of pasteModes; track mode) {
                <button
                  type="button"
                  class="seg-btn"
                  [class.active]="state().pasteExternal === mode"
                  (click)="patch('pasteExternal', mode)">
                  {{ mode }}
                </button>
              }
            </div>
          </div>

          <label class="toggle-row">
            <span>Markdown clipboard paste</span>
            <input
              type="checkbox"
              [checked]="state().pasteMarkdown"
              (change)="toggleBool('pasteMarkdown')" />
          </label>
        </section>

        <!-- Table of Contents -->
        <section class="panel-sec">
          <div class="sec-label">Table of Contents</div>
          <div class="switch-list">
            <label class="toggle-row">
              <span>Show outline</span>
              <input
                type="checkbox"
                [checked]="state().tocEnabled"
                (change)="toggleBool('tocEnabled')" />
            </label>
            <label class="toggle-row">
              <span>Floating rail</span>
              <input
                type="checkbox"
                [checked]="state().tocFloating"
                [disabled]="!state().tocEnabled"
                (change)="toggleBool('tocFloating')" />
            </label>
          </div>

          @if (state().tocEnabled) {
            <div class="field-block">
              <span class="field-caption">Variant</span>
              <div class="seg-group">
                @for (v of tocVariants; track v) {
                  <button
                    type="button"
                    class="seg-btn"
                    [class.active]="state().tocVariant === v"
                    (click)="patch('tocVariant', v)">
                    {{ v }}
                  </button>
                }
              </div>
            </div>
          }
        </section>

        <!-- Footer & Limits -->
        <section class="panel-sec">
          <div class="sec-label">Footer &amp; Character Limit</div>
          <label class="toggle-row">
            <span>Show editor footer</span>
            <input
              type="checkbox"
              [checked]="state().showFooter"
              (change)="toggleBool('showFooter')" />
          </label>
          <div class="field-block">
            <span class="field-caption">Max characters</span>
            <div class="seg-group">
              <button
                type="button"
                class="seg-btn"
                [class.active]="state().maxCharacters === 0"
                (click)="patch('maxCharacters', 0)">
                Off
              </button>
              <button
                type="button"
                class="seg-btn"
                [class.active]="state().maxCharacters === 1500"
                (click)="patch('maxCharacters', 1500)">
                1500
              </button>
              <button
                type="button"
                class="seg-btn"
                [class.active]="state().maxCharacters === 3000"
                (click)="patch('maxCharacters', 3000)">
                3000
              </button>
            </div>
          </div>
        </section>
      </div>
    </aside>
  `,
  styles: [
    `
      .studio-drawer {
        display: flex;
        flex-direction: column;
        height: 100%;
        max-height: calc(100vh - 9.5rem);
        border-radius: 14px;
        background: var(--doc-surface);
        box-shadow: 0 0 0 1px var(--doc-border);
        overflow: hidden;
      }

      .drawer-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 14px;
        border-bottom: 1px solid var(--doc-border);
      }

      .drawer-title {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        font-size: 13px;
        font-weight: 600;
        color: var(--doc-text);
      }

      .active-badge {
        font-family: var(--doc-font-mono);
        font-size: 10.5px;
        font-weight: 600;
        padding: 2px 6px;
        border-radius: 999px;
        background: var(--doc-primary-soft);
        color: var(--doc-primary);
      }

      .head-actions {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }

      .reset-link {
        border: none;
        background: transparent;
        color: var(--doc-text-muted);
        font-size: 11.5px;
        font-weight: 500;
        cursor: pointer;
        padding: 3px 6px;
        border-radius: 5px;
      }

      .drawer-close {
        width: 26px;
        height: 26px;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--doc-text-muted);
        font-size: 17px;
        line-height: 1;
        cursor: pointer;
      }

      @media (hover: hover) and (pointer: fine) {
        .reset-link:hover,
        .drawer-close:hover {
          background: var(--doc-surface-subtle);
          color: var(--doc-text);
        }
      }

      .drawer-scroll {
        flex: 1 1 auto;
        overflow-y: auto;
        padding: 14px;
        display: flex;
        flex-direction: column;
        gap: 18px;
      }

      .sec-label {
        font-family: var(--doc-font-mono);
        font-size: 10.5px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--doc-text-muted);
        margin-bottom: 8px;
      }

      .switch-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .toggle-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 6px 8px;
        border-radius: 7px;
        font-size: 12px;
        color: var(--doc-text-secondary);
        cursor: pointer;
        transition: background-color 140ms var(--ease-out);
      }

      @media (hover: hover) and (pointer: fine) {
        .toggle-row:hover {
          background: var(--doc-surface-subtle);
          color: var(--doc-text);
        }
      }

      .toggle-row input[type="checkbox"] {
        accent-color: var(--doc-primary);
        width: 15px;
        height: 15px;
        cursor: pointer;
      }

      .field-block {
        margin-top: 8px;
        display: flex;
        flex-direction: column;
        gap: 5px;
      }

      .field-caption {
        font-size: 11px;
        color: var(--doc-text-muted);
      }

      .seg-group {
        display: grid;
        grid-auto-flow: column;
        grid-auto-columns: 1fr;
        gap: 3px;
        padding: 3px;
        border-radius: 8px;
        background: var(--doc-surface-subtle);
        box-shadow: inset 0 0 0 1px var(--doc-border);
      }

      .seg-btn {
        height: 24px;
        border: none;
        border-radius: 5px;
        background: transparent;
        color: var(--doc-text-secondary);
        font-size: 11px;
        font-weight: 500;
        cursor: pointer;
        text-transform: capitalize;
        transition:
          background-color 140ms var(--ease-out),
          color 140ms var(--ease-out);
      }

      .seg-btn.active {
        background: var(--doc-surface);
        color: var(--doc-text);
        font-weight: 600;
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
      }

      @media (max-width: 1160px) {
        .studio-drawer {
          max-height: none;
        }
      }
    `,
  ],
})
export class PlaygroundConfigPanelComponent {
  readonly state = model.required<PlaygroundStudioState>();
  readonly closed = output<void>();
  readonly resetConfig = output<void>();

  readonly blockControlModes: AteBlockControlsMode[] = ["inside", "outside", "none"];
  readonly pasteModes: AtePasteMode[] = ["prompt", "merge", "clean"];
  readonly tocVariants: AteTocVariant[] = ["card", "minimal", "transparent"];

  readonly activeCount = computed(() => {
    const s = this.state();
    return [
      s.editable && !s.disabled,
      s.showBubbleMenu,
      s.enableSlashCommands,
      s.fontsAndColors,
      s.enableColumns,
      s.enableTableHandles,
      s.enableTableSort,
      s.enableTableFilter,
      s.pasteMarkdown,
      s.tocEnabled,
      s.reactiveForm,
    ].filter(Boolean).length;
  });

  patch<K extends keyof PlaygroundStudioState>(key: K, value: PlaygroundStudioState[K]) {
    this.state.update(prev => ({ ...prev, [key]: value }));
  }

  toggleBool(
    key: {
      [K in keyof PlaygroundStudioState]: PlaygroundStudioState[K] extends boolean ? K : never;
    }[keyof PlaygroundStudioState]
  ) {
    this.state.update(prev => ({ ...prev, [key]: !prev[key] }));
  }
}
