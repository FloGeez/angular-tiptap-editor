import { Component, inject, computed, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  AngularTiptapEditorComponent,
  AteContentViewerComponent,
  AteEditorConfig,
  AteTableOfContentsComponent,
  ATE_DEFAULT_BUBBLE_MENU_CONFIG,
  ATE_DEFAULT_SLASH_COMMANDS_CONFIG,
} from "angular-tiptap-editor";
import { DocsThemeService } from "../services/docs-theme.service";
import { SeoService } from "../services/seo.service";

const PLAYGROUND_CONTENT = `
<h1>Notion-style Playground</h1>
<p>A distraction-free full-canvas surface powered by <strong>/ATE</strong>. Hover any block for drag handles and <strong>Turn Into</strong>, type <code>/</code> to insert blocks, or select text to format.</p>

<h2>Task Lists</h2>
<ul data-type="taskList">
  <li data-type="taskItem" data-checked="true"><p>Drag blocks by their handle on the left</p></li>
  <li data-type="taskItem" data-checked="true"><p>Click a handle to open Turn Into</p></li>
  <li data-type="taskItem" data-checked="false"><p>Try pasting formatted content from Word, Excel, or Google Docs</p></li>
</ul>

<h2>Sortable &amp; Filterable Tables</h2>
<table>
  <tr>
    <th>Module</th>
    <th>Status</th>
    <th>Bundle</th>
  </tr>
  <tr>
    <td>Core Signals Editor</td>
    <td>Stable</td>
    <td>MIT</td>
  </tr>
  <tr>
    <td>Table Handles, Sort &amp; Filter</td>
    <td>Stable</td>
    <td>MIT</td>
  </tr>
  <tr>
    <td>HTML-Only Content Viewer</td>
    <td>New</td>
    <td>MIT</td>
  </tr>
</table>
`;

@Component({
  selector: "app-playground-page",
  standalone: true,
  imports: [
    CommonModule,
    AngularTiptapEditorComponent,
    AteContentViewerComponent,
    AteTableOfContentsComponent,
  ],
  template: `
    <div class="playground-canvas">
      <div class="playground-sheet docs-seamless-editor with-gutter">
        @defer (on idle) {
          <angular-tiptap-editor
            id="docs-playground-editor"
            [content]="initialContent"
            [config]="editorConfig()" />
        } @placeholder {
          <ate-content-viewer [html]="initialContent" [trusted]="true" />
        }
      </div>

      <ate-table-of-contents
        editorId="docs-playground-editor"
        [floating]="true"
        positionMode="fixed"
        position="right"
        variant="minimal"
        [hoverExpand]="true"
        [showTitle]="false" />
    </div>
  `,
  styles: [
    `
      .playground-canvas {
        min-height: calc(100vh - var(--doc-header-height));
        padding: 3rem 1.5rem 8rem;
      }

      .playground-sheet {
        max-width: 820px;
        margin: 0 auto;
      }

      @media (max-width: 1120px) {
        ate-table-of-contents {
          display: none !important;
        }
      }
    `,
  ],
})
export class PlaygroundPageComponent implements OnInit {
  private theme = inject(DocsThemeService);
  private seo = inject(SeoService);

  readonly initialContent = PLAYGROUND_CONTENT;

  readonly editorConfig = computed<AteEditorConfig>(() => ({
    theme: this.theme.darkMode() ? "dark" : "light",
    mode: "seamless",
    showToolbar: false,
    showBubbleMenu: true,
    bubbleMenu: {
      ...ATE_DEFAULT_BUBBLE_MENU_CONFIG,
      blockType: true,
      fontFamily: true,
      fontSize: true,
      highlightPicker: true,
      textColor: true,
    },
    enableSlashCommands: true,
    slashCommands: {
      ...ATE_DEFAULT_SLASH_COMMANDS_CONFIG,
      tableOfContents: true,
    },
    blockControls: "inside",
    enableTableHandles: true,
    enableTableSort: true,
    enableTableFilter: true,
    enableImageMultiSelect: true,
    imageSizes: { small: "33%", medium: "66%", large: "100%" },
    paste: { office: "prompt", external: "prompt" },
    placeholder: "Start writing, or type '/' for commands...",
  }));

  ngOnInit() {
    this.seo.update(
      "Playground",
      "Full-screen Notion-style playground for @flogeez/angular-tiptap-editor."
    );
  }
}
