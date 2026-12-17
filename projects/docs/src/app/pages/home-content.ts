import { Injectable, computed, signal } from "@angular/core";
import { DocLocale } from "../components/doc-control-bar.component";

export type PipelineLaneId = "paste" | "nodes" | "markdown" | "ssr";

export interface HomePipelineLane {
  id: PipelineLaneId;
  label: string;
  detail: string;
  route: string;
}

export interface HomeCopy {
  heroTitle: string;
  heroIntro: string;
  heroActions: {
    readDocs: string;
    openPlayground: string;
    copyInstallAria: string;
  };
  slashKey: {
    ariaLabel: string;
    beforeKey: string;
    afterKey: string;
  };
  componentsTitle: string;
  componentsIntro: string;
  cardKicker: string;
  cardLinkLabel: string;
  cardHeading: string;
  cardBody: string;
  cardTask1: string;
  cardTask2: string;
  cardTask3: string;
  tablesTitle: string;
  tablesIntro1: string;
  tablesIntro2: string;
  tableHeaders: [string, string, string, string, string];
  tableConfirmed: string;
  tablePending: string;
  columnsTitle: string;
  columnsIntro: string;
  colClassicTitle: string;
  colClassicBody: string;
  colClassicAlt: string;
  colNotionTitle: string;
  colNotionBody: string;
  colNotionAlt: string;
  columnsResizeTip: string;
  pasteTitle: string;
  pasteIntro: string;
  pasteLab: {
    kicker: string;
    copy: string;
    copied: string;
    guide: string;
  };
  pasteHint: string;
  howItWorksTitle: string;
  howItWorksIntro: string;
  pipeline: {
    tablistAria: string;
    readGuide: string;
    pasteBox: string;
    nodesBox: string;
    markdownInBox: string;
    hubSub: string;
    htmlJsonBox: string;
    viewerBox: string;
    markdownOutBox: string;
    lanes: HomePipelineLane[];
  };
  setupTitle: string;
  setupStep1Title: string;
  setupStep2Title: string;
  setupStylesheetIntro: string;
  setupProviderIntro: string;
  setupStep3Title: string;
  setupGuideNote: string;
  fitsTitle: string;
  fitsFormTitle: string;
  fitsFormIntro: string;
  fitsImagesTitle: string;
  fitsImagesIntro: string;
  fitsSlashTitle: string;
  fitsSlashIntro: string;
  fitsToolbarTitle: string;
  fitsToolbarIntro: string;
  alsoTitle: string;
  alsoBullets: [string, string, string, string];
  alsoCompare: string;
  alsoMeta: string;
}

