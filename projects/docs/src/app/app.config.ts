import { ApplicationConfig } from "@angular/core";
import { provideClientHydration } from "@angular/platform-browser";
import { provideRouter, withInMemoryScrolling } from "@angular/router";
import { ATE_STROKE_ICONS, provideAteEditor, provideAteIcons } from "angular-tiptap-editor";
import { DOCS_ROUTES } from "./app.routes";

export const appConfig: ApplicationConfig = {
  providers: [
    provideClientHydration(),
    provideAteEditor(),
    provideAteIcons(ATE_STROKE_ICONS),
    provideRouter(DOCS_ROUTES, withInMemoryScrolling({ scrollPositionRestoration: "top" })),
  ],
};
