import { canvasInsetRight, inspectorFor } from "../shell/layout";
import { clampZoom, useEditorStore, type Camera } from "../store/editorStore";

/**
 * Canvas camera: pan and zoom with Figma-like feel.
 *
 * - Mouse-wheel zoom eases towards a target (so one notch is a gentle step, several notches
 *   glide) while keeping the point under the cursor fixed.
 * - Trackpad pinch applies immediately, since the gesture itself is already continuous.
 * - Toolbar/shortcut zoom steps through round levels; fit and reveal tween smoothly.
 *
 * Each camera lives in the editor store so the toolbar and overlays can follow it; the content is
 * never re-rendered while the camera moves (only a CSS transform changes). The page canvas and
 * the flow view each have one, built by `createCamera`.
 */

type Point = { x: number; y: number };

const FIT_PADDING = 64;
const FIT_TOP = 56;
const ZOOM_STEPS = [0.1, 0.25, 0.33, 0.5, 0.67, 0.75, 1, 1.25, 1.5, 2, 3, 4];
/** Time constant of wheel-zoom easing; smaller is snappier */
const EASE_MS = 90;
const TWEEN_MS = 280;
/**
 * Mouse-wheel zoom (Ctrl + notch). 0.001 ≈ 10% per 100px notch, close to Figma.
 * Pinch uses a separate, smaller constant because those events already arrive as a stream.
 */
const WHEEL_SENSITIVITY = 0.001;
const PINCH_SENSITIVITY = 0.0035;
const REVEAL_MARGIN = 72;

type Chase = { anchor: Point; world: Point; target: number };
type Tween = { from: Camera; to: Camera; start: number };

export type CameraController = ReturnType<typeof createCamera>;

