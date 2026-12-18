import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  booleanAttribute,
} from "@angular/core";
import { DomSanitizer, SafeHtml } from "@angular/platform-browser";

/**
 * Lightweight, SSR-safe HTML-only renderer for content produced by AngularTiptapEditorComponent.
 * Applies the exact same typography, lists, task lists, tables, code blocks, and theme tokens
 * as the editor without instantiating Tiptap or ProseMirror.
 */
@Component({
  selector: "ate-content-viewer",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: "ate-content-viewer-host",
    "[class.dark]": "theme() === 'dark'",
    "[attr.data-theme]": "theme() ?? null",
  },
  template: `<div class="ate-content-viewer" [innerHTML]="renderedHtml()"></div>`,
  styles: [
    `
      :host {
        display: block;
        color: var(--ate-text-color);
        line-height: var(--ate-line-height);
        word-wrap: break-word;
        overflow-wrap: break-word;
      }

      :host ::ng-deep .ate-content-viewer {
        max-width: var(--ate-content-max-width, none);
        margin-inline: auto;
        padding-inline-start: calc(var(--ate-content-padding-inline, 0px) + var(--ate-content-gutter, 0px));
        padding-inline-end: var(--ate-content-padding-inline, 0px);
        padding-block: var(--ate-content-padding-block, 0px);
      }

      :host ::ng-deep .ate-content-viewer > h1,
      :host ::ng-deep .ate-content-viewer > h2,
      :host ::ng-deep .ate-content-viewer > h3,
      :host ::ng-deep .ate-content-viewer > h4,
      :host ::ng-deep .ate-content-viewer > h5,
      :host ::ng-deep .ate-content-viewer > h6,
      :host ::ng-deep .ate-content-viewer > p,
      :host ::ng-deep .ate-content-viewer > ul,
      :host ::ng-deep .ate-content-viewer > ol,
      :host ::ng-deep .ate-content-viewer > blockquote,
      :host ::ng-deep .ate-content-viewer > pre {
        max-width: var(--ate-prose-max-width, none);
      }

      :host ::ng-deep .ate-content-viewer h1 {
        font-size: var(--ate-h1-size, 2em);
        font-weight: var(--ate-h1-weight, 700);
        margin: var(--ate-h1-margin, 0 0 0.5em 0);
        line-height: var(--ate-h1-line-height, 1.25);
        letter-spacing: var(--ate-h1-letter-spacing, normal);
      }

      :host ::ng-deep .ate-content-viewer h2 {
        font-size: var(--ate-h2-size, 1.5em);
        font-weight: var(--ate-h2-weight, 700);
        margin: var(--ate-h2-margin, 1.25em 0 0.5em 0);
        line-height: var(--ate-h2-line-height, 1.3);
        letter-spacing: var(--ate-h2-letter-spacing, normal);
      }

      :host ::ng-deep .ate-content-viewer h3 {
        font-size: var(--ate-h3-size, 1.25em);
        font-weight: var(--ate-h3-weight, 650);
        margin: var(--ate-h3-margin, 1em 0 0.45em 0);
        line-height: 1.35;
      }

      :host ::ng-deep .ate-content-viewer h4 {
        font-size: 1.1em;
        font-weight: 650;
        margin-top: 1em;
        margin-bottom: 0.4em;
      }

      :host ::ng-deep .ate-content-viewer p {
        font-size: var(--ate-p-size, 1em);
        margin: var(--ate-p-margin, 0.55em 0);
      }

      :host ::ng-deep .ate-content-viewer a {
        color: var(--ate-link-color);
        text-decoration: underline;
        text-underline-offset: 2px;
      }

      :host ::ng-deep .ate-content-viewer a:hover {
        color: var(--ate-link-hover-color);
      }

      :host ::ng-deep .ate-content-viewer ul {
        list-style-type: disc;
        list-style-position: outside;
        padding-left: 1.75em;
        margin: 0.55em 0;
      }

      :host ::ng-deep .ate-content-viewer ol {
        list-style-type: decimal;
        list-style-position: outside;
        padding-left: 1.75em;
        margin: 0.55em 0;
      }

      :host ::ng-deep .ate-content-viewer li::marker {
        color: var(--ate-list-marker-color);
      }

      :host ::ng-deep .ate-content-viewer ul[data-type="taskList"] {
        list-style-type: none;
        padding-left: 0;
      }

      :host ::ng-deep .ate-content-viewer ul[data-type="taskList"] ul[data-type="taskList"] {
        padding-left: 0;
        margin: 0.25em 0 0;
      }

      :host ::ng-deep .ate-content-viewer ul[data-type="taskList"] > li {
        display: flex;
        align-items: flex-start;
        gap: var(--ate-task-gap);
        margin: 0.35em 0;
      }

      :host ::ng-deep .ate-content-viewer ul[data-type="taskList"] > li > label {
        display: flex;
        align-items: center;
        height: calc(var(--ate-line-height) * 1em);
        flex-shrink: 0;
      }

      :host ::ng-deep .ate-content-viewer ul[data-type="taskList"] > li > label > input[type="checkbox"] {
        font-size: inherit;
        width: var(--ate-task-checkbox-size);
        height: var(--ate-task-checkbox-size);
        margin: 0;
        accent-color: var(--ate-task-checkbox-color);
        pointer-events: none;
      }

      :host ::ng-deep .ate-content-viewer ul[data-type="taskList"] > li > div {
        flex: 1;
        min-width: 0;
      }

      :host ::ng-deep .ate-content-viewer ul[data-type="taskList"] > li > div > p {
        margin: 0;
      }

      :host ::ng-deep .ate-content-viewer ul[data-type="taskList"] > li[data-checked="true"] > div {
        color: var(--ate-task-checked-text-color);
        text-decoration: line-through;
      }

      :host ::ng-deep .ate-content-viewer blockquote {
        border-left: 3px solid var(--ate-primary);
        padding-left: 1em;
        margin: 1em 0;
        color: var(--ate-text-secondary);
        font-style: italic;
      }

      :host ::ng-deep .ate-content-viewer code {
        background: var(--ate-surface-tertiary);
        color: var(--ate-text-primary);
        padding: 0.15em 0.38em;
        border-radius: 5px;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 0.88em;
      }

      :host ::ng-deep .ate-content-viewer pre {
        background: var(--ate-surface-secondary);
        border: 1px solid var(--ate-border);
        border-radius: 10px;
        padding: 0.9rem 1.1rem;
        overflow-x: auto;
        margin: 1em 0;
      }

      :host ::ng-deep .ate-content-viewer pre code {
        background: transparent;
        padding: 0;
        font-size: 0.86em;
        line-height: 1.55;
      }

      :host ::ng-deep .ate-content-viewer mark {
        background: var(--ate-highlight-bg);
        color: var(--ate-highlight-color);
        padding: 0.08em 0.2em;
        border-radius: 3px;
      }

      :host ::ng-deep .ate-content-viewer hr {
        border: none;
        border-top: 1px solid var(--ate-border);
        margin: 1.5em 0;
      }

      :host ::ng-deep .ate-content-viewer img {
        max-width: 100%;
        height: auto;
        border-radius: 8px;
      }

      :host ::ng-deep .ate-content-viewer table {
        width: 100%;
        border-collapse: collapse;
        margin: 1em 0;
        font-size: 0.94em;
      }

      :host ::ng-deep .ate-content-viewer th,
      :host ::ng-deep .ate-content-viewer td {
        border: 1px solid var(--ate-table-border-color, var(--ate-border));
        padding: 0.55em 0.75em;
        text-align: left;
        vertical-align: top;
      }

      :host ::ng-deep .ate-content-viewer th {
        background: var(--ate-table-header-background, var(--ate-surface-secondary));
        font-weight: 600;
      }

      :host ::ng-deep .ate-content-viewer table td[data-bg-color],
      :host ::ng-deep .ate-content-viewer table th[data-bg-color] {
        background: var(--ate-cell-bg);
      }

      :host ::ng-deep .ate-content-viewer table td[data-bg-color="gray"],
      :host ::ng-deep .ate-content-viewer table th[data-bg-color="gray"] {
        background: var(--ate-table-cell-bg-gray, rgba(100, 116, 139, 0.08));
      }

      :host ::ng-deep .ate-content-viewer table td[data-bg-color="accent"],
      :host ::ng-deep .ate-content-viewer table th[data-bg-color="accent"] {
        background: var(--ate-table-cell-bg-accent, color-mix(in srgb, var(--ate-primary) 7%, transparent));
      }

      :host ::ng-deep .ate-content-viewer table td[data-bg-color="blue"],
      :host ::ng-deep .ate-content-viewer table th[data-bg-color="blue"] {
        background: var(--ate-table-cell-bg-blue, rgba(59, 130, 246, 0.1));
      }

      :host ::ng-deep .ate-content-viewer table td[data-bg-color="green"],
      :host ::ng-deep .ate-content-viewer table th[data-bg-color="green"] {
        background: var(--ate-table-cell-bg-green, rgba(34, 197, 94, 0.1));
      }

      :host ::ng-deep .ate-content-viewer table td[data-bg-color="amber"],
      :host ::ng-deep .ate-content-viewer table th[data-bg-color="amber"] {
        background: var(--ate-table-cell-bg-amber, rgba(245, 158, 11, 0.12));
      }

      :host ::ng-deep .ate-content-viewer table td[data-bg-color="red"],
      :host ::ng-deep .ate-content-viewer table th[data-bg-color="red"] {
        background: var(--ate-table-cell-bg-red, rgba(239, 68, 68, 0.1));
      }

      :host ::ng-deep .ate-content-viewer table td[data-bg-color="purple"],
      :host ::ng-deep .ate-content-viewer table th[data-bg-color="purple"] {
        background: var(--ate-table-cell-bg-purple, rgba(168, 85, 247, 0.1));
      }

      :host ::ng-deep .ate-content-viewer table[data-border-color="muted"] {
        --ate-table-border-color: var(--ate-table-border-muted);
      }

      :host ::ng-deep .ate-content-viewer table[data-border-color="strong"] {
        --ate-table-border-color: var(--ate-table-border-strong);
      }

      :host ::ng-deep .ate-content-viewer table[data-border-color="primary"] {
        --ate-table-border-color: var(--ate-table-border-primary);
      }

      :host ::ng-deep .ate-content-viewer table[data-border-color="blue"] {
        --ate-table-border-color: var(--ate-table-border-blue);
      }

      :host ::ng-deep .ate-content-viewer table[data-border-color="green"] {
        --ate-table-border-color: var(--ate-table-border-green);
      }

      :host ::ng-deep .ate-content-viewer table[data-border-color="amber"] {
        --ate-table-border-color: var(--ate-table-border-amber);
      }

      :host ::ng-deep .ate-content-viewer table[data-border-color="red"] {
        --ate-table-border-color: var(--ate-table-border-red);
      }

      :host ::ng-deep .ate-content-viewer table[data-border-color="purple"] {
        --ate-table-border-color: var(--ate-table-border-purple);
      }

      :host ::ng-deep .ate-content-viewer table[data-border-style="horizontal"] td,
      :host ::ng-deep .ate-content-viewer table[data-border-style="horizontal"] th {
        border-left-color: transparent;
        border-right-color: transparent;
        border-top-color: transparent;
      }

      :host ::ng-deep .ate-content-viewer table[data-border-style="outer"] td,
      :host ::ng-deep .ate-content-viewer table[data-border-style="outer"] th {
        border-color: transparent;
      }

      :host ::ng-deep .ate-content-viewer table[data-border-style="outer"] tr:first-child td,
      :host ::ng-deep .ate-content-viewer table[data-border-style="outer"] tr:first-child th {
        border-top-color: var(--ate-table-border-color, var(--ate-border));
      }

      :host ::ng-deep .ate-content-viewer table[data-border-style="outer"] tr:last-child td,
      :host ::ng-deep .ate-content-viewer table[data-border-style="outer"] tr:last-child th {
        border-bottom-color: var(--ate-table-border-color, var(--ate-border));
      }

      :host ::ng-deep .ate-content-viewer table[data-border-style="outer"] td:first-child,
      :host ::ng-deep .ate-content-viewer table[data-border-style="outer"] th:first-child {
        border-left-color: var(--ate-table-border-color, var(--ate-border));
      }

      :host ::ng-deep .ate-content-viewer table[data-border-style="outer"] td:last-child,
      :host ::ng-deep .ate-content-viewer table[data-border-style="outer"] th:last-child {
        border-right-color: var(--ate-table-border-color, var(--ate-border));
      }

      :host ::ng-deep .ate-content-viewer table[data-border-style="none"] td,
      :host ::ng-deep .ate-content-viewer table[data-border-style="none"] th {
        border-color: transparent;
      }

      :host ::ng-deep .ate-content-viewer [data-ate-columns] {
        display: flex;
        align-items: stretch;
        gap: var(--ate-columns-gap, 1.5rem);
        margin: 1.25rem 0;
        width: 100%;
      }

      :host ::ng-deep .ate-content-viewer [data-ate-column] {
        flex: 1 1 0%;
        min-width: 0;
        box-sizing: border-box;
      }

      :host ::ng-deep .ate-content-viewer [data-ate-column] > :first-child {
        margin-top: 0;
      }

      :host ::ng-deep .ate-content-viewer [data-ate-column] > :last-child {
        margin-bottom: 0;
      }

      @media (max-width: 768px) {
        :host ::ng-deep .ate-content-viewer [data-ate-columns] {
          flex-direction: column;
          gap: 1rem;
        }

        :host ::ng-deep .ate-content-viewer [data-ate-column] {
          flex: 1 1 auto !important;
          width: 100% !important;
        }
      }
    `,
  ],
})
export class AteContentViewerComponent {
  private sanitizer = inject(DomSanitizer);

  /** HTML string produced by AngularTiptapEditorComponent */
  readonly html = input<string>("");

  /** Optional theme override ("light" | "dark") */
  readonly theme = input<"light" | "dark" | undefined>(undefined);

  /**
   * When true, bypasses Angular's HTML sanitizer so inline styles, data-* attributes,
   * and custom marks are preserved. Only enable for trusted or pre-sanitized HTML.
   */
  readonly trusted = input(false, { transform: booleanAttribute });

  readonly renderedHtml = computed<string | SafeHtml>(() => {
    const content = this.html() || "";
    return this.trusted() ? this.sanitizer.bypassSecurityTrustHtml(content) : content;
  });
}
