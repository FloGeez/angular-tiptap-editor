import { test, expect, type Page } from "@playwright/test";
import { deflateSync } from "node:zlib";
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

// A PNG, not an SVG: in WebKit, an SVG inside the editor reports its shown width as naturalWidth
const WIDE_IMAGE = solidPng(2000, 1000);

/** Data URL of a gray PNG of the given size */
function solidPng(width: number, height: number): string {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    return c >>> 0;
  });
  const crc32 = (data: Buffer) => {
    let c = 0xffffffff;
    for (const byte of data) {
      c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, crc]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bit depth
  header[9] = 0; // grayscale
  const row = Buffer.alloc(width + 1, 0x80);
  row[0] = 0; // no filter
  const pixels = deflateSync(Buffer.concat(Array.from({ length: height }, () => row)));
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", pixels),
    chunk("IEND", Buffer.alloc(0)),
  ]);
  return `data:image/png;base64,${png.toString("base64")}`;
}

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
      // The selected image animates its size (transition), so wait for the shown width to follow
      await expect
        .poll(() => image(page).evaluate(img => img.getBoundingClientRect().width))
        .toBeLessThan(shown);
      const after = await image(page).evaluate(img => ({
        width: Number(img.getAttribute("width")),
        height: Number(img.getAttribute("height")),
      }));
      expect(Math.abs(after.width - (shown - 100))).toBeLessThanOrEqual(2);
      expect(Math.abs(after.height - after.width / 2)).toBeLessThanOrEqual(2);
    });
  }
});
