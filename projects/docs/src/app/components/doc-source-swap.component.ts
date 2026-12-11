import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  signal,
  viewChild,
} from "@angular/core";
import { DomSanitizer, SafeHtml } from "@angular/platform-browser";
import { Editor } from "@tiptap/core";
import { DocOutputView } from "./doc-control-bar.component";
import {
  buildLivingSource,
  LivingAngularShell,
  LivingSourceBlock,
  livingSourceText,
} from "../utils/living-source.utils";
import { highlightCodeToHtml } from "../utils/docs-syntax-highlight.utils";

interface SourceLine {
  no: number;
  html: SafeHtml;
}

/** The source lines of one top-level block of the page, or of the code around it (pos -1). */
interface SourceSegment {
  pos: number;
  lines: SourceLine[];
  /** Number of the blank line written after the block, if another block follows. */
  gapNo: number | null;
}

/**
 * Wraps a living document and, when the dock asks for Markdown or JSON, replaces it in place
 * with its source. Same diagonal wipe as the demo app (clip-path, 0.75s); a plain fade when
 * the system asks for reduced motion.
 *
 * With 1024px of room or more, the page stays on the left and the source file
 * stays in view on the right. The file glides to the block being read (the one at the reading
 * line, or the one holding the caret while typing) and marks it on both sides.
 */
