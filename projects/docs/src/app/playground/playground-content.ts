export type PlaygroundLocale = "en" | "fr" | "de" | "es" | "it" | "pt";

export interface PlaygroundLanguageOption {
  code: PlaygroundLocale;
  name: string;
}

export const PLAYGROUND_LOCALES: PlaygroundLanguageOption[] = [
  { code: "en", name: "English" },
  { code: "fr", name: "Français" },
  { code: "de", name: "Deutsch" },
  { code: "es", name: "Español" },
  { code: "it", name: "Italiano" },
  { code: "pt", name: "Português" },
];

interface PlaygroundDocTranslations {
  title: string;
  intro: string;
  cardKicker: string;
  cardHeading: string;
  cardBody: string;
  taskOne: string;
  taskTwo: string;
  formattingTitle: string;
  bold: string;
  italic: string;
  underline: string;
  strike: string;
  code: string;
  highlight: string;
  quote: string;
  mediaTitle: string;
  imageAlt: string;
  imageCaption: string;
  listsTitle: string;
  bulletOne: string;
  bulletTwo: string;
  orderedOne: string;
  orderedTwoPrefix: string;
  pasteHint: string;
  tableTitle: string;
  headers: [string, string, string, string];
  rows: [
    [string, string, string, string],
    [string, string, string, string],
    [string, string, string, string],
    [string, string, string, string],
  ];
  codeTitle: string;
  closing: string;
}

