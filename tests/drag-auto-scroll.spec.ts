import { test, expect, type Locator, type Page } from "@playwright/test";

type EditorLike = {
  state: { doc: { forEach: (callback: (node: { type: { name: string } }) => void) => void } };
  extensionManager: { extensions: { name: string }[] };
  commands: { setContent: (content: string) => boolean };
};

type DebugWindow = Window & {
  ng?: {
    getComponent: (element: Element) => {
      getEditor: () => EditorLike | null;
      editorFullyInitialized: () => boolean;
    };
    getOwningComponent: (element: Element) => { editorConfig: () => Record<string, unknown> };
    applyChanges: (component: unknown) => void;
  };
};

const PIXEL = "data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=";
const PARAGRAPHS = Array.from({ length: 40 }, (_, i) => `<p>paragraph ${i + 1}</p>`).join("");

async function useScrollingEditor(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const host = document.querySelector("angular-tiptap-editor")!;
        return (window as DebugWindow).ng!.getComponent(host).editorFullyInitialized();
      })
    )
    .toBe(true);
  await page.evaluate(() => {
    const win = window as DebugWindow;
    const host = document.querySelector("angular-tiptap-editor")!;
    const app = win.ng!.getOwningComponent(host);
    const config = { ...app.editorConfig(), height: "300px", blockControls: "inside" };
    app.editorConfig = () => config;
    win.ng!.applyChanges(app);
  });
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const host = document.querySelector("angular-tiptap-editor")!;
          const editor = (window as DebugWindow).ng!.getComponent(host).getEditor()!;
          return editor.extensionManager.extensions.some(({ name }) => name === "ateBlockControls");
        }),
      { timeout: 20000 }
    )
    .toBe(true);
  await page.evaluate(html => {
    const host = document.querySelector("angular-tiptap-editor")!;
    (window as DebugWindow).ng!.getComponent(host).getEditor()!.commands.setContent(html);
  }, `<p>first</p><img src="${PIXEL}" width="160" height="80">${PARAGRAPHS}`);
  await expect(page.locator(".ProseMirror img")).toHaveCount(1);
  await expect
    .poll(() =>
      page
        .locator(".ate-content")
        .evaluate(element => element.scrollHeight > element.clientHeight + 300)
    )
    .toBe(true);
}

const scrollTop = (page: Page) =>
  page.locator(".ate-content").evaluate(element => Math.round(element.scrollTop));

const imageIndex = (page: Page) =>
  page.evaluate(() => {
    const host = document.querySelector("angular-tiptap-editor")!;
    const editor = (window as DebugWindow).ng!.getComponent(host).getEditor()!;
    const types: string[] = [];
    editor.state.doc.forEach(node => types.push(node.type.name));
    return types.indexOf("resizableImage");
  });

async function center(target: Locator) {
  const box = (await target.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function grabHandleBesideImage(page: Page) {
  const image = page.locator(".ProseMirror img");
  const handle = page.locator(".ate-block-drag");
  await page.locator(".ProseMirror p").first().hover();
  await image.hover();
  await expect(handle).toBeVisible();
  let previous = "";
  await expect
    .poll(async () => {
      const [imgBox, hBox] = await Promise.all([image.boundingBox(), handle.boundingBox()]);
      const aligned =
        !!imgBox &&
        !!hBox &&
        Math.abs(hBox.y + hBox.height / 2 - (imgBox.y + imgBox.height / 2)) < 20;
      const current = JSON.stringify(hBox);
      const settled = aligned && current === previous;
      previous = current;
      return settled;
    })
    .toBe(true);
  return center(handle);
}

async function holdBelowEditor(page: Page, x: number) {
  const box = (await page.locator(".ate-content").boundingBox())!;
  const y = box.y + box.height + 20;
  await page.mouse.move(x, y, { steps: 10 });
  for (let i = 0; i < 20; i++) {
    await page.mouse.move(x, y + (i % 2));
    await page.waitForTimeout(50);
  }
}

test.describe("Dragging content past the edge of a scrolling editor", () => {
  test.beforeEach(async ({ page, browserName }) => {
    test.skip(
      browserName !== "chromium",
      "these regression tests use real mouse drags, currently reliable only in chromium"
    );
    await page.goto("/");
    await expect(page.locator(".ate-editor")).toBeVisible();
    await useScrollingEditor(page);
  });

  for (const grab of ["image", "handle"] as const) {
    test(`scrolls down and drops the image further down when it is dragged by the ${grab}`, async ({
      page,
    }) => {
      const start =
        grab === "image"
          ? await center(page.locator(".ProseMirror img"))
          : await grabHandleBesideImage(page);
      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
      await page.mouse.move(start.x, start.y + 30, { steps: 5 });
      await holdBelowEditor(page, start.x);

      await expect.poll(() => scrollTop(page)).toBeGreaterThan(200);

      const box = (await page.locator(".ate-content").boundingBox())!;
      await page.mouse.move(start.x, box.y + box.height / 2, { steps: 5 });
      await page.mouse.up();

      await expect.poll(() => imageIndex(page)).toBeGreaterThan(5);
    });
  }

  test("stops scrolling when the drag ends", async ({ page }) => {
    const start = await center(page.locator(".ProseMirror img"));
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x, start.y + 30, { steps: 5 });
    await holdBelowEditor(page, start.x);
    await expect.poll(() => scrollTop(page)).toBeGreaterThan(200);
    await page.mouse.up();

    const afterDrop = await scrollTop(page);
    await page.waitForTimeout(300);
    expect(await scrollTop(page)).toBe(afterDrop);
  });
});
