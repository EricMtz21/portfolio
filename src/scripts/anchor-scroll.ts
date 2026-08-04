import type Lenis from "lenis";

/**
 * Every in-page "#hash" link (nav, hero scroll cue, "volver arriba", etc.)
 * gets an actual smooth scroll instead of the browser's instant jump: routed
 * through Lenis when it's running, or a native smooth scrollIntoView when
 * it isn't (touch devices, reduced motion — see initSmoothScroll).
 */
export function initAnchorScroll(lenis: Lenis | null) {
  const links = document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]');

  links.forEach((link) => {
    link.addEventListener("click", (e) => {
      const hash = link.getAttribute("href");
      if (!hash || hash.length < 2) return;

      const target = document.querySelector<HTMLElement>(hash);
      if (!target) return;

      e.preventDefault();

      if (lenis) {
        lenis.scrollTo(target, {
          offset: hash === "#top" ? 0 : -80,
          duration: 1.3,
        });
      } else {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });
}
