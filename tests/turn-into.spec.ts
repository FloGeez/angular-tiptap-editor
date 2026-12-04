import { test, expect, type Page } from "@playwright/test";
import { expectMenuClosed } from "./helpers";

type DebugWindow = Window & {
  ng?: {
    getComponent: (element: Element) => {
      getEditor: () => unknown;
      editorFullyInitialized: () => boolean;
    };
    getOwningComponent: (element: Element) => { editorConfig: () => Record<string, unknown> };
    applyChanges: (component: unknown) => void;
  };
};

test.use({ locale: "en-US" });

const TRIGGER = ".tippy-box ate-block-type-button";
const BOLD = (page: Page) => page.locator(".tippy-box").getByRole("button", { name: /^Bold/ });
const MENU = ".ate-block-type-menu";
const item = (page: Page, type: string) => page.locator(`${MENU} [data-block-type="${type}"]`);

async function configure(page: Page, overrides: { blockType: boolean; blockControls?: string }) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const host = document.querySelector("angular-tiptap-editor")!;
        return (window as DebugWindow).ng!.getComponent(host).editorFullyInitialized();
      })
    )
    .toBe(true);
  await page.evaluate(({ blockType, blockControls }) => {
    const win = window as DebugWindow;
    const host = document.querySelector("angular-tiptap-editor")!;
    const app = win.ng!.getOwningComponent(host);
    const current = app.editorConfig();
    const config = {
      ...current,
      bubbleMenu: { ...(current["bubbleMenu"] as object), blockType },
      ...(blockControls ? { blockControls } : {}),
    };
    app.editorConfig = () => config;
    win.ng!.applyChanges(app);
  }, overrides);
}

const editorCall = (page: Page, fn: string) =>
  page.evaluate(source => {
    const host = document.querySelector("angular-tiptap-editor")!;
    const editor = (window as DebugWindow).ng!.getComponent(host).getEditor();
    return new Function("editor", `return (${source})(editor)`)(editor);
  }, fn);

async function setContentAndSelect(page: Page, html: string, range: "all" | [number, number]) {
  await editorCall(
    page,
    `editor => {
      editor.commands.setContent(${JSON.stringify(html)});
      ${
        range === "all"
          ? "editor.commands.setTextSelection({ from: 1, to: editor.state.doc.content.size - 1 });"
          : `editor.commands.setTextSelection({ from: ${range[0]}, to: ${range[1]} });`
      }
      editor.view.focus();
      return true;
    }`
  );
}

/** HTML of the content, without the empty paragraph the demo keeps after a last block that is not one */
const html = (page: Page) =>
  editorCall(page, `editor => editor.getHTML().replace(/<p><\\/p>$/, "")`) as Promise<string>;

async function turnInto(page: Page, type: string) {
  await page.locator(TRIGGER).click();
  await expect(page.locator(MENU)).toBeVisible();
  await item(page, type).click();
  await expectMenuClosed(page.locator(MENU));
}

