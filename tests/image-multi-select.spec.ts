import { test, expect, type Page } from "@playwright/test";

/** Width and height of each image, both its natural size and its size in the document */
const IMAGE_SIZES: [number, number][] = [
  [600, 300],
  [300, 300],
  [400, 100],
];

interface Size {
  width: number | null;
  height: number | null;
}

interface EditorHandle {
  state: {
    doc: {
      descendants: (
        fn: (node: { type: { name: string }; attrs: Record<string, unknown> }) => void
      ) => void;
    };
    selection: { toJSON: () => { type: string } };
  };
  commands: { setContent: (html: string) => boolean; undo: () => boolean };
  view: { focus: () => void };
}

type DebugWindow = Window & {
  ng?: {
    getComponent: (element: Element) => { getEditor: () => EditorHandle | null };
    getOwningComponent: (element: Element) => {
      editorConfig: () => Record<string, unknown>;
    } & Record<string, unknown>;
    applyChanges: (component: unknown) => void;
  };
};

async function setConfig(page: Page, overrides: Record<string, unknown>) {
  await page.evaluate(extra => {
    const win = window as DebugWindow;
    const app = win.ng!.getOwningComponent(document.querySelector("angular-tiptap-editor")!);
    const nextConfig = { ...app.editorConfig(), ...extra };
    app["editorConfig"] = () => nextConfig;
    win.ng!.applyChanges(app);
  }, overrides);
}

async function setup(page: Page, enabled: boolean) {
  await page.goto("/");
  await setConfig(page, { enableImageMultiSelect: enabled });
  await page.evaluate(imageSizes => {
    const labels = ["one", "two", "three"];
    const html = imageSizes
      .map(([width, height], index) => {
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const src = canvas.toDataURL("image/png");
        return `<p>${labels[index]}</p><img src="${src}" width="${width}" height="${height}">`;
      })
      .join("");
    const win = window as DebugWindow;
    const editor = win
      .ng!.getComponent(document.querySelector("angular-tiptap-editor")!)
      .getEditor()!;
    editor.commands.setContent(`${html}<p>end</p>`);
    editor.view.focus();
  }, IMAGE_SIZES);
  await expect(images(page)).toHaveCount(3);
  await expect
    .poll(() =>
      images(page).evaluateAll(list => list.every(img => (img as HTMLImageElement).complete))
    )
    .toBe(true);
}

const images = (page: Page) => page.locator(".ProseMirror img");

function sizes(page: Page): Promise<Size[]> {
  return page.evaluate(() => {
    const win = window as DebugWindow;
    const editor = win
      .ng!.getComponent(document.querySelector("angular-tiptap-editor")!)
      .getEditor()!;
    const found: Size[] = [];
    editor.state.doc.descendants(node => {
      if (node.type.name === "resizableImage") {
        found.push({
          width: (node.attrs["width"] as number) ?? null,
          height: (node.attrs["height"] as number) ?? null,
        });
      }
    });
    return found;
  });
}

function selectionType(page: Page): Promise<string> {
  return page.evaluate(() => {
    const win = window as DebugWindow;
    const editor = win
      .ng!.getComponent(document.querySelector("angular-tiptap-editor")!)
      .getEditor()!;
    return editor.state.selection.toJSON().type;
  });
}

async function selectAll(page: Page) {
  await images(page).nth(0).click();
  await images(page)
    .nth(1)
    .click({ modifiers: ["ControlOrMeta"] });
  await images(page)
    .nth(2)
    .click({ modifiers: ["ControlOrMeta"] });
}

async function dragHandle(page: Page, index: number, deltaX: number) {
  const container = page.locator(".resizable-image-container").nth(index);
  await container.hover();
  const box = (await container.locator(".resize-handle-e").boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + deltaX / 2, box.y + box.height / 2, { steps: 4 });
  await page.mouse.move(box.x + box.width / 2 + deltaX, box.y + box.height / 2, { steps: 4 });
  await page.mouse.up();
}

const selectedImages = (page: Page) => page.locator(".ate-image-set-selected img");
const menuButton = (page: Page, name: string) =>
  page.locator('.tippy-box[data-state="visible"]').getByRole("button", { name, exact: true });

