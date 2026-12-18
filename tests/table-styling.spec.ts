import { test, expect, type Locator, type Page } from "@playwright/test";
import { clearEditor } from "./helpers";

interface SetContentOptions {
  emitUpdate?: boolean;
  contentType?: "html" | "markdown" | "json";
}

interface DebugEditor {
  getHTML: () => string;
  commands: {
    setContent: (content: string) => boolean;
    setTableBorderStyle: (style: string | null) => boolean;
    setTableBorderColor: (color: string | null) => boolean;
    setCellBackgroundColor: (color: string | null) => boolean;
  };
}

interface EditorComponent {
  setContent: (content: string | SetContentOptions, options?: boolean | SetContentOptions) => void;
  getHTML: () => string;
  registeredId: () => string | null;
  editorRegistry: { get: (id?: string) => { getContent: (format: "markdown") => string } };
  getEditor: () => DebugEditor | null;
}

type DebugWindow = Window & {
  ng?: {
    getComponent: (element: Element) => EditorComponent;
    getOwningComponent: (element: Element) => { editorConfig: () => Record<string, unknown> };
    applyChanges: (component: unknown) => void;
  };
};

const TABLE_HTML = [
  "<table><tbody>",
  "<tr><th><p>Feature</p></th><th><p>ATE</p></th><th><p>Other</p></th></tr>",
  "<tr><td><p>Tables</p></td><td><p>Built-in</p></td><td><p>Paid</p></td></tr>",
  "<tr><td><p>Paste</p></td><td><p>Clean</p></td><td><p>Raw</p></td></tr>",
  "</tbody></table>",
].join("");

async function setConfig(page: Page, overrides: Record<string, unknown>) {
  await page.evaluate(extra => {
    const win = window as DebugWindow;
    const host = document.querySelector("angular-tiptap-editor")!;
    const app = win.ng!.getOwningComponent(host);
    const nextConfig = { ...app.editorConfig(), ...extra };
    app.editorConfig = () => nextConfig;
    win.ng!.applyChanges(app);
  }, overrides);
}

async function setContent(page: Page, content: string, options?: SetContentOptions) {
  await page.evaluate(
    ({ value, opts }) => {
      const host = document.querySelector("angular-tiptap-editor")!;
      (window as DebugWindow).ng!.getComponent(host).setContent(value, opts);
    },
    { value: content, opts: options }
  );
}

const editorHtml = (page: Page) =>
  page.evaluate(() => {
    const host = document.querySelector("angular-tiptap-editor")!;
    return (window as DebugWindow).ng!.getComponent(host).getHTML();
  });

const exportedMarkdown = (page: Page) =>
  page.evaluate(() => {
    const host = document.querySelector("angular-tiptap-editor")!;
    const component = (window as DebugWindow).ng!.getComponent(host);
    return component.editorRegistry
      .get(component.registeredId() ?? undefined)
      .getContent("markdown");
  });

function cell(page: Page, row: number, col: number) {
  return page.locator(`.ProseMirror table tr:nth-child(${row + 1}) > :nth-child(${col + 1})`);
}

async function openHandleMenu(page: Page, targetCell: Locator, handleKind: "row" | "column" | "table") {
  await targetCell.hover();
  const handle = page.locator(`[data-ate-table-handle="${handleKind}"]`);
  await expect(handle).toBeVisible();
  await handle.click();
  const menu = page.locator(".ate-table-handle-menu");
  await expect(menu).toBeVisible();
  return menu;
}

