export type SupportedLocale = "en" | "fr" | "de" | "pt" | "es" | "it" | (string & {});

export interface AteTranslations {
  // Toolbar
  toolbar: {
    bold: string;
    italic: string;
    underline: string;
    strike: string;
    code: string;
    codeBlock: string;
    superscript: string;
    subscript: string;
    highlight: string;
    highlightPicker: string;
    heading1: string;
    heading2: string;
    heading3: string;
    bulletList: string;
    orderedList: string;
    taskList: string;
    blockquote: string;
    alignLeft: string;
    alignCenter: string;
    alignRight: string;
    alignJustify: string;
    link: string;
    image: string;
    horizontalRule: string;
    table: string;
    undo: string;
    redo: string;
    clear: string;
    textColor: string;
    customColor: string;
    presets: string;
    fontFamily: string;
    fontSize: string;
    /**
     * The editor's default font or size, inherited from the app: label of the font family menu
     * when the text has no font, and first choice of both menus (removes the font or size)
     */
    defaultFont: string;
    /** Label of the field to type any font size, in pixels */
    customFontSize: string;
    /** Tooltip of the size wheel's left side, with its shortcut after a line break */
    decreaseFontSize: string;
    /** Tooltip of the size wheel's right side, with its shortcut after a line break */
    increaseFontSize: string;
  };

  // Bubble Menu
  bubbleMenu: {
    bold: string;
    italic: string;
    underline: string;
    strike: string;
    code: string;
    superscript: string;
    subscript: string;
    highlight: string;
    highlightPicker: string;
    textColor: string;
    link: string;
    addLink: string;
    editLink: string;
    removeLink: string;
    linkUrl: string;
    linkText: string;
    openLink: string;
    customColor: string;
    presets: string;
    /** Tooltip of the block type button, and its label for a type the menu does not offer */
    turnInto: string;
    /** Name of the paragraph in the block type menu */
    text: string;
  };

  // Slash Commands
  slashCommands: {
    heading1: {
      title: string;
      description: string;
      keywords: string[];
    };
    heading2: {
      title: string;
      description: string;
      keywords: string[];
    };
    heading3: {
      title: string;
      description: string;
      keywords: string[];
    };
    bulletList: {
      title: string;
      description: string;
      keywords: string[];
    };
    orderedList: {
      title: string;
      description: string;
      keywords: string[];
    };
    taskList: {
      title: string;
      description: string;
      keywords: string[];
    };
    blockquote: {
      title: string;
      description: string;
      keywords: string[];
    };
    code: {
      title: string;
      description: string;
      keywords: string[];
    };
    image: {
      title: string;
      description: string;
      keywords: string[];
    };
    horizontalRule: {
      title: string;
      description: string;
      keywords: string[];
    };
    table: {
      title: string;
      description: string;
      keywords: string[];
    };
    tableOfContents: {
      title: string;
      description: string;
      keywords: string[];
    };
    columns2: {
      title: string;
      description: string;
      keywords: string[];
    };
    columns3: {
      title: string;
      description: string;
      keywords: string[];
    };
    columns4: {
      title: string;
      description: string;
      keywords: string[];
    };
    filterPlaceholder?: string;
  };

  // Table Actions
  table: {
    addRowBefore: string;
    addRowAfter: string;
    deleteRow: string;
    addColumnBefore: string;
    addColumnAfter: string;
    deleteColumn: string;
    deleteTable: string;
    toggleHeaderRow: string;
    toggleHeaderColumn: string;
    mergeCells: string;
    splitCell: string;
    columnMenu: string;
    sortAscending: string;
    sortDescending: string;
    sortMergedCells: string;
    columnFiltered: string;
    filterShowing: string;
    filterNoMatch: string;
    clearFilters: string;
    filter: string;
    filterAll: string;
    filterEmpty: string;
    filterContains: string;
    filterMin: string;
    filterMax: string;
    filterFrom: string;
    filterTo: string;
    clearColumn: string;
    filterMergedCells: string;
    /** Name of a row handle and its menu; `{n}` is the row number, from 1 */
    rowHandle: string;
    /** Name of a column handle and its menu; `{name}` is the header text, else the column number */
    columnHandle: string;
    tableHandle: string;
    insertAbove: string;
    insertBelow: string;
    insertLeft: string;
    insertRight: string;
    filterColumn: string;
    headerRow: string;
    headerColumn: string;
    insertRow: string;
    insertColumn: string;
    /** Why a handle menu item is disabled while a filter hides rows */
    filteredDeleteColumn: string;
    filteredDeleteTable: string;
    filteredHeader: string;
    filteredInsertColumn: string;
    filteredCells: string;
    moveRow: string;
    moveColumn: string;
    filteredMove: string;
    cellBackground?: string;
    cellBackgroundDefault?: string;
    tableBorders?: string;
    borderStyleAll?: string;
    borderStyleHorizontal?: string;
    borderStyleOuter?: string;
    borderStyleNone?: string;
    borderColor?: string;
    borderColorDefault?: string;
  };

  // Image Upload
  imageUpload: {
    selectImage: string;
    loadError: string;
    uploadingImage: string;
    uploadProgress: string;
    uploadError: string;
    uploadSuccess: string;
    imageTooLarge: string;
    invalidFileType: string;
    dragDropText: string;
    changeImage: string;
    downloadImage: string;
    deleteImage: string;
    resizeSmall: string;
    resizeMedium: string;
    resizeLarge: string;
    resizeOriginal: string;
    alignLeft: string;
    alignCenter: string;
    alignRight: string;
    resizing: string;
    compressing: string;
    compressionError: string;
    validating: string;
    uploadingToServer: string;
    replacingImage: string;
    insertingImage: string;
    noFileSelected: string;
    selectionCancelled: string;
  };

  // Editor
  editor: {
    placeholder: string;
    character: string;
    characterPlural: string;
    word: string;
    wordPlural: string;
    linkPrompt: string;
    linkUrlPrompt: string;
    confirmDelete: string;
    toggleEdit: string;
    viewMode: string;
    blockAdd: string;
    blockDrag: string;
    blockMoveUp?: string;
    blockMoveDown?: string;
    blockDuplicate?: string;
    blockDelete?: string;
    blockActions?: string;
    tableOfContents: string;
  };

  // Common
  // Prompt shown after a paste in `prompt` mode (`paste.office` / `paste.external`)
  paste: {
    /** Button that keeps the pasted formatting */
    keep: string;
    /** Tooltip of the keep button, with its shortcut after a line break */
    keepTooltip: string;
    /** Button that removes the pasted colors, highlights, fonts and sizes */
    clean: string;
    /** Tooltip of the clean button, with its shortcut after a line break */
    merge: string;
    mergeTooltip: string;
    cleanTooltip: string;
  };

  common: {
    cancel: string;
    confirm: string;
    apply: string;
    delete: string;
    save: string;
    close: string;
    loading: string;
    error: string;
    success: string;
  };

  // Export
  export: {
    export: string;
    html: string;
    markdown: string;
    text: string;
    copyHtml: string;
    copyMarkdown: string;
    copyText: string;
    downloadHtml: string;
    downloadMarkdown: string;
    downloadText: string;
    copiedSuccess: string;
  };
}
