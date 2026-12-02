import { Injectable, signal, computed, inject } from "@angular/core";
import { Editor } from "@tiptap/core";
import { Node as PMNode } from "@tiptap/pm/model";
import { NodeSelection, Transaction } from "@tiptap/pm/state";
import { ateSelectedImagePositions } from "../extensions/ate-image-multi-select.extension";
import { isObservable, firstValueFrom } from "rxjs";
import { AteEditorI18n } from "./ate-editor-i18n.service";
import { ateResolveImageSrc } from "../utils/ate-image-src-resolver.utils";
import {
  AteImageSize,
  AteResizeOptions,
  AteImageUploadOptions,
  AteImageUploadHandler,
  AteImageSrcResolver,
  AteImageUploadResult,
  AteImageData,
  AteImageRejection,
  AteImageSource,
  AteImageValidationError,
  AteImageValidationReason,
} from "../models/ate-image.model";

/** An image position followed through document changes, see `trackSelectedImage` */
interface AteTrackedImage {
  /** Current position of the image, or `null` when no image was selected */
  pos: () => number | null;
  stop: () => void;
}

/** Whether `pos` holds an image node (`NodeSelection.create` throws on an empty position) */
function isImageAt(doc: PMNode, pos: number): boolean {
  return pos >= 0 && pos < doc.content.size && doc.nodeAt(pos)?.type.name === "resizableImage";
}

@Injectable()
export class AteImageService {
  onImageUploadedCallback?: (result: AteImageUploadResult) => void;
  onImageRejectedCallback?: (rejection: AteImageRejection) => void;

  /** Signals for image state */
  selectedImage = signal<AteImageData | null>(null);
  isImageSelected = computed(() => this.selectedImage() !== null);

  /** Resizing state */
  isResizing = signal(false);

  private i18n = inject(AteEditorI18n);
  private readonly t = this.i18n.imageUpload;

  /** Upload state signals */
  isUploading = signal(false);
  uploadProgress = signal(0);
  uploadMessage = signal("");

  /**
   * Custom upload handler.
   * If set, this handler replaces the default base64 conversion.
   */
  uploadHandler: AteImageUploadHandler | null = null;

  srcResolver: AteImageSrcResolver | null = null;

  private currentEditor: Editor | null = null;

  /** Select and track an image from the editor */
  selectImage(editor: Editor): void {
    if (editor.isActive("resizableImage")) {
      const attrs = editor.getAttributes("resizableImage");
      this.selectedImage.set({
        src: attrs["src"],
        alt: attrs["alt"],
        title: attrs["title"],
        width: attrs["width"],
        height: attrs["height"],
      });
    } else {
      this.selectedImage.set(null);
    }
  }

  clearSelection(): void {
    this.selectedImage.set(null);
  }

  /** Insert a new image and ensure it's selected */
  insertImage(editor: Editor, imageData: AteImageData): void {
    editor
      .chain()
      .focus()
      .setResizableImage(imageData)
      .command(({ tr }) => {
        // Selection is usually after the node. Node is at tr.selection.from - 1.
        // Only select a position that holds an image: NodeSelection throws on an empty position.
        const { from } = tr.selection;
        const imagePos = [from, from - 1].find(pos => isImageAt(tr.doc, pos));
        if (imagePos !== undefined) {
          tr.setSelection(NodeSelection.create(tr.doc, imagePos));
        }
        return true;
      })
      .run();
  }

  /** Update attributes of the currently active image */
  updateImageAttributes(editor: Editor, attributes: Partial<AteImageData>): void {
    if (editor.isActive("resizableImage")) {
      const pos = editor.state.selection.from;
      editor
        .chain()
        .focus()
        .updateAttributes("resizableImage", attributes)
        .setNodeSelection(pos)
        .run();
      this.updateSelectedImage(attributes);
    }
  }