test.describe("Selecting several images (enableImageMultiSelect)", () => {
  test("Ctrl/Cmd + click adds an image to the selection and removes it on a second click", async ({
    page,
  }) => {
    await setup(page, true);

    await selectAll(page);
    await expect(selectedImages(page)).toHaveCount(3);
    expect(await selectionType(page)).toBe("ateImageSet");

    await images(page)
      .nth(1)
      .click({ modifiers: ["ControlOrMeta"] });
    await expect(selectedImages(page)).toHaveCount(2);

    await images(page)
      .nth(2)
      .click({ modifiers: ["ControlOrMeta"] });
    await expect(selectedImages(page)).toHaveCount(0);
    expect(await selectionType(page)).toBe("node");
  });

  test("a plain click goes back to selecting one image", async ({ page }) => {
    await setup(page, true);
    await selectAll(page);

    await images(page).nth(1).click();

    await expect(selectedImages(page)).toHaveCount(0);
    expect(await selectionType(page)).toBe("node");
  });

  test("dragging a side handle gives every selected image the dragged width, each with its own ratio", async ({
    page,
  }) => {
    await setup(page, true);
    await selectAll(page);

    await dragHandle(page, 0, -200);

    await expect
      .poll(() => sizes(page))
      .toEqual([
        { width: 400, height: 200 },
        { width: 400, height: 400 },
        { width: 400, height: 100 },
      ]);
    await expect(selectedImages(page)).toHaveCount(3);
  });

  test("undo brings every image back to its size at once", async ({ page }) => {
    await setup(page, true);
    await selectAll(page);
    await dragHandle(page, 0, -200);
    await expect
      .poll(() => sizes(page))
      .toEqual([
        { width: 400, height: 200 },
        { width: 400, height: 400 },
        { width: 400, height: 100 },
      ]);

    await page.keyboard.press("ControlOrMeta+z");

    await expect
      .poll(() => sizes(page))
      .toEqual([
        { width: 600, height: 300 },
        { width: 300, height: 300 },
        { width: 400, height: 100 },
      ]);
  });

  test("dragging any selected image moves every selected image together", async ({ page }) => {
    await setup(page, true);
    await images(page).nth(0).click();
    await images(page)
      .nth(2)
      .click({ modifiers: ["ControlOrMeta"] });
    await expect(selectedImages(page)).toHaveCount(2);

    const box = (await images(page).nth(2).boundingBox())!;
    const end = (await page.locator(".ProseMirror p").last().boundingBox())!;
    await page.mouse.move(box.x + 20, box.y + 20);
    await page.mouse.down();
    await page.mouse.move(box.x + 30, box.y + 30, { steps: 3 });
    await page.mouse.move(end.x + 20, end.y + end.height - 2, { steps: 10 });
    await page.mouse.up();

    await expect
      .poll(() => sizes(page))
      .toEqual([
        { width: 300, height: 300 },
        { width: 600, height: 300 },
        { width: 400, height: 100 },
      ]);
  });

  test("the bubble menu applies size and alignment to every selected image and hides change and download", async ({
    page,
  }) => {
    await setup(page, true);
    await selectAll(page);

    await expect(menuButton(page, "Medium")).toBeVisible();
    await expect(menuButton(page, "Change Image")).toHaveCount(0);
    await expect(menuButton(page, "Download Image")).toHaveCount(0);

    await menuButton(page, "Medium").click();
    await expect
      .poll(async () => (await sizes(page)).map(size => size.width))
      .toEqual([500, 500, 500]);

    await menuButton(page, "Align Center").click();
    await expect(page.locator('.resizable-image-wrapper[data-align="center"]')).toHaveCount(3);
  });

  test("delete removes every selected image", async ({ page }) => {
    await setup(page, true);
    await selectAll(page);

    await menuButton(page, "Delete Image").click();

    await expect(images(page)).toHaveCount(0);
    await expect(page.locator(".ProseMirror")).toContainText("one");
    await expect(page.locator(".ProseMirror")).toContainText("end");
  });

  test("an image deleted from the selection does not pass the selection to the image next to it", async ({
    page,
  }) => {
    await setup(page, true);
    // Make the three images adjacent: the first and the last selected, the middle one not
    await page.evaluate(() => {
      const win = window as DebugWindow;
      const editor = win
        .ng!.getComponent(document.querySelector("angular-tiptap-editor")!)
        .getEditor()!;
      const sources = [...document.querySelectorAll(".ProseMirror img")].map(img =>
        img.getAttribute("src")
      );
      const widths = [600, 300, 400];
      editor.commands.setContent(
        `<p>start</p>${sources.map((src, i) => `<img src="${src}" width="${widths[i]}">`).join("")}<p>end</p>`
      );
    });
    await expect(images(page)).toHaveCount(3);
    await images(page).nth(0).click();
    await images(page)
      .nth(2)
      .click({ modifiers: ["ControlOrMeta"] });
    await expect(selectedImages(page)).toHaveCount(2);

    // Delete only the first image, from code, while the set is selected
    await page.evaluate(() => {
      const win = window as DebugWindow;
      const editor = win
        .ng!.getComponent(document.querySelector("angular-tiptap-editor")!)
        .getEditor()! as unknown as {
        state: {
          doc: {
            descendants: (
              fn: (node: { type: { name: string }; nodeSize: number }, pos: number) => void
            ) => void;
          };
          tr: { delete: (from: number, to: number) => unknown };
        };
        view: { dispatch: (tr: unknown) => void };
      };
      let first: { pos: number; size: number } | null = null;
      editor.state.doc.descendants((node, pos) => {
        if (!first && node.type.name === "resizableImage") {
          first = { pos, size: node.nodeSize };
        }
      });
      const { pos, size } = first!;
      editor.view.dispatch(editor.state.tr.delete(pos, pos + size));
    });

    await expect(images(page)).toHaveCount(2);
    // Only the last image is left selected, not the middle one that moved into the deleted position
    await expect.poll(() => selectionType(page)).toBe("node");
    await expect(page.locator(".resizable-image-container.selected img")).toHaveAttribute(
      "width",
      "400"
    );
  });
  test("is opt-in: without enableImageMultiSelect, Ctrl/Cmd + click selects one image as before", async ({
    page,
  }) => {
    await setup(page, false);

    await selectAll(page);

    await expect(selectedImages(page)).toHaveCount(0);
    expect(await selectionType(page)).toBe("node");

    await dragHandle(page, 2, 100);
    await expect
      .poll(async () => (await sizes(page)).map(size => size.width))
      .toEqual([600, 300, 500]);
  });
});