@Component({
  selector: "app-doc-source-swap",
  standalone: true,
  host: { "(window:scroll)": "onWindowScroll()", "(window:resize)": "onWindowScroll()" },
  template: `
    <div
      class="swap"
      [class.flipped]="view() !== 'none' && !sideBySide()"
      [class.split]="sideBySide()">
      <div
        #pagePane
        class="page-pane"
        [attr.inert]="view() !== 'none' && !sideBySide() ? '' : null">
        <ng-content />
        @if (sideBySide()) {
          <span #blockMarker class="block-marker" aria-hidden="true"></span>
        }
      </div>

      <section
        class="source-pane"
        [attr.inert]="view() === 'none' ? '' : null"
        [attr.aria-label]="'Page source as ' + title()">
        <div class="source-head">
          <span class="source-title">{{ caption() }}</span>
          <button type="button" class="doc-mkey" (click)="copy()">
            <span class="doc-mkey-face">{{ copied() ? "Copied" : "Copy" }}</span>
          </button>
        </div>
        @if (sideBySide()) {
          <div #file class="file">
            @for (seg of segments(); track $index) {
              <div
                class="seg"
                [class.is-current]="seg.pos === currentPos()"
                [attr.data-pos]="seg.pos">
                @for (line of seg.lines; track line.no) {
                  <div class="ln">
                    <span class="no" aria-hidden="true">{{ line.no }}</span>
                    <code class="tx" [innerHTML]="line.html"></code>
                  </div>
                }
              </div>
              @if (seg.gapNo !== null) {
                <div class="ln">
                  <span class="no" aria-hidden="true">{{ seg.gapNo }}</span>
                  <code class="tx"></code>
                </div>
              }
            }
          </div>
        } @else {
          <pre class="source-pre"><code>{{ source() }}</code></pre>
        }
      </section>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .swap {
        position: relative;
        width: 100%;
      }

      .page-pane,
      .source-pane {
        width: 100%;
      }

      .source-pane {
        box-sizing: border-box;
        max-width: calc(var(--doc-max-width, 860px) + 3rem);
        margin: 0 auto;
        padding: 0 1.5rem;
        background: var(--doc-bg);
        transition: clip-path 0.75s cubic-bezier(0.4, 0, 0.2, 1);
      }

      /* Page shown: the page sets the height, the source waits folded on the right edge */
      .swap:not(.flipped):not(.split) .page-pane {
        position: relative;
        z-index: 1;
      }

      .swap:not(.flipped):not(.split) .source-pane {
        position: absolute;
        inset: 0;
        z-index: 2;
        overflow: hidden;
        pointer-events: none;
        clip-path: polygon(150% 0, 150% 0, 100% 100%, 100% 100%);
      }

      /* Source shown: the source sets the height and covers the page */
      .swap.flipped .page-pane {
        position: absolute;
        inset: 0;
        z-index: 1;
        overflow: hidden;
        pointer-events: none;
      }

      .swap.flipped .source-pane {
        position: relative;
        z-index: 2;
        min-height: 70vh;
        clip-path: polygon(0 0, 150% 0, 100% 100%, -50% 100%);
      }

      .source-head {
        position: sticky;
        top: var(--doc-header-offset, 64px);
        transition: top 240ms var(--ease-out);
        z-index: 1;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding: 1.25rem 0 0.85rem;
        background: var(--doc-bg);
        border-bottom: 1px solid var(--doc-border);
      }

      .source-title {
        font-family: var(--doc-font-sans);
        font-size: 15px;
        font-weight: 650;
        color: var(--doc-text);
      }

      .source-pre {
        margin: 1.25rem 0 0;
        padding: 1.1rem 1.25rem;
        border-radius: 12px;
        background: var(--doc-code-bg);
        box-shadow: inset 0 0 0 1px var(--doc-code-border);
        white-space: pre-wrap;
        overflow-wrap: anywhere;
        font-family: var(--doc-font-mono);
        font-size: 12.5px;
        line-height: 1.6;
        color: var(--doc-code-text);
      }

      /* ===== Split: page on the left, the file held in view on the right ===== */
      .swap.split {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 0.9fr);
        align-items: start;
      }

      .swap.split .page-pane {
        position: relative;
        min-width: 0;
      }

      .swap.split .source-pane {
        position: sticky;
        top: var(--doc-header-offset, 64px);
        display: flex;
        flex-direction: column;
        height: calc(100vh - var(--doc-header-offset, 64px));
        max-width: none;
        margin: 0;
        padding: 0;
        background: var(--doc-code-bg);
        border-left: 1px solid var(--doc-code-border);
        clip-path: none;
        transition: top 240ms var(--ease-out);
        animation: splitIn 260ms var(--ease-out);
      }

      .swap.split .source-head {
        position: static;
        flex-shrink: 0;
        padding: 0.7rem 0.9rem 0.7rem 1.25rem;
        background: var(--doc-code-bar);
        border-bottom: 1px solid var(--doc-code-border);
      }

      .swap.split .source-title {
        font-size: 13.5px;
      }

      .file {
        position: relative;
        flex: 1;
        min-height: 0;
        overflow: auto;
        overscroll-behavior: contain;
        padding: 0.75rem 0 7rem;
        font-family: var(--doc-font-mono);
        font-size: 12.5px;
        line-height: 1.65;
        color: var(--doc-code-text);
      }

      .seg {
        position: relative;
        transition: background-color 200ms var(--ease-out);
      }

      .seg.is-current {
        background: color-mix(in srgb, var(--doc-mark) 16%, transparent);
      }

      .seg.is-current::before {
        content: "";
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        width: 3px;
        background: var(--doc-mark);
      }

      .ln {
        display: grid;
        grid-template-columns: 3.6em minmax(0, 1fr);
        column-gap: 1em;
        padding-right: 1.25rem;
      }

      .no {
        text-align: right;
        color: var(--doc-text-muted);
        opacity: 0.6;
        font-variant-numeric: tabular-nums;
        user-select: none;
      }

      .seg.is-current .no {
        opacity: 1;
      }

      .tx {
        min-height: 1.65em;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
        font: inherit;
        background: none;
        padding: 0;
      }

      /* The block being read, marked in the page margin */
      .block-marker {
        position: absolute;
        left: 0;
        top: 0;
        width: 3px;
        height: 0;
        border-radius: 2px;
        background: var(--doc-mark);
        pointer-events: none;
        transition:
          transform 220ms var(--ease-out),
          height 220ms var(--ease-out);
      }

      @keyframes splitIn {
        from {
          opacity: 0;
          transform: translateX(16px);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .swap.split .source-pane {
          animation: none;
        }
        .block-marker,
        .seg {
          transition: none;
        }
        .source-head {
          transition: none;
        }
        .source-pane {
          transition: opacity 200ms linear;
        }
        .swap:not(.flipped):not(.split) .source-pane {
          opacity: 0;
        }
      }
    `,
  ],
})
export class DocSourceSwapComponent {
  readonly view = input<DocOutputView>("none");
  /** The editor of the page, read block by block. */
  readonly editor = input<Editor | null>(null);
  /** The component written around the content in the Angular view. */
  readonly angularShell = input<LivingAngularShell>({
    selector: "app-page",
    className: "PageComponent",
    config: null,
  });

