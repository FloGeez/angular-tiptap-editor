import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";

const EDGE_SIZE = 48;
const MAX_STEP = 24;
const STALE_POINTER_MS = 1000;

function scrollContainerOf(view: EditorView): HTMLElement | null {
  const root = view.dom.ownerDocument.scrollingElement;
  for (let element = view.dom.parentElement; element; element = element.parentElement) {
    if (element === root || element === view.dom.ownerDocument.body) {
      return null;
    }
    const { overflowY } = getComputedStyle(element);
    if (/(auto|scroll|overlay)/.test(overflowY) && element.scrollHeight > element.clientHeight) {
      return element;
    }
  }
  return null;
}

function dragAutoScrollStep(pointerY: number, top: number, bottom: number): number {
  if (bottom <= top) {
    return 0;
  }
  const edge = Math.min(EDGE_SIZE, (bottom - top) / 4);
  if (pointerY < top + edge) {
    return -Math.ceil(MAX_STEP * Math.min(1, (top + edge - pointerY) / edge));
  }
  if (pointerY > bottom - edge) {
    return Math.ceil(MAX_STEP * Math.min(1, (pointerY - bottom + edge) / edge));
  }
  return 0;
}

export const AteDragAutoScroll = Extension.create({
  name: "ateDragAutoScroll",

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("ateDragAutoScroll"),
        view: view => {
          const doc = view.dom.ownerDocument;
          const win = doc.defaultView ?? window;
          let pointerY: number | null = null;
          let pointerAt = 0;
          let frame: number | null = null;

          const stop = () => {
            pointerY = null;
            if (frame !== null) {
              win.cancelAnimationFrame(frame);
              frame = null;
            }
          };

          const tick = () => {
            frame = null;
            const container = view.dragging ? scrollContainerOf(view) : null;
            if (pointerY === null || !container || Date.now() - pointerAt > STALE_POINTER_MS) {
              stop();
              return;
            }
            const rect = container.getBoundingClientRect();
            const step = dragAutoScrollStep(
              pointerY,
              Math.max(rect.top, 0),
              Math.min(rect.bottom, win.innerHeight)
            );
            if (step !== 0) {
              container.scrollTop += step;
            }
            frame = win.requestAnimationFrame(tick);
          };

          const onDragOver = (event: DragEvent) => {
            if (!view.dragging) {
              return;
            }
            pointerY = event.clientY;
            pointerAt = Date.now();
            if (frame === null) {
              frame = win.requestAnimationFrame(tick);
            }
          };

          win.addEventListener("dragover", onDragOver, true);
          win.addEventListener("drop", stop, true);
          win.addEventListener("dragend", stop, true);

          return {
            destroy: () => {
              stop();
              win.removeEventListener("dragover", onDragOver, true);
              win.removeEventListener("drop", stop, true);
              win.removeEventListener("dragend", stop, true);
            },
          };
        },
      }),
    ];
  },
});
