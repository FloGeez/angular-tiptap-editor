import { test, expect } from "@playwright/test";
import { clearEditor } from "./helpers";

test.describe("Editor Slash Commands", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".ate-editor")).toBeVisible();

    // Force EN
    const editorBtn = page.getByTestId("mode-editor");
    const text = await editorBtn.innerText();
    if (text.toLowerCase().includes("éditeur")) {
      await page.getByTestId("lang-switch").click();
      await expect(editorBtn).toHaveText(/editor/i);
    }

    await clearEditor(page);
  });

  test("should trigger slash menu", async ({ page }) => {
    const editor = page.locator(".ProseMirror");
    await editor.focus();
    await page.keyboard.type("/", { delay: 100 });

    // Attendre que le menu soit visible
    await expect(page.locator(".tippy-box")).toBeVisible({ timeout: 5000 });
    await expect(page.locator(".slash-command-item")).toHaveCount(12);
  });

  test("should filter slash commands", async ({ page }) => {
    const editor = page.locator(".ProseMirror");
    await editor.focus();
    await page.keyboard.type("/", { delay: 100 });
    await page.keyboard.type("h2", { delay: 100 });

    const h2Item = page.locator(".slash-command-item").filter({ hasText: /Heading 2/i });
    await expect(h2Item).toBeVisible();
  });

  // #90: the command used to run 10 ms after the "/" text was removed, so fast typing went to the old paragraph
  test("should send keys typed right after picking a command to the inserted block", async ({
    page,
  }) => {
    const editor = page.locator(".ProseMirror");
    await editor.focus();
    await page.keyboard.type("abc");
    await page.keyboard.press("Enter");
    await page.keyboard.type("/table", { delay: 50 });
    await expect(
      page.locator(".slash-command-item").filter({ hasText: /Table/i }).first()
    ).toHaveClass(/selected/);

    await page.keyboard.press("Enter");
    await page.keyboard.type("c1");

    await expect(editor.locator("th, td").first()).toHaveText("c1");
    // Nothing typed went to a paragraph: only "abc" and possibly the empty trailing paragraph
    const paragraphs = await editor.locator(":scope > p").allTextContents();
    expect(paragraphs.filter(text => text !== "")).toEqual(["abc"]);
  });

  test("should execute command with Enter", async ({ page }) => {
    const editor = page.locator(".ProseMirror");
    await editor.focus();
    await page.keyboard.type("/", { delay: 100 });
    await page.keyboard.type("h3", { delay: 100 });

    const h3Item = page.locator(".slash-command-item").filter({ hasText: /Heading 3/i });
    await expect(h3Item).toBeVisible();
    await expect(h3Item).toHaveClass(/selected/);

    await page.keyboard.press("Enter");

    await expect(page.locator(".tippy-box")).not.toBeVisible();

    await page.keyboard.type("SlashHeading", { delay: 20 });
    await expect(editor.locator("h3")).toHaveText("SlashHeading");
  });

  test("keeps slash menu below the cursor by shrinking max-height when 180-300px remain below", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 700 });
    const editor = page.locator(".ProseMirror");

    await page.evaluate(() => {
      const host = document.querySelector("angular-tiptap-editor")!;
      const win = window as unknown as {
        ng: {
          getComponent: (el: Element) => {
            getEditor: () => { commands: { setContent: (html: string) => void } };
          };
        };
      };
      const html = Array.from({ length: 30 }, (_, i) => `<p>line ${i + 1}</p>`).join("");
      win.ng.getComponent(host).getEditor().commands.setContent(html);
    });

    const targetP = editor.locator("> p").nth(9);
    await expect(targetP).toHaveText("line 10");

    // Position line 10 ~240px above the bottom edge of the 700px viewport while keeping content below it
    await page.evaluate(() => {
      const p = document.querySelectorAll(".ProseMirror > p")[9];
      const rect = p.getBoundingClientRect();
      window.scrollTo(0, Math.max(0, window.scrollY + rect.bottom - 460));
    });

    await targetP.click();
    await page.keyboard.press("Enter");
    await page.keyboard.type("/", { delay: 50 });

    const menu = page.locator(".slash-commands-menu");
    await expect(menu).toBeVisible();

    const [menuBox, slashPBox] = await Promise.all([
      menu.boundingBox(),
      editor.locator("> p").nth(10).boundingBox(),
    ]);
    expect(menuBox!.y).toBeGreaterThanOrEqual(slashPBox!.y + slashPBox!.height - 2);

    const maxHeight = await menu.evaluate(el => parseFloat(getComputedStyle(el).maxHeight));
    expect(maxHeight).toBeLessThan(320);
    expect(maxHeight).toBeGreaterThanOrEqual(180);
  });

  test("keeps first item selected when menu opens under a stationary pointer", async ({ page }) => {
    const editor = page.locator(".ProseMirror");
    const editorBox = (await editor.boundingBox())!;

    await editor.focus();
    // Place pointer where items ~2-3 of the slash menu will appear
    await page.mouse.move(editorBox.x + 80, editorBox.y + 130);
    await page.keyboard.type("/", { delay: 50 });

    const items = page.locator(".slash-command-item");
    await expect(items.first()).toBeVisible();
    await expect(items.first()).toHaveClass(/selected/);

    // Tiny sub-threshold jitter should still preserve the first selection
    await page.mouse.move(editorBox.x + 81, editorBox.y + 131);
    await expect(items.first()).toHaveClass(/selected/);

    // Real pointer movement onto the third item selects it
    const thirdBox = (await items.nth(2).boundingBox())!;
    await page.mouse.move(thirdBox.x + 20, thirdBox.y + thirdBox.height / 2, { steps: 3 });
    await expect(items.nth(2)).toHaveClass(/selected/);
  });
});
