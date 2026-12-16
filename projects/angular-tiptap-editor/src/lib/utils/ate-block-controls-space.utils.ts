/** Minimum left clearance (px) required to render block controls outside the editor without clipping. */
export const ATE_BLOCK_CONTROLS_REQUIRED_LEFT_SPACE_PX = 70;

/** Minimum left clearance (px) needed to render block controls beside a block without overlapping text or clipping. */
export const ATE_BLOCK_CONTROLS_MIN_VISIBLE_LEFT_SPACE_PX = 62;

/** Extra clearance (px) required before leaving fallback mode, preventing oscillation on subpixel/scrollbar shifts. */
export const ATE_BLOCK_CONTROLS_HYSTERESIS_PX = 4;

function resolveCssLengthPx(container: HTMLElement, cssExpr: string): number {
  const trimmed = cssExpr.trim();
  if (!trimmed || trimmed === "0" || trimmed === "0px") {
    return 0;
  }
  if (/^-?\d+(\.\d+)?px$/i.test(trimmed)) {
    return parseFloat(trimmed);
  }

  const probe = document.createElement("div");
  probe.style.cssText =
    "position:absolute;visibility:hidden;pointer-events:none;height:0;overflow:hidden;border:0;padding:0;margin:0;";
  probe.style.width = trimmed;
  container.appendChild(probe);
  try {
    return parseFloat(getComputedStyle(probe).width) || 0;
  } finally {
    probe.remove();
  }
}

function isHorizontalClipper(cs: CSSStyleDeclaration): boolean {
  if (cs.overflowX !== "visible") {
    return true;
  }
  return cs.contain.includes("paint") || cs.contain.includes("strict") || cs.contain.includes("content");
}

export function findLeftClipBoundary(contentEl: HTMLElement): number {
  let clipLeft = 0;
  let el: HTMLElement | null = contentEl;
  while (el && el !== document.documentElement) {
    const cs = getComputedStyle(el);
    if (isHorizontalClipper(cs)) {
      const boundary = el.getBoundingClientRect().left + (parseFloat(cs.borderLeftWidth) || 0);
      clipLeft = Math.max(clipLeft, boundary);
    }
    el = el.parentElement;
  }
  return clipLeft;
}

function computeBaseBlockLeft(contentEl: HTMLElement, isFallbackActive: boolean): number | null {
  const contentRect = contentEl.getBoundingClientRect();
  if (contentRect.width === 0 && contentRect.height === 0) {
    return null;
  }

  const contentCs = getComputedStyle(contentEl);
  const contentBorderLeft = parseFloat(contentCs.borderLeftWidth) || 0;
  const contentPadLeft = parseFloat(contentCs.paddingLeft) || 0;
  const contentPadRight = parseFloat(contentCs.paddingRight) || 0;
  const contentInnerLeft = contentRect.left + contentBorderLeft + contentPadLeft;

  const pmEl = contentEl.querySelector<HTMLElement>(".ProseMirror");
  if (!pmEl) {
    const padInline = contentCs.getPropertyValue("--ate-content-padding-inline") || "16px";
    return contentInnerLeft + resolveCssLengthPx(contentEl, padInline);
  }

  const pmCs = getComputedStyle(pmEl);
  if (!isFallbackActive) {
    return (
      pmEl.getBoundingClientRect().left +
      (parseFloat(pmCs.borderLeftWidth) || 0) +
      (parseFloat(pmCs.paddingLeft) || 0)
    );
  }

  // Recompute block left without the active gutter so switching to "inside" does not feed back into itself
  const rawGutter = pmCs.getPropertyValue("--ate-content-gutter").trim();
  const appliedGutter = rawGutter ? resolveCssLengthPx(contentEl, rawGutter) : 0;
  const basePaddingLeft = Math.max(0, (parseFloat(pmCs.paddingLeft) || 0) - appliedGutter);
  const basePaddingRight = parseFloat(pmCs.paddingRight) || 0;
  const contentInnerWidth = Math.max(0, contentEl.clientWidth - contentPadLeft - contentPadRight);

  const maxWidthStr = pmCs.maxWidth;
  if (!maxWidthStr || maxWidthStr === "none") {
    return contentInnerLeft + basePaddingLeft;
  }

  const maxWidthPx = maxWidthStr.endsWith("%")
    ? (parseFloat(maxWidthStr) / 100) * contentInnerWidth
    : parseFloat(maxWidthStr);
  if (!Number.isFinite(maxWidthPx)) {
    return contentInnerLeft + basePaddingLeft;
  }

  const baseBoxWidth =
    pmCs.boxSizing === "border-box"
      ? Math.min(contentInnerWidth, maxWidthPx)
      : Math.min(contentInnerWidth, maxWidthPx + basePaddingLeft + basePaddingRight);
  const baseMarginLeft = Math.max(0, (contentInnerWidth - baseBoxWidth) / 2);
  return contentInnerLeft + baseMarginLeft + basePaddingLeft;
}

/**
 * Determines whether "outside" block controls lack left clearance and should fall back to "inside".
 */
export function shouldFallbackBlockControlsInside(
  contentEl: HTMLElement,
  currentlyFallback: boolean
): boolean {
  const baseBlockLeft = computeBaseBlockLeft(contentEl, currentlyFallback);
  if (baseBlockLeft === null) {
    return currentlyFallback;
  }
  const availableLeft = baseBlockLeft - findLeftClipBoundary(contentEl);
  const threshold = currentlyFallback
    ? ATE_BLOCK_CONTROLS_REQUIRED_LEFT_SPACE_PX + ATE_BLOCK_CONTROLS_HYSTERESIS_PX
    : ATE_BLOCK_CONTROLS_REQUIRED_LEFT_SPACE_PX;
  return availableLeft < threshold;
}
