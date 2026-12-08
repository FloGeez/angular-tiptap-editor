import { Component, inject, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterLink } from "@angular/router";
import { SeoService } from "../services/seo.service";

interface CompareRow {
  criterion: string;
  ate: string;
  ngxTiptap: string;
  ckeditor: string;
  tinymce: string;
}

@Component({
  selector: "app-compare-page",
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="compare-page doc-enter">
      <header class="compare-header">
        <h1>How /ATE compares</h1>
        <p>
          A factual comparison of rich-text editors for Angular. Each library below makes real
          trade-offs depending on your team, budget, and architecture.
        </p>
      </header>

      <div class="table-wrap">
        <table class="compare-table">
          <thead>
            <tr>
              <th>Criterion</th>
              <th class="col-ate">/ATE</th>
              <th>ngx-tiptap</th>
              <th>CKEditor 5</th>
              <th>TinyMCE</th>
            </tr>
          </thead>
          <tbody>
            @for (row of rows; track row.criterion) {
              <tr>
                <td class="col-criterion">{{ row.criterion }}</td>
                <td class="col-ate">{{ row.ate }}</td>
                <td>{{ row.ngxTiptap }}</td>
                <td>{{ row.ckeditor }}</td>
                <td>{{ row.tinymce }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <section class="honest-notes">
        <h2>Choosing the right fit</h2>
        <div class="notes-grid">
          <div class="note-col">
            <h3>When ngx-tiptap fits better</h3>
            <p>
              You want a minimal, unopinionated Angular binding around raw Tiptap and plan to build
              every toolbar, bubble menu, slash command, and table interaction yourself.
            </p>
          </div>
          <div class="note-col">
            <h3>When CKEditor 5 or TinyMCE fit better</h3>
            <p>
              You need a commercial enterprise SLA, dedicated support contracts, or turnkey
              compliance add-ons such as Track Changes and Word/PDF export, and have the licensing
              budget.
            </p>
          </div>
          <div class="note-col">
            <h3>When /ATE fits best</h3>
            <p>
              You want a Signal-native Angular 18+ editor on Tiptap v3 with pro tables, clean
              Office paste, floating TOC, and live Angular Nodes — free under MIT and customizable.
            </p>
          </div>
        </div>
      </section>

      <div class="compare-cta">
        <a routerLink="/docs/getting-started" class="btn-primary">Read documentation</a>
        <a routerLink="/playground" class="btn-secondary">Open playground</a>
      </div>
    </div>
  `,
  styles: [
    `
      .compare-page {
        max-width: var(--doc-max-width);
        margin: 0 auto;
        padding: 3.5rem 1.5rem 5rem;
      }

      .compare-header {
        max-width: 62ch;
        margin-bottom: 2.5rem;
      }

      .compare-header h1 {
        margin: 0 0 0.75rem;
        font-size: clamp(1.9rem, 3.6vw, 2.5rem);
        font-weight: 700;
        letter-spacing: -0.028em;
      }

      .compare-header p {
        margin: 0;
        font-size: 1rem;
        line-height: 1.62;
        color: var(--doc-text-secondary);
      }

      .table-wrap {
        overflow-x: auto;
        border-radius: 12px;
        border: 1px solid var(--doc-border);
        background: var(--doc-surface);
        margin-bottom: 3.5rem;
      }

      .compare-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13.5px;
      }

      .compare-table th,
      .compare-table td {
        padding: 0.9rem 1rem;
        text-align: left;
        border-bottom: 1px solid var(--doc-border);
        vertical-align: top;
        line-height: 1.5;
      }

      .compare-table thead th {
        font-size: 13px;
        font-weight: 600;
        color: var(--doc-text-secondary);
        background: var(--doc-bg);
      }

      .compare-table tbody tr:last-child td {
        border-bottom: none;
      }

      .col-criterion {
        font-weight: 600;
        color: var(--doc-text);
        white-space: nowrap;
      }

      .col-ate {
        color: var(--doc-text);
        font-weight: 500;
        border-left: 1px solid var(--doc-border);
        border-right: 1px solid var(--doc-border);
      }

      .compare-table thead th.col-ate {
        color: var(--doc-primary);
        border-top: 2px solid var(--doc-primary);
      }

      .honest-notes h2 {
        margin: 0 0 1.5rem;
        font-size: 1.25rem;
        font-weight: 600;
        letter-spacing: -0.015em;
      }

      .notes-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        border-top: 1px solid var(--doc-border);
        padding-top: 1.75rem;
        margin-bottom: 2.75rem;
      }

      .note-col {
        padding: 0 1.5rem;
        border-left: 1px solid var(--doc-border);
      }

      .note-col:first-child {
        padding-left: 0;
        border-left: none;
      }

      .note-col:last-child {
        padding-right: 0;
      }

      .note-col h3 {
        margin: 0 0 0.5rem;
        font-size: 0.98rem;
        font-weight: 600;
      }

      .note-col p {
        margin: 0;
        font-size: 0.92rem;
        line-height: 1.6;
        color: var(--doc-text-secondary);
      }

      .compare-cta {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }

      .btn-primary,
      .btn-secondary {
        display: inline-flex;
        align-items: center;
        height: 40px;
        padding: 0 18px;
        border-radius: 9px;
        font-size: 14px;
        font-weight: 600;
        text-decoration: none;
        transition:
          background-color 150ms var(--ease-out),
          border-color 150ms var(--ease-out),
          transform 140ms var(--ease-out);
      }

      .btn-primary {
        background: var(--doc-primary);
        color: #ffffff;
      }

      .btn-primary:hover {
        background: var(--doc-primary-hover);
      }

      .btn-secondary {
        border: 1px solid var(--doc-border);
        background: var(--doc-surface);
        color: var(--doc-text);
      }

      .btn-secondary:hover {
        border-color: var(--doc-border-strong);
      }

      .btn-primary:active,
      .btn-secondary:active {
        transform: scale(0.97);
      }

      @media (max-width: 820px) {
        .notes-grid {
          grid-template-columns: 1fr;
          gap: 1.75rem;
        }
        .note-col {
          padding: 0;
          border-left: none;
          padding-top: 1.25rem;
          border-top: 1px solid var(--doc-border);
        }
        .note-col:first-child {
          padding-top: 0;
          border-top: none;
        }
      }
    `,
  ],
})
export class ComparePageComponent implements OnInit {
  private seo = inject(SeoService);

  readonly rows: CompareRow[] = [
    {
      criterion: "Core engine",
      ate: "Tiptap v3 (ProseMirror)",
      ngxTiptap: "Tiptap v2 / v3 (ProseMirror)",
      ckeditor: "CKEditor 5 custom engine",
      tinymce: "TinyMCE custom engine",
    },
    {
      criterion: "Angular architecture",
      ate: "Native Signals, OnPush, standalone",
      ngxTiptap: "Thin directive wrapper",
      ckeditor: "Official Angular wrapper",
      tinymce: "Official Angular wrapper",
    },
    {
      criterion: "Ready-to-use UI",
      ate: "Toolbar, bubble menus, slash, TOC, dark mode",
      ngxTiptap: "None (bring your own UI)",
      ckeditor: "Classic, balloon, and inline UI",
      tinymce: "Classic and inline UI",
    },
    {
      criterion: "Angular components as nodes",
      ate: "Built-in (AteAngularNodeView)",
      ngxTiptap: "Custom NodeView required",
      ckeditor: "Custom plugin required",
      tinymce: "HTML widgets only",
    },
    {
      criterion: "Word and Excel paste",
      ate: "Clean paste + Keep / Merge / Clean prompt (MIT)",
      ngxTiptap: "Manual setup",
      ckeditor: "Paste from Office (Enhanced is paid)",
      tinymce: "PowerPaste (paid)",
    },
    {
      criterion: "Pro tables (drag, sort, filter)",
      ate: "Built-in, free (MIT)",
      ngxTiptap: "Manual setup",
      ckeditor: "Basic free; advanced paid",
      tinymce: "Basic free; advanced paid",
    },
    {
      criterion: "Lossless Markdown",
      ate: "Built-in (@tiptap/markdown + HTML fallback)",
      ngxTiptap: "Manual setup",
      ckeditor: "Markdown GFM plugin",
      tinymce: "Limited / plugin",
    },
    {
      criterion: "License and pricing",
      ate: "100% MIT",
      ngxTiptap: "MIT",
      ckeditor: "GPLv2+ or commercial license",
      tinymce: "GPLv2+ or commercial license",
    },
  ];

  ngOnInit() {
    this.seo.update(
      "Compare",
      "Factual comparison of @flogeez/angular-tiptap-editor vs ngx-tiptap, CKEditor 5, and TinyMCE for Angular."
    );
  }
}
