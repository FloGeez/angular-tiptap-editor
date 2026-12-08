import { Injectable } from "@angular/core";
import { GENERATED_DOCS, GeneratedDocEntry } from "../data/generated-docs";

export interface DocPageMeta {
  slug: string;
  title: string;
  section: string;
  description: string;
}

export const DOC_PAGES: DocPageMeta[] = [
  {
    slug: "getting-started",
    title: "Getting Started",
    section: "Introduction",
    description:
      "Install and configure @flogeez/angular-tiptap-editor in Angular 18+ with Signals and Tiptap v3.",
  },
  {
    slug: "tables",
    title: "Tables Pro",
    section: "Features",
    description:
      "Row and column drag handles, typed column sorting, and multi-column filtering built into /ATE.",
  },
  {
    slug: "paste",
    title: "Office & External Paste",
    section: "Features",
    description:
      "Clean Word, Excel, and Google Docs pasting with Keep, Merge, and Clean up modes.",
  },
  {
    slug: "angular-nodes",
    title: "Angular Nodes",
    section: "Features",
    description:
      "Embed reactive standalone Angular components directly inside Tiptap documents with Signals.",
  },
  {
    slug: "markdown",
    title: "Lossless Markdown",
    section: "Features",
    description:
      "Bidirectional Markdown import, export, and custom directive round-trips powered by @tiptap/markdown.",
  },
  {
    slug: "images",
    title: "Images & Media",
    section: "Features",
    description:
      "Multi-image selection, batch resizing, percentage presets, custom bubble actions, and upload handlers.",
  },
  {
    slug: "slash-commands",
    title: "Slash Commands & Turn Into",
    section: "Features",
    description:
      "Keyboard-first slash command palette, drag handles, and Turn Into block conversion.",
  },
  {
    slug: "forms",
    title: "Forms & Registry",
    section: "Integration",
    description:
      "Angular Reactive Forms ControlValueAccessor integration and multi-instance AteEditorRegistry.",
  },
  {
    slug: "theming-i18n",
    title: "Theming, Icons & i18n",
    section: "Integration",
    description:
      "CSS custom properties, dark mode, built-in stroke icons, and 6 per-instance locales.",
  },
];

@Injectable({ providedIn: "root" })
export class DocsCatalogService {
  readonly pages = DOC_PAGES;

  getMeta(slug: string): DocPageMeta {
    return this.pages.find(p => p.slug === slug) ?? this.pages[0];
  }

  getDoc(slug: string): GeneratedDocEntry {
    const validSlug = this.getMeta(slug).slug;
    return GENERATED_DOCS[validSlug] ?? GENERATED_DOCS["getting-started"];
  }
}
