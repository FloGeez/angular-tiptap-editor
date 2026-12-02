import { test, expect, type Page } from "@playwright/test";
import { clearEditor } from "./helpers";

type DebugWindow = Window & {
  ng?: {
    getComponent: (element: Element) => {
      getEditor: () => { commands: { setContent: (content: string) => boolean } } | null;
    };
  };
};

const HEADINGS = 40;

// Many sections, so the headings overflow the max height of the floating table of contents
async function setLongDocument(page: Page) {
  await page.evaluate(count => {
    const win = window as DebugWindow;
    const host = document.querySelector("angular-tiptap-editor");
    const editor = host ? win.ng?.getComponent(host).getEditor() : null;
    if (!editor) {
      throw new Error("Editor instance not available.");
    }
    const sections = Array.from(
      { length: count },
      (_, i) => `<h2>Section ${i + 1}</h2><p>Text</p><p>Text</p><p>Text</p>`
    );
    editor.commands.setContent(sections.join(""));
  }, HEADINGS);
  await expect(page.locator(".ate-toc-item")).toHaveCount(HEADINGS);
}

const tocList = (page: Page) => page.locator("ate-table-of-contents .ate-toc-list");

// Whether a TOC item is inside the visible part of the list (the list, clipped by the TOC box)
const insideList = (page: Page, selector: string) =>
  tocList(page).evaluate((list, itemSelector) => {
    const item = list.querySelector(itemSelector);
    const toc = list.closest(".ate-toc");
    if (!item || !toc) {
      return false;
    }
    const listBox = list.getBoundingClientRect();
    const tocBox = toc.getBoundingClientRect();
    const top = Math.max(listBox.top, tocBox.top);
    const bottom = Math.min(listBox.bottom, tocBox.bottom);
    const rect = item.getBoundingClientRect();
    return rect.top >= top - 1 && rect.bottom <= bottom + 1;
  }, selector);

test.describe("Floating table of contents with many headings", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".ate-editor")).toBeVisible();
    await clearEditor(page);
    await setLongDocument(page);
    await expect(page.locator("ate-table-of-contents .ate-toc-floating").first()).toBeVisible();
  });

  test("scrolls its list to reach the last headings", async ({ page }) => {
    await page.locator("ate-table-of-contents .ate-toc").hover();
    await expect(page.locator("ate-table-of-contents .ate-toc-hovered")).toBeVisible();

    const list = tocList(page);
    await expect.poll(() => list.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
    await expect.poll(() => insideList(page, ".ate-toc-item:last-child")).toBe(false);

    // The wheel goes to the element under the cursor: the list, not the TOC header.
    // Firefox scrolls a capped distance per wheel event, so wheel until the end is reached.
    await list.hover();
    await expect(async () => {
      await page.mouse.wheel(0, 1000);
      expect(await insideList(page, ".ate-toc-item:last-child")).toBe(true);
    }).toPass();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test("keeps the active heading in view while the document scrolls", async ({ page }) => {
    await page.mouse.move(0, 0);
    await expect(page.locator("ate-table-of-contents .ate-toc-hovered")).toHaveCount(0);

    await page
      .locator(".ProseMirror h2")
      .nth(HEADINGS - 5)
      .evaluate(heading => heading.scrollIntoView({ block: "start" }));

    const active = page.locator(".ate-toc-item.ate-toc-active");
    await expect
      .poll(async () => Number((await active.textContent())?.replace(/\D/g, "") ?? 0))
      .toBeGreaterThanOrEqual(HEADINGS - 5);
    await expect.poll(() => insideList(page, ".ate-toc-item.ate-toc-active")).toBe(true);
  });
});
