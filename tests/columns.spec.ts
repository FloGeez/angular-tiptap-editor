import { test, expect, type Locator, type Page } from "@playwright/test";
import { clearEditor } from "./helpers";

type DebugWindow = Window & {
  ng?: {
    getComponent: (element: Element) => {
      getEditor: () => {
        state: { doc: { textContent: string } };
        commands: {
          setContent: (content: string, options?: { contentType?: string }) => boolean;
          insertColumns: (count?: number) => boolean;
        };
      } | null;
      registeredId: () => string | null;
      editorRegistry: { get: (id?: string) => { getContent: (format: "markdown") => string } };
      editorFullyInitialized: () => boolean;
    };
    getOwningComponent: (element: Element) => {
      editorConfig: () => Record<string, unknown>;
    };
    applyChanges: (component: unknown) => void;
  };
};

async function waitForEditorReady(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const win = window as DebugWindow;
        const host = document.querySelector("angular-tiptap-editor");
        return !!host && !!win.ng?.getComponent(host)?.editorFullyInitialized();
      })
    )
    .toBe(true);
}

/** The handle box once the controls have glided onto `block` and stopped moving */
async function settledHandleBox(page: Page, block: Locator) {
  const handle = page.locator(".ate-block-drag");
  let previous = "";
  await expect
    .poll(async () => {
      const [handleBox, blockBox] = await Promise.all([handle.boundingBox(), block.boundingBox()]);
      const center = handleBox ? handleBox.y + handleBox.height / 2 : -1;
      const aligned = !!blockBox && center >= blockBox.y && center <= blockBox.y + blockBox.height;
      const current = JSON.stringify(handleBox);
      const settled = aligned && current === previous;
      previous = current;
      return settled;
    })
    .toBe(true);
  return (await handle.boundingBox())!;
}

async function enableColumnsMode(page: Page, options?: { withBlockControls?: boolean }) {
  await waitForEditorReady(page);
  await page.evaluate(withHandles => {
    const win = window as DebugWindow;
    const host = document.querySelector("angular-tiptap-editor");
    if (!win.ng || !host) {
      throw new Error("Angular debug API not available");
    }
    const app = win.ng.getOwningComponent(host);
    const next = {
      ...app.editorConfig(),
      enableColumns: true,
      ...(withHandles ? { blockControls: "inside" } : {}),
    };
    app.editorConfig = () => next;
    win.ng.applyChanges(app);
  }, !!options?.withBlockControls);

  await expect
    .poll(() =>
      page.evaluate(() => {
        const win = window as DebugWindow;
        const host = document.querySelector("angular-tiptap-editor");
        const editor = win.ng?.getComponent(host!)?.getEditor() as
          | { schema: { nodes: Record<string, unknown> } }
          | null
          | undefined;
        return !!editor?.schema?.nodes["ateColumns"];
      })
    )
    .toBe(true);
}

