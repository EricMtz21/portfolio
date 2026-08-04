import { gsap } from "gsap";

/**
 * Flips the fixed nav bar (mark + hamburger bars) between graphite-on-bone
 * and bone-on-graphite depending on what's actually scrolled underneath it —
 * explicit class toggling, not mix-blend-mode (which doesn't reliably blend
 * through the transformed/pinned horizontal-scroll sections, same issue the
 * cursor had). The nav overlay itself (menu open) is handled separately in
 * nav.ts, since it's a fixed panel rather than something you scroll past.
 *
 * Checked against live getBoundingClientRect() on every tick rather than
 * precomputed ScrollTrigger start/end positions — the pinned Projects
 * section earlier on the page grows the document by its scroll-driven
 * distance, and a section further down (like Resume) needs that settled
 * before a position-based trigger lines up correctly.
 *
 * Returns a cleanup function that removes the gsap.ticker callback — the
 * ticker isn't tied to any DOM node, so on a view transition it would keep
 * calling this closure (with `nav`/`darkSections` pointing at elements the
 * swap already removed) forever unless the previous call's is removed
 * before the next one adds its own.
 */
export function initNavTheme(): () => void {
  const nav = document.querySelector<HTMLElement>(".site-nav");
  if (!nav) return () => {};

  const darkSections = Array.from(
    document.querySelectorAll<HTMLElement>(".on-dark:not([data-nav-overlay])")
  );
  if (!darkSections.length) return () => {};

  const setScrollDark = (isDark: boolean) => {
    if (nav.dataset.scrollDark === String(isDark)) return;
    nav.dataset.scrollDark = String(isDark);
    // don't fight the open-menu override, nor the close wipe's tail end
    // (nav.ts holds the color until its own close animation finishes)
    const menuActive =
      document.documentElement.classList.contains("nav-open") ||
      nav.dataset.menuClosing === "true";
    if (!menuActive) {
      nav.classList.toggle("is-on-dark", isDark);
    }
  };

  const check = () => {
    const midpoint = (nav.offsetHeight || 90) / 2;
    const isDark = darkSections.some((section) => {
      const rect = section.getBoundingClientRect();
      return rect.top <= midpoint && rect.bottom >= midpoint;
    });
    setScrollDark(isDark);
  };

  check();
  gsap.ticker.add(check);

  return () => gsap.ticker.remove(check);
}