export const HOME_TRANSLATIONS: Record<DocLocale, HomeCopy> = {
  en: {
    heroTitle: "A rich-text editor for Angular, in one component.",
    heroIntro:
      "Tables you can sort and filter, clean paste from Word, Markdown in and out, and your own Angular components inside the text. Built on Tiptap 3 for Angular 18 and later, MIT licensed, no API key.",
    heroActions: {
      readDocs: "Read the docs",
      openPlayground: "Open playground",
      copyInstallAria: "Copy npm install command",
    },
    slashKey: {
      ariaLabel: "Open the block menu, as if you typed /",
      beforeKey: "This page is the editor. Press",
      afterKey: "or this key to open the block menu, or click any text to change it.",
    },
    componentsTitle: "Your components, inside the text",
    componentsIntro:
      "The card below is an Angular component. It keeps its signals and its injected services, and the text inside it is part of the document: edit it, add a task, switch its color in the corner. Undo works on all of it, and it is saved with the HTML.",
    cardKicker: "Angular component",
    cardLinkLabel: "How to build one",
    cardHeading: "Launch checklist",
    cardBody: "Everything in this card can be edited, like the rest of the page.",
    cardTask1: "Write the release notes",
    cardTask2: "Switch the card color from its corner",
    cardTask3: "Type <code>/</code> here to add a block inside the card",
    tablesTitle: "Tables that sort and filter",
    tablesIntro1:
      "Open a column menu to sort by date, number or text, or to filter rows: try keeping only the confirmed events. Filters only hide rows on screen, the saved document does not change. Hover the edge of a row or a column to move it, insert next to it or delete it.",
    tablesIntro2:
      "Other editors often sell these table tools as a paid plugin. Here they come with the MIT package.",
    tableHeaders: ["Event", "City", "Date", "Seats", "Status"],
    tableConfirmed: "Confirmed",
    tablePending: "Pending",
    columnsTitle: "Blocks side by side",
    columnsIntro:
      "Type <code>/2col</code> on an empty line, or drag a block to the edge of another one. Drag the line between the two columns below to resize them, and double-click it to make them equal again. On a phone, they stack.",
    colClassicTitle: "Classic",
    colClassicBody: "A toolbar above the text, for forms and back offices.",
    colClassicAlt: "The editor in Classic mode, with its toolbar, in the light theme",
    colNotionTitle: "Notion",
    colNotionBody: "No toolbar, a <code>/</code> menu instead, for long documents.",
    colNotionAlt: "The editor in Notion mode, without a toolbar, in the dark theme",
    columnsResizeTip:
      "Hold Ctrl (Cmd on a Mac) and click both images: they resize together, in one step you can undo.",
    pasteTitle: "Paste from Word without the mess",
    pasteIntro:
      "Word, Excel and Google Docs bring their own fonts, colors and spacing. The editor cleans up Office markup, then keeps what you choose. It can also ask after each paste, without taking the focus away from the writer.",
    pasteLab: {
      kicker: "Word sample",
      copy: "Copy sample",
      copied: "Copied, now paste below",
      guide: "Paste guide",
    },
    pasteHint: "Copy the sample from the bar above, click on this line and paste.",
    howItWorksTitle: "How it works",
    howItWorksIntro:
      "Everything goes through one document. Content comes in from a paste, your components or Markdown, and leaves as HTML, JSON, Markdown, or a page rendered on the server. Pick a step to see what happens.",
    pipeline: {
      tablistAria: "Pipeline stage",
      readGuide: "Read the guide",
      pasteBox: "Paste from Word",
      nodesBox: "Your components",
      markdownInBox: "Markdown in",
      hubSub: "Tiptap 3 and signals",
      htmlJsonBox: "HTML and JSON",
      viewerBox: "Content viewer",
      markdownOutBox: "Markdown out",
      lanes: [
        {
          id: "paste",
          label: "Paste",
          detail:
            "A paste from Word, Excel or Google Docs is recognized. You keep its formatting, keep part of it or clean it up, and one Ctrl+Z undoes the paste.",
          route: "/docs/paste",
        },
        {
          id: "nodes",
          label: "Your components",
          detail:
            "Standalone Angular components become blocks of the document, with their signals and injected services. Part of their template can hold editable text.",
          route: "/docs/angular-nodes",
        },
        {
          id: "markdown",
          label: "Markdown",
          detail:
            "Markdown loads into the editor and comes back out. What Markdown cannot write, like colored text or a component, is kept as HTML.",
          route: "/docs/markdown",
        },
        {
          id: "ssr",
          label: "Display",
          detail:
            "Saved HTML is shown with <ate-content-viewer>: same styles as the editor, rendered on the server, without loading the editor.",
          route: "/docs/ssr-viewer",
        },
      ],
    },
    setupTitle: "Set up in three steps",
    setupStep1Title: "1. Install the package",
    setupStep2Title: "2. Add the stylesheet and the provider",
    setupStylesheetIntro: "The stylesheet goes in <code>angular.json</code>:",
    setupProviderIntro: "The provider goes in <code>app.config.ts</code>:",
    setupStep3Title: "3. Put the editor in a component",
    setupGuideNote:
      'The <a href="/docs/getting-started">installation guide</a> covers icons and options, and the <a href="/playground">playground</a> writes the config for you.',
    fitsTitle: "Fits in your Angular app",
    fitsFormTitle: "A form control",
    fitsFormIntro: "Bind the editor like any input, with validators and the disabled state.",
    fitsImagesTitle: "Images on your server",
    fitsImagesIntro:
      "Give the editor an upload function, and images are saved as URLs instead of base64. It can return a Promise or an Observable, so <code>HttpClient</code> works as is.",
    fitsSlashTitle: "Your own commands in the / menu",
    fitsSlashIntro:
      "An item of the <code>/</code> menu gets the Tiptap editor, so it can insert a template, call your API or open a dialog.",
    fitsToolbarTitle: "Your own toolbar",
    fitsToolbarIntro:
      'The editor exposes its state as a signal: the block under the caret, the marks, what can be undone. Select a few words of this paragraph, some <strong>bold</strong>, some <em>italic</em> or the <a href="/docs/programmatic-control">link</a>, and the line below follows.',
    alsoTitle: "Also in the box",
    alsoBullets: [
      '<a href="/docs/markdown">Markdown</a>: load and export without losing colors or image sizes.',
      '<a href="/docs/images">Images</a>: resize several at once, limit file types and sizes, load images behind a token.',
      '<a href="/docs/ssr-viewer">Saved content</a>: display HTML on the server without loading the editor.',
      '<a href="/docs/theming-i18n">Theming and languages</a>: CSS variables, dark mode and 6 languages.',
    ],
    alsoCompare:
      'Choosing between editors? See <a href="/compare">how /ATE compares</a> with ngx-tiptap, CKEditor 5 and TinyMCE.',
    alsoMeta: "Every page of this site is written in Markdown and displayed by /ATE, the guides included.",
  },

  fr: {
    heroTitle: "Un éditeur de texte riche pour Angular, en un composant.",
    heroIntro:
      "Des tableaux triables et filtrables, un collage propre depuis Word, du Markdown en entrée et sortie, et vos propres composants Angular dans le texte. Basé sur Tiptap 3 pour Angular 18+, licence MIT, sans clé API.",
    heroActions: {
      readDocs: "Lire la doc",
      openPlayground: "Ouvrir le playground",
      copyInstallAria: "Copier la commande npm install",
    },
    slashKey: {
      ariaLabel: "Ouvrir le menu de blocs, comme en tapant /",
      beforeKey: "Cette page est l'éditeur. Appuyez sur",
      afterKey:
        "ou sur cette touche pour ouvrir le menu de blocs, ou cliquez sur n'importe quel texte.",
    },
    componentsTitle: "Vos composants, au cœur du texte",
    componentsIntro:
      "La carte ci-dessous est un composant Angular. Elle garde ses signaux et ses services injectés, et son texte fait partie du document : éditez-le, ajoutez une tâche, changez sa couleur dans le coin. Annuler fonctionne sur tout, et tout est sauvegardé avec le HTML.",
    cardKicker: "Composant Angular",
    cardLinkLabel: "Comment en créer un",
    cardHeading: "Checklist de lancement",
    cardBody: "Tout dans cette carte est éditable, comme le reste de la page.",
    cardTask1: "Rédiger les notes de version",
    cardTask2: "Changer la couleur de la carte depuis son coin",
    cardTask3: "Tapez <code>/</code> ici pour ajouter un bloc dans la carte",
    tablesTitle: "Des tableaux qui trient et filtrent",
    tablesIntro1:
      "Ouvrez le menu d'une colonne pour trier par date, nombre ou texte, ou filtrer les lignes : essayez de ne garder que les événements confirmés. Les filtres ne masquent que l'affichage, le document sauvegardé ne change pas. Survolez le bord d'une ligne ou colonne pour la déplacer, insérer ou supprimer.",
    tablesIntro2:
      "D'autres éditeurs vendent ces outils en option payante. Ici, tout est inclus dans le paquet MIT.",
    tableHeaders: ["Événement", "Ville", "Date", "Places", "Statut"],
    tableConfirmed: "Confirmé",
    tablePending: "En attente",
    columnsTitle: "Blocs côte à côte",
    columnsIntro:
      "Tapez <code>/2col</code> sur une ligne vide, ou glissez un bloc sur le bord d'un autre. Glissez la ligne entre les deux colonnes ci-dessous pour les redimensionner, et double-cliquez pour les égaliser. Sur mobile, elles s'empilent.",
    colClassicTitle: "Classic",
    colClassicBody: "Une barre d'outils au-dessus du texte, pour les formulaires et back-offices.",
    colClassicAlt: "L'éditeur en mode Classic, avec sa barre d'outils, en thème clair",
    colNotionTitle: "Notion",
    colNotionBody: "Sans barre d'outils, un menu <code>/</code> à la place, pour les longs documents.",
    colNotionAlt: "L'éditeur en mode Notion, sans barre d'outils, en thème sombre",
    columnsResizeTip:
      "Maintenez Ctrl (Cmd sur Mac) et cliquez sur les deux images : elles se redimensionnent ensemble, en une étape annulable.",
    pasteTitle: "Coller depuis Word sans tout casser",
    pasteIntro:
      "Word, Excel et Google Docs amènent leurs polices, couleurs et espacements. L'éditeur nettoie le balisage Office puis conserve ce que vous voulez. Il peut aussi demander après chaque collage, sans faire perdre le focus.",
    pasteLab: {
      kicker: "Extrait Word",
      copy: "Copier l'extrait",
      copied: "Copié, collez ci-dessous",
      guide: "Guide du collage",
    },
    pasteHint: "Copiez l'extrait depuis la barre ci-dessus, cliquez sur cette ligne et collez.",
    howItWorksTitle: "Comment ça marche",
    howItWorksIntro:
      "Tout passe par un même document. Le contenu entre par un collage, vos composants ou du Markdown, et ressort en HTML, JSON, Markdown ou en page rendue côté serveur. Choisissez une étape pour voir ce qu'il se passe.",
    pipeline: {
      tablistAria: "Étape du pipeline",
      readGuide: "Lire le guide",
      pasteBox: "Coller depuis Word",
      nodesBox: "Vos composants",
      markdownInBox: "Markdown entrant",
      hubSub: "Tiptap 3 et signaux",
      htmlJsonBox: "HTML et JSON",
      viewerBox: "Content viewer",
      markdownOutBox: "Markdown sortant",
      lanes: [
        {
          id: "paste",
          label: "Collage",
          detail:
            "Un collage depuis Word, Excel ou Google Docs est reconnu. Vous gardez sa mise en forme, une partie seulement ou le texte nettoyé, et un Ctrl+Z annule le collage.",
          route: "/docs/paste",
        },
        {
          id: "nodes",
          label: "Vos composants",
          detail:
            "Des composants Angular standalone deviennent des blocs du document, avec leurs signaux et services injectés. Une partie de leur template peut rester éditable.",
          route: "/docs/angular-nodes",
        },
        {
          id: "markdown",
          label: "Markdown",
          detail:
            "Le Markdown se charge et s'exporte fidèlement. Ce que le Markdown ne sait pas décrire, comme un texte coloré ou un composant, est conservé en HTML.",
          route: "/docs/markdown",
        },
        {
          id: "ssr",
          label: "Affichage",
          detail:
            "Le HTML sauvegardé s'affiche avec <ate-content-viewer> : mêmes styles que l'éditeur, rendu côté serveur, sans charger l'éditeur.",
          route: "/docs/ssr-viewer",
        },
      ],
    },
    setupTitle: "Installation en trois étapes",
    setupStep1Title: "1. Installer le paquet",
    setupStep2Title: "2. Ajouter la feuille de style et le provider",
    setupStylesheetIntro: "La feuille de style va dans <code>angular.json</code> :",
    setupProviderIntro: "Le provider va dans <code>app.config.ts</code> :",
    setupStep3Title: "3. Placer l'éditeur dans un composant",
    setupGuideNote:
      'Le <a href="/docs/getting-started">guide d\'installation</a> couvre les icônes et options, et le <a href="/playground">playground</a> écrit la config pour vous.',
    fitsTitle: "S'intègre dans votre app Angular",
    fitsFormTitle: "Un contrôle de formulaire",
    fitsFormIntro:
      "Liez l'éditeur comme n'importe quel champ, avec validateurs et état désactivé.",
    fitsImagesTitle: "Vos images sur votre serveur",
    fitsImagesIntro:
      "Donnez une fonction d'upload à l'éditeur, et les images sont enregistrées en URL plutôt qu'en base64. Elle peut renvoyer une Promise ou un Observable, donc <code>HttpClient</code> marche tel quel.",
    fitsSlashTitle: "Vos propres commandes dans le menu /",
    fitsSlashIntro:
      "Une entrée du menu <code>/</code> reçoit l'éditeur Tiptap : elle peut insérer un modèle, appeler votre API ou ouvrir une fenêtre.",
    fitsToolbarTitle: "Votre propre barre d'outils",
    fitsToolbarIntro:
      'L\'éditeur expose son état en signal : le bloc sous le curseur, les styles actifs, ce qui peut être annulé. Sélectionnez quelques mots ici, du <strong>gras</strong>, de l\'<em>italique</em> ou le <a href="/docs/programmatic-control">lien</a>, et la ligne ci-dessous suit.',
    alsoTitle: "Également inclus",
    alsoBullets: [
      '<a href="/docs/markdown">Markdown</a> : importer et exporter sans perdre couleurs ni tailles d\'images.',
      '<a href="/docs/images">Images</a> : redimensionner à plusieurs, limiter types et poids, charger derrière un token.',
      '<a href="/docs/ssr-viewer">Contenu sauvegardé</a> : afficher le HTML côté serveur sans charger l\'éditeur.',
      '<a href="/docs/theming-i18n">Thèmes et langues</a> : variables CSS, mode sombre et 6 langues.',
    ],
    alsoCompare:
      'Vous hésitez entre plusieurs éditeurs ? Voir <a href="/compare">le comparatif /ATE</a> face à ngx-tiptap, CKEditor 5 et TinyMCE.',
    alsoMeta:
      "Chaque page de ce site est écrite en Markdown et affichée par /ATE, guides compris.",
  },

  de: {
    heroTitle: "Ein Rich-Text-Editor für Angular, in einer Komponente.",
    heroIntro:
      "Sortier- und filterbare Tabellen, sauberes Einfügen aus Word, Markdown rein und raus sowie Ihre eigenen Angular-Komponenten direkt im Text. Auf Basis von Tiptap 3 für Angular 18+, MIT-Lizenz, ohne API-Key.",
    heroActions: {
      readDocs: "Doku lesen",
      openPlayground: "Playground öffnen",
      copyInstallAria: "npm install-Befehl kopieren",
    },
    slashKey: {
      ariaLabel: "Block-Menü öffnen, wie nach Eingabe von /",
      beforeKey: "Diese Seite ist der Editor. Drücken Sie",
      afterKey:
        "oder diese Taste für das Block-Menü, oder klicken Sie beliebigen Text zum Bearbeiten an.",
    },
    componentsTitle: "Ihre Komponenten mitten im Text",
    componentsIntro:
      "Die Karte unten ist eine Angular-Komponente. Sie behält ihre Signals und Services, und der Text darin ist Teil des Dokuments: bearbeiten, Aufgaben hinzufügen, Farbe in der Ecke wechseln. Rückgängig gilt für alles, gespeichert wird mit HTML.",
    cardKicker: "Angular-Komponente",
    cardLinkLabel: "Eigene bauen",
    cardHeading: "Launch-Checkliste",
    cardBody: "Alles in dieser Karte lässt sich bearbeiten, genau wie der Rest der Seite.",
    cardTask1: "Release-Notes schreiben",
    cardTask2: "Kartenfarbe über die Ecke wechseln",
    cardTask3: "Hier <code>/</code> tippen, um einen Block in der Karte einzufügen",
    tablesTitle: "Tabellen zum Sortieren und Filtern",
    tablesIntro1:
      "Öffnen Sie ein Spaltenmenü, um nach Datum, Zahl oder Text zu sortieren oder Zeilen zu filtern: behalten Sie z. B. nur bestätigte Events. Filter blenden nur auf dem Bildschirm aus, das Dokument bleibt unverändert. Fahren Sie über den Rand einer Zeile oder Spalte zum Verschieben, Einfügen oder Löschen.",
    tablesIntro2:
      "Andere Editoren verkaufen solche Tabellen-Tools als kostenpflichtiges Plugin. Hier sind sie im MIT-Paket enthalten.",
    tableHeaders: ["Event", "Stadt", "Datum", "Plätze", "Status"],
    tableConfirmed: "Bestätigt",
    tablePending: "Ausstehend",
    columnsTitle: "Blöcke nebeneinander",
    columnsIntro:
      "Tippen Sie <code>/2col</code> in eine leere Zeile oder ziehen Sie einen Block an den Rand eines anderen. Ziehen Sie die Trennlinie zwischen den Spalten zum Anpassen und doppelklicken Sie zum Ausgleichen. Auf Smartphones stapeln sie sich.",
    colClassicTitle: "Classic",
    colClassicBody: "Eine Toolbar über dem Text, ideal für Formulare und Backoffices.",
    colClassicAlt: "Der Editor im Classic-Modus mit Toolbar im hellen Theme",
    colNotionTitle: "Notion",
    colNotionBody: "Keine Toolbar, stattdessen ein <code>/</code>-Menü für lange Dokumente.",
    colNotionAlt: "Der Editor im Notion-Modus ohne Toolbar im dunklen Theme",
    columnsResizeTip:
      "Strg (Cmd am Mac) halten und beide Bilder anklicken: Sie skalieren gemeinsam in einem rückgängig machbaren Schritt.",
    pasteTitle: "Aus Word einfügen ohne Chaos",
    pasteIntro:
      "Word, Excel und Google Docs bringen eigene Schriften, Farben und Abstände mit. Der Editor bereinigt Office-Markup und behält nur das Gewählte. Auf Wunsch fragt er nach dem Einfügen, ohne den Fokus zu stehlen.",
    pasteLab: {
      kicker: "Word-Beispiel",
      copy: "Beispiel kopieren",
      copied: "Kopiert, jetzt unten einfügen",
      guide: "Paste-Guide",
    },
    pasteHint: "Kopieren Sie das Beispiel oben, klicken Sie hier und fügen Sie es ein.",
    howItWorksTitle: "So funktioniert es",
    howItWorksIntro:
      "Alles läuft über ein einziges Dokument. Inhalte kommen über Einfügen, Ihre Komponenten oder Markdown hinein und verlassen ihn als HTML, JSON, Markdown oder servergerenderte Seite. Wählen Sie einen Schritt aus.",
    pipeline: {
      tablistAria: "Pipeline-Stufe",
      readGuide: "Guide lesen",
      pasteBox: "Aus Word einfügen",
      nodesBox: "Ihre Komponenten",
      markdownInBox: "Markdown rein",
      hubSub: "Tiptap 3 & Signals",
      htmlJsonBox: "HTML und JSON",
      viewerBox: "Content-Viewer",
      markdownOutBox: "Markdown raus",
      lanes: [
        {
          id: "paste",
          label: "Einfügen",
          detail:
            "Eingefügtes aus Word, Excel oder Google Docs wird erkannt. Sie behalten die Formatierung ganz, teilweise oder bereinigt, und ein Strg+Z macht alles rückgängig.",
          route: "/docs/paste",
        },
        {
          id: "nodes",
          label: "Ihre Komponenten",
          detail:
            "Standalone-Angular-Komponenten werden zu Dokumentblöcken mit ihren Signals und Services. Teile ihres Templates können bearbeitbaren Text enthalten.",
          route: "/docs/angular-nodes",
        },
        {
          id: "markdown",
          label: "Markdown",
          detail:
            "Markdown wird importiert und wieder exportiert. Was Markdown nicht ausdrücken kann, etwa farbiger Text oder Komponenten, bleibt als HTML erhalten.",
          route: "/docs/markdown",
        },
        {
          id: "ssr",
          label: "Anzeige",
          detail:
            "Gespeichertes HTML wird mit <ate-content-viewer> dargestellt: gleiche Styles wie im Editor, serverseitig gerendert, ohne den Editor zu laden.",
          route: "/docs/ssr-viewer",
        },
      ],
    },
    setupTitle: "In drei Schritten startklar",
    setupStep1Title: "1. Paket installieren",
    setupStep2Title: "2. Stylesheet und Provider hinzufügen",
    setupStylesheetIntro: "Das Stylesheet kommt in <code>angular.json</code>:",
    setupProviderIntro: "Der Provider kommt in <code>app.config.ts</code>:",
    setupStep3Title: "3. Editor in eine Komponente einbinden",
    setupGuideNote:
      'Der <a href="/docs/getting-started">Installationsguide</a> erklärt Icons und Optionen, und der <a href="/playground">Playground</a> generiert Ihre Config.',
    fitsTitle: "Passt in Ihre Angular-App",
    fitsFormTitle: "Ein Form-Control",
    fitsFormIntro:
      "Binden Sie den Editor wie jedes Input-Feld ein, samt Validatoren und Disabled-Status.",
    fitsImagesTitle: "Bilder auf Ihrem Server",
    fitsImagesIntro:
      "Übergeben Sie eine Upload-Funktion, damit Bilder als URLs statt Base64 gespeichert werden. Promise oder Observable funktionieren direkt mit <code>HttpClient</code>.",
    fitsSlashTitle: "Eigene Befehle im /-Menü",
    fitsSlashIntro:
      "Ein Eintrag im <code>/</code>-Menü erhält den Tiptap-Editor und kann Vorlagen einfügen, Ihre API aufrufen oder einen Dialog öffnen.",
    fitsToolbarTitle: "Ihre eigene Toolbar",
    fitsToolbarIntro:
      'Der Editor stellt seinen Zustand als Signal bereit: aktueller Block, Marks und Undo-Status. Markieren Sie hier <strong>fetten</strong>, <em>kursiven</em> Text oder den <a href="/docs/programmatic-control">Link</a>, und die Zeile unten folgt live.',
    alsoTitle: "Ebenfalls dabei",
    alsoBullets: [
      '<a href="/docs/markdown">Markdown</a>: laden und exportieren ohne Verlust von Farben oder Bildgrößen.',
      '<a href="/docs/images">Bilder</a>: mehrere gleichzeitig skalieren, Typen und Größe begrenzen, Bilder mit Token laden.',
      '<a href="/docs/ssr-viewer">Gespeicherter Inhalt</a>: HTML auf dem Server anzeigen, ohne den Editor zu laden.',
      '<a href="/docs/theming-i18n">Theming und Sprachen</a>: CSS-Variablen, Dark Mode und 6 Sprachen.',
    ],
    alsoCompare:
      'Editoren vergleichen? Sehen Sie <a href="/compare">wie /ATE abschneidet</a> gegen ngx-tiptap, CKEditor 5 und TinyMCE.',
    alsoMeta:
      "Jede Seite dieser Website ist in Markdown geschrieben und wird von /ATE gerendert, inklusive Guides.",
  },

  es: {
    heroTitle: "Un editor de texto enriquecido para Angular, en un componente.",
    heroIntro:
      "Tablas ordenables y filtrables, pegado limpio desde Word, Markdown de entrada y salida, y tus propios componentes Angular dentro del texto. Basado en Tiptap 3 para Angular 18+, licencia MIT, sin clave API.",
    heroActions: {
      readDocs: "Leer la doc",
      openPlayground: "Abrir playground",
      copyInstallAria: "Copiar comando npm install",
    },
    slashKey: {
      ariaLabel: "Abrir el menú de bloques, como si escribieras /",
      beforeKey: "Esta página es el editor. Pulsa",
      afterKey:
        "o esta tecla para abrir el menú de bloques, o haz clic en cualquier texto para editarlo.",
    },
    componentsTitle: "Tus componentes, dentro del texto",
    componentsIntro:
      "La tarjeta de abajo es un componente Angular. Mantiene sus signals y servicios inyectados, y el texto forma parte del documento: edítalo, añade tareas o cambia su color desde la esquina. Deshacer funciona en todo y se guarda con el HTML.",
    cardKicker: "Componente Angular",
    cardLinkLabel: "Cómo crear uno",
    cardHeading: "Lista de lanzamiento",
    cardBody: "Todo en esta tarjeta se puede editar, como el resto de la página.",
    cardTask1: "Escribir las notas de la versión",
    cardTask2: "Cambiar el color de la tarjeta desde la esquina",
    cardTask3: "Escribe <code>/</code> aquí para añadir un bloque dentro de la tarjeta",
    tablesTitle: "Tablas que ordenan y filtran",
    tablesIntro1:
      "Abre el menú de una columna para ordenar por fecha, número o texto, o filtrar filas: prueba dejando solo los eventos confirmados. Los filtros solo ocultan filas en pantalla, el documento guardado no cambia. Pasa por el borde de una fila o columna para moverla, insertar o eliminar.",
    tablesIntro2:
      "Otros editores venden estas herramientas como plugin de pago. Aquí vienen en el paquete MIT.",
    tableHeaders: ["Evento", "Ciudad", "Fecha", "Plazas", "Estado"],
    tableConfirmed: "Confirmado",
    tablePending: "Pendiente",
    columnsTitle: "Bloques lado a lado",
    columnsIntro:
      "Escribe <code>/2col</code> en una línea vacía o arrastra un bloque al borde de otro. Arrastra la línea entre ambas columnas para redimensionarlas y haz doble clic para igualarlas. En móvil se apilan.",
    colClassicTitle: "Classic",
    colClassicBody: "Una barra de herramientas encima del texto, ideal para formularios.",
    colClassicAlt: "Editor en modo Classic con barra de herramientas y tema claro",
    colNotionTitle: "Notion",
    colNotionBody: "Sin barra superior, con menú <code>/</code> para documentos largos.",
    colNotionAlt: "Editor en modo Notion sin barra de herramientas y tema oscuro",
    columnsResizeTip:
      "Mantén Ctrl (Cmd en Mac) y haz clic en ambas imágenes: cambian de tamaño juntas en un paso reversible.",
    pasteTitle: "Pega desde Word sin desorden",
    pasteIntro:
      "Word, Excel y Google Docs traen sus fuentes, colores y espaciados. El editor limpia el marcado de Office y conserva lo que elijas. También puede preguntar tras cada pegado sin quitar el foco.",
    pasteLab: {
      kicker: "Ejemplo Word",
      copy: "Copiar ejemplo",
      copied: "Copiado, pega abajo",
      guide: "Guía de pegado",
    },
    pasteHint: "Copia el ejemplo de la barra superior, haz clic en esta línea y pega.",
    howItWorksTitle: "Cómo funciona",
    howItWorksIntro:
      "Todo pasa por un mismo documento. El contenido llega al pegar, con tus componentes o en Markdown, y sale como HTML, JSON, Markdown o renderizado en servidor. Elige una etapa para ver qué ocurre.",
    pipeline: {
      tablistAria: "Etapa del flujo",
      readGuide: "Leer la guía",
      pasteBox: "Pegar desde Word",
      nodesBox: "Tus componentes",
      markdownInBox: "Markdown entrada",
      hubSub: "Tiptap 3 y señales",
      htmlJsonBox: "HTML y JSON",
      viewerBox: "Content viewer",
      markdownOutBox: "Markdown salida",
      lanes: [
        {
          id: "paste",
          label: "Pegado",
          detail:
            "Se detecta lo pegado desde Word, Excel o Google Docs. Conservas el formato, solo una parte o texto limpio, y un Ctrl+Z deshace todo.",
          route: "/docs/paste",
        },
        {
          id: "nodes",
          label: "Tus componentes",
          detail:
            "Los componentes standalone de Angular se convierten en bloques del documento con sus signals y servicios. Parte de su plantilla puede tener texto editable.",
          route: "/docs/angular-nodes",
        },
        {
          id: "markdown",
          label: "Markdown",
          detail:
            "El Markdown entra al editor y vuelve a salir. Lo que Markdown no representa, como texto con color o componentes, se conserva en HTML.",
          route: "/docs/markdown",
        },
        {
          id: "ssr",
          label: "Visualización",
          detail:
            "El HTML guardado se muestra con <ate-content-viewer>: los mismos estilos que el editor, renderizado en servidor, sin cargar el editor.",
          route: "/docs/ssr-viewer",
        },
      ],
    },
    setupTitle: "Configura en tres pasos",
    setupStep1Title: "1. Instala el paquete",
    setupStep2Title: "2. Añade los estilos y el provider",
    setupStylesheetIntro: "La hoja de estilos va en <code>angular.json</code>:",
    setupProviderIntro: "El provider va en <code>app.config.ts</code>:",
    setupStep3Title: "3. Coloca el editor en un componente",
    setupGuideNote:
      'La <a href="/docs/getting-started">guía de instalación</a> cubre iconos y opciones, y el <a href="/playground">playground</a> escribe la configuración por ti.',
    fitsTitle: "Encaja en tu app Angular",
    fitsFormTitle: "Un control de formulario",
    fitsFormIntro:
      "Enlaza el editor como cualquier input, con validadores y estado deshabilitado.",
    fitsImagesTitle: "Imágenes en tu servidor",
    fitsImagesIntro:
      "Pasa una función de subida y las imágenes se guardan como URLs en lugar de base64. Puede devolver una Promise o un Observable, así que <code>HttpClient</code> funciona tal cual.",
    fitsSlashTitle: "Tus propios comandos en el menú /",
    fitsSlashIntro:
      "Un elemento del menú <code>/</code> recibe el editor Tiptap para insertar plantillas, llamar a tu API o abrir un diálogo.",
    fitsToolbarTitle: "Tu propia barra de herramientas",
    fitsToolbarIntro:
      'El editor expone su estado como signal: bloque bajo el cursor, estilos y qué se puede deshacer. Selecciona palabras aquí, en <strong>negrita</strong>, <em>cursiva</em> o el <a href="/docs/programmatic-control">enlace</a>, y la línea inferior lo refleja.',
    alsoTitle: "También incluido",
    alsoBullets: [
      '<a href="/docs/markdown">Markdown</a>: importa y exporta sin perder colores ni tamaños de imagen.',
      '<a href="/docs/images">Imágenes</a>: redimensiona varias a la vez, limita tipos y tamaños, carga detrás de un token.',
      '<a href="/docs/ssr-viewer">Contenido guardado</a>: muestra HTML en el servidor sin cargar el editor.',
      '<a href="/docs/theming-i18n">Temas e idiomas</a>: variables CSS, modo oscuro y 6 idiomas.',
    ],
    alsoCompare:
      '¿Comparando editores? Mira <a href="/compare">cómo se compara /ATE</a> con ngx-tiptap, CKEditor 5 y TinyMCE.',
    alsoMeta:
      "Cada página de este sitio está escrita en Markdown y mostrada por /ATE, guías incluidas.",
  },

  it: {
    heroTitle: "Un editor rich-text per Angular, in un componente.",
    heroIntro:
      "Tabelle ordinabili e filtrabili, incolla pulito da Word, Markdown in ingresso e uscita e i tuoi componenti Angular dentro il testo. Basato su Tiptap 3 per Angular 18+, licenza MIT, nessuna chiave API.",
    heroActions: {
      readDocs: "Leggi la doc",
      openPlayground: "Apri playground",
      copyInstallAria: "Copia comando npm install",
    },
    slashKey: {
      ariaLabel: "Apri il menu dei blocchi, come digitando /",
      beforeKey: "Questa pagina è l'editor. Premi",
      afterKey:
        "o questo tasto per aprire il menu dei blocchi, oppure clicca qualsiasi testo per modificarlo.",
    },
    componentsTitle: "I tuoi componenti, dentro il testo",
    componentsIntro:
      "La card qui sotto è un componente Angular. Mantiene i suoi signal e servizi iniettati, e il testo al suo interno fa parte del documento: modificalo, aggiungi attività, cambia colore dall'angolo. Annulla funziona su tutto e viene salvato con l'HTML.",
    cardKicker: "Componente Angular",
    cardLinkLabel: "Come crearne uno",
    cardHeading: "Checklist di lancio",
    cardBody: "Tutto in questa card è modificabile, come il resto della pagina.",
    cardTask1: "Scrivere le note di rilascio",
    cardTask2: "Cambiare il colore della card dall'angolo",
    cardTask3: "Digita <code>/</code> qui per aggiungere un blocco nella card",
    tablesTitle: "Tabelle che ordinano e filtrano",
    tablesIntro1:
      "Apri il menu di una colonna per ordinare per data, numero o testo, oppure filtrare le righe: prova a tenere solo gli eventi confermati. I filtri nascondono solo a schermo, il documento salvato non cambia. Passa sul bordo di una riga o colonna per spostarla, inserire o eliminare.",
    tablesIntro2:
      "Altri editor vendono questi strumenti come plugin a pagamento. Qui arrivano nel pacchetto MIT.",
    tableHeaders: ["Evento", "Città", "Data", "Posti", "Stato"],
    tableConfirmed: "Confermato",
    tablePending: "In attesa",
    columnsTitle: "Blocchi affiancati",
    columnsIntro:
      "Digita <code>/2col</code> su una riga vuota, oppure trascina un blocco sul bordo di un altro. Trascina la linea tra le due colonne per ridimensionarle e fai doppio clic per renderle uguali. Su telefono si impilano.",
    colClassicTitle: "Classic",
    colClassicBody: "Una toolbar sopra il testo, per form e back office.",
    colClassicAlt: "L'editor in modalità Classic con toolbar in tema chiaro",
    colNotionTitle: "Notion",
    colNotionBody: "Niente toolbar, un menu <code>/</code> al suo posto per testi lunghi.",
    colNotionAlt: "L'editor in modalità Notion senza toolbar in tema scuro",
    columnsResizeTip:
      "Tieni premuto Ctrl (Cmd su Mac) e clicca entrambe le immagini: si ridimensionano insieme in un passo annullabile.",
    pasteTitle: "Incolla da Word senza disordine",
    pasteIntro:
      "Word, Excel e Google Docs portano font, colori e spaziature propri. L'editor ripulisce il markup di Office e conserva ciò che scegli. Può anche chiedere dopo ogni incolla senza togliere il focus.",
    pasteLab: {
      kicker: "Esempio Word",
      copy: "Copia esempio",
      copied: "Copiato, incolla sotto",
      guide: "Guida all'incolla",
    },
    pasteHint: "Copia l'esempio dalla barra sopra, clicca su questa riga e incolla.",
    howItWorksTitle: "Come funziona",
    howItWorksIntro:
      "Tutto passa da un solo documento. I contenuti arrivano da incolla, tuoi componenti o Markdown ed escono come HTML, JSON, Markdown o pagina renderizzata sul server. Scegli una fase per vedere cosa succede.",
    pipeline: {
      tablistAria: "Fase della pipeline",
      readGuide: "Leggi la guida",
      pasteBox: "Incolla da Word",
      nodesBox: "I tuoi componenti",
      markdownInBox: "Markdown in",
      hubSub: "Tiptap 3 e signal",
      htmlJsonBox: "HTML e JSON",
      viewerBox: "Content viewer",
      markdownOutBox: "Markdown out",
      lanes: [
        {
          id: "paste",
          label: "Incolla",
          detail:
            "Un incolla da Word, Excel o Google Docs viene riconosciuto. Puoi mantenere la formattazione, tenerne solo una parte o pulirla, e un Ctrl+Z annulla l'incolla.",
          route: "/docs/paste",
        },
        {
          id: "nodes",
          label: "I tuoi componenti",
          detail:
            "I componenti Angular standalone diventano blocchi del documento, con signal e servizi iniettati. Parte del loro template può contenere testo modificabile.",
          route: "/docs/angular-nodes",
        },
        {
          id: "markdown",
          label: "Markdown",
          detail:
            "Markdown si carica nell'editor e ne riesce intatto. Ciò che Markdown non sa scrivere, come testo colorato o componenti, resta come HTML.",
          route: "/docs/markdown",
        },
        {
          id: "ssr",
          label: "Visualizzazione",
          detail:
            "L'HTML salvato viene mostrato con <ate-content-viewer>: stessi stili dell'editor, renderizzato sul server, senza caricare l'editor.",
          route: "/docs/ssr-viewer",
        },
      ],
    },
    setupTitle: "Configura in tre passi",
    setupStep1Title: "1. Installa il pacchetto",
    setupStep2Title: "2. Aggiungi il foglio di stile e il provider",
    setupStylesheetIntro: "Il foglio di stile va in <code>angular.json</code>:",
    setupProviderIntro: "Il provider va in <code>app.config.ts</code>:",
    setupStep3Title: "3. Inserisci l'editor in un componente",
    setupGuideNote:
      'La <a href="/docs/getting-started">guida all\'installazione</a> copre icone e opzioni, e il <a href="/playground">playground</a> scrive la config per te.',
    fitsTitle: "Si integra nella tua app Angular",
    fitsFormTitle: "Un controllo di form",
    fitsFormIntro:
      "Collega l'editor come qualsiasi input, con validatori e stato disabilitato.",
    fitsImagesTitle: "Immagini sul tuo server",
    fitsImagesIntro:
      "Passa una funzione di upload e le immagini vengono salvate come URL invece che base64. Può restituire una Promise o un Observable, così <code>HttpClient</code> funziona subito.",
    fitsSlashTitle: "I tuoi comandi nel menu /",
    fitsSlashIntro:
      "Una voce del menu <code>/</code> riceve l'editor Tiptap, così può inserire un template, chiamare la tua API o aprire un dialogo.",
    fitsToolbarTitle: "La tua toolbar",
    fitsToolbarIntro:
      'L\'editor espone il suo stato come signal: blocco sotto il cursore, stili attivi e cosa è annullabile. Seleziona qualche parola in <strong>grassetto</strong>, <em>corsivo</em> o il <a href="/docs/programmatic-control">link</a> e la riga sotto si aggiorna.',
    alsoTitle: "Incluso nel pacchetto",
    alsoBullets: [
      '<a href="/docs/markdown">Markdown</a>: carica ed esporta senza perdere colori o dimensioni delle immagini.',
      '<a href="/docs/images">Immagini</a>: ridimensiona più immagini insieme, limita tipi e dimensioni, carica con token.',
      '<a href="/docs/ssr-viewer">Contenuto salvato</a>: mostra HTML sul server senza caricare l\'editor.',
      '<a href="/docs/theming-i18n">Temi e lingue</a>: variabili CSS, modalità scura e 6 lingue.',
    ],
    alsoCompare:
      'Confronti gli editor? Guarda <a href="/compare">il confronto di /ATE</a> con ngx-tiptap, CKEditor 5 e TinyMCE.',
    alsoMeta:
      "Ogni pagina di questo sito è scritta in Markdown e mostrata da /ATE, guide incluse.",
  },

  pt: {
    heroTitle: "Um editor de texto rico para Angular, em um componente.",
    heroIntro:
      "Tabelas ordenáveis e filtráveis, colagem limpa do Word, Markdown na entrada e saída e seus próprios componentes Angular no texto. Construído sobre Tiptap 3 para Angular 18+, licença MIT, sem chave de API.",
    heroActions: {
      readDocs: "Ler a doc",
      openPlayground: "Abrir playground",
      copyInstallAria: "Copiar comando npm install",
    },
    slashKey: {
      ariaLabel: "Abrir menu de blocos, como digitando /",
      beforeKey: "Esta página é o editor. Pressione",
      afterKey:
        "ou esta tecla para abrir o menu de blocos, ou clique em qualquer texto para editá-lo.",
    },
    componentsTitle: "Seus componentes, dentro do texto",
    componentsIntro:
      "O card abaixo é um componente Angular. Ele mantém seus signals e serviços injetados, e o texto dentro faz parte do documento: edite, adicione tarefas, troque a cor no canto. Desfazer funciona em tudo e é salvo com o HTML.",
    cardKicker: "Componente Angular",
    cardLinkLabel: "Como criar um",
    cardHeading: "Checklist de lançamento",
    cardBody: "Tudo neste card pode ser editado, como o restante da página.",
    cardTask1: "Escrever as notas da versão",
    cardTask2: "Trocar a cor do card pelo canto",
    cardTask3: "Digite <code>/</code> aqui para adicionar um bloco no card",
    tablesTitle: "Tabelas que ordenam e filtram",
    tablesIntro1:
      "Abra o menu de uma coluna para ordenar por data, número ou texto, ou filtrar linhas: experimente manter só os eventos confirmados. Filtros ocultam apenas na tela, o documento salvo não muda. Passe o mouse na borda de uma linha ou coluna para mover, inserir ou excluir.",
    tablesIntro2:
      "Outros editores costumam cobrar por esses recursos de tabela. Aqui eles vêm no pacote MIT.",
    tableHeaders: ["Evento", "Cidade", "Data", "Vagas", "Status"],
    tableConfirmed: "Confirmado",
    tablePending: "Pendente",
    columnsTitle: "Blocos lado a lado",
    columnsIntro:
      "Digite <code>/2col</code> em uma linha vazia ou arraste um bloco até a borda de outro. Arraste a linha entre as colunas abaixo para redimensionar e clique duas vezes para igualar. No celular, elas empilham.",
    colClassicTitle: "Classic",
    colClassicBody: "Uma barra de ferramentas acima do texto, para formulários e painéis.",
    colClassicAlt: "Editor no modo Classic com barra de ferramentas no tema claro",
    colNotionTitle: "Notion",
    colNotionBody: "Sem barra de ferramentas, um menu <code>/</code> no lugar para textos longos.",
    colNotionAlt: "Editor no modo Notion sem barra de ferramentas no tema escuro",
    columnsResizeTip:
      "Segure Ctrl (Cmd no Mac) e clique nas duas imagens: elas redimensionam juntas em um passo reversível.",
    pasteTitle: "Cole do Word sem bagunça",
    pasteIntro:
      "Word, Excel e Google Docs trazem fontes, cores e espaçamentos próprios. O editor limpa a marcação do Office e mantém o que você escolher. Também pode perguntar após cada colagem sem tirar o foco.",
    pasteLab: {
      kicker: "Exemplo Word",
      copy: "Copiar exemplo",
      copied: "Copiado, cole abaixo",
      guide: "Guia de colagem",
    },
    pasteHint: "Copie o exemplo da barra acima, clique nesta linha e cole.",
    howItWorksTitle: "Como funciona",
    howItWorksIntro:
      "Tudo passa por um só documento. O conteúdo chega por colagem, seus componentes ou Markdown e sai como HTML, JSON, Markdown ou página renderizada no servidor. Escolha uma etapa para ver o fluxo.",
    pipeline: {
      tablistAria: "Etapa do pipeline",
      readGuide: "Ler o guia",
      pasteBox: "Colar do Word",
      nodesBox: "Seus componentes",
      markdownInBox: "Markdown entrada",
      hubSub: "Tiptap 3 e signals",
      htmlJsonBox: "HTML e JSON",
      viewerBox: "Content viewer",
      markdownOutBox: "Markdown saída",
      lanes: [
        {
          id: "paste",
          label: "Colagem",
          detail:
            "Uma colagem do Word, Excel ou Google Docs é reconhecida. Você mantém a formatação, parte dela ou texto limpo, e um Ctrl+Z desfaz tudo.",
          route: "/docs/paste",
        },
        {
          id: "nodes",
          label: "Seus componentes",
          detail:
            "Componentes Angular standalone viram blocos do documento com seus signals e serviços injetados. Parte do template pode ter texto editável.",
          route: "/docs/angular-nodes",
        },
        {
          id: "markdown",
          label: "Markdown",
          detail:
            "O Markdown carrega no editor e volta na exportação. O que Markdown não representa, como texto colorido ou componentes, fica preservado em HTML.",
          route: "/docs/markdown",
        },
        {
          id: "ssr",
          label: "Exibição",
          detail:
            "O HTML salvo é exibido com <ate-content-viewer>: mesmos estilos do editor, renderizado no servidor, sem carregar o editor.",
          route: "/docs/ssr-viewer",
        },
      ],
    },
    setupTitle: "Configure em três passos",
    setupStep1Title: "1. Instale o pacote",
    setupStep2Title: "2. Adicione o CSS e o provider",
    setupStylesheetIntro: "O CSS vai em <code>angular.json</code>:",
    setupProviderIntro: "O provider vai em <code>app.config.ts</code>:",
    setupStep3Title: "3. Coloque o editor em um componente",
    setupGuideNote:
      'O <a href="/docs/getting-started">guia de instalação</a> cobre ícones e opções, e o <a href="/playground">playground</a> gera a configuração para você.',
    fitsTitle: "Se encaixa no seu app Angular",
    fitsFormTitle: "Um controle de formulário",
    fitsFormIntro:
      "Ligue o editor como qualquer input, com validadores e estado desabilitado.",
    fitsImagesTitle: "Imagens no seu servidor",
    fitsImagesIntro:
      "Forneça uma função de upload e as imagens serão salvas como URLs em vez de base64. Pode retornar Promise ou Observable, então <code>HttpClient</code> funciona direto.",
    fitsSlashTitle: "Seus comandos no menu /",
    fitsSlashIntro:
      "Um item do menu <code>/</code> recebe o editor Tiptap, podendo inserir um modelo, chamar sua API ou abrir um modal.",
    fitsToolbarTitle: "Sua própria barra de ferramentas",
    fitsToolbarIntro:
      'O editor expõe seu estado como signal: bloco sob o cursor, marcações e o que pode ser desfeito. Selecione palavras aqui, em <strong>negrito</strong>, <em>itálico</em> ou o <a href="/docs/programmatic-control">link</a>, e a linha abaixo acompanha.',
    alsoTitle: "Também incluído",
    alsoBullets: [
      '<a href="/docs/markdown">Markdown</a>: carregue e exporte sem perder cores nem tamanhos de imagem.',
      '<a href="/docs/images">Imagens</a>: redimensione várias de uma vez, limite tipos e tamanhos, carregue atrás de um token.',
      '<a href="/docs/ssr-viewer">Conteúdo salvo</a>: exiba HTML no servidor sem carregar o editor.',
      '<a href="/docs/theming-i18n">Temas e idiomas</a>: variáveis CSS, modo escuro e 6 idiomas.',
    ],
    alsoCompare:
      'Escolhendo entre editores? Veja <a href="/compare">como /ATE se compara</a> a ngx-tiptap, CKEditor 5 e TinyMCE.',
    alsoMeta:
      "Cada página deste site é escrita em Markdown e exibida pelo /ATE, guias incluídos.",
  },
};

