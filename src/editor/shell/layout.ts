/** Read rendered shell geometry; CSS owns responsive panel widths. */
export function inspectorFor(container: HTMLElement) {
  return (
    container.closest(".editor-root")?.querySelector<HTMLElement>('[aria-label="Inspector"]') ??
    null
  );
}

export function canvasInsetRight(container: HTMLElement | null): number {
  if (!container) return 336;
  const inspector = inspectorFor(container);
  if (!inspector) return 0;
  const gap = Number.parseFloat(getComputedStyle(inspector).right) || 8;
  return Math.max(
    0,
    container.getBoundingClientRect().right - inspector.getBoundingClientRect().left + gap,
  );
}
