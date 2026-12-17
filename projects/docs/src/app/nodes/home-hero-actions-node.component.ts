import { Component, computed, inject, signal } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterLink } from "@angular/router";
import { AteAngularNode, AteAngularNodeView } from "angular-tiptap-editor";
import { DocsLocaleService } from "../pages/home-content";

@Component({
  selector: "app-home-hero-actions-node",
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="hero-actions-block" contenteditable="false">
      <div class="cta-row">
        <a
          routerLink="/docs/getting-started"
          class="doc-key doc-key-primary"
          (mousedown)="$event.stopPropagation()">
          <span class="doc-key-face">{{ copy().readDocs }}</span>
        </a>
        <a
          routerLink="/playground"
          class="doc-key doc-key-plain"
          (mousedown)="$event.stopPropagation()">
          <span class="doc-key-face">{{ copy().openPlayground }}</span>
        </a>

        <button
          type="button"
          class="install-pill"
          (mousedown)="$event.stopPropagation()"
          (click)="copyInstall($event)"
          [class.copied]="copied()"
          [attr.aria-label]="copy().copyInstallAria">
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
    </div>
  `,
  styles: [
    `
      .hero-actions-block {
        margin: 2.25rem 0 0;
        user-select: none;
      }

      .cta-row {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
      }

      .install-pill:active {
        transform: scale(0.98);
      }

      .install-pill {
        display: inline-flex;
        align-items: center;
        gap: 9px;
        height: 44px;
        padding: 0 14px;
        border-radius: 10px;
        border: none;
        background: transparent;
        box-shadow: inset 0 0 0 1px var(--doc-border-strong);
        color: var(--doc-text-secondary);
        font-family: var(--doc-font-mono);
        font-size: 12.5px;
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
        color: var(--doc-tip-text);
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
  private readonly docsLocale = inject(DocsLocaleService);
  protected readonly copy = computed(() => this.docsLocale.homeCopy().heroActions);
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