  private readonly injector = inject(Injector);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly pagePane = viewChild<ElementRef<HTMLElement>>("pagePane");
  private readonly file = viewChild<ElementRef<HTMLElement>>("file");
  private readonly blockMarker = viewChild<ElementRef<HTMLElement>>("blockMarker");

  readonly segments = signal<SourceSegment[]>([]);
  /** Position of the top-level block being read or edited. */
  readonly currentPos = signal<number | null>(null);
  readonly copied = signal(false);
  /** The whole file, for the clipboard and the narrow view. */
  readonly source = signal("");
  /** Bumped when the document changes, to rebuild the file. */
  private readonly docVersion = signal(0);

  readonly title = computed(
    () =>
      ({ none: "", markdown: "Markdown", json: "JSON", html: "HTML", angular: "Angular" })[
        this.view()
      ]
  );

  readonly caption = computed(() => {
    switch (this.view()) {
      case "html":
        return "HTML, as (contentChange) sends it";
      case "angular":
        return "The Angular code of this page";
      default:
        return `${this.title()}, updated as you type`;
    }
  });

  /** Whether the screen has room for the page and its source side by side. */
  private readonly wide = signal(false);

  readonly sideBySide = computed(() => this.wide() && this.view() !== "none");

  private glideFrame = 0;
  private scrollFrame = 0;

  constructor() {
    // Rebuild the file when the document or the format changes
    effect(
      () => {
        this.docVersion();
        const editor = this.editor();
        const view = this.view();
        if (view === "none" || !editor || editor.isDestroyed) {
          this.segments.set([]);
          this.source.set("");
          return;
        }
        const blocks = buildLivingSource(editor, view, this.angularShell());
        this.source.set(livingSourceText(editor, view, blocks));
        this.segments.set(this.sideBySide() ? this.buildSegments(blocks) : []);
        if (this.sideBySide()) {
          afterNextRender(() => this.follow(false), { injector: this.injector });
        }
      },
      { allowSignalWrites: true }
    );

    // Rebuild at most once a frame while typing
    effect(onCleanup => {
      const editor = this.editor();
      if (!editor || this.view() === "none") {
        return;
      }
      let frame = 0;
      const onUpdate = () => {
        if (frame) {
          return;
        }
        frame = requestAnimationFrame(() => {
          frame = 0;
          this.docVersion.update(v => v + 1);
        });
      };
      editor.on("update", onUpdate);
      onCleanup(() => {
        cancelAnimationFrame(frame);
        editor.off("update", onUpdate);
      });
    });

    // While typing, the block holding the caret is the one to show
    effect(onCleanup => {
      const editor = this.editor();
      if (!editor || !this.sideBySide()) {
        return;
      }
      const onSelection = () => {
        const { $from } = editor.state.selection;
        if ($from.depth >= 1) {
          this.currentPos.set($from.before(1));
          this.follow(true);
        }
      };
      editor.on("selectionUpdate", onSelection);
      editor.on("update", onSelection);
      onCleanup(() => {
        editor.off("selectionUpdate", onSelection);
        editor.off("update", onSelection);
      });
    });

    const destroyRef = inject(DestroyRef);
    if (typeof window === "undefined" || !window.matchMedia) {
      return;
    }
    destroyRef.onDestroy(() => {
      cancelAnimationFrame(this.glideFrame);
      cancelAnimationFrame(this.scrollFrame);
    });

    const query = window.matchMedia("(min-width: 1024px)");
    this.wide.set(query.matches);
    const onChange = (event: MediaQueryListEvent) => this.wide.set(event.matches);
    query.addEventListener("change", onChange);
    destroyRef.onDestroy(() => query.removeEventListener("change", onChange));
  }

