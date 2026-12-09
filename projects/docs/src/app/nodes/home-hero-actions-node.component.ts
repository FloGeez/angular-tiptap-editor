import { Component, signal } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterLink } from "@angular/router";
import { AteAngularNode, AteAngularNodeView } from "angular-tiptap-editor";

@Component({
  selector: "app-home-hero-actions-node",
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="hero-actions-block" contenteditable="false">
      <div class="cta-row">
        <a
          routerLink="/docs/getting-started"
          class="btn-primary"
          (mousedown)="$event.stopPropagation()">
          Read the docs
        </a>
        <a routerLink="/playground" class="btn-secondary" (mousedown)="$event.stopPropagation()">
          Open playground
        </a>

        <button
          type="button"
          class="install-pill"
          (mousedown)="$event.stopPropagation()"
          (click)="copyInstall($event)"
          [class.copied]="copied()"
          aria-label="Copy npm install command">
          <span class="install-prompt" aria-hidden="true">$</span>
          <span class="install-cmd">npm i &#64;flogeez/angular-tiptap-editor</span>
          <span class="copy-state" [class.is-copied]="copied()">
            <svg
              class="copy-icon copy-icon-default"
              viewBox="0 0 24 24"
              width="14"
              height="14"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true">
              <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
              <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
            </svg>
            <svg
              class="copy-icon copy-icon-check"
              viewBox="0 0 24 24"
              width="14"
              height="14"
              fill="none"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true">
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </span>
        </button>
      </div>

      <p class="hero-live-whisper">
        <span class="whisper-dot" aria-hidden="true"></span>
        <span>
          Every word below is live inside <strong>/ATE</strong> — click to edit, select text, or
          type <code>/</code>.
        </span>
      </p>
    </div>
  `,
  styles: [
    `
      .hero-actions-block {
        margin: 2rem 0 2.5rem;
        user-select: none;
      }

      .hero-live-whisper {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        margin: 1.15rem 0 0;
        font-size: 12.5px;
        line-height: 1.5;
        color: var(--doc-text-muted);
      }

      .hero-live-whisper strong {
        color: var(--doc-text-secondary);
        font-weight: 600;
      }

      .hero-live-whisper code {
        font-family: var(--doc-font-mono);
        font-size: 11px;
        padding: 1px 5px;
        border-radius: 4px;
        background: var(--doc-surface-subtle);
        box-shadow: inset 0 0 0 1px var(--doc-border);
        color: var(--doc-text-secondary);
      }

      .whisper-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #16a34a;
        flex-shrink: 0;
      }

      .cta-row {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
      }

      .btn-primary,
      .btn-secondary {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        height: 44px;
        padding: 0 20px;
        border-radius: 8px;
        font-size: 13.5px;
        font-weight: 600;
        text-decoration: none;
        transition:
          opacity 150ms var(--ease-out),
          box-shadow 150ms var(--ease-out),
          transform 150ms var(--ease-out);
      }

      .btn-primary {
        background: var(--doc-text);
        color: var(--doc-bg);
      }

      .btn-secondary {
        background: var(--doc-surface);
        color: var(--doc-text);
        box-shadow:
          0 0 0 1px var(--doc-border),
          0 1px 2px rgba(15, 23, 42, 0.04);
      }

      @media (hover: hover) and (pointer: fine) {
        .btn-primary:hover {
          opacity: 0.9;
          transform: translateY(-1px);
        }
        .btn-secondary:hover {
          box-shadow:
            0 0 0 1px var(--doc-border-strong),
            0 3px 10px rgba(15, 23, 42, 0.06);
          transform: translateY(-1px);
        }
      }

      .btn-primary:active,
      .btn-secondary:active,
      .install-pill:active {
        transform: scale(0.97);
      }

      .install-pill {
        display: inline-flex;
        align-items: center;
        gap: 9px;
        height: 44px;
        padding: 0 14px;
        border-radius: 8px;
        border: none;
        background: var(--doc-surface);
        box-shadow: 0 0 0 1px var(--doc-border);
        color: var(--doc-text-secondary);
        font-family: var(--doc-font-mono);
        font-size: 12px;
        cursor: pointer;
        transition:
          box-shadow 150ms var(--ease-out),
          color 150ms var(--ease-out),
          transform 150ms var(--ease-out);
      }

      .install-prompt {
        color: var(--doc-text-muted);
      }

      @media (hover: hover) and (pointer: fine) {
        .install-pill:hover {
          color: var(--doc-text);
          box-shadow: 0 0 0 1px var(--doc-border-strong);
        }
      }

      .copy-state {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 14px;
        height: 14px;
        color: var(--doc-text-muted);
        transition: color 160ms var(--ease-out);
      }

      .copy-state.is-copied {
        color: #16a34a;
      }

      .copy-icon {
        position: absolute;
        inset: 0;
        transition:
          opacity 160ms var(--ease-out),
          transform 160ms var(--ease-out),
          filter 160ms var(--ease-out);
      }

      .copy-icon-check {
        opacity: 0;
        transform: scale(0.9);
        filter: blur(2px);
      }

      .copy-state.is-copied .copy-icon-default {
        opacity: 0;
        transform: scale(0.9);
        filter: blur(2px);
      }

      .copy-state.is-copied .copy-icon-check {
        opacity: 1;
        transform: scale(1);
        filter: blur(0px);
      }

      @media (prefers-reduced-motion: reduce) {
        .copy-icon {
          transition: opacity 140ms ease;
        }
        .copy-icon-check,
        .copy-state.is-copied .copy-icon-default {
          transform: none;
          filter: none;
        }
      }
    `,
  ],
})
export class HomeHeroActionsNodeComponent extends AteAngularNodeView {
  readonly copied = signal(false);

  copyInstall(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
      return;
    }
    navigator.clipboard.writeText("npm install @flogeez/angular-tiptap-editor").then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    });
  }
}

export const HOME_HERO_ACTIONS_NODE: AteAngularNode = {
  component: HomeHeroActionsNodeComponent,
  name: "homeHeroActions",
};
