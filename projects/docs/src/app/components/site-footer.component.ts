import { Component } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterLink } from "@angular/router";

@Component({
  selector: "app-site-footer",
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <footer class="site-footer">
      <div class="footer-wrap">
        <div class="closing-card">
          <div class="closing-glow" aria-hidden="true"></div>

          <div class="closing-top">
            <div class="closing-copy">
              <h2>Ship a real editor, not a wrapper.</h2>
              <p>
                Built on Tiptap v3 and Angular 18+ Signals. 100% MIT licensed.
              </p>
            </div>

            <div class="closing-actions">
              <a routerLink="/docs/getting-started" class="btn-light">Read the docs</a>
              <a routerLink="/playground" class="btn-dark-outline">Open playground</a>
            </div>
          </div>

          <div class="closing-bottom">
            <span class="closing-wordmark" aria-hidden="true">/ATE</span>

            <nav class="closing-links" aria-label="Footer navigation">
              <a routerLink="/docs/getting-started">Docs</a>
              <a routerLink="/compare">Compare</a>
              <a routerLink="/playground">Playground</a>
              <a
                href="https://github.com/FloGeez/angular-tiptap-editor"
                target="_blank"
                rel="noopener noreferrer">
                GitHub
              </a>
            </nav>
          </div>
        </div>
      </div>
    </footer>
  `,
  styles: [
    `
      .site-footer {
        width: 100%;
        padding: 2rem 0 3.5rem;
      }

      .footer-wrap {
        max-width: var(--doc-max-width);
        margin: 0 auto;
        padding: 0 1.5rem;
      }

      .closing-card {
        position: relative;
        overflow: hidden;
        padding: 3.25rem 2.5rem 2.25rem;
        border-radius: 16px;
        background: #0b1120;
        color: #f8fafc;
        box-shadow:
          0 0 0 1px rgba(148, 163, 184, 0.16),
          0 20px 44px -18px rgba(15, 23, 42, 0.35);
      }

      .closing-glow {
        position: absolute;
        inset: 0 0 auto 0;
        height: 200px;
        pointer-events: none;
        background: radial-gradient(
          ellipse 60% 100% at 50% -35%,
          rgba(37, 99, 235, 0.25),
          transparent 75%
        );
      }

      .closing-top {
        position: relative;
        z-index: 1;
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 2rem;
        padding-bottom: 2.25rem;
        border-bottom: 1px solid rgba(148, 163, 184, 0.16);
        flex-wrap: wrap;
      }

      .closing-copy h2 {
        margin: 0 0 0.55rem;
        font-size: clamp(1.6rem, 3vw, 2.2rem);
        font-weight: 700;
        letter-spacing: -0.035em;
        line-height: 1.15;
        color: #f8fafc;
      }

      .closing-copy p {
        margin: 0;
        font-size: 0.94rem;
        color: #94a3b8;
        max-width: 48ch;
      }

      .closing-actions {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }

      .btn-light,
      .btn-dark-outline {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        height: 40px;
        padding: 0 18px;
        border-radius: 8px;
        font-size: 13.5px;
        font-weight: 600;
        text-decoration: none;
        transition:
          opacity 150ms var(--ease-out),
          box-shadow 150ms var(--ease-out),
          transform 150ms var(--ease-out);
      }

      .btn-light {
        background: #f8fafc;
        color: #0b1120;
      }

      .btn-dark-outline {
        background: transparent;
        color: #f8fafc;
        box-shadow: inset 0 0 0 1px rgba(148, 163, 184, 0.35);
      }

      @media (hover: hover) and (pointer: fine) {
        .btn-light:hover {
          opacity: 0.92;
          transform: translateY(-1px);
        }
        .btn-dark-outline:hover {
          box-shadow: inset 0 0 0 1px rgba(248, 250, 252, 0.7);
          transform: translateY(-1px);
        }
      }

      .btn-light:active,
      .btn-dark-outline:active {
        transform: scale(0.97);
      }

      .closing-bottom {
        position: relative;
        z-index: 1;
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 1.5rem;
        padding-top: 1.65rem;
        flex-wrap: wrap;
      }

      .closing-wordmark {
        font-size: clamp(2rem, 4vw, 2.75rem);
        font-weight: 800;
        letter-spacing: -0.04em;
        color: rgba(248, 250, 252, 0.22);
        user-select: none;
      }

      .closing-links {
        display: flex;
        gap: 1.5rem;
      }

      .closing-links a {
        font-size: 13px;
        color: #94a3b8;
        text-decoration: none;
        transition: color 140ms var(--ease-out);
      }

      @media (hover: hover) and (pointer: fine) {
        .closing-links a:hover {
          color: #f8fafc;
        }
      }

      @media (max-width: 640px) {
        .footer-wrap {
          padding: 0 1rem;
        }
        .closing-card {
          padding: 2.25rem 1.4rem 1.75rem;
        }
      }
    `,
  ],
})
export class SiteFooterComponent {}
