import { Component, input, ChangeDetectionStrategy, computed, inject } from "@angular/core";
import { type Editor } from "@tiptap/core";
import { AteButtonComponent } from "../../ui/ate-button.component";
import { AteSeparatorComponent } from "../../ui/ate-separator.component";
import { AteImageService } from "../../../services/ate-image.service";
import {
  AteImageBubbleMenuConfig,
  ATE_IMAGE_BUBBLE_MENU_KEYS,
  AteImageBubbleMenuKey,
} from "../../../models/ate-bubble-menu.model";
import { ATE_DEFAULT_IMAGE_BUBBLE_MENU_CONFIG } from "../../../config/ate-editor.config";
import { AteBaseBubbleMenu } from "../base/ate-base-bubble-menu";
import { AteImageSizesConfig, AteImageUploadOptions } from "../../../models/ate-image.model";

@Component({
  selector: "ate-image-bubble-menu",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AteButtonComponent, AteSeparatorComponent],
  template: `
    <div #menuRef class="bubble-menu" (mousedown)="$event.preventDefault()">
      @if (imageBubbleMenuConfig().changeImage && editor().isEditable && !multipleImages()) {
        <ate-button
          icon="changeImage"
          [title]="t().changeImage"
          (buttonClick)="onCommand('changeImage', $event)"></ate-button>
      }
      @if (imageBubbleMenuConfig().downloadImage && !multipleImages()) {
        <ate-button
          icon="downloadImage"
          [title]="t().downloadImage"
          (buttonClick)="onCommand('downloadImage', $event)"></ate-button>
      }
      @if (
        imageBubbleMenuConfig().separator &&
        hasResizeButtons() &&
        editor().isEditable &&
        !multipleImages()
      ) {
        <ate-separator />
      }
      @if (imageBubbleMenuConfig().resizeSmall && editor().isEditable) {
        <ate-button
          icon="resizeSmall"
          iconSize="small"
          [title]="t().resizeSmall"
          (buttonClick)="onCommand('resizeSmall', $event)"></ate-button>
      }
      @if (imageBubbleMenuConfig().resizeMedium && editor().isEditable) {
        <ate-button
          icon="resizeMedium"
          iconSize="medium"
          [title]="t().resizeMedium"
          (buttonClick)="onCommand('resizeMedium', $event)"></ate-button>
      }
      @if (imageBubbleMenuConfig().resizeLarge && editor().isEditable) {
        <ate-button
          icon="resizeLarge"
          iconSize="large"
          [title]="t().resizeLarge"
          (buttonClick)="onCommand('resizeLarge', $event)"></ate-button>
      }
      @if (imageBubbleMenuConfig().resizeOriginal && editor().isEditable) {
        <ate-button
          icon="resizeOriginal"
          [title]="t().resizeOriginal"
          (buttonClick)="onCommand('resizeOriginal', $event)"></ate-button>
      }
      @if (imageBubbleMenuConfig().separator && hasAlignmentButtons() && editor().isEditable) {
        <ate-separator />
      }
      @if (imageBubbleMenuConfig().alignLeft && editor().isEditable) {
        <ate-button
          icon="alignLeft"
          [title]="t().alignLeft"
          [active]="editor().isActive({ textAlign: 'left' })"
          (buttonClick)="onCommand('alignLeft', $event)"></ate-button>
      }
      @if (imageBubbleMenuConfig().alignCenter && editor().isEditable) {
        <ate-button
          icon="alignCenter"
          [title]="t().alignCenter"
          [active]="editor().isActive({ textAlign: 'center' })"
          (buttonClick)="onCommand('alignCenter', $event)"></ate-button>
      }
      @if (imageBubbleMenuConfig().alignRight && editor().isEditable) {
        <ate-button
          icon="alignRight"
          [title]="t().alignRight"
          [active]="editor().isActive({ textAlign: 'right' })"
          (buttonClick)="onCommand('alignRight', $event)"></ate-button>
      }

      @if (customItems().length && state().isEditable) {
        @if (imageBubbleMenuConfig().separator) {
          <ate-separator />
        }
        @for (item of customItems(); track item.key) {
          <ate-button
            [icon]="item.icon"
            [title]="item.label"
            (buttonClick)="item.command(editor())"></ate-button>
        }
      }

      @if (
        imageBubbleMenuConfig().separator &&
        imageBubbleMenuConfig().deleteImage &&
        editor().isEditable
      ) {
        <ate-separator />
      }
      @if (imageBubbleMenuConfig().deleteImage && editor().isEditable) {
        <ate-button
          icon="deleteImage"
          [title]="t().deleteImage"
          variant="danger"
          (buttonClick)="onCommand('deleteImage', $event)"></ate-button>
      }
    </div>
  `,
})
export class AteImageBubbleMenuComponent extends AteBaseBubbleMenu {
  readonly t = this.i18nService.imageUpload;
  private readonly imageService = inject(AteImageService);

  config = input<AteImageBubbleMenuConfig>(ATE_DEFAULT_IMAGE_BUBBLE_MENU_CONFIG);

  imageUpload = input<AteImageUploadOptions>({});

  sizes = input<AteImageSizesConfig>({});

