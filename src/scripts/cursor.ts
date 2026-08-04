import { gsap } from "gsap";

const DESKTOP_POINTER_QUERY = "(any-hover: hover) and (any-pointer: fine)";

function isTrackablePointer(pointerType: string) {
  return pointerType !== "touch";
}

/**
 * <dialog> promotes itself into the browser's top layer while open, which
 * always paints above the regular document — including this cursor, a plain
 * position:fixed element — no matter its z-index. The only way to paint
 * above a top-layer element is to be in that same top layer, and stacking
 * within it is just insertion order (last shown = topmost). So the cursor
 * is itself a manual popover (see Cursor.astro): re-showing it here bumps
 * it to the end of that order, above whatever dialog just opened.
 */
export function bringCursorToFront() {
  const popover = document.querySelector<HTMLElement>("[data-cursor-popover]");
  if (!popover || !("showPopover" in popover)) return;
  if (popover.matches(":popover-open")) popover.hidePopover();
  popover.showPopover();
}

/**
 * Custom cursor: an arrow that springs toward the pointer, tilts to face the
 * direction of travel, and squishes briefly on fast movement — ported from a
 * React/Motion "SmoothCursor" component into this project's existing
 * GSAP-only stack (gsap.quickTo stands in for Motion's useSpring) rather than
 * pulling in React just for one element. Flips from graphite to bone (and
 * back) over `.on-dark` sections, checked directly via elementFromPoint
 * rather than mix-blend-mode, which doesn't reliably see through the
 * transformed/pinned horizontal-scroll sections. Skipped entirely when no
 * available input is a fine, hover-capable pointer.
 */
export function initCursor() {
  if (!window.matchMedia(DESKTOP_POINTER_QUERY).matches) return;

  const cursor = document.querySelector<HTMLElement>("[data-cursor-el]");
  if (!cursor) return;

  document.documentElement.classList.add("has-custom-cursor");
  const popover = document.querySelector<HTMLElement>("[data-cursor-popover]");
  if (popover && "showPopover" in popover) popover.showPopover();
  gsap.set(cursor, { xPercent: -50, yPercent: -50, autoAlpha: 0, rotation: 0, scale: 1 });

  const xTo = gsap.quickTo(cursor, "x", { duration: 0.35, ease: "power3" });
  const yTo = gsap.quickTo(cursor, "y", { duration: 0.35, ease: "power3" });
  const rotateTo = gsap.quickTo(cursor, "rotation", { duration: 0.45, ease: "power3" });
  const scaleTo = gsap.quickTo(cursor, "scale", { duration: 0.25, ease: "power3" });

  let shown = false;
  let lastPos = { x: 0, y: 0 };
  let lastTime = Date.now();
  // atan2 wraps at ±180°, which would otherwise snap the arrow the long way
  // round every time the pointer's direction crosses that seam — tracking a
  // continuously accumulated angle (rather than feeding atan2's raw output
  // straight to the spring) keeps every turn taking the short way.
  let previousAngle = 0;
  let accumulatedRotation = 0;
  let squishTimeout: ReturnType<typeof setTimeout> | null = null;
  let rafId = 0;

  const handleMove = (e: PointerEvent) => {
    const now = Date.now();
    const dt = now - lastTime;
    const vx = dt > 0 ? (e.clientX - lastPos.x) / dt : 0;
    const vy = dt > 0 ? (e.clientY - lastPos.y) / dt : 0;
    lastTime = now;
    lastPos = { x: e.clientX, y: e.clientY };

    xTo(e.clientX);
    yTo(e.clientY);

    if (!shown) {
      shown = true;
      gsap.to(cursor, { autoAlpha: 1, duration: 0.3 });
    }

    const under = document.elementFromPoint(e.clientX, e.clientY);
    cursor.classList.toggle("is-dark", Boolean(under?.closest(".on-dark")));

    const speed = Math.sqrt(vx * vx + vy * vy);
    if (speed > 0.1) {
      const currentAngle = Math.atan2(vy, vx) * (180 / Math.PI) + 90;
      let angleDiff = currentAngle - previousAngle;
      if (angleDiff > 180) angleDiff -= 360;
      if (angleDiff < -180) angleDiff += 360;
      accumulatedRotation += angleDiff;
      previousAngle = currentAngle;
      rotateTo(accumulatedRotation);

      scaleTo(0.95);
      if (squishTimeout !== null) clearTimeout(squishTimeout);
      squishTimeout = setTimeout(() => scaleTo(1), 150);
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!isTrackablePointer(e.pointerType)) return;
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      handleMove(e);
      rafId = 0;
    });
  };

  window.addEventListener("pointermove", onPointerMove, { passive: true });

  document.addEventListener("pointerleave", () => {
    gsap.to(cursor, { autoAlpha: 0, duration: 0.2 });
    shown = false;
  });
}