  /** Resize image with optional aspect ratio maintenance; with several images selected, resizes each of them */
  resizeImage(editor: Editor, options: AteResizeOptions): void {
    const positions = ateSelectedImagePositions(editor.state.selection);
    if (positions.length > 1) {
      this.resizeImages(
        editor,
        positions.map(pos => ({ pos, options }))
      );
      return;
    }

    if (editor.isActive("resizableImage")) {
      this.updateImageAttributes(
        editor,
        this.resizedSize(editor.getAttributes("resizableImage"), options)
      );
    }
  }

  /** Sets each listed image to its own size in one transaction, so a single undo restores them all */
  private resizeImages(editor: Editor, sizes: { pos: number; options: AteResizeOptions }[]): void {
    editor
      .chain()
      .focus()
      .command(({ tr }) => {
        sizes.forEach(({ pos, options }) => {
          const node = tr.doc.nodeAt(pos);
          if (node?.type.name === "resizableImage") {
            tr.setNodeMarkup(pos, undefined, {
              ...node.attrs,
              ...this.resizedSize(node.attrs, options),
            });
          }
        });
        return true;
      })
      .run();
  }

  private resizedSize(
    currentAttrs: Record<string, number | undefined>,
    options: AteResizeOptions
  ): { width?: number; height?: number } {
    let newWidth = options.width;
    let newHeight = options.height;

    // Maintain aspect ratio if requested
    if (options.maintainAspectRatio !== false && currentAttrs["width"] && currentAttrs["height"]) {
      const aspectRatio = currentAttrs["width"] / currentAttrs["height"];

      if (newWidth && !newHeight) {
        newHeight = Math.round(newWidth / aspectRatio);
      } else if (newHeight && !newWidth) {
        newWidth = Math.round(newHeight * aspectRatio);
      }
    }

    // Apply minimum limits
    if (newWidth) {
      newWidth = Math.max(50, newWidth);
    }
    if (newHeight) {
      newHeight = Math.max(50, newHeight);
    }

    return { width: newWidth, height: newHeight };
  }

  /** Predetermined resize helpers used by UI */
  resizeImageToSmall(editor: Editor): void {
    this.resizeImage(editor, { width: 300, height: 200, maintainAspectRatio: true });
  }

  resizeImageToMedium(editor: Editor): void {
    this.resizeImage(editor, { width: 500, height: 350, maintainAspectRatio: true });
  }

  resizeImageToLarge(editor: Editor): void {
    this.resizeImage(editor, { width: 800, height: 600, maintainAspectRatio: true });
  }

  /** Resize the selected image to a width in pixels or to a percentage of the width available to it */
  resizeImageToSize(editor: Editor, size: AteImageSize): void {
    if (!editor.isActive("resizableImage")) {
      return;
    }
    const dom = editor.view.nodeDOM(editor.state.selection.from);
    const img = dom instanceof HTMLElement ? (dom.querySelector("img") ?? dom) : null;
    const width =
      typeof size === "number"
        ? size
        : Math.round((availableWidth(dom) * Number.parseFloat(size)) / 100);
    if (!Number.isFinite(width) || width <= 0) {
      return;
    }
    const ratio =
      img instanceof HTMLImageElement && img.naturalWidth && img.naturalHeight
        ? img.naturalHeight / img.naturalWidth
        : 0;
    const height = ratio ? Math.round(width * ratio) : undefined;
    this.resizeImage(editor, { width, height, maintainAspectRatio: true });
  }

  resizeImageToOriginal(editor: Editor): void {
    const positions = ateSelectedImagePositions(editor.state.selection);
    if (positions.length > 1) {
      this.resizeImagesToOriginal(editor, positions);
      return;
    }
    if (!editor.isActive("resizableImage")) {
      return;
    }
    const img = new Image();
    img.onload = () => {
      this.resizeImage(editor, { width: img.naturalWidth, height: img.naturalHeight });
    };
    const storedSrc = editor.getAttributes("resizableImage")["src"];
    ateResolveImageSrc(this.srcResolver, storedSrc).then(src => {
      img.src = src;
    });
  }

