import { Routes } from "@angular/router";
import { HomePageComponent } from "./pages/home-page.component";
import { DocsPageComponent } from "./pages/docs-page.component";
import { ComparePageComponent } from "./pages/compare-page.component";
import { PlaygroundPageComponent } from "./pages/playground-page.component";

export const DOCS_ROUTES: Routes = [
  {
    path: "",
    component: HomePageComponent,
    pathMatch: "full",
  },
  {
    path: "docs",
    redirectTo: "docs/getting-started",
    pathMatch: "full",
  },
  {
    path: "docs/:slug",
    component: DocsPageComponent,
  },
  {
    path: "compare",
    component: ComparePageComponent,
  },
  {
    path: "playground",
    component: PlaygroundPageComponent,
  },
  // Reserved for future Pro package offering (not published yet):
  // { path: "pricing", loadComponent: ... }
  {
    path: "**",
    redirectTo: "",
  },
];
