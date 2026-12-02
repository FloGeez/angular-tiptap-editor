import { test, expect, type Page } from "@playwright/test";
import { clearEditor } from "./helpers";

type DebugEditor = {
  commands: {
    setContent: (content: string) => boolean;
    setNodeSelection: (pos: number) => boolean;
  };
  state: {
    doc: { descendants: (fn: (node: { type: { name: string } }, pos: number) => void) => void };
  };
  view: { focus: () => void };
};

type DebugWindow = Window & {
  ng?: {
    getComponent: (element: Element) => unknown;
    getOwningComponent: (element: Element) => {
      editorConfig: () => Record<string, unknown>;
    };
    applyChanges: (component: unknown) => void;
  };
};

const WIDE_IMAGE =
  "data:image/svg+xml;base64," +
  Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="1000"><rect width="2000" height="1000" fill="#3b82f6"/></svg>'
  ).toString("base64");

// Sets imageSizes through the demo's [config], like an app would
async function setImageSizes(page: Page, imageSizes: Record<string, number | string>) {
  await page.evaluate(sizes => {
    const win = window as DebugWindow;
    const host = document.querySelector("angular-tiptap-editor") as Element;
    const app = win.ng!.getOwningComponent(host);
    const nextConfig = { ...app.editorConfig(), imageSizes: sizes };
    app.editorConfig = () => nextConfig;
    win.ng!.applyChanges(app);
  }, imageSizes);
}

async function selectImageIn(page: Page, html: string) {
  await page.evaluate(content => {
    const win = window as DebugWindow;
    const host = document.querySelector("angular-tiptap-editor") as Element;
    const editor = (win.ng!.getComponent(host) as { getEditor: () => DebugEditor }).getEditor();
    editor.commands.setContent(content);
    let position = -1;
    editor.state.doc.descendants((node, pos) => {
      if (position < 0 && node.type.name === "resizableImage") {
        position = pos;
      }
    });
    editor.commands.setNodeSelection(position);
    editor.view.focus();
  }, html);
  await expect(page.getByRole("button", { name: "Download Image" })).toBeVisible();
  // WebKit reports an SVG's rendered width as naturalWidth, so wait for the load instead of 2000
  await expect
    .poll(() =>
      page.locator(".ProseMirror img").evaluate(img => {
        const image = img as HTMLImageElement;
        return image.complete && image.naturalWidth > 0;
      })
    )
    .toBe(true);
}

const imageSize = (page: Page) =>
  page.locator(".ProseMirror img").evaluate(img => ({
    width: Number(img.getAttribute("width")),
    height: Number(img.getAttribute("height")),
  }));

// Content width of the element that holds the image, as the library measures it
const blockWidth = (page: Page, selector: string) =>
  page.locator(selector).evaluate(block => {
    const style = getComputedStyle(block);
    return (
      block.clientWidth -
      (Number.parseFloat(style.paddingLeft) || 0) -
      (Number.parseFloat(style.paddingRight) || 0)
    );
  });

test.describe("Image size buttons", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".ate-editor")).toBeVisible();
    await clearEditor(page);
  });

  test("keep the default pixel sizes when imageSizes is not set", async ({ page }) => {
    await selectImageIn(page, `<img src="${WIDE_IMAGE}">`);

    for (const [button, width] of [
      ["Small", 300],
      ["Medium", 500],
      ["Large", 800],
    ] as const) {
      await page.getByRole("button", { name: button, exact: true }).click();
      await expect.poll(async () => (await imageSize(page)).width).toBe(width);
    }
  });

  test("set a percentage of the editor width and keep the aspect ratio", async ({ page }) => {
    await setImageSizes(page, { small: "25%", medium: "50%", large: "100%" });
    await selectImageIn(page, `<img src="${WIDE_IMAGE}">`);
    const available = await blockWidth(page, ".ProseMirror");

    for (const [button, share] of [
      ["Small", 0.25],
      ["Medium", 0.5],
      ["Large", 1],
    ] as const) {
      await page.getByRole("button", { name: button, exact: true }).click();
      const expected = Math.round(available * share);
      await expect.poll(async () => (await imageSize(page)).width).toBe(expected);
      const { width, height } = await imageSize(page);
      expect(Math.abs(height - width / 2)).toBeLessThanOrEqual(1);
    }
  });

  test("set a percentage of the block that holds the image", async ({ page }) => {
    await setImageSizes(page, { large: "100%" });
    await selectImageIn(page, `<blockquote><img src="${WIDE_IMAGE}"></blockquote>`);
    const available = await blockWidth(page, ".ProseMirror blockquote");
    expect(available).toBeLessThan(await blockWidth(page, ".ProseMirror"));

    await page.getByRole("button", { name: "Large", exact: true }).click();

    await expect.poll(async () => (await imageSize(page)).width).toBe(Math.round(available));
  });

  test("set a width in pixels and leave the other buttons at their default", async ({ page }) => {
    await setImageSizes(page, { small: 120 });
    await selectImageIn(page, `<img src="${WIDE_IMAGE}">`);

    await page.getByRole("button", { name: "Small", exact: true }).click();
    await expect.poll(async () => (await imageSize(page)).width).toBe(120);
    expect((await imageSize(page)).height).toBe(60);

    await page.getByRole("button", { name: "Medium", exact: true }).click();
    await expect.poll(async () => (await imageSize(page)).width).toBe(500);
  });
});