  private resizeImagesToOriginal(editor: Editor, positions: number[]): void {
    const docAtClick = editor.state.doc;
    const loads = positions.map(pos => {
      const storedSrc = editor.state.doc.nodeAt(pos)?.attrs["src"];
      return ateResolveImageSrc(this.srcResolver, storedSrc).then(
        src =>
          new Promise<{ pos: number; options: AteResizeOptions } | null>(resolve => {
            const img = new Image();
            img.onload = () =>
              resolve({ pos, options: { width: img.naturalWidth, height: img.naturalHeight } });
            img.onerror = () => resolve(null);
            img.src = src;
          })
      );
    });
    Promise.all(loads).then(sizes => {
      const loaded = sizes.filter(
        (size): size is { pos: number; options: AteResizeOptions } => size !== null
      );
      if (loaded.length && !editor.isDestroyed && editor.state.doc === docAtClick) {
        this.resizeImages(editor, loaded);
      }
    });
  }

  /** Get current image dimensions */
  getImageDimensions(editor: Editor): { width: number; height: number } | null {
    if (!editor.isActive("resizableImage")) {
      return null;
    }
    const attrs = editor.getAttributes("resizableImage");
    return {
      width: attrs["width"] || 0,
      height: attrs["height"] || 0,
    };
  }

  /** Remove the selected image */
  deleteImage(editor: Editor): void {
    if (editor.isActive("resizableImage")) {
      editor.chain().focus().deleteSelection().run();
      this.clearSelection();
    }
  }

  /** Download the current image */
  downloadImage(editor: Editor): void {
    const attrs = editor.getAttributes("resizableImage");
    if (!attrs || !attrs["src"]) {
      return;
    }

    const fileName = attrs["alt"] || "image";

    ateResolveImageSrc(this.srcResolver, attrs["src"]).then(src =>
      this.downloadResolvedImage(src, fileName)
    );
  }

  private downloadResolvedImage(src: string, fileName: string): void {
    // Detect if it's base64 or remote URL
    if (
      src.startsWith("data:") ||
      src.startsWith("blob:") ||
      (typeof window !== "undefined" && src.startsWith(window.location.origin))
    ) {
      const link = document.createElement("a");
      link.href = src;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      // For remote URLs, we try to fetch it to bypass cross-origin restrictions on 'download' attribute
      fetch(src)
        .then(response => response.blob())
        .then(blob => {
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = fileName;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(url);
        })
        .catch(err => {
          console.error("Error downloading image:", err);
          // Fallback to opening in new tab
          window.open(src, "_blank");
        });
    }
  }

  private updateSelectedImage(attributes: Partial<AteImageData>): void {
    const current = this.selectedImage();
    if (current) {
      this.selectedImage.set({ ...current, ...attributes });
    }
  }

  /** Validate file type and size */
  validateImage(
    file: File,
    options?: { maxSize?: number; allowedTypes?: string[] }
  ): { valid: boolean; error?: string; reason?: AteImageValidationReason } {
    const maxSize = options?.maxSize || 10 * 1024 * 1024;
    const allowedTypes = options?.allowedTypes || [];

    if (allowedTypes.length > 0 && !allowedTypes.includes(file.type)) {
      return { valid: false, error: this.t().invalidFileType, reason: "invalid-type" };
    }

    if (file.size > maxSize) {
      return {
        valid: false,
        error: `${this.t().imageTooLarge} (max ${Math.round(maxSize / 1024 / 1024)}MB)`,
        reason: "too-large",
      };
    }
    return { valid: true };
  }

