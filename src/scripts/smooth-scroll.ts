import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// Module-level so destroySmoothScroll (called from a different page-load
// cycle than the one that created it) can find the exact ticker callback
// to remove — gsap.ticker.remove needs the same function reference.
let raf: ((time: number) => void) | null = null;

/**
 * Wires Lenis (inertia scrolling) into GSAP's ticker so ScrollTrigger stays
 * in sync with the smoothed scroll position instead of the raw scroll event.
 * Returns null (and leaves native scrolling untouched) when the visitor has
 * asked for reduced motion, or on touch/coarse pointers — Lenis is a desktop
 * wheel enhancement, and touch devices are better off driving ScrollTrigger
 * (including the pinned horizontal-scroll sections) off plain native scroll.
 */
export function initSmoothScroll(): Lenis | null {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (prefersReducedMotion || !isFinePointer) {
    return null;
  }

  const lenis = new Lenis({
    duration: 1.15,
    easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });

  lenis.on("scroll", ScrollTrigger.update);

  raf = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);

  return lenis;
}

/**
 * Undoes initSmoothScroll's ticker hookup and Lenis' own wheel/touch
 * listeners. Call before creating a fresh instance — e.g. on a view
 * transition swap — so they don't stack with the previous page's.
 */
export function destroySmoothScroll(lenis: Lenis | null) {
  if (raf) {
    gsap.ticker.remove(raf);
    raf = null;
  }
  lenis?.destroy();
}
