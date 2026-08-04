import { gsap } from "gsap";

/**
 * Subtle magnetic pull for elements tagged [data-magnetic]: they nudge
 * toward the cursor within their own bounds and spring back on leave.
 * Tune the pull with [data-magnetic-strength="0.4"] (default below).
 */
export function initMagnetic() {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  const els = document.querySelectorAll<HTMLElement>("[data-magnetic]");

  els.forEach((el) => {
    const strength = Number(el.dataset.magneticStrength || 0.35);
    const xTo = gsap.quickTo(el, "x", { duration: 0.6, ease: "power3" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: "power3" });

    el.addEventListener("mousemove", (e) => {
      const rect = el.getBoundingClientRect();
      const relX = e.clientX - rect.left - rect.width / 2;
      const relY = e.clientY - rect.top - rect.height / 2;
      xTo(relX * strength);
      yTo(relY * strength);
    });

    el.addEventListener("mouseleave", () => {
      xTo(0);
      yTo(0);
    });
  });
}