  /** Compress and process image on client side */
  async compressImage(
    file: File,
    quality = 0.8,
    maxWidth = 1920,
    maxHeight = 1200
  ): Promise<AteImageUploadResult> {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      const img = new Image();

      img.onload = () => {
        if (this.isUploading()) {
          this.uploadProgress.set(40);
          this.uploadMessage.set(this.t().resizing);
        }

        let { width, height } = img;
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width *= ratio;
          height *= ratio;
        }

        canvas.width = width;
        canvas.height = height;
        ctx?.drawImage(img, 0, 0, width, height);

        if (this.isUploading()) {
          this.uploadProgress.set(60);
          this.uploadMessage.set(this.t().compressing);
        }

        canvas.toBlob(
          blob => {
            if (blob) {
              const reader = new FileReader();
              reader.onload = e => {
                const base64 = e.target?.result as string;
                resolve({
                  src: base64,
                  name: file.name,
                  size: blob.size,
                  type: file.type,
                  width: Math.round(width),
                  height: Math.round(height),
                  originalSize: file.size,
                });
              };
              reader.readAsDataURL(blob);
            } else {
              reject(new Error(this.t().compressionError));
            }
          },
          file.type,
          quality
        );
      };

      img.onerror = () => reject(new Error(this.t().loadError));
      img.src = URL.createObjectURL(file);
    });
  }

  /** Core upload logic with progress tracking */
  private async uploadImageWithProgress(
    editor: Editor,
    file: File,
    insertionStrategy: (editor: Editor, result: AteImageUploadResult) => void,
    actionMessage: string,
    options: AteImageUploadOptions | undefined,
    source: AteImageSource
  ): Promise<void> {
    try {
      this.currentEditor = editor;
      this.isUploading.set(true);
      this.uploadProgress.set(10);
      this.uploadMessage.set(this.t().validating);
      this.forceEditorUpdate();

      const result = await this.processImage(file, options, (progress, message) => {
        if (progress !== undefined) {
          this.uploadProgress.set(progress);
        }
        if (message !== undefined) {
          this.uploadMessage.set(message);
          this.forceEditorUpdate();
        }
      });

      this.uploadProgress.set(90);
      this.uploadMessage.set(actionMessage);
      this.forceEditorUpdate();

      // Final insertion
      insertionStrategy(editor, result);

      if (this.onImageUploadedCallback) {
        this.onImageUploadedCallback(result);
      }

      this.resetUploadState();
    } catch (error) {
      this.resetUploadState();
      console.error(this.t().uploadError, error);
      this.onImageRejectedCallback?.({
        reason: error instanceof AteImageValidationError ? error.reason : "upload-failed",
        file,
        source,
      });
      throw error;
    }
  }

  /** Validate, compress and (when configured) send an image to the upload handler */
  private async processImage(
    file: File,
    options?: AteImageUploadOptions,
    onStep?: (progress?: number, message?: string) => void
  ): Promise<AteImageUploadResult> {
    const validation = this.validateImage(file, {
      maxSize: options?.maxSize,
      allowedTypes: options?.allowedTypes,
    });
    if (!validation.valid) {
      throw new AteImageValidationError(
        validation.reason ?? "invalid-type",
        validation.error ?? ""
      );
    }

    onStep?.(30, this.t().compressing);

    const result = await this.compressImage(
      file,
      options?.quality || 0.8,
      options?.maxWidth || 1920,
      options?.maxHeight || 1200
    );

    onStep?.(70);

    // Handle custom upload if handler is provided
    if (this.uploadHandler) {
      onStep?.(undefined, this.t().uploadingToServer);

      try {
        const handlerResponse = this.uploadHandler({
          file,
          width: result.width || 0,
          height: result.height || 0,
          type: result.type,
          base64: result.src,
        });

        const handlerResult = isObservable(handlerResponse)
          ? await firstValueFrom(handlerResponse)
          : await handlerResponse;

        result.src = handlerResult.src;
        if (handlerResult.alt) {
          result.name = handlerResult.alt;
        }
      } catch (handlerError) {
        console.error(this.t().uploadError, handlerError);
        throw handlerError;
      }
    }

    return result;
  }

  /**
   * Run an image that is already in the document (e.g. base64 from pasted HTML)
   * through validation, compression and the upload handler, and resolve to its new `src`.
   */
  async rehostImage(file: File, options?: AteImageUploadOptions): Promise<string> {
    try {
      const result = await this.processImage(file, options);
      if (this.onImageUploadedCallback) {
        this.onImageUploadedCallback(result);
      }
      return result.src;
    } catch (error) {
      console.error(this.t().uploadError, error);
      throw error;
    }
  }

  private resetUploadState() {
    this.isUploading.set(false);
    this.uploadProgress.set(0);
    this.uploadMessage.set("");
    this.forceEditorUpdate();
    this.currentEditor = null;
  }

  /** Main entry point for file upload and insertion */
  async uploadAndInsertImage(
    editor: Editor,
    file: File,
    options?: AteImageUploadOptions,
    source: AteImageSource = "api"
  ): Promise<void> {
    return this.uploadImageWithProgress(
      editor,
      file,
      (ed, result) => {
        this.insertImage(ed, {
          src: result.src,
          alt: result.name,
          title: `${result.name} (${result.width}×${result.height})`,
          width: result.width,
          height: result.height,
        });
      },
      this.t().insertingImage,
      options,
      source
    );
  }

  /** Trigger an editor transaction to force decoration update */
  private forceEditorUpdate() {
    if (this.currentEditor) {
      const { tr } = this.currentEditor.state;
      this.currentEditor.view.dispatch(tr);
    }
  }

  /** Generic helper to open file picker and process selection */
  private async selectFileAndProcess(
    editor: Editor,
    uploadMethod: (
      editor: Editor,
      file: File,
      options: AteImageUploadOptions | undefined,
      source: AteImageSource
    ) => Promise<void>,
    options?: AteImageUploadOptions
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const input = document.createElement("input");
      input.type = "file";

      // Use allowedTypes if provided, otherwise default to image/*
      if (options?.allowedTypes && options.allowedTypes.length > 0) {
        input.accept = options.allowedTypes.join(",");
      } else {
        input.accept = "image/*";
      }

      input.style.display = "none";

      input.addEventListener("change", async e => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (file && file.type.startsWith("image/")) {
          try {
            await uploadMethod(editor, file, options, "picker");
            resolve();
          } catch (error) {
            reject(error);
          }
        } else {
          reject(new Error(this.t().noFileSelected));
        }
        document.body.removeChild(input);
      });

      input.addEventListener("cancel", () => {
        document.body.removeChild(input);
        reject(new Error(this.t().selectionCancelled));
      });

      document.body.appendChild(input);
      input.click();
    });
  }

  /** Select file and upload as new image */
  async selectAndUploadImage(editor: Editor, options?: AteImageUploadOptions): Promise<void> {
    return this.selectFileAndProcess(editor, this.uploadAndInsertImage.bind(this), options);
  }

  /** Select file and replace currently selected image */
  async selectAndReplaceImage(editor: Editor, options?: AteImageUploadOptions): Promise<void> {
    // Remember the image now: opening the file picker can move the selection (e.g. on WebKit)
    const target = this.trackSelectedImage(editor);
    try {
      await this.selectFileAndProcess(
        editor,
        (ed, file, opts, source) => this.uploadAndReplaceImage(ed, file, opts, source, target),
        options
      );
    } finally {
      target.stop();
    }
  }

  /** Internal helper used by replacement logic */
  async uploadAndReplaceImage(
    editor: Editor,
    file: File,
    options?: AteImageUploadOptions,
    source: AteImageSource = "api",
    target?: AteTrackedImage
  ): Promise<void> {
    // The image to replace is the one selected when the replacement started, wherever the selection is after the upload
    const tracked = target ?? this.trackSelectedImage(editor);

    try {
      await this.uploadImageWithProgress(
        editor,
        file,
        (ed, result) => {
          const imageData = {
            src: result.src,
            alt: result.name,
            title: `${result.name} (${result.width}×${result.height})`,
            width: result.width,
            height: result.height,
          };

          if (this.replaceImageAt(ed, tracked.pos(), imageData)) {
            this.updateSelectedImage(imageData);
          } else {
            // No image to replace (none was selected, or it was removed during the upload): insert at cursor
            this.insertImage(ed, imageData);
          }

          // After replacement, ensure the image is tracked in our signals
          this.selectImage(ed);
        },
        this.t().replacingImage,
        options,
        source
      );
    } finally {
      if (!target) {
        tracked.stop();
      }
    }
  }

  /**
   * Remembers the selected image and follows its position through the transactions
   * dispatched until `stop()` (e.g. while the file picker is open and the image uploads).
   */
  private trackSelectedImage(editor: Editor): AteTrackedImage {
    const { selection } = editor.state;
    let pos: number | null =
      selection instanceof NodeSelection && isImageAt(editor.state.doc, selection.from)
        ? selection.from
        : null;
    const onTransaction = ({ transaction }: { transaction: Transaction }) => {
      if (pos !== null && transaction.docChanged) {
        pos = transaction.mapping.map(pos);
      }
    };
    editor.on("transaction", onTransaction);
    return {
      pos: () => pos,
      stop: () => editor.off("transaction", onTransaction),
    };
  }

  /** Replaces the image at `pos` with `imageData` (keeping its other attributes) and selects it */
  private replaceImageAt(editor: Editor, pos: number | null, imageData: AteImageData): boolean {
    if (pos === null || !isImageAt(editor.state.doc, pos)) {
      return false;
    }
    return editor
      .chain()
      .focus()
      .command(({ tr }) => {
        const node = tr.doc.nodeAt(pos)!;
        tr.setNodeMarkup(pos, undefined, { ...node.attrs, ...imageData });
        tr.setSelection(NodeSelection.create(tr.doc, pos));
        return true;
      })
      .run();
  }

  /**
   * Handle image drop event.
   * Calculates the position from coordinates and sets the selection accordingly.
   */
  handleDrop(editor: Editor, event: DragEvent, options?: AteImageUploadOptions): boolean {
    const files = event.dataTransfer?.files;
    if (!files || files.length === 0) {
      return false;
    }

    const file = Array.from(files).find(f => f.type.startsWith("image/"));
    if (!file) {
      return false;
    }

    event.preventDefault();
    event.stopPropagation();

    // Try to find the drop position from coordinates
    const pos = editor.view.posAtCoords({ left: event.clientX, top: event.clientY });
    if (pos) {
      editor.commands.setTextSelection(pos.pos);
    }

    this.uploadAndInsertImage(editor, file, options, "drop").catch(() => undefined);
    return true;
  }

  /**
   * Handle image paste event.
   */
  handlePaste(editor: Editor, event: ClipboardEvent, options?: AteImageUploadOptions): boolean {
    const clipboardFiles = event.clipboardData?.files;
    if (!clipboardFiles || clipboardFiles.length === 0) {
      return false;
    }

    const imageFile = Array.from(clipboardFiles).find(file => file.type.startsWith("image/"));
    if (!imageFile) {
      return false;
    }

    event.preventDefault();
    this.uploadAndInsertImage(editor, imageFile, options, "paste").catch(() => undefined);
    return true;
  }
}

/** Content width of the block that holds the image (the editor, a blockquote, a list item...) */
function availableWidth(dom: Node | null): number {
  const block = dom instanceof HTMLElement ? dom.parentElement : null;
  if (!block) {
    return 0;
  }
  const style = getComputedStyle(block);
  return (
    block.clientWidth -
    (Number.parseFloat(style.paddingLeft) || 0) -
    (Number.parseFloat(style.paddingRight) || 0)
  );
}
