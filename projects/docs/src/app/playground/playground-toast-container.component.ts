import { Component, inject, input } from "@angular/core";
import { CommonModule } from "@angular/common";
import { PlaygroundToastService } from "./playground-toast.service";

/**
 * Floating toast stack styled with the docs site's `--doc-*` tokens.
 * Shifts upward automatically when the bottom Inspector drawer is open.
 */
@Component({
  selector: "app-playground-toast-container",
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="pg-toast-stack"
      [class.above-inspector]="bottomOffset()"
      aria-live="polite"
      aria-atomic="false">
      @for (toast of toasts(); track toast.id) {
        <div
          class="pg-toast"
          [class]="toast.type"
          [attr.role]="toast.type === 'error' || toast.type === 'warning' ? 'alert' : 'status'"
          tabindex="0"
          (click)="dismiss(toast.id)"
          (keydown.enter)="dismiss(toast.id)"
          (keydown.escape)="dismiss(toast.id)">
          <span class="pg-toast-icon" aria-hidden="true">
            @switch (toast.type) {
              @case ("success") {
                <svg
                  viewBox="0 0 24 24"
                  width="16"
                  height="16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round">
                  <circle cx="12" cy="12" r="9" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
              }
              @case ("warning") {
                <svg
                  viewBox="0 0 24 24"
                  width="16"
                  height="16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round">
                  <path
                    d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" x2="12" y1="9" y2="13" />
                  <line x1="12" x2="12.01" y1="17" y2="17" />
                </svg>
              }
              @case ("error") {
                <svg
                  viewBox="0 0 24 24"
                  width="16"
                  height="16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round">
                  <circle cx="12" cy="12" r="9" />
                  <path d="m15 9-6 6" />
                  <path d="m9 9 6 6" />
                </svg>
              }
              @default {
                <svg
                  viewBox="0 0 24 24"
                  width="16"
                  height="16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round">
                  <circle cx="12" cy="12" r="9" />
                  <line x1="12" x2="12" y1="16" y2="12" />
                  <line x1="12" x2="12.01" y1="8" y2="8" />
                </svg>
              }
            }
          </span>
          <span class="pg-toast-message">{{ toast.message }}</span>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .pg-toast-stack {
        position: fixed;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 90;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        max-width: calc(100vw - 24px);
        pointer-events: none;
        transition: bottom 450ms cubic-bezier(0.25, 0.46, 0.45, 0.94);
      }

      .pg-toast-stack.above-inspector {
        bottom: calc(var(--inspector-h, 270px) + 16px);
      }

      .pg-toast {
        pointer-events: auto;
        display: flex;
        align-items: center;
        gap: 9px;
        padding: 10px 14px;
        border-radius: 10px;
        background: var(--doc-surface);
        color: var(--doc-text);
        border: 1px solid var(--doc-border);
        border-left-width: 3px;
        box-shadow: 0 12px 30px -10px rgba(14, 26, 58, 0.25);
        font-size: 13px;
        font-weight: 500;
        line-height: 1.4;
        max-width: min(420px, calc(100vw - 24px));
        cursor: pointer;
        animation: pgToastIn 180ms var(--ease-out) both;
      }

      .pg-toast.info {
        border-left-color: var(--doc-primary);
      }
      .pg-toast.info .pg-toast-icon {
        color: var(--doc-primary);
      }

      .pg-toast.success {
        border-left-color: var(--doc-tip-text);
      }
      .pg-toast.success .pg-toast-icon {
        color: var(--doc-tip-text);
      }

      .pg-toast.warning {
        border-left-color: var(--doc-warn-text);
      }
      .pg-toast.warning .pg-toast-icon {
        color: var(--doc-warn-text);
      }

      .pg-toast.error {
        border-left-color: #dc2626;
      }
      .pg-toast.error .pg-toast-icon {
        color: #dc2626;
      }

      .pg-toast-icon {
        display: inline-flex;
        flex-shrink: 0;
      }

      @keyframes pgToastIn {
        from {
          opacity: 0;
          transform: translateY(8px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .pg-toast-stack,
        .pg-toast {
          transition: none;
          animation: none;
        }
      }
    `,
  ],
})
export class PlaygroundToastContainerComponent {
  private toastService = inject(PlaygroundToastService);

  readonly bottomOffset = input<boolean>(false);
  readonly toasts = this.toastService.toasts;

  dismiss(id: number) {
    this.toastService.dismiss(id);
  }
}
