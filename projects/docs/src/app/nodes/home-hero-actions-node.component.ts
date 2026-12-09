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
            @if (copied()) {
              <svg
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
            } @else {
              <svg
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
            }
          </span>
        </button>
      </div>
    </div>
  `,
  styles: [
    `
      .hero-actions-block {
        margin: 1.35rem 0 1.5rem;
        user-select: none;
      }

      .cta-row {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }

      .btn-primary,
      .btn-secondary {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        height: 42px;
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
        height: 42px;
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
        display: inline-flex;
        align-items: center;
        color: var(--doc-text-muted);
        transition: color 180ms var(--ease-out);
      }

      .copy-state.is-copied {
        color: #16a34a;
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