  imageBubbleMenuConfig = computed(() => {
    const c = this.config();
    const result: Record<string, boolean> = {};
    ATE_IMAGE_BUBBLE_MENU_KEYS.forEach(key => {
      result[key] = c[key] ?? true;
    });
    return result as Required<Record<AteImageBubbleMenuKey, boolean>>;
  });

  readonly customItems = computed(() => this.config().custom ?? []);

  hasAlignmentButtons = computed(
    () =>
      this.imageBubbleMenuConfig().alignLeft ||
      this.imageBubbleMenuConfig().alignCenter ||
      this.imageBubbleMenuConfig().alignRight
  );

  /** Several images are selected: only the buttons that apply to all of them are shown */
  multipleImages = computed(() => this.state().selection.type === "images");

  hasResizeButtons = computed(() => {
    const c = this.imageBubbleMenuConfig();
    return c.resizeSmall || c.resizeMedium || c.resizeLarge || c.resizeOriginal;
  });

  override shouldShow(): boolean {
    const { nodes, isEditable, isFocused, selection } = this.state();

    if (
      this.editorCommands.linkEditMode() ||
      this.editorCommands.colorEditMode() ||
      this.editorCommands.fontEditMode() ||
      this.editorCommands.pastePromptOpen()
    ) {
      return false;
    }

    // In read-only mode, focus reporting can be unreliable,
    // so we show the menu as long as an image is selected.
    if (!isEditable) {
      return nodes.isImage && selection.type === "node";
    }

    return nodes.isImage && isFocused;
  }

  override getSelectionRect(): DOMRect {
    return this.keepRoomForMenu(this.getImageRect());
  }

  /**
   * Over an image whose top is scrolled out and with no room for the menu below it either,
   * neither placement is in view: anchor the menu to the top of the visible part of the image.
   */
  private keepRoomForMenu(rect: DOMRect): DOMRect {
    const area = (
      this.editor()?.options.element as HTMLElement | undefined
    )?.getBoundingClientRect();
    const visibleTop = Math.max(area?.top ?? 0, 0);
    const visibleBottom = Math.min(area?.bottom ?? window.innerHeight, window.innerHeight);
    const room = this.menuRef().nativeElement.offsetHeight + 16;
    if (rect.top >= visibleTop || visibleBottom - rect.bottom >= room) {
      return rect;
    }
    return new DOMRect(rect.left, Math.min(visibleTop + room, rect.bottom), rect.width, 0);
  }

  private getImageRect(): DOMRect {
    const ed = this.editor();
    if (!ed) {
      return new DOMRect(0, 0, 0, 0);
    }

    const { from } = ed.state.selection;

    try {
      // 1. Direct ProseMirror approach: get DOM node at position
      const dom = ed.view.nodeDOM(from);
      if (dom instanceof HTMLElement) {
        // If it's a resizable container, look for the image inside
        if (dom.classList.contains("resizable-image-container")) {
          const img = dom.querySelector("img");
          if (img) {
            return img.getBoundingClientRect();
          }
        }
        return dom.getBoundingClientRect();
      }
    } catch (_e) {
      // Fallback if nodeDOM fails
    }

    // 2. Ultimate fallback: find selected image in DOM
    const selectedImg = ed.view.dom.querySelector(
      "img.selected, .resizable-image-container.selected img"
    );
    if (selectedImg) {
      return selectedImg.getBoundingClientRect();
    }

    // If nothing found at all
    return new DOMRect(-9999, -9999, 0, 0);
  }

  protected override executeCommand(editor: Editor, command: string, ..._args: unknown[]): void {
    switch (command) {
      case "changeImage":
        this.changeImage();
        break;
      case "downloadImage":
        this.editorCommands.downloadImage(editor);
        break;
      case "resizeSmall": {
        const size = this.sizes().small;
        if (size === undefined) {
          this.imageService.resizeImageToSmall(editor);
        } else {
          this.imageService.resizeImageToSize(editor, size);
        }
        break;
      }
      case "resizeMedium": {
        const size = this.sizes().medium;
        if (size === undefined) {
          this.imageService.resizeImageToMedium(editor);
        } else {
          this.imageService.resizeImageToSize(editor, size);
        }
        break;
      }
      case "resizeLarge": {
        const size = this.sizes().large;
        if (size === undefined) {
          this.imageService.resizeImageToLarge(editor);
        } else {
          this.imageService.resizeImageToSize(editor, size);
        }
        break;
      }
      case "resizeOriginal":
        this.imageService.resizeImageToOriginal(editor);
        break;
      case "deleteImage":
        this.deleteImage();
        break;
      case "alignLeft":
        editor.chain().focus().setTextAlign("left").run();
        break;
      case "alignCenter":
        editor.chain().focus().setTextAlign("center").run();
        break;
      case "alignRight":
        editor.chain().focus().setTextAlign("right").run();
        break;
    }
  }

  private async changeImage() {
    const ed = this.editor();
    if (!ed) {
      return;
    }

    try {
      // Use dedicated method to replace an existing image
      await this.imageService.selectAndReplaceImage(ed, this.imageUpload());
    } catch (error) {
      console.error(this.i18nService.imageUpload().uploadError, error);
    }
  }

  private deleteImage() {
    const ed = this.editor();
    if (ed) {
      ed.chain().focus().deleteSelection().run();
    }
  }
}
