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
    title: "Installation",
    section: "Get started",
    description:
      "Install the package, register the provider and render your first editor in an Angular 18+ app.",
  },
  {
    slug: "configuration",
    title: "Configuration",
    section: "Get started",
    description:
      "Configure the editor with one config object: modes, toolbar, menus, height, placeholder and language.",
  },
  {
    slug: "slash-commands",
    title: "Slash commands & blocks",
    section: "Guides",
    description:
      "The / menu, block drag handles, Turn into and the keyboard shortcuts for moving and duplicating blocks.",
  },
  {
    slug: "tables",
    title: "Tables",
    section: "Guides",
    description:
      "Sort and filter rows by column, and add, move or delete rows and columns from handles.",
  },
  {
    slug: "images",
    title: "Images",
    section: "Guides",
    description:
      "Resize one or several images, upload them to your server and display images behind authentication.",
  },
  {
    slug: "paste",
    title: "Pasting from Word & other apps",
    section: "Guides",
    description:
      "Choose what is kept when people paste from Word, Excel, Google Docs, web pages or Markdown.",
  },
  {
    slug: "columns",
    title: "Columns",
    section: "Guides",
    description:
      "Let writers lay blocks out in 2 to 4 resizable columns that stack on small screens.",
  },
  {
    slug: "markdown",
    title: "Markdown",
    section: "Guides",
    description: "Load and export Markdown without losing formatting Markdown has no syntax for.",
  },
  {
    slug: "fonts",
    title: "Fonts & sizes",
    section: "Guides",
    description: "Offer font family and font size menus with your own list of fonts and sizes.",
  },
  {
    slug: "table-of-contents",
    title: "Table of contents",
    section: "Guides",
    description:
      "Show a floating or inline table of contents that follows the headings of an editor.",
  },
  {
    slug: "forms",
    title: "Reactive forms",
    section: "Guides",
    description:
      "Bind the editor to FormControl and formControlName, with validators and disabled state.",
  },
  {
    slug: "theming-i18n",
    title: "Theming, icons & languages",
    section: "Guides",
    description:
      "Match your design system with CSS variables, switch the icon set and pick one of 6 languages.",
  },
  {
    slug: "ssr-viewer",
    title: "Displaying saved content",
    section: "Guides",
    description:
      "Render saved HTML on the server or in read-only pages without loading the editor.",
  },
  {
    slug: "angular-nodes",
    title: "Angular components in the document",
    section: "Extend",
    description:
      "Put your own Angular components inside the document, with undo, copy and export support.",
  },
  {
    slug: "programmatic-control",
    title: "Controlling the editor from code",
    section: "Extend",
    description:
      "Read and replace content, run commands and reach any editor on the page from your own code.",
  },
  {
    slug: "custom-extensions",
    title: "Tiptap extensions",
    section: "Extend",
    description:
      "Add any Tiptap extension, tune the StarterKit, replace built-in extensions and extend the reactive state.",
  },
  {
    slug: "architecture",
    title: "How it works",
    section: "Extend",
    description:
      "How state flows from the editor to your components, and why several editors on a page never interfere.",
  },
  {
    slug: "api-inputs",
    title: "Inputs",
    section: "Reference",
    description: "Every input of <angular-tiptap-editor>, with its type and default value.",
  },
  {
    slug: "api-config",
    title: "AteEditorConfig",
    section: "Reference",
    description: "The full AteEditorConfig interface, grouped by purpose.",
  },
  {
    slug: "api-outputs",
    title: "Outputs & events",
    section: "Reference",
    description: "Every output of <angular-tiptap-editor>, and the image rejection models.",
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