test.describe("Table styling (cell backgrounds and table borders)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".ate-editor")).toBeVisible();
    await clearEditor(page);
    await setConfig(page, { enableTableHandles: true });
    await setContent(page, TABLE_HTML);
    await expect(page.locator(".ProseMirror table")).toBeVisible();
  });

  test("colors an entire column via the column handle menu and supports undo", async ({ page }) => {
    const menu = await openHandleMenu(page, cell(page, 0, 1), "column");
    await menu.locator('[data-ate-cell-bg="accent"]').click();

    for (let r = 0; r < 3; r++) {
      await expect(cell(page, r, 1)).toHaveAttribute("data-bg-color", "accent");
    }
    await expect(cell(page, 0, 0)).not.toHaveAttribute("data-bg-color", "accent");
    await expect(cell(page, 1, 2)).not.toHaveAttribute("data-bg-color", "accent");

    const bg = await cell(page, 1, 1).evaluate(el => getComputedStyle(el).backgroundColor);
    expect(bg).not.toBe("rgba(0, 0, 0, 0)");

    const html = await editorHtml(page);
    expect(html).toContain('data-bg-color="accent"');

    // Close handle menu cleanly before returning focus and undoing
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await expect(page.locator(".ProseMirror")).toBeFocused();
    await page.keyboard.press("ControlOrMeta+z");
    await expect(cell(page, 1, 1)).not.toHaveAttribute("data-bg-color", "accent");
  });

  test("colors a row via the row handle menu and clears back to default", async ({ page }) => {
    const menu = await openHandleMenu(page, cell(page, 1, 0), "row");
    await menu.locator('[data-ate-cell-bg="blue"]').click();

    for (let c = 0; c < 3; c++) {
      await expect(cell(page, 1, c)).toHaveAttribute("data-bg-color", "blue");
    }
    await expect(cell(page, 2, 0)).not.toHaveAttribute("data-bg-color", "blue");

    await menu.locator('[data-ate-cell-bg="default"]').click();
    for (let c = 0; c < 3; c++) {
      await expect(cell(page, 1, c)).not.toHaveAttribute("data-bg-color");
    }
  });

  test("colors a multi-cell range selection from the range bar", async ({ page }) => {
    await cell(page, 1, 0).click();
    await cell(page, 2, 1).click({ modifiers: ["Shift"] });

    const rangeBar = page.locator(".ate-table-range-bar");
    await expect(rangeBar).toBeVisible();
    await rangeBar.locator("[data-ate-cell-bg-trigger]").click();
    await rangeBar.locator('[data-ate-cell-bg="green"]').click();

    await expect(cell(page, 1, 0)).toHaveAttribute("data-bg-color", "green");
    await expect(cell(page, 1, 1)).toHaveAttribute("data-bg-color", "green");
    await expect(cell(page, 2, 0)).toHaveAttribute("data-bg-color", "green");
    await expect(cell(page, 2, 1)).toHaveAttribute("data-bg-color", "green");
    await expect(cell(page, 1, 2)).not.toHaveAttribute("data-bg-color");
  });

  test("switches table border styles and border color live via table handle and commands", async ({
    page,
  }) => {
    const table = page.locator(".ProseMirror table");
    const menu = await openHandleMenu(page, cell(page, 0, 0), "table");

    await menu.locator('[data-ate-border-style="horizontal"]').click();
    await expect(table).toHaveAttribute("data-border-style", "horizontal");
    expect(await cell(page, 1, 0).evaluate(el => getComputedStyle(el).borderLeftColor)).toBe(
      "rgba(0, 0, 0, 0)"
    );
    expect(await cell(page, 1, 0).evaluate(el => getComputedStyle(el).borderBottomColor)).not.toBe(
      "rgba(0, 0, 0, 0)"
    );

    await menu.locator('[data-ate-border-style="outer"]').click();
    await expect(table).toHaveAttribute("data-border-style", "outer");
    expect(await cell(page, 1, 1).evaluate(el => getComputedStyle(el).borderBottomColor)).toBe(
      "rgba(0, 0, 0, 0)"
    );
    expect(await cell(page, 0, 0).evaluate(el => getComputedStyle(el).borderTopColor)).not.toBe(
      "rgba(0, 0, 0, 0)"
    );

    await menu.locator('[data-ate-border-style="none"]').click();
    await expect(table).toHaveAttribute("data-border-style", "none");
    expect(await cell(page, 0, 0).evaluate(el => getComputedStyle(el).borderTopColor)).toBe(
      "rgba(0, 0, 0, 0)"
    );

    await menu.locator('[data-ate-border-color="primary"]').click();
    await expect(table).toHaveAttribute("data-border-color", "primary");

    await menu.locator('[data-ate-border-style="all"]').click();
    await expect(table).not.toHaveAttribute("data-border-style");

    // Close table handle menu before clicking cell and running custom CSS border color command
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await cell(page, 0, 0).click();
    await page.evaluate(() => {
      const host = document.querySelector("angular-tiptap-editor")!;
      (window as DebugWindow).ng!.getComponent(host).getEditor()!.commands.setTableBorderColor("#2563eb");
    });
    await expect(table).toHaveAttribute("data-border-color", "#2563eb");
    expect(await cell(page, 0, 0).evaluate(el => getComputedStyle(el).borderTopColor)).toBe(
      "rgb(37, 99, 235)"
    );
    expect(await editorHtml(page)).toContain('data-border-color="#2563eb"');
  });

  test("preserves unstyled tables as GFM markdown and round-trips styled tables as HTML", async ({
    page,
  }) => {
    const plainMd = await exportedMarkdown(page);
    expect(plainMd).toMatch(/\|\s*Feature\s*\|\s*ATE\s*\|\s*Other\s*\|/);
    expect(plainMd).not.toContain("<table");

    // Apply styling to the table and first header cell
    await cell(page, 0, 0).click();
    await page.evaluate(() => {
      const host = document.querySelector("angular-tiptap-editor")!;
      const ed = (window as DebugWindow).ng!.getComponent(host).getEditor()!;
      ed.commands.setTableBorderStyle("horizontal");
      ed.commands.setTableBorderColor("primary");
      ed.commands.setCellBackgroundColor("accent");
    });

    const styledMd = await exportedMarkdown(page);
    expect(styledMd).toContain("<table");
    expect(styledMd).toContain('data-border-style="horizontal"');
    expect(styledMd).toContain('data-border-color="primary"');
    expect(styledMd).toContain('data-bg-color="accent"');

    // Re-load exported markdown and verify table styling round-trips
    await clearEditor(page);
    await setContent(page, styledMd, { contentType: "markdown" });

    const table = page.locator(".ProseMirror table");
    await expect(table).toHaveAttribute("data-border-style", "horizontal");
    await expect(table).toHaveAttribute("data-border-color", "primary");
    await expect(cell(page, 0, 0)).toHaveAttribute("data-bg-color", "accent");
  });
});
