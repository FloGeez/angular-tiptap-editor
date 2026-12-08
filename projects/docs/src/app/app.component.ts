import { Component, inject } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { SiteHeaderComponent } from "./components/site-header.component";
import { DocsThemeService } from "./services/docs-theme.service";

@Component({
  selector: "app-root",
  standalone: true,
  imports: [RouterOutlet, SiteHeaderComponent],
  template: `
    <div class="docs-app" [class.dark]="theme.darkMode()">
      <app-site-header />
      <router-outlet />
    </div>
  `,
  styles: [
    `
      .docs-app {
        min-height: 100vh;
        background: var(--doc-bg);
        color: var(--doc-text);
      }
    `,
  ],
})
export class AppComponent {
  readonly theme = inject(DocsThemeService);
}
