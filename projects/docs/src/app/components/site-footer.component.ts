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
        <div class="closing">
          <div class="closing-copy">
            <h2>Start with one component.</h2>
            <p>Free and open source under the MIT license, for Angular 18 and later.</p>
          </div>

          <div class="closing-actions">
            <a routerLink="/docs/getting-started" class="doc-key doc-key-primary"
              ><span class="doc-key-face">Install /ATE</span></a
            >
            <a routerLink="/playground" class="doc-key doc-key-plain"
              ><span class="doc-key-face">Try the playground</span></a
            >
          </div>
        </div>

        <div class="closing-bottom">
          <img src="assets/logo/svg/logo-keys.svg" alt="" class="closing-logo light-only" />
          <img src="assets/logo/svg/logo-keys-dark.svg" alt="" class="closing-logo dark-only" />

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
    </footer>
  `,
  styles: [
    `
      .site-footer {
        width: 100%;
        padding: 4rem 0 3rem;
      }

      .footer-wrap {
        max-width: var(--doc-max-width);
        margin: 0 auto;
        padding: 0 1.5rem;
      }

      /* The last page of the document: same paper, a heavier rule above */
      .closing {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 2rem;
        padding: 3.5rem 0 3rem;
        border-top: 2px solid var(--doc-text);
        flex-wrap: wrap;
      }

      .closing-copy h2 {
        margin: 0 0 0.6rem;
        font-size: clamp(1.9rem, 3.4vw, 2.6rem);
        font-weight: 800;
        letter-spacing: -0.035em;
        line-height: 1.05;
        color: var(--doc-text);
      }

      .closing-copy p {
        margin: 0;
        max-width: 48ch;
        font-family: var(--doc-font-serif);
        font-size: 1.06rem;
        line-height: 1.55;
        color: var(--doc-text-secondary);
      }

      .closing-actions {
        display: flex;
        align-items: center;
        gap: 14px;
        flex-wrap: wrap;
        padding-bottom: 4px;
      }

      .closing-bottom {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1.5rem;
        padding-top: 1.5rem;
        border-top: 1px solid var(--doc-border);
        flex-wrap: wrap;
      }

      .closing-logo {
        height: 22px;
        width: auto;
      }

      .dark-only,
      :host-context(.dark) .light-only {
        display: none;
      }

      :host-context(.dark) .dark-only {
        display: block;
      }

      .closing-links {
        display: flex;
        gap: 1.5rem;
      }

      .closing-links a {
        font-size: 14px;
        color: var(--doc-text-secondary);
        text-decoration: none;
        transition: color 140ms var(--ease-out);
      }

      @media (hover: hover) and (pointer: fine) {
        .closing-links a:hover {
          color: var(--doc-text);
        }
      }

      @media (max-width: 640px) {
        .footer-wrap {
          padding: 0 1rem;
        }
        .closing {
          padding: 2.5rem 0 2.25rem;
        }
        .closing-links {
          gap: 1rem;
        }
      }
    `,
  ],
})
export class SiteFooterComponent {}
