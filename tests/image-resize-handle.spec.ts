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

const WIDE_IMAGE =
  "data:image/svg+xml;base64," +
  Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="1000"><rect width="2000" height="1000" fill="#3b82f6"/></svg>'
  ).toString("base64");

async function insertAndSelectImage(page: Page, html: string) {
  await page.evaluate(content => {
    const win = window as Window & { ng?: { getComponent: (element: Element) => unknown } };
    const host = document.querySelector("angular-tiptap-editor");
    if (!win.ng || !host) {
      throw new Error("Angular debug API or editor host is not available.");
    }
    const editor = (
      win.ng.getComponent(host) as { getEditor: () => DebugEditor | null }
    ).getEditor();
    if (!editor) {
      throw new Error("Editor instance not available.");
    }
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
}

async function dragHandle(page: Page, direction: "e" | "w", deltaX: number) {
  const handle = page.locator(`.resize-handle-${direction}`);
  await handle.hover({ force: true });
  const box = await handle.boundingBox();
  if (!box) {
    throw new Error("Resize handle is not visible.");
  }
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + deltaX, box.y + box.height / 2, { steps: 5 });
  await page.mouse.up();
}

const image = (page: Page) => page.locator(".ProseMirror img");

test.describe("Resize handles", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".ate-editor")).toBeVisible();
    await clearEditor(page);
  });

  for (const [label, html] of [
    ["inserted at its natural size", `<img src="${WIDE_IMAGE}">`],
    ["saved wider than the editor", `<img src="${WIDE_IMAGE}" width="2000" height="1000">`],
  ] as const) {
    test(`resize an image ${label} from the size it has on screen`, async ({ page }) => {
      await insertAndSelectImage(page, html);
      await expect
        .poll(() => image(page).evaluate(img => (img as HTMLImageElement).naturalWidth))
        .toBe(2000);
      const shown = await image(page).evaluate(img => img.getBoundingClientRect().width);
      expect(shown).toBeLessThan(1900);

      await dragHandle(page, "e", -100);

      await expect
        .poll(() => image(page).evaluate(img => Number(img.getAttribute("width"))))
        .toBeLessThan(shown);
      const after = await image(page).evaluate(img => ({
        width: Number(img.getAttribute("width")),
        height: Number(img.getAttribute("height")),
        shown: img.getBoundingClientRect().width,
      }));
      expect(Math.abs(after.width - (shown - 100))).toBeLessThanOrEqual(2);
      expect(after.shown).toBeLessThan(shown);
      expect(Math.abs(after.height - after.width / 2)).toBeLessThanOrEqual(2);
    });
  }
});