const TRANSLATIONS: Record<PlaygroundLocale, PlaygroundDocTranslations> = {
  en: {
    title: "Playground",
    intro:
      "Change any setting and this editor follows. <strong>Theme &amp; Icons</strong>, on the left, sets colors, radius and icon set. <strong>Configuration</strong>, on the right, turns features on and off. <strong>Code &amp; Export</strong> gives you the matching Angular code to copy.",
    cardKicker: "Things to try",
    cardHeading: "Insert blocks with <code>/</code>",
    cardBody:
      "On an empty line, type <code>/2col</code>, <code>/callout</code>, <code>/card</code>, <code>/status</code> or <code>/pill</code>. Select any text to see the bubble menu.",
    taskOne: "Switch the language in the top bar and open a menu",
    taskTwo: "Open <strong>Code &amp; Export</strong> to copy your settings as Angular code",
    formattingTitle: "Formatting",
    bold: "Bold",
    italic: "Italic",
    underline: "Underlined",
    strike: "Strikethrough",
    code: "Inline code",
    highlight: "Highlighted",
    quote: "Blockquotes highlight key takeaways or notes inside your document.",
    mediaTitle: "Media",
    imageAlt: "Mountain lake at sunrise",
    imageCaption:
      "Click the image above to open its bubble menu, align it, or drag a resize handle.",
    listsTitle: "Lists &amp; Links",
    bulletOne: "Unordered list item with clean keyboard navigation",
    bulletTwo: "Press Tab to indent or Mod+D to duplicate a block",
    orderedOne: "First ordered step",
    orderedTwoPrefix: "Built on top of",
    pasteHint: "Paste the sample here to see what your paste settings keep.",
    tableTitle: "Tables",
    headers: ["Task", "Owner", "Due", "Status"],
    rows: [
      ["Configure Reactive Form binding", "Claire", "2026-04-14", "Done"],
      ["Wire S3 imageUploadHandler", "Lucas", "2026-04-19", "In progress"],
      ["Prerender articles with <ate-content-viewer>", "Sofia", "2026-04-26", "Planned"],
      ["Enable column sort & filter", "Marc", "2026-05-02", "Review"],
    ],
    codeTitle: "Angular Integration",
    closing: "Try the Configuration and Theme &amp; Icons panels →",
  },
  fr: {
    title: "Playground",
    intro:
      "Modifiez n'importe quel réglage et l'éditeur suit immédiatement. <strong>Theme &amp; Icons</strong> à gauche ajuste les couleurs, les rayons et les icônes. <strong>Configuration</strong> à droite active ou désactive chaque option. <strong>Code &amp; Export</strong> génère le code Angular correspondant.",
    cardKicker: "À essayer",
    cardHeading: "Insérez des blocs avec <code>/</code>",
    cardBody:
      "Sur une ligne vide, tapez <code>/2col</code>, <code>/callout</code>, <code>/card</code>, <code>/status</code> ou <code>/pill</code>. Sélectionnez du texte pour ouvrir le menu bulle.",
    taskOne: "Changer la langue dans la barre du haut et ouvrir un menu",
    taskTwo: "Ouvrir <strong>Code &amp; Export</strong> pour copier la configuration Angular",
    formattingTitle: "Formatage",
    bold: "Gras",
    italic: "Italique",
    underline: "Souligné",
    strike: "Barré",
    code: "Code en ligne",
    highlight: "Surligné",
    quote: "Les citations mettent en valeur une note importante ou un extrait dans le document.",
    mediaTitle: "Média",
    imageAlt: "Lac de montagne au lever du jour",
    imageCaption:
      "Cliquez sur l'image ci-dessus pour ouvrir son menu contextuel, l'aligner ou la redimensionner.",
    listsTitle: "Listes &amp; Liens",
    bulletOne: "Élément de liste à puces avec navigation au clavier",
    bulletTwo: "Appuyez sur Tab pour indenter ou Mod+D pour dupliquer un bloc",
    orderedOne: "Première étape ordonnée",
    orderedTwoPrefix: "Propulsé par",
    pasteHint: "Collez l'exemple ici pour observer le comportement de collage configuré.",
    tableTitle: "Tableaux",
    headers: ["Tâche", "Responsable", "Échéance", "Statut"],
    rows: [
      ["Configurer le binding Reactive Form", "Claire", "2026-04-14", "Terminé"],
      ["Brancher imageUploadHandler S3", "Lucas", "2026-04-19", "En cours"],
      ["Prérendre les articles avec <ate-content-viewer>", "Sofia", "2026-04-26", "Planifié"],
      ["Activer le tri et les filtres de colonnes", "Marc", "2026-05-02", "En revue"],
    ],
    codeTitle: "Intégration Angular",
    closing: "Explorez les panneaux Configuration et Theme &amp; Icons →",
  },
  de: {
    title: "Playground",
    intro:
      "Ändern Sie eine beliebige Einstellung und der Editor passt sich direkt an. <strong>Theme &amp; Icons</strong> links steuert Farben, Radien und Icons. <strong>Configuration</strong> rechts schaltet Funktionen ein und aus. <strong>Code &amp; Export</strong> liefert den passenden Angular-Code.",
    cardKicker: "Zum Ausprobieren",
    cardHeading: "Blöcke mit <code>/</code> einfügen",
    cardBody:
      "Tippen Sie in einer leeren Zeile <code>/2col</code>, <code>/callout</code>, <code>/card</code>, <code>/status</code> oder <code>/pill</code>. Markieren Sie Text für das Bubble-Menü.",
    taskOne: "Sprache in der oberen Leiste wechseln und ein Menü öffnen",
    taskTwo: "<strong>Code &amp; Export</strong> öffnen, um den Angular-Code zu kopieren",
    formattingTitle: "Formatierung",
    bold: "Fett",
    italic: "Kursiv",
    underline: "Unterstrichen",
    strike: "Durchgestrichen",
    code: "Inline-Code",
    highlight: "Hervorgehoben",
    quote: "Zitate heben wichtige Hinweise oder Auszüge im Dokument hervor.",
    mediaTitle: "Medien",
    imageAlt: "Bergsee bei Sonnenaufgang",
    imageCaption:
      "Klicken Sie auf das Bild, um das Bild-Menü zu öffnen, es auszurichten oder die Größe zu ändern.",
    listsTitle: "Listen &amp; Links",
    bulletOne: "Aufzählungspunkt mit sauberer Tastaturnavigation",
    bulletTwo: "Mit Tab einrücken oder mit Mod+D einen Block duplizieren",
    orderedOne: "Erster nummerierter Schritt",
    orderedTwoPrefix: "Basierend auf",
    pasteHint: "Fügen Sie das Beispiel hier ein, um Ihre Einfüge-Einstellungen zu testen.",
    tableTitle: "Tabellen",
    headers: ["Aufgabe", "Verantwortlich", "Fällig", "Status"],
    rows: [
      ["Reactive-Form-Binding einrichten", "Claire", "2026-04-14", "Erledigt"],
      ["S3 imageUploadHandler anbinden", "Lucas", "2026-04-19", "In Arbeit"],
      ["Artikel mit <ate-content-viewer> prerendern", "Sofia", "2026-04-26", "Geplant"],
      ["Spaltensortierung & Filter aktivieren", "Marc", "2026-05-02", "Review"],
    ],
    codeTitle: "Angular-Integration",
    closing: "Probieren Sie die Panels Configuration und Theme &amp; Icons aus →",
  },
  es: {
    title: "Playground",
    intro:
      "Cambia cualquier ajuste y el editor se actualiza al instante. <strong>Theme &amp; Icons</strong>, a la izquierda, define colores, radios e iconos. <strong>Configuration</strong>, a la derecha, activa o desactiva funciones. <strong>Code &amp; Export</strong> genera el código Angular equivalente.",
    cardKicker: "Qué probar",
    cardHeading: "Inserta bloques con <code>/</code>",
    cardBody:
      "En una línea vacía escribe <code>/2col</code>, <code>/callout</code>, <code>/card</code>, <code>/status</code> o <code>/pill</code>. Selecciona texto para abrir el menú flotante.",
    taskOne: "Cambiar el idioma en la barra superior y abrir un menú",
    taskTwo: "Abrir <strong>Code &amp; Export</strong> para copiar la configuración Angular",
    formattingTitle: "Formato",
    bold: "Negrita",
    italic: "Cursiva",
    underline: "Subrayado",
    strike: "Tachado",
    code: "Código en línea",
    highlight: "Resaltado",
    quote: "Las citas destacan notas clave o fragmentos relevantes dentro del documento.",
    mediaTitle: "Multimedia",
    imageAlt: "Lago de montaña al amanecer",
    imageCaption:
      "Haz clic en la imagen para abrir su menú contextual, alinearla o redimensionarla.",
    listsTitle: "Listas y Enlaces",
    bulletOne: "Elemento de lista con navegación fluida por teclado",
    bulletTwo: "Pulsa Tab para sangrar o Mod+D para duplicar un bloque",
    orderedOne: "Primer paso ordenado",
    orderedTwoPrefix: "Construido sobre",
    pasteHint: "Pega la muestra aquí para comprobar qué conserva tu configuración de pegado.",
    tableTitle: "Tablas",
    headers: ["Tarea", "Responsable", "Fecha", "Estado"],
    rows: [
      ["Configurar enlace con Reactive Forms", "Claire", "2026-04-14", "Hecho"],
      ["Conectar imageUploadHandler de S3", "Lucas", "2026-04-19", "En curso"],
      ["Prerrenderizar artículos con <ate-content-viewer>", "Sofia", "2026-04-26", "Planificado"],
      ["Activar ordenación y filtro de columnas", "Marc", "2026-05-02", "Revisión"],
    ],
    codeTitle: "Integración Angular",
    closing: "Prueba los paneles Configuration y Theme &amp; Icons →",
  },
  it: {
    title: "Playground",
    intro:
      "Modifica qualsiasi impostazione e l'editor si aggiorna dal vivo. <strong>Theme &amp; Icons</strong> a sinistra gestisce colori, raggi e set di icone. <strong>Configuration</strong> a destra attiva e disattiva le funzionalità. <strong>Code &amp; Export</strong> genera il codice Angular corrispondente.",
    cardKicker: "Da provare",
    cardHeading: "Inserisci blocchi con <code>/</code>",
    cardBody:
      "Su una riga vuota digita <code>/2col</code>, <code>/callout</code>, <code>/card</code>, <code>/status</code> o <code>/pill</code>. Seleziona del testo per aprire il bubble menu.",
    taskOne: "Cambiare lingua nella barra superiore e aprire un menu",
    taskTwo: "Aprire <strong>Code &amp; Export</strong> per copiare il codice Angular",
    formattingTitle: "Formattazione",
    bold: "Grassetto",
    italic: "Corsivo",
    underline: "Sottolineato",
    strike: "Barrato",
    code: "Codice inline",
    highlight: "Evidenziato",
    quote: "Le citazioni mettono in risalto note importanti o estratti nel documento.",
    mediaTitle: "Media",
    imageAlt: "Lago di montagna all'alba",
    imageCaption:
      "Fai clic sull'immagine sopra per aprire il menu contestuale, allinearla o ridimensionarla.",
    listsTitle: "Elenchi e Link",
    bulletOne: "Elemento puntato con navigazione rapida da tastiera",
    bulletTwo: "Premi Tab per rientrare o Mod+D per duplicare un blocco",
    orderedOne: "Primo passaggio numerato",
    orderedTwoPrefix: "Basato su",
    pasteHint: "Incolla qui l'esempio per vedere cosa mantengono le tue impostazioni di incolla.",
    tableTitle: "Tabelle",
    headers: ["Attività", "Responsabile", "Scadenza", "Stato"],
    rows: [
      ["Configurare binding Reactive Form", "Claire", "2026-04-14", "Completato"],
      ["Collegare imageUploadHandler S3", "Lucas", "2026-04-19", "In corso"],
      ["Prerenderizzare articoli con <ate-content-viewer>", "Sofia", "2026-04-26", "Pianificato"],
      ["Abilitare ordinamento e filtri colonne", "Marc", "2026-05-02", "Revisione"],
    ],
    codeTitle: "Integrazione Angular",
    closing: "Prova i pannelli Configuration e Theme &amp; Icons →",
  },
  pt: {
    title: "Playground",
    intro:
      "Altere qualquer configuração e o editor responde na hora. <strong>Theme &amp; Icons</strong>, à esquerda, define cores, raios e conjunto de ícones. <strong>Configuration</strong>, à direita, ativa e desativa recursos. <strong>Code &amp; Export</strong> gera o código Angular correspondente.",
    cardKicker: "O que testar",
    cardHeading: "Insira blocos com <code>/</code>",
    cardBody:
      "Em uma linha vazia, digite <code>/2col</code>, <code>/callout</code>, <code>/card</code>, <code>/status</code> ou <code>/pill</code>. Selecione qualquer texto para abrir o bubble menu.",
    taskOne: "Trocar o idioma na barra superior e abrir um menu",
    taskTwo: "Abrir <strong>Code &amp; Export</strong> para copiar o código Angular",
    formattingTitle: "Formatação",
    bold: "Negrito",
    italic: "Itálico",
    underline: "Sublinhado",
    strike: "Tachado",
    code: "Código em linha",
    highlight: "Destacado",
    quote: "Citações destacam observações importantes ou trechos dentro do documento.",
    mediaTitle: "Mídia",
    imageAlt: "Lago de montanha ao nascer do sol",
    imageCaption:
      "Clique na imagem acima para abrir o menu flutuante, alinhar ou redimensionar pelas alças.",
    listsTitle: "Listas e Links",
    bulletOne: "Item de lista com navegação rápida pelo teclado",
    bulletTwo: "Pressione Tab para recuar ou Mod+D para duplicar um bloco",
    orderedOne: "Primeiro passo numerado",
    orderedTwoPrefix: "Construído sobre",
    pasteHint: "Cole o exemplo aqui para ver o que sua configuração de colagem preserva.",
    tableTitle: "Tabelas",
    headers: ["Tarefa", "Responsável", "Prazo", "Status"],
    rows: [
      ["Configurar binding Reactive Form", "Claire", "2026-04-14", "Concluído"],
      ["Conectar imageUploadHandler S3", "Lucas", "2026-04-19", "Em andamento"],
      ["Pré-renderizar artigos com <ate-content-viewer>", "Sofia", "2026-04-26", "Planejado"],
      ["Ativar ordenação e filtro de colunas", "Marc", "2026-05-02", "Revisão"],
    ],
    codeTitle: "Integração Angular",
    closing: "Explore os painéis Configuration e Theme &amp; Icons →",
  },
};

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function getPlaygroundDemoContent(locale: PlaygroundLocale): string {
  const t = TRANSLATIONS[locale] ?? TRANSLATIONS.en;
  const tableRowsHtml = t.rows
    .map(
      row =>
        `  <tr>\n    <td>${escapeHtml(row[0])}</td>\n    <td>${escapeHtml(row[1])}</td>\n    <td>${escapeHtml(row[2])}</td>\n    <td>${escapeHtml(row[3])}</td>\n  </tr>`
    )
    .join("\n");

  return `
<h1>${t.title}</h1>
<p>${t.intro}</p>

<div data-component="editableCard" data-kicker="${t.cardKicker}" data-tone="surface">
  <h3>${t.cardHeading}</h3>
  <p>${t.cardBody}</p>
  <ul data-type="taskList">
    <li data-type="taskItem" data-checked="false"><p>${t.taskOne}</p></li>
    <li data-type="taskItem" data-checked="false"><p>${t.taskTwo}</p></li>
  </ul>
</div>

<h2>${t.formattingTitle}</h2>
<p><strong>${t.bold}</strong>, <em>${t.italic}</em>, <u>${t.underline}</u>, <s>${t.strike}</s>, <code>${t.code}</code>, <mark>${t.highlight}</mark>.</p>
<blockquote><p>${t.quote}</p></blockquote>

<h2>${t.mediaTitle}</h2>
<img src="https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=600&h=400&fit=crop" class="tiptap-image" alt="${t.imageAlt}">
<p><em>${t.imageCaption}</em></p>

<h2>${t.listsTitle}</h2>
<ul>
  <li>${t.bulletOne}</li>
  <li>${t.bulletTwo}</li>
</ul>
<ol>
  <li>${t.orderedOne}</li>
  <li>${t.orderedTwoPrefix} <a href="https://tiptap.dev" target="_blank">Tiptap</a></li>
</ol>

<div data-component="pasteLab">
  <p>${t.pasteHint}</p>
</div>

<h2>${t.tableTitle}</h2>
<table>
  <tr>
    <th>${t.headers[0]}</th>
    <th>${t.headers[1]}</th>
    <th>${t.headers[2]}</th>
    <th>${t.headers[3]}</th>
  </tr>
${tableRowsHtml}
</table>

<h3>${t.codeTitle}</h3>
<pre><code class="language-html">&lt;angular-tiptap-editor
  [content]="content"
  [config]="editorConfig"
  (contentChange)="onContentChange($event)" /&gt;</code></pre>

<p style="text-align: right;"><strong>${t.closing}</strong></p>
`.trim();
}