export function createCamera(store: {
  read: () => Camera;
  write: (camera: Camera) => void;
  /** Screen pixels on the right covered by floating UI, left out of fit and centring */
  insetRight: number | ((container: HTMLElement | null) => number);
}) {
  let container: HTMLElement | null = null;
  let resizeObserver: ResizeObserver | null = null;
  let previousArea: { width: number; height: number } | null = null;
  let chase: Chase | null = null;
  let tween: Tween | null = null;
  let frame = 0;
  let lastTick = 0;
  let settleTimer: ReturnType<typeof setTimeout> | undefined;

  const { read } = store;

  /**
   * While the camera moves the content is composited as a layer (smooth); once it settles the
   * flag is removed so the browser re-rasterises text crisply at the new zoom.
   */
  function write(next: Camera) {
    store.write(next);
    if (!container) return;
    container.dataset.moving = "";
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => container && delete container.dataset.moving, 160);
  }
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

  function area() {
    return {
      width: Math.max(
        0,
        (container?.clientWidth ?? 0) -
          (typeof store.insetRight === "function" ? store.insetRight(container) : store.insetRight),
      ),
      height: container?.clientHeight ?? 0,
    };
  }

  // Reconcile pending observer notifications before starting a camera action.
  function syncSize() {
    const next = area();
    if (
      previousArea &&
      (next.width !== previousArea.width || next.height !== previousArea.height)
    ) {
      const dx = (next.width - previousArea.width) / 2;
      const dy = (next.height - previousArea.height) / 2;
      const current = read();
      write({ ...current, x: current.x + dx, y: current.y + dy });
      if (tween) {
        tween.from = { ...tween.from, x: tween.from.x + dx, y: tween.from.y + dy };
        tween.to = { ...tween.to, x: tween.to.x + dx, y: tween.to.y + dy };
      }
      if (chase) chase.anchor = { x: chase.anchor.x + dx, y: chase.anchor.y + dy };
    }
    previousArea = next;
  }

  function centre(): Point {
    const { width, height } = area();
    return { x: width / 2, y: height / 2 };
  }

  function tick(now: number) {
    frame = 0;
    const dt = lastTick ? Math.min(64, now - lastTick) : 16;
    lastTick = now;

    if (tween) {
      const t = Math.min(1, (now - tween.start) / TWEEN_MS);
      const e = 1 - (1 - t) ** 3;
      const { from, to } = tween;
      write({
        x: lerp(from.x, to.x, e),
        y: lerp(from.y, to.y, e),
        zoom: Math.exp(lerp(Math.log(from.zoom), Math.log(to.zoom), e)),
      });
      if (t >= 1) tween = null;
    } else if (chase) {
      const current = Math.log(read().zoom);
      const target = Math.log(chase.target);
      const done = Math.abs(target - current) < 0.002;
      const zoom = done
        ? chase.target
        : Math.exp(lerp(current, target, 1 - Math.exp(-dt / EASE_MS)));
      write({
        x: chase.anchor.x - chase.world.x * zoom,
        y: chase.anchor.y - chase.world.y * zoom,
        zoom,
      });
      if (done) chase = null;
    }

    if (tween || chase) frame = requestAnimationFrame(tick);
    else lastTick = 0;
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(tick);
  }

  function stop() {
    chase = null;
    tween = null;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastTick = 0;
  }

  function moveTo(to: Camera, animate: boolean) {
    if (animate) {
      chase = null;
      tween = { from: read(), to, start: performance.now() };
      schedule();
    } else {
      stop();
      write(to);
    }
  }

  /** Zoom so the point under `anchor` stays put. */
  function zoomAt(anchor: Point, target: number, immediate = false) {
    tween = null;
    const current = read();
    const world = {
      x: (anchor.x - current.x) / current.zoom,
      y: (anchor.y - current.y) / current.zoom,
    };
    const zoom = clampZoom(target);
    if (immediate) {
      chase = null;
      write({ x: anchor.x - world.x * zoom, y: anchor.y - world.y * zoom, zoom });
      return;
    }
    chase = { anchor, world, target: zoom };
    schedule();
  }

  /** The zoom level the camera is heading to (so repeated input accumulates smoothly). */
  const targetZoom = () => chase?.target ?? tween?.to.zoom ?? read().zoom;

  const controller = {
    attach(element: HTMLElement) {
      container = element;
      previousArea = area();
      resizeObserver?.disconnect();
      resizeObserver = new ResizeObserver(syncSize);
      resizeObserver.observe(element);
      const inspector = inspectorFor(element);
      if (inspector) resizeObserver.observe(inspector);
    },

    detach(element: HTMLElement) {
      if (container === element) {
        resizeObserver?.disconnect();
        resizeObserver = null;
        container = null;
      }
      stop();
    },

    wheel(e: WheelEvent) {
      if (!container) return;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 800 : 1;
      const dx = e.deltaX * unit;
      const dy = e.deltaY * unit;

      if (e.ctrlKey || e.metaKey) {
        const r = container.getBoundingClientRect();
        const anchor = { x: e.clientX - r.left, y: e.clientY - r.top };
        // Trackpad pinch arrives as many tiny ctrl+wheel pixel deltas. Mouse notches are large
        // (and often deltaMode=line). Treating a notch as a pinch made zoom jump ~2–3× at once.
        const pinch = e.deltaMode === 0 && Math.abs(dy) < 40;
        if (pinch) zoomAt(anchor, read().zoom * Math.exp(-dy * PINCH_SENSITIVITY), true);
        else {
          const step = Math.max(-100, Math.min(100, dy));
          zoomAt(anchor, targetZoom() * Math.exp(-step * WHEEL_SENSITIVITY));
        }
        return;
      }

      // Shift + wheel scrolls sideways on mice without horizontal wheels.
      const horizontal = e.shiftKey && dx === 0;
      controller.panBy(horizontal ? -dy : -dx, horizontal ? 0 : -dy);
    },

    panBy(dx: number, dy: number) {
      stop();
      const current = read();
      write({ ...current, x: current.x + dx, y: current.y + dy });
    },

    zoomIn() {
      const base = targetZoom();
      zoomAt(centre(), ZOOM_STEPS.find((z) => z > base * 1.01) ?? ZOOM_STEPS.at(-1)!);
    },

    zoomOut() {
      const base = targetZoom();
      zoomAt(centre(), [...ZOOM_STEPS].reverse().find((z) => z < base / 1.01) ?? ZOOM_STEPS[0]);
    },

    zoomTo(zoom: number) {
      zoomAt(centre(), zoom);
    },

    /** Fit a width into the visible area, top-aligned (the page: it scrolls down). */
    fit(contentWidth: number, animate: boolean, contentTop = 0, contentLeft = 0) {
      syncSize();
      const { width } = area();
      if (!width) return;
      const zoom = clampZoom(Math.min(1, (width - FIT_PADDING * 2) / contentWidth));
      moveTo(
        {
          x: (width - contentWidth * zoom) / 2 - contentLeft * zoom,
          y: FIT_TOP - contentTop * zoom,
          zoom,
        },
        animate,
      );
    },

    /** Fit a whole box (in world coordinates) into the visible area, centred. */
    fitBox(box: { x: number; y: number; width: number; height: number }, animate: boolean) {
      syncSize();
      const { width, height } = area();
      if (!width || !height || !box.width || !box.height) return;
      const zoom = clampZoom(
        Math.min(1, (width - FIT_PADDING * 2) / box.width, (height - FIT_PADDING * 2) / box.height),
      );
      moveTo(
        {
          x: (width - box.width * zoom) / 2 - box.x * zoom,
          y: (height - box.height * zoom) / 2 - box.y * zoom,
          zoom,
        },
        animate,
      );
    },

    /** Reveal a region vertically and centre its page when a horizontal position is supplied. */
    reveal(top: number, height: number, left?: number, contentWidth = 0) {
      // Revealing a page during a zoom animation must retain its requested zoom.
      const current =
        tween?.to ??
        (chase
          ? {
              x: chase.anchor.x - chase.world.x * chase.target,
              y: chase.anchor.y - chase.world.y * chase.target,
              zoom: chase.target,
            }
          : read());
      const { height: visible } = area();
      const screenTop = current.y + top * current.zoom;
      const screenBottom = screenTop + height * current.zoom;
      const availableWidth = area().width;
      const screenLeft = current.x + (left ?? 0) * current.zoom;

      const moveX =
        left !== undefined &&
        Math.abs(screenLeft - (availableWidth - contentWidth * current.zoom) / 2) > 1;
      const x = moveX
        ? (availableWidth - contentWidth * current.zoom) / 2 - left! * current.zoom
        : current.x;
      if (screenTop >= REVEAL_MARGIN / 2 && screenBottom <= visible - REVEAL_MARGIN) {
        if (moveX) moveTo({ ...current, x }, true);
        return;
      }
      const fits = height * current.zoom <= visible - REVEAL_MARGIN * 2;
      const y = fits
        ? visible / 2 - (top + height / 2) * current.zoom
        : REVEAL_MARGIN - top * current.zoom;
      moveTo({ ...current, x, y }, true);
    },
  };
  return controller;
}

/** The page canvas. */
export const camera = createCamera({
  read: () => useEditorStore.getState().camera,
  write: (next) => useEditorStore.getState().setCamera(next),
  insetRight: canvasInsetRight,
});

/** The flow view: pages as cards on their own pannable surface. */
export const flowCamera = createCamera({
  read: () => useEditorStore.getState().flowCamera,
  write: (next) => useEditorStore.getState().setFlowCamera(next),
  insetRight: canvasInsetRight,
});

/** The camera the toolbar and shortcuts drive, following the main view. */
export const activeCamera = () => (useEditorStore.getState().view === "flow" ? flowCamera : camera);
