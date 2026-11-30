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

const TALL_IMAGE =
  "data:image/svg+xml;base64," +
  Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="3000"><rect width="1000" height="3000" fill="#3b82f6"/></svg>'
  ).toString("base64");

async function selectTallImage(page: Page) {
  await page.evaluate(src => {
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
    editor.commands.setContent(`<p>before</p><img src="${src}"><p>after</p>`);
    let position = -1;
    editor.state.doc.descendants((node, pos) => {
      if (position < 0 && node.type.name === "resizableImage") {
        position = pos;
      }
    });
    editor.commands.setNodeSelection(position);
    editor.view.focus();
  }, TALL_IMAGE);
}

test.describe("Bubble menu over a node taller than the visible area", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".ate-editor")).toBeVisible();
    await clearEditor(page);
  });

  test("keeps the image menu inside the visible area when the top of the image is scrolled out", async ({
    page,
  }) => {
    await selectTallImage(page);
    const image = page.locator(".ProseMirror img");
    await expect
      .poll(() => image.evaluate(img => img.getBoundingClientRect().height))
      .toBeGreaterThan(page.viewportSize()!.height * 1.5);

    await image.evaluate(img => img.scrollIntoView({ block: "center" }));
    await expect.poll(() => image.evaluate(img => img.getBoundingClientRect().top)).toBeLessThan(0);

    const download = page.getByRole("button", { name: "Download Image" });
    await expect(download).toBeVisible();
    await expect
      .poll(() => download.evaluate(button => button.getBoundingClientRect().top))
      .toBeGreaterThanOrEqual(0);
    await expect(download).toBeInViewport();
  });
});
