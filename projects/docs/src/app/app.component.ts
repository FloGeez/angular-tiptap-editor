import { Component, inject } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { SiteHeaderComponent } from "./components/site-header.component";
import { SiteFooterComponent } from "./components/site-footer.component";
import { DocsSearchModalComponent } from "./components/docs-search-modal.component";
import { DocsThemeService } from "./services/docs-theme.service";

@Component({
  selector: "app-root",
  standalone: true,
  imports: [RouterOutlet, SiteHeaderComponent, SiteFooterComponent, DocsSearchModalComponent],
  template: `
    <div class="docs-app" [class.dark]="theme.darkMode()">
      <app-site-header />
      <div class="docs-body">
        <router-outlet />
      </div>
      <app-site-footer />
      <app-docs-search-modal />
    </div>
  `,
  styles: [
    `
      .docs-app {
        min-height: 100vh;
        display: flex;
        flex-direction: column;
        background: var(--doc-bg);
        color: var(--doc-text);
      }

      .docs-body {
        flex: 1 0 auto;
      }
    `,
  ],
})
export class AppComponent {
  readonly theme = inject(DocsThemeService);
}
