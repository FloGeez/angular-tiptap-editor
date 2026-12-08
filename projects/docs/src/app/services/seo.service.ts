import { Injectable, inject } from "@angular/core";
import { Meta, Title } from "@angular/platform-browser";

@Injectable({ providedIn: "root" })
export class SeoService {
  private title = inject(Title);
  private meta = inject(Meta);

  update(pageTitle: string, description: string) {
    const fullTitle = pageTitle.includes("/ATE") ? pageTitle : `${pageTitle} — /ATE`;
    this.title.setTitle(fullTitle);
    this.meta.updateTag({ name: "description", content: description });
    this.meta.updateTag({ property: "og:title", content: fullTitle });
    this.meta.updateTag({ property: "og:description", content: description });
  }
}
