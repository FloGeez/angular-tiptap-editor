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
  isActive: (name: string) => boolean;
  setEditable: (editable: boolean) => void;
};

type DebugWindow = Window & {
  ng?: {
    getComponent: (element: Element) => unknown;
    getOwningComponent: (element: Element) => { editorConfig: () => Record<string, unknown> };
    applyChanges: (component: unknown) => void;
  };
  __customCalls?: { imageSelected: boolean }[];
};

const IMAGE =
  "data:image/svg+xml;base64," +
  Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect width="400" height="200" fill="#3b82f6"/></svg>'
  ).toString("base64");

// Sets imageBubbleMenu.custom through the demo's [config], like an app would
async function addCustomImageButton(page: Page) {
  await page.evaluate(() => {
    const win = window as DebugWindow;
    win.__customCalls = [];
    const host = document.querySelector("angular-tiptap-editor") as Element;
    const app = win.ng!.getOwningComponent(host);
    const nextConfig = {
      ...app.editorConfig(),
      imageBubbleMenu: {
        custom: [
          {
            key: "caption",
            label: "Add caption",
            icon: "link",
            command: (editor: DebugEditor) =>
              win.__customCalls!.push({ imageSelected: editor.isActive("resizableImage") }),
          },
        ],
      },
    };
    app.editorConfig = () => nextConfig;
    win.ng!.applyChanges(app);
  });
}

async function selectImage(page: Page) {
  await page.evaluate(src => {
    const win = window as DebugWindow;
    const host = document.querySelector("angular-tiptap-editor") as Element;
    const editor = (win.ng!.getComponent(host) as { getEditor: () => DebugEditor }).getEditor();
    editor.commands.setContent(`<p>before</p><img src="${src}"><p>after</p>`);
    let position = -1;
    editor.state.doc.descendants((node, pos) => {
      if (position < 0 && node.type.name === "resizableImage") {
        position = pos;
      }
    });
    editor.commands.setNodeSelection(position);
    editor.view.focus();
  }, IMAGE);
  await expect(page.getByRole("button", { name: "Download Image" })).toBeVisible();
}

test.describe("Custom buttons in the image bubble menu", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".ate-editor")).toBeVisible();
    await clearEditor(page);
  });

  test("shows a custom button and runs its command on the selected image", async ({ page }) => {
    await addCustomImageButton(page);
    await selectImage(page);

    const button = page.getByRole("button", { name: "Add caption" });
    await expect(button).toBeVisible();
    await button.click();

    await expect
      .poll(() => page.evaluate(() => (window as DebugWindow).__customCalls))
      .toEqual([{ imageSelected: true }]);
  });

  test("keeps the built-in buttons next to the custom one", async ({ page }) => {
    await addCustomImageButton(page);
    await selectImage(page);

    await expect(page.getByRole("button", { name: "Add caption" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Small", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Delete Image" })).toBeVisible();
  });

  test("hides custom buttons when the editor is read-only", async ({ page }) => {
    await addCustomImageButton(page);
    await selectImage(page);
    await page.evaluate(() => {
      const win = window as DebugWindow;
      const host = document.querySelector("angular-tiptap-editor") as Element;
      (win.ng!.getComponent(host) as { getEditor: () => DebugEditor })
        .getEditor()
        .setEditable(false);
    });

    await expect(page.getByRole("button", { name: "Download Image" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add caption" })).toHaveCount(0);
  });
});