  onWindowScroll() {
    if (!this.sideBySide() || this.scrollFrame) {
      return;
    }
    this.scrollFrame = requestAnimationFrame(() => {
      this.scrollFrame = 0;
      this.follow(true, true);
    });
  }

  copy() {
    if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
      return;
    }
    navigator.clipboard.writeText(this.source()).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    });
  }

  private buildSegments(blocks: LivingSourceBlock[]): SourceSegment[] {
    let no = 1;
    return blocks.map(block => {
      const lines = block.lines.map(line => ({
        no: no++,
        html: this.sanitizer.bypassSecurityTrustHtml(highlightCodeToHtml(line, block.lang)),
      }));
      const gapNo = block.gapAfter ? no++ : null;
      return { pos: block.pos ?? -1, lines, gapNo };
    });
  }

  private blockElement(pos: number): HTMLElement | null {
    const editor = this.editor();
    if (!editor || editor.isDestroyed) {
      return null;
    }
    const dom = editor.view.nodeDOM(pos);
    return dom instanceof HTMLElement ? dom : null;
  }

  /** The block under the reading line, a third of the way down the screen. */
  private blockAtReadingLine(): number | null {
    const readingLine = window.innerHeight * 0.33;
    let found: number | null = null;
    const blocks = this.segments().filter(seg => seg.pos >= 0);
    for (const seg of blocks) {
      const el = this.blockElement(seg.pos);
      if (!el) {
        continue;
      }
      if (el.getBoundingClientRect().top <= readingLine) {
        found = seg.pos;
      } else {
        break;
      }
    }
    return found ?? blocks[0]?.pos ?? null;
  }

  /**
   * Marks the current block in the page margin and glides the file so the block's lines sit
   * at the same height as the block, kept inside the visible part of the file.
   */
  private follow(animate: boolean, fromScroll = false) {
    if (!this.sideBySide()) {
      return;
    }
    if (fromScroll || this.currentPos() === null) {
      this.currentPos.set(this.blockAtReadingLine());
    }
    const pos = this.currentPos();
    const file = this.file()?.nativeElement;
    const page = this.pagePane()?.nativeElement;
    if (pos === null || !file || !page) {
      return;
    }
    let seg = file.querySelector<HTMLElement>(`.seg[data-pos="${pos}"]`);
    if (!seg) {
      // The caret is in a block without source (the "/" key): use the closest one above
      const above = this.segments()
        .filter(s => s.pos >= 0 && s.pos <= pos)
        .pop();
      seg = above ? file.querySelector<HTMLElement>(`.seg[data-pos="${above.pos}"]`) : null;
    }
    const block = this.blockElement(pos);
    if (!seg || !block) {
      return;
    }

    const blockRect = block.getBoundingClientRect();
    const pageRect = page.getBoundingClientRect();
    const marker = this.blockMarker()?.nativeElement;
    if (marker) {
      marker.style.transform = `translate(${Math.round(blockRect.left - pageRect.left - 18)}px, ${Math.round(blockRect.top - pageRect.top)}px)`;
      marker.style.height = `${Math.round(blockRect.height)}px`;
    }

    const fileRect = file.getBoundingClientRect();
    const wanted = Math.min(
      Math.max(blockRect.top - fileRect.top, 24),
      Math.max(file.clientHeight * 0.4, 24)
    );
    const target = Math.max(0, seg.offsetTop - wanted);
    this.glideTo(file, target, animate);
  }

  private glideTo(file: HTMLElement, target: number, animate: boolean) {
    cancelAnimationFrame(this.glideFrame);
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!animate || reduce) {
      file.scrollTop = target;
      return;
    }
    const step = () => {
      const delta = target - file.scrollTop;
      if (Math.abs(delta) < 1) {
        file.scrollTop = target;
        return;
      }
      file.scrollTop += delta * 0.22;
      this.glideFrame = requestAnimationFrame(step);
    };
    this.glideFrame = requestAnimationFrame(step);
  }
}
