import { test, expect, type Page } from "@playwright/test";
import { clearEditor } from "./helpers";

type DebugNode = { type: { name: string } };

type DebugEditor = {
  commands: {
    setContent: (content: string) => boolean;
    setNodeSelection: (position: number) => boolean;
  };
  state: {
    doc: { descendants: (fn: (node: DebugNode, pos: number) => void) => void };
    selection: { content: () => unknown };
  };
  view: { dragging: { slice: unknown; move: boolean } | null };
};

type DebugComponent = {
  editorCommandsService: {
    uploadHandler: (() => Promise<{ src: string }>) | null;
    handleImageDrop: (...args: unknown[]) => unknown;
  };
  getEditor: () => DebugEditor | null;
  isDragOver: () => boolean;
};

type DragScenario = {
  dragFromEditor: boolean;
  target: "margin" | "text";
  events: ("dragover" | "drop")[];
};

// Chromium puts the dragged <img> in dataTransfer.files when an image is dragged, even inside the page
const dragOntoEditor = (page: Page, scenario: DragScenario) =>
  page.evaluate(async ({ dragFromEditor, target, events }) => {
    const win = window as Window & { ng?: { getComponent: (element: Element) => unknown } };
    const host = document.querySelector("angular-tiptap-editor");
    const content = document.querySelector(".ate-content");
    if (!win.ng || !host || !content) {
      throw new Error("Angular debug API or editor host is not available.");
    }
    const component = win.ng.getComponent(host) as DebugComponent;
    const editor = component.getEditor();
    if (!editor) {
      throw new Error("Editor instance not available.");
    }

    const uploadWindow = window as Window & { __uploads?: number };
    uploadWindow.__uploads = 0;
    component.editorCommandsService.uploadHandler = async () => {
      uploadWindow.__uploads!++;
      return { src: "https://example.com/uploaded.png" };
    };
    // handleImageDrop is called synchronously by the drop handler, before the async upload starts
    const service = component.editorCommandsService;
    const handleImageDrop = service.handleImageDrop;
    let drops = 0;
    service.handleImageDrop = (...args: unknown[]) => {
      drops++;
      return handleImageDrop.apply(service, args);
    };

    editor.commands.setContent(
      '<p>first paragraph</p><img src="https://example.com/chart.png"><p>last paragraph</p>'
    );
    let imagePos = -1;
    editor.state.doc.descendants((node, pos) => {
      if (imagePos < 0 && node.type.name === "resizableImage") {
        imagePos = pos;
      }
    });

    if (dragFromEditor) {
      editor.commands.setNodeSelection(imagePos);
      editor.view.dragging = { slice: editor.state.selection.content(), move: true };
    }

    const dataTransfer = new DataTransfer();
    const png = Uint8Array.from(
      atob(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO6V6mQAAAAASUVORK5CYII="
      ),
      char => char.charCodeAt(0)
    );
    dataTransfer.items.add(new File([png], "chart.png", { type: "image/png" }));
    const highlighted: boolean[] = [];
    for (const type of events) {
      const element = target === "margin" ? content : document.querySelector(".ProseMirror p");
      const box = element!.getBoundingClientRect();
      element!.dispatchEvent(
        new DragEvent(type, {
          bubbles: true,
          cancelable: true,
          dataTransfer,
          clientX: box.right - 2,
          clientY: box.top + box.height / 2,
        })
      );
      highlighted.push(component.isDragOver());
    }
    editor.view.dragging = null;
    service.handleImageDrop = handleImageDrop;

    return {
      drops,
      highlighted,
      images: document.querySelectorAll(".ProseMirror img").length,
    };
  }, scenario);

test.describe("Dragging an image inside the editor", () => {
  test.beforeEach(async ({ page, browserName }) => {
    test.skip(
      browserName !== "chromium",
      "these regression tests use synthetic drag events, currently reliable only in chromium"
    );
    await page.goto("/");
    await expect(page.locator(".ate-editor")).toBeVisible();
    await clearEditor(page);
  });

  for (const target of ["text", "margin"] as const) {
    test(`does not upload a copy of an image of the document dropped on the ${target}`, async ({
      page,
    }) => {
      const result = await dragOntoEditor(page, {
        dragFromEditor: true,
        target,
        events: ["dragover", "drop"],
      });

      expect(result.drops).toBe(0);
      expect(result.images).toBe(1);
    });
  }

  test("does not leave the drop highlight on while an image of the document is dragged", async ({
    page,
  }) => {
    const result = await dragOntoEditor(page, {
      dragFromEditor: true,
      target: "margin",
      events: ["dragover", "drop"],
    });

    expect(result.highlighted).toEqual([false, false]);
  });

  test("still uploads an image file dropped from outside the editor", async ({ page }) => {
    const result = await dragOntoEditor(page, {
      dragFromEditor: false,
      target: "margin",
      events: ["dragover", "drop"],
    });

    expect(result.highlighted).toEqual([true, false]);
    expect(result.drops).toBe(1);
    await expect
      .poll(() => page.evaluate(() => (window as Window & { __uploads?: number }).__uploads))
      .toBe(1);
  });
});