test.describe("Turn into", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".ate-editor")).toBeVisible();
  });

  test("is on by default and can be turned off with blockType: false", async ({ page }) => {
    await setContentAndSelect(page, "<p>Hello world</p>", [1, 6]);
    await expect(BOLD(page)).toBeVisible();
    await expect(page.locator(TRIGGER)).toBeVisible();

    await configure(page, { blockType: false });
    await setContentAndSelect(page, "<p>Hello world</p>", [1, 6]);
    await expect(BOLD(page)).toBeVisible();
    await expect(page.locator(TRIGGER)).toHaveCount(0);
  });

  test.describe("from the bubble menu", () => {
    test.beforeEach(async ({ page }) => {
      await configure(page, { blockType: true });
    });

    test("comes first and names the type of the block", async ({ page }) => {
      await setContentAndSelect(page, "<h2>Hello world</h2>", [1, 6]);
      await expect(page.locator(`${TRIGGER} ate-button`)).toHaveAttribute(
        "data-block-type",
        "heading2"
      );
      await expect(page.locator(`${TRIGGER} button`)).toHaveAttribute(
        "aria-label",
        /Turn into: Heading 2/
      );
      const first = await page.evaluate(
        () =>
          document.querySelector("ate-block-type-button")?.parentElement?.firstElementChild?.tagName
      );
      expect(first).toBe("ATE-BLOCK-TYPE-BUTTON");
    });

    test("lists the block types with the current one checked", async ({ page }) => {
      await setContentAndSelect(page, "<p>Hello world</p>", [1, 6]);
      await page.locator(TRIGGER).click();
      await expect(page.locator(`${MENU} .ate-block-type-item`)).toHaveText([
        /Text/,
        /Heading 1/,
        /Heading 2/,
        /Heading 3/,
        /Bullet List/,
        /Ordered List/,
        /Task List/,
        /Blockquote/,
        /Code Block/,
      ]);
      await expect(item(page, "paragraph")).toHaveAttribute("aria-checked", "true");
      await expect(item(page, "heading1")).toHaveAttribute("aria-checked", "false");
    });

    test("turns a paragraph into a heading and keeps its marks", async ({ page }) => {
      await setContentAndSelect(page, "<p><strong>Hello</strong> world</p>", [1, 6]);
      await turnInto(page, "heading2");
      expect(await html(page)).toBe("<h2><strong>Hello</strong> world</h2>");
    });

    test("changes the level of a heading and turns it back into text", async ({ page }) => {
      await setContentAndSelect(page, "<h1>Hello world</h1>", [1, 6]);
      await turnInto(page, "heading3");
      expect(await html(page)).toBe("<h3>Hello world</h3>");
      await turnInto(page, "paragraph");
      expect(await html(page)).toBe("<p>Hello world</p>");
    });

    test("turns every selected block into one list, and back into paragraphs", async ({ page }) => {
      await setContentAndSelect(page, "<p>one</p><h2>two</h2><p>three</p>", "all");
      await turnInto(page, "bulletList");
      expect(await html(page)).toBe(
        "<ul><li><p>one</p></li><li><p>two</p></li><li><p>three</p></li></ul>"
      );
      await turnInto(page, "paragraph");
      expect(await html(page)).toBe("<p>one</p><p>two</p><p>three</p>");
    });

    test("takes a list item out of its list", async ({ page }) => {
      await setContentAndSelect(
        page,
        "<ol><li><p>first</p></li><li><p>second</p></li></ol>",
        [3, 8]
      );
      await expect(page.locator(`${TRIGGER} ate-button`)).toHaveAttribute(
        "data-block-type",
        "orderedList"
      );
      await expect(page.locator(`${TRIGGER} button`)).toHaveAttribute(
        "aria-label",
        /Turn into: Ordered List/
      );
      await turnInto(page, "heading1");
      expect(await html(page)).toBe("<h1>first</h1><ol><li><p>second</p></li></ol>");
    });

    test("wraps the selected blocks in a single quote", async ({ page }) => {
      await setContentAndSelect(page, "<p>one</p><p>two</p>", "all");
      await turnInto(page, "blockquote");
      expect(await html(page)).toBe("<blockquote><p>one</p><p>two</p></blockquote>");
    });

    test("joins the selected blocks into one code block, one line each", async ({ page }) => {
      await setContentAndSelect(page, "<p>one</p><p><strong>two</strong></p>", "all");
      await turnInto(page, "codeBlock");
      expect(await html(page)).toBe("<pre><code>one\ntwo</code></pre>");
    });

    test("keeps line breaks as lines of the code block", async ({ page }) => {
      await setContentAndSelect(page, "<p>one<br>two</p><p>three</p>", "all");
      await turnInto(page, "codeBlock");
      expect(await html(page)).toBe("<pre><code>one\ntwo\nthree</code></pre>");
    });

    test("turns a code block back into text", async ({ page }) => {
      await setContentAndSelect(page, "<pre><code>one</code></pre>", [1, 4]);
      await turnInto(page, "paragraph");
      expect(await html(page)).toBe("<p>one</p>");
    });

    test("is undone in one step", async ({ page }) => {
      await setContentAndSelect(page, "<p>one</p><p>two</p>", "all");
      await turnInto(page, "orderedList");
      await editorCall(page, "editor => editor.commands.undo()");
      expect(await html(page)).toBe("<p>one</p><p>two</p>");
    });

    test("is saved as markdown", async ({ page }) => {
      await setContentAndSelect(page, "<p>Hello world</p>", [1, 6]);
      await turnInto(page, "heading2");
      const markdown = await page.evaluate(() => {
        const host = document.querySelector("angular-tiptap-editor")!;
        const component = (window as DebugWindow).ng!.getComponent(host) as unknown as {
          registeredId: () => string | null;
          editorRegistry: { get: (id?: string) => { getContent: (format: "markdown") => string } };
        };
        return component.editorRegistry
          .get(component.registeredId() ?? undefined)
          .getContent("markdown");
      });
      expect(markdown.trim()).toBe("## Hello world");
    });

    test("closes with Escape and moves with the arrow keys", async ({ page }) => {
      await setContentAndSelect(page, "<p>Hello world</p>", [1, 6]);
      await page.locator(TRIGGER).click();
      await expect(page.locator(MENU)).toBeVisible();
      await page.keyboard.press("ArrowDown");
      await expect(item(page, "paragraph")).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(item(page, "heading1")).toBeFocused();
      await page.keyboard.press("Escape");
      await expectMenuClosed(page.locator(MENU));
      expect(await html(page)).toBe("<p>Hello world</p>");
    });

    test("ArrowUp starts from the last type when none is current", async ({ page }) => {
      await setContentAndSelect(page, "<h4>Hello world</h4>", [1, 6]);
      await expect(page.locator(`${TRIGGER} ate-button`)).toHaveAttribute("data-block-type", "other");
      await expect(page.locator(`${TRIGGER} button`)).toHaveAttribute("aria-label", "Turn into");
      await page.locator(TRIGGER).click();
      await expect(page.locator(MENU)).toBeVisible();
      await page.keyboard.press("ArrowUp");
      await expect(item(page, "codeBlock")).toBeFocused();
    });

    test("is not offered inside a table", async ({ page }) => {
      await setContentAndSelect(
        page,
        "<table><tbody><tr><td><p>cell text</p></td></tr></tbody></table>",
        [4, 8]
      );
      await expect(BOLD(page)).toBeVisible();
      await expect(page.locator(TRIGGER)).toHaveCount(0);
    });
  });

  test.describe("from the drag handle", () => {
    test.beforeEach(async ({ page }) => {
      await configure(page, { blockType: true, blockControls: "inside" });
    });

    test("a click on the handle opens the menu of the block", async ({ page }) => {
      await setContentAndSelect(page, "<p>one</p><h1>two</h1>", [1, 1]);
      await page.locator(".ProseMirror h1").hover();
      const handle = page.locator(".ate-block-drag");
      await expect(handle).toBeVisible();
      await handle.click();
      await expect(page.locator(MENU)).toBeVisible();
      await expect(item(page, "heading1")).toHaveAttribute("aria-checked", "true");
      await item(page, "blockquote").click();
      expect(await html(page)).toBe("<p>one</p><blockquote><p>two</p></blockquote>");
    });

    test("a second click on the handle closes the menu", async ({ page }) => {
      await setContentAndSelect(page, "<p>one</p><h1>two</h1>", [1, 1]);
      await page.locator(".ProseMirror h1").hover();
      const handle = page.locator(".ate-block-drag");
      await handle.click();
      await expect(page.locator(MENU)).toBeVisible();
      await handle.click();
      await expectMenuClosed(page.locator(MENU));
    });

    test("a right click on the handle does not open the menu", async ({ page }) => {
      await setContentAndSelect(page, "<p>one</p><h1>two</h1>", [1, 1]);
      await page.locator(".ProseMirror h1").hover();
      await page.locator(".ate-block-drag").click({ button: "right" });
      await expectMenuClosed(page.locator(MENU));
    });

    test("the handle does not open the menu when the option is off", async ({ page }) => {
      await configure(page, { blockType: false, blockControls: "inside" });
      await setContentAndSelect(page, "<p>one</p><h1>two</h1>", [1, 1]);
      await page.locator(".ProseMirror h1").hover();
      await page.locator(".ate-block-drag").click();
      await expectMenuClosed(page.locator(MENU));
    });
  });
});