test.describe("Multi-Column Layout", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".ate-editor")).toBeVisible();

    const editorBtn = page.getByTestId("mode-editor");
    const text = await editorBtn.innerText();
    if (text.toLowerCase().includes("éditeur")) {
      await page.getByTestId("lang-switch").click();
      await expect(editorBtn).toHaveText(/editor/i);
    }

    await clearEditor(page);
  });

  test("is strictly opt-in and disabled by default", async ({ page }) => {
    const editor = page.locator(".ProseMirror");
    await editor.focus();
    await page.keyboard.type("/2col", { delay: 40 });

    await expect(page.locator(".tippy-box")).toBeVisible();
    await expect(page.locator(".slash-command-item")).toHaveCount(0);

    const hasSchema = await page.evaluate(() => {
      const win = window as DebugWindow;
      const host = document.querySelector("angular-tiptap-editor");
      const ed = win.ng?.getComponent(host!)?.getEditor() as
        | { schema: { nodes: Record<string, unknown> } }
        | null;
      return !!ed?.schema?.nodes["ateColumns"];
    });
    expect(hasSchema).toBe(false);
  });

  test("inserts 2 and 3 columns via slash commands and forbids nested columns", async ({ page }) => {
    await enableColumnsMode(page);

    const editor = page.locator(".ProseMirror");
    await editor.focus();
    await page.keyboard.type("/2col", { delay: 40 });

    const twoColItem = page.locator(".slash-command-item").filter({ hasText: /2 Columns/i });
    await expect(twoColItem).toBeVisible();
    await page.keyboard.press("Enter");

    await expect(editor.locator("[data-ate-columns]")).toHaveCount(1);
    await expect(editor.locator("[data-ate-column]")).toHaveCount(2);

    // Type inside the first column
    await page.keyboard.type("First column");
    await expect(editor.locator("[data-ate-column]").nth(0)).toHaveText("First column");

    // Slash menu inside an ateColumn must NOT offer column commands (no nested columns)
    await page.keyboard.press("Enter");
    await page.keyboard.type("/3col", { delay: 40 });
    await expect(page.locator(".tippy-box")).toBeVisible();
    await expect(page.locator(".slash-command-item").filter({ hasText: /Columns/i })).toHaveCount(0);

    // Clean out and insert 3 columns at top level
    await clearEditor(page);
    await editor.focus();
    await page.keyboard.type("/3col", { delay: 40 });
    const threeColItem = page.locator(".slash-command-item").filter({ hasText: /3 Columns/i });
    await expect(threeColItem).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(editor.locator("[data-ate-column]")).toHaveCount(3);
  });

  test("resizes columns with the vertical handle and resets evenly on double click", async ({ page }) => {
    await enableColumnsMode(page);
    await page.evaluate(() => {
      const win = window as DebugWindow;
      const host = document.querySelector("angular-tiptap-editor");
      win.ng!
        .getComponent(host!)
        .getEditor()!
        .commands.setContent(
          "<div data-ate-columns><div data-ate-column><p>Alpha</p></div><div data-ate-column><p>Beta</p></div></div>"
        );
    });

    const row = page.locator(".ProseMirror [data-ate-columns]");
    await expect(row).toBeVisible();
    const rowBox = (await row.boundingBox())!;
    await page.mouse.move(rowBox.x + rowBox.width / 2, rowBox.y + rowBox.height / 2);

    const handle = page.locator(".ate-column-resize-handle").first();
    await expect(handle).toBeVisible();
    const hBox = (await handle.boundingBox())!;

    await page.mouse.move(hBox.x + hBox.width / 2, hBox.y + hBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(hBox.x + hBox.width / 2 + 90, hBox.y + hBox.height / 2, { steps: 6 });
    await page.mouse.up();

    const widthAttr = await page.locator("[data-ate-column]").first().getAttribute("data-col-width");
    expect(Number.parseFloat(widthAttr || "0")).toBeGreaterThan(55);

    // Double click handle resets to equal automatic widths
    await page.mouse.move(rowBox.x + rowBox.width / 2, rowBox.y + rowBox.height / 2);
    const handleAfter = page.locator(".ate-column-resize-handle").first();
    await expect(handleAfter).toBeVisible();
    await handleAfter.dblclick();

    await expect(page.locator("[data-ate-column]").first()).not.toHaveAttribute("data-col-width", /.+/);
  });

  test("unwraps back to normal blocks when Backspace deletes an empty second column", async ({ page }) => {
    await enableColumnsMode(page);
    await page.evaluate(() => {
      const win = window as DebugWindow;
      const host = document.querySelector("angular-tiptap-editor");
      win.ng!
        .getComponent(host!)
        .getEditor()!
        .commands.setContent(
          "<div data-ate-columns><div data-ate-column><p>Kept</p></div><div data-ate-column><p></p></div></div>"
        );
    });

    const emptyColP = page.locator(".ProseMirror [data-ate-column]").nth(1).locator("p");
    await emptyColP.click();
    await page.keyboard.press("Backspace");

    await expect(page.locator(".ProseMirror [data-ate-columns]")).toHaveCount(0);
    await expect(page.locator(".ProseMirror > p").first()).toHaveText("Kept");
  });

  test("creates a 2-column layout by laterally dragging a block to the right edge of another block", async ({
    page,
  }) => {
    await enableColumnsMode(page, { withBlockControls: true });
    await page.evaluate(() => {
      const win = window as DebugWindow;
      const host = document.querySelector("angular-tiptap-editor");
      win.ng!
        .getComponent(host!)
        .getEditor()!
        .commands.setContent("<p>Left side</p><p>Right side</p>");
    });

    const first = page.locator(".ProseMirror > p", { hasText: "Left side" });
    const second = page.locator(".ProseMirror > p", { hasText: "Right side" });
    await first.hover();
    const secondBox = (await second.boundingBox())!;
    await second.hover();
    await page.mouse.move(secondBox.x + 24, secondBox.y + 4, { steps: 3 });

    const handle = page.locator(".ate-block-drag");
    await expect(handle).toBeVisible();
    const hBox = (await handle.boundingBox())!;
    await page.mouse.move(hBox.x + hBox.width / 2, hBox.y + hBox.height / 2);
    await page.mouse.down();

    const firstBox = (await first.boundingBox())!;
    await page.mouse.move(firstBox.x + firstBox.width - 10, firstBox.y + firstBox.height / 2, {
      steps: 10,
    });
    await expect(page.locator(".ate-block-drop-right")).toHaveCount(1);
    await page.mouse.up();

    await expect(page.locator(".ProseMirror [data-ate-columns]")).toHaveCount(1);
    await expect(page.locator(".ProseMirror [data-ate-column]").nth(0)).toContainText("Left side");
    await expect(page.locator(".ProseMirror [data-ate-column]").nth(1)).toContainText("Right side");
  });

  test("stacks columns vertically on mobile viewports and round-trips losslessly through Markdown", async ({
    page,
  }) => {
    await enableColumnsMode(page);
    await page.evaluate(() => {
      const win = window as DebugWindow;
      const host = document.querySelector("angular-tiptap-editor");
      win.ng!
        .getComponent(host!)
        .getEditor()!
        .commands.setContent(
          "<div data-ate-columns><div data-ate-column><p>Col A</p></div><div data-ate-column><p>Col B</p></div></div>"
        );
    });

    const md = await page.evaluate(() => {
      const win = window as DebugWindow;
      const host = document.querySelector("angular-tiptap-editor");
      const cmp = win.ng!.getComponent(host!);
      return cmp.editorRegistry.get(cmp.registeredId()!).getContent("markdown");
    });
    expect(md).toContain("data-ate-columns");
    expect(md).toContain("Col A");
    expect(md).toContain("Col B");

    await page.evaluate(markdown => {
      const win = window as DebugWindow;
      const host = document.querySelector("angular-tiptap-editor");
      win.ng!.getComponent(host!).getEditor()!.commands.setContent(markdown, { contentType: "markdown" });
    }, md);

    await expect(page.locator(".ProseMirror [data-ate-columns]")).toHaveCount(1);
    await expect(page.locator(".ProseMirror [data-ate-column]")).toHaveCount(2);

    // Mobile stacking check
    await page.setViewportSize({ width: 375, height: 812 });
    const flexDir = await page
      .locator(".ProseMirror [data-ate-columns]")
      .evaluate(el => getComputedStyle(el).flexDirection);
    expect(flexDir).toBe("column");
  });

  test("keeps handle locked on Column 2 across the gap corridor and swaps columns cleanly", async ({
    page,
  }) => {
    await enableColumnsMode(page, { withBlockControls: true });
    await page.evaluate(() => {
      const win = window as DebugWindow;
      const host = document.querySelector("angular-tiptap-editor");
      win.ng!
        .getComponent(host!)
        .getEditor()!
        .commands.setContent(
          "<div data-ate-columns><div data-ate-column><p>Alpha</p></div><div data-ate-column><p>Beta</p></div></div>"
        );
    });

    const col0P = page.locator(".ProseMirror [data-ate-column]").nth(0).locator("p");
    const col1P = page.locator(".ProseMirror [data-ate-column]").nth(1).locator("p");
    const col0Box = (await col0P.boundingBox())!;
    const col1Box = (await col1P.boundingBox())!;

    await col1P.hover();
    const controls = page.locator(".ate-block-controls");
    const handle = page.locator(".ate-block-drag");
    await expect(handle).toBeVisible();
    await expect(controls).toHaveClass(/in-column/);

    // Move across the corridor from Column 2 left edge onto its drag handle (even near Col 1 edge)
    const hBox = (await handle.boundingBox())!;
    await page.mouse.move(hBox.x + hBox.width / 2, hBox.y + hBox.height / 2, { steps: 6 });

    // Corridor lock must keep the handle on Column 2 (right of Column 1 left edge)
    const hBoxLocked = (await handle.boundingBox())!;
    expect(hBoxLocked.x).toBeGreaterThan(col0Box.x + col0Box.width * 0.5);
    await expect(controls).toHaveClass(/in-column/);

    // Drag Column 2 onto the left edge of Column 1 -> swaps to [Beta, Alpha]
    await page.mouse.down();
    await page.mouse.move(col0Box.x + 8, col0Box.y + col0Box.height / 2, { steps: 10 });
    await expect(page.locator(".ate-block-drop-left")).toHaveCount(1);
    await page.mouse.up();

    await expect(page.locator(".ProseMirror [data-ate-column]").nth(0)).toContainText("Beta");
    await expect(page.locator(".ProseMirror [data-ate-column]").nth(1)).toContainText("Alpha");
    expect(col1Box.x).toBeGreaterThan(col0Box.x);
  });

  test("pulls a block out of columns onto the top escape strip and reorders 4-column rows", async ({
    page,
  }) => {
    await enableColumnsMode(page, { withBlockControls: true });
    await page.evaluate(() => {
      const win = window as DebugWindow;
      const host = document.querySelector("angular-tiptap-editor");
      win.ng!
        .getComponent(host!)
        .getEditor()!
        .commands.setContent(
          "<div data-ate-columns><div data-ate-column><p>Alpha</p></div><div data-ate-column><p>Beta</p></div></div>"
        );
    });

    const row = page.locator(".ProseMirror [data-ate-columns]");
    const col1P = page.locator(".ProseMirror [data-ate-column]").nth(1).locator("p");
    await col1P.hover();
    const handle = page.locator(".ate-block-drag");
    await expect(handle).toBeVisible();
    const hBox = await settledHandleBox(page, col1P);
    await page.mouse.move(hBox.x + hBox.width / 2, hBox.y + hBox.height / 2);
    await page.mouse.down();

    const rowBox = (await row.boundingBox())!;
    await page.mouse.move(rowBox.x + rowBox.width / 2, rowBox.y + 4, { steps: 10 });
    await expect(page.locator("[data-ate-columns].ate-block-drop-before")).toHaveCount(1);
    await page.mouse.up();

    await expect(page.locator(".ProseMirror [data-ate-columns]")).toHaveCount(0);
    await expect(page.locator(".ProseMirror > p").nth(0)).toHaveText("Beta");
    await expect(page.locator(".ProseMirror > p").nth(1)).toHaveText("Alpha");

    // Verify 4-column reorder: drag Col 4 before Col 1
    await page.evaluate(() => {
      const win = window as DebugWindow;
      const host = document.querySelector("angular-tiptap-editor");
      win.ng!
        .getComponent(host!)
        .getEditor()!
        .commands.setContent(
          "<div data-ate-columns><div data-ate-column><p>One</p></div><div data-ate-column><p>Two</p></div><div data-ate-column><p>Three</p></div><div data-ate-column><p>Four</p></div></div>"
        );
    });

    const fourP = page.locator(".ProseMirror [data-ate-column]").nth(3).locator("p");
    const oneCol = page.locator(".ProseMirror [data-ate-column]").nth(0);
    await fourP.hover();
    await expect(handle).toBeVisible();
    const hBox4 = await settledHandleBox(page, fourP);
    await page.mouse.move(hBox4.x + hBox4.width / 2, hBox4.y + hBox4.height / 2);
    await page.mouse.down();

    const oneBox = (await oneCol.boundingBox())!;
    await page.mouse.move(oneBox.x + 8, oneBox.y + oneBox.height / 2, { steps: 10 });
    await expect(page.locator(".ate-block-drop-left")).toHaveCount(1);
    await page.mouse.up();

    await expect(page.locator(".ProseMirror [data-ate-column]")).toHaveCount(4);
    await expect(page.locator(".ProseMirror [data-ate-column]").nth(0)).toContainText("Four");
    await expect(page.locator(".ProseMirror [data-ate-column]").nth(1)).toContainText("One");
  });

  test("drags an Angular NodeView cleanly into and inside columns", async ({ page }) => {
    // Enable Counter Angular Node via config panel + enable columns & block controls
    await page.getByTestId("open-config-button").click();
    const slashSection = page.locator('[data-testid="sidebar-config"] app-config-section', {
      hasText: /Slash Commands/i,
    });
    const dropdown = slashSection.locator(".dropdown-section");
    if (!(await dropdown.evaluate(el => el.classList.contains("open")))) {
      await dropdown.locator(".dropdown-trigger").click();
    }
    const counterLabel = slashSection.locator("label", { hasText: /Counter/i });
    await counterLabel.scrollIntoViewIfNeeded();
    await counterLabel.click();
    await page.getByTestId("sidebar-config").getByTestId("panel-close-button").click();
    await enableColumnsMode(page, { withBlockControls: true });

    await expect
      .poll(() =>
        page.evaluate(() => {
          const win = window as DebugWindow;
          const host = document.querySelector("angular-tiptap-editor");
          const editor = win.ng?.getComponent(host!)?.getEditor() as
            | { schema: { nodes: Record<string, unknown> } }
            | null
            | undefined;
          return !!editor?.schema?.nodes["counterNode"];
        })
      )
      .toBe(true);

    await page.evaluate(() => {
      const win = window as DebugWindow;
      const host = document.querySelector("angular-tiptap-editor");
      const editor = win.ng!.getComponent(host!).getEditor()! as {
        commands: { setContent: (doc: unknown) => boolean };
      };
      editor.commands.setContent({
        type: "doc",
        content: [
          { type: "counterNode", attrs: { count: 7 } },
          { type: "paragraph", content: [{ type: "text", text: "Target block" }] },
        ],
      });
    });

    const nodeEl = page.locator(".ProseMirror app-counter-node, .ProseMirror .counter-container").first();
    const targetP = page.locator(".ProseMirror > p", { hasText: "Target block" });
    await expect(nodeEl).toBeVisible();

    await nodeEl.hover();
    const handle = page.locator(".ate-block-drag");
    await expect(handle).toBeVisible();
    const nodeBox = (await nodeEl.boundingBox())!;
    await expect
      .poll(async () => {
        const box = await handle.boundingBox();
        return box ? Math.abs(box.y + box.height / 2 - (nodeBox.y + nodeBox.height / 2)) : 999;
      })
      .toBeLessThan(20);
    const hBox = (await handle.boundingBox())!;
    await page.mouse.move(hBox.x + hBox.width / 2, hBox.y + hBox.height / 2);
    await page.mouse.down();

    const tBox = (await targetP.boundingBox())!;
    await page.mouse.move(tBox.x + tBox.width - 10, tBox.y + tBox.height / 2, { steps: 10 });
    await expect(page.locator(".ate-block-drop-right")).toHaveCount(1);
    await page.mouse.up();

    await expect(page.locator(".ProseMirror [data-ate-columns]")).toHaveCount(1);
    await expect(page.locator(".ProseMirror [data-ate-column]").nth(0)).toContainText("Target block");
    await expect(
      page.locator(".ProseMirror [data-ate-column]").nth(1).locator("app-counter-node")
    ).toHaveCount(1);
  });
});