function escapeAttr(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function getHomeLivingHtml(locale: DocLocale): string {
  const t = HOME_TRANSLATIONS[locale] ?? HOME_TRANSLATIONS.en;
  return `
<h1>${t.heroTitle}</h1>
<p>${t.heroIntro}</p>
<div data-component="homeHeroActions"></div>
<div data-component="homeSlashKey"></div>

<h2>${t.componentsTitle}</h2>
<p>${t.componentsIntro}</p>
<div data-component="editableCard" data-kicker="${escapeAttr(t.cardKicker)}" data-tone="dark" data-route="/docs/angular-nodes" data-link-label="${escapeAttr(t.cardLinkLabel)}">
  <h3>${t.cardHeading}</h3>
  <p>${t.cardBody}</p>
  <ul data-type="taskList">
    <li data-type="taskItem" data-checked="true"><p>${t.cardTask1}</p></li>
    <li data-type="taskItem" data-checked="true"><p>${t.cardTask2}</p></li>
    <li data-type="taskItem" data-checked="false"><p>${t.cardTask3}</p></li>
  </ul>
</div>

<h2>${t.tablesTitle}</h2>
<p>${t.tablesIntro1}</p>
<p>${t.tablesIntro2}</p>
<table>
  <tr>
    <th>${escapeHtml(t.tableHeaders[0])}</th>
    <th>${escapeHtml(t.tableHeaders[1])}</th>
    <th>${escapeHtml(t.tableHeaders[2])}</th>
    <th>${escapeHtml(t.tableHeaders[3])}</th>
    <th>${escapeHtml(t.tableHeaders[4])}</th>
  </tr>
  <tr><td>Angular Day</td><td>Lyon</td><td>2026-03-12</td><td>420</td><td>${escapeHtml(t.tableConfirmed)}</td></tr>
  <tr><td>Frontend Summit</td><td>Berlin</td><td>2026-01-28</td><td>1 200</td><td>${escapeHtml(t.tableConfirmed)}</td></tr>
  <tr><td>Web Craft</td><td>Lisbon</td><td>2026-05-07</td><td>650</td><td>${escapeHtml(t.tablePending)}</td></tr>
  <tr><td>Signals Meetup</td><td>Paris</td><td>2026-02-03</td><td>80</td><td>${escapeHtml(t.tableConfirmed)}</td></tr>
  <tr><td>Editor Camp</td><td>Madrid</td><td>2026-04-19</td><td>300</td><td>${escapeHtml(t.tablePending)}</td></tr>
</table>

<h2>${t.columnsTitle}</h2>
<p>${t.columnsIntro}</p>
<div data-ate-columns>
  <div data-ate-column>
    <h3>${t.colClassicTitle}</h3>
    <p>${t.colClassicBody}</p>
    <p><img src="/assets/ate-preview-light.svg" alt="${escapeAttr(t.colClassicAlt)}" /></p>
  </div>
  <div data-ate-column>
    <h3>${t.colNotionTitle}</h3>
    <p>${t.colNotionBody}</p>
    <p><img src="/assets/ate-preview-dark.svg" alt="${escapeAttr(t.colNotionAlt)}" /></p>
  </div>
</div>
<p>${t.columnsResizeTip}</p>

<h2>${t.pasteTitle}</h2>
<p>${t.pasteIntro}</p>
<div data-component="pasteLab">
  <p>${t.pasteHint}</p>
</div>

<h2>${t.howItWorksTitle}</h2>
<p>${t.howItWorksIntro}</p>
<div data-component="architecturePipeline" data-active-lane="paste"></div>

<h2>${t.setupTitle}</h2>
<h3>${t.setupStep1Title}</h3>
<pre><code class="language-bash">npm install @flogeez/angular-tiptap-editor</code></pre>
<h3>${t.setupStep2Title}</h3>
<p>${t.setupStylesheetIntro}</p>
<pre><code class="language-json">"styles": ["node_modules/@flogeez/angular-tiptap-editor/styles/index.css"]</code></pre>
<p>${t.setupProviderIntro}</p>
<pre><code class="language-typescript">export const appConfig: ApplicationConfig = {
  providers: [provideAteEditor()],
};</code></pre>
<h3>${t.setupStep3Title}</h3>
<pre><code class="language-typescript">import { Component, signal } from "@angular/core";
import { AngularTiptapEditorComponent } from "@flogeez/angular-tiptap-editor";

@Component({
  selector: "app-note",
  standalone: true,
  imports: [AngularTiptapEditorComponent],
  template: \`&lt;angular-tiptap-editor [content]="html()" (contentChange)="html.set($event)" /&gt;\`,
})
export class NoteComponent {
  readonly html = signal("&lt;p&gt;Hello&lt;/p&gt;");
}</code></pre>
<p>${t.setupGuideNote}</p>

<h2>${t.fitsTitle}</h2>
<h3>${t.fitsFormTitle}</h3>
<p>${t.fitsFormIntro}</p>
<pre><code class="language-typescript">content = new FormControl("", Validators.required);</code></pre>
<pre><code class="language-html">&lt;angular-tiptap-editor [formControl]="content" /&gt;</code></pre>
<h3>${t.fitsImagesTitle}</h3>
<p>${t.fitsImagesIntro}</p>
<pre><code class="language-typescript">private http = inject(HttpClient);

uploadHandler: AteImageUploadHandler = ctx =&gt; {
  const body = new FormData();
  body.append("image", ctx.file);
  return this.http
    .post&lt;{ url: string }&gt;("/api/upload", body)
    .pipe(map(res =&gt; ({ src: res.url })));
};</code></pre>
<pre><code class="language-html">&lt;angular-tiptap-editor [imageUploadHandler]="uploadHandler" /&gt;</code></pre>
<h3>${t.fitsSlashTitle}</h3>
<p>${t.fitsSlashIntro}</p>
<pre><code class="language-typescript">config: AteEditorConfig = {
  slashCommands: {
    ...ATE_DEFAULT_SLASH_COMMANDS_CONFIG,
    custom: [
      {
        title: "Meeting notes",
        description: "Insert a meeting template",
        icon: "description",
        keywords: ["meeting", "notes"],
        command: editor =&gt;
          editor.chain().focus()
            .insertContent("&lt;h2&gt;Meeting notes&lt;/h2&gt;&lt;ul&gt;&lt;li&gt;Agenda&lt;/li&gt;&lt;/ul&gt;")
            .run(),
      },
    ],
  },
};</code></pre>

<h3>${t.fitsToolbarTitle}</h3>
<p>${t.fitsToolbarIntro}</p>
<div data-component="homeStateLine"></div>
<pre><code class="language-typescript">private registry = inject(AteEditorRegistry);

state = computed(() =&gt; this.registry.get("notes")?.stateSignal());
// state()?.marks.bold, state()?.selection.from, state()?.can.undo</code></pre>

<h2>${t.alsoTitle}</h2>
<ul>
  <li><p>${t.alsoBullets[0]}</p></li>
  <li><p>${t.alsoBullets[1]}</p></li>
  <li><p>${t.alsoBullets[2]}</p></li>
  <li><p>${t.alsoBullets[3]}</p></li>
</ul>
<p>${t.alsoCompare}</p>
<p>${t.alsoMeta}</p>
`.trim();
}

@Injectable({ providedIn: "root" })
export class DocsLocaleService {
  readonly locale = signal<DocLocale>("en");
  readonly homeCopy = computed(() => HOME_TRANSLATIONS[this.locale()] ?? HOME_TRANSLATIONS.en);

  setLocale(locale: DocLocale): void {
    this.locale.set(locale);
  }
}
