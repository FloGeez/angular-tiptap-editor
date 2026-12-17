import { test, expect, type Page } from "@playwright/test";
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
});

type DebugEditor = {
  state: { plugins: { key: string }[] };
  commands: { setContent: (content: string) => boolean };
};

type DebugWindow = Window & {
  ng?: {
    getComponent: (element: Element) => { getEditor: () => DebugEditor | null };
    getOwningComponent: (element: Element) => { editorConfig: () => Record<string, unknown> };
    applyChanges: (component: unknown) => void;
  };
};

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

async function setContent(page: Page, html: string) {
  await page.evaluate(content => {
    const host = document.querySelector("angular-tiptap-editor")!;
    (window as DebugWindow).ng!.getComponent(host).getEditor()!.commands.setContent(content);
  }, html);
}

/** How many copies of the slash commands keyboard plugin the editor state holds */
function slashPlugins(page: Page) {
  return page.evaluate(() => {
    const host = document.querySelector("angular-tiptap-editor")!;
    const editor = (window as DebugWindow).ng!.getComponent(host).getEditor()!;
    return editor.state.plugins.filter(plugin => plugin.key.startsWith("slash-commands-keyboard"))
      .length;
  });
}

test.describe("Slash commands keyboard plugin", () => {
  test.use({ locale: "en-US" });

  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".ate-editor")).toBeVisible();
    await clearEditor(page);
  });

  // Each registration reconfigures the state: a collaboration binding then re-renders the document and drops a node selection
  test("is registered once, however the pointer moves over a table with handles", async ({
    page,
  }) => {
    await setConfig(page, { enableTableHandles: true });
    await setContent(
      page,
      "<table><tbody><tr><th><p>A</p></th><th><p>B</p></th></tr>" +
        "<tr><td><p>1</p></td><td><p>2</p></td></tr><tr><td><p>3</p></td><td><p>4</p></td></tr></tbody></table>"
    );
    // Like y-prosemirror's sync plugin, a plugin view that dispatches when it is created
    await page.evaluate(() => {
      type PluginClass = new (spec: unknown) => unknown;
      type ViewLike = { state: { tr: { setMeta: (key: string, value: boolean) => unknown } } };
      const host = document.querySelector("angular-tiptap-editor")!;
      const editor = (window as DebugWindow).ng!.getComponent(host).getEditor()! as DebugEditor & {
        registerPlugin: (plugin: unknown) => void;
      };
      const Plugin = editor.state.plugins.find(plugin =>
        plugin.key.startsWith("slash-commands-keyboard")
      )!.constructor as PluginClass;
      editor.registerPlugin(
        new Plugin({
          view: (view: ViewLike & { dispatch: (tr: unknown) => void }) => {
            view.dispatch(view.state.tr.setMeta("dispatchOnInit", true));
            return {};
          },
        })
      );
    });
    await setConfig(page, { enableSlashCommands: false });
    await setConfig(page, { enableSlashCommands: true });
    await expect.poll(() => slashPlugins(page)).toBeGreaterThan(0);
    const registered = await slashPlugins(page);

    const cells = page.locator(".ProseMirror td, .ProseMirror th");
    for (let index = 0; index < 6; index++) {
      await cells.nth(index).hover();
      await expect(page.locator('[data-ate-table-handle="row"]')).toBeVisible();
    }
    await page.locator(".ate-editor").hover({ position: { x: 5, y: 5 } });

    await page.waitForTimeout(300);
    await expect.poll(() => slashPlugins(page)).toBe(registered);
    expect(registered).toBe(1);
  });

  test("is removed with the slash commands and registered once when they come back", async ({
    page,
  }) => {
    expect(await slashPlugins(page)).toBe(1);

    await setConfig(page, { enableSlashCommands: false });
    await expect.poll(() => slashPlugins(page)).toBe(0);

    await setConfig(page, { enableSlashCommands: true });
    await expect.poll(() => slashPlugins(page)).toBe(1);

    const editor = page.locator(".ProseMirror");
    await editor.focus();
    await page.keyboard.type("/h3", { delay: 50 });
    await expect(page.locator(".slash-command-item").filter({ hasText: /Heading 3/i })).toHaveClass(
      /selected/
    );
    await page.keyboard.press("Enter");
    await page.keyboard.type("Back");
    await expect(editor.locator("h3")).toHaveText("Back");
  });
});
