import { gsap } from "gsap";
import type Lenis from "lenis";

/**
 * Fullscreen nav overlay: a clip-path wipe reveals a dark panel, its links
 * stagger up from underneath. Lenis is paused while open so the page behind
 * it can't scroll along with it.
 *
 * Returns a cleanup function that removes the one listener bound to
 * `window` rather than to markup this component owns (the Escape-key
 * handler) — call it before re-running initNav after a view transition,
 * otherwise every language switch stacks another handler.
 */
export function initNav(lenis: Lenis | null): () => void {
  const toggle = document.querySelector<HTMLButtonElement>("[data-nav-toggle]");
  const overlay = document.querySelector<HTMLElement>("[data-nav-overlay]");
  if (!toggle || !overlay) return () => {};

  const links = overlay.querySelectorAll<HTMLElement>("[data-nav-link]");
  let open = false;

  const tl = gsap.timeline({ paused: true })
    .set(overlay, { display: "flex" })
    .fromTo(
      overlay,
      { clipPath: "inset(0 0 100% 0)" },
      { clipPath: "inset(0 0 0% 0)", duration: 0.7, ease: "power4.inOut" }
    )
    .fromTo(
      links,
      { yPercent: 130 },
      { yPercent: 0, duration: 0.8, ease: "power3.out", stagger: 0.06 },
      "-=0.35"
    );

  const nav = document.querySelector<HTMLElement>(".site-nav");

  // The wipe reveals top-down when opening (dark covers the nav from frame
  // one) but closes bottom-up — the area behind the nav stays dark until
  // the panel has almost fully collapsed. Flipping the mark/toggle back to
  // graphite immediately on click, before that collapse finishes, reads as
  // a color glitch mid-animation, so the close case waits for the timeline
  // to actually finish reversing.
  // nav.dataset.menuClosing tells initNavTheme's per-frame check (in
  // nav-theme.ts) to leave the color alone while this is true — otherwise
  // it reasserts the real scroll-based color the instant nav-open comes
  // off (needed immediately, for the hamburger icon), racing this delay.
  if (nav) {
    tl.eventCallback("onReverseComplete", () => {
      delete nav.dataset.menuClosing;
      nav.classList.toggle("is-on-dark", nav.dataset.scrollDark === "true");
    });
  }

  function setOpen(next: boolean) {
    open = next;
    document.documentElement.classList.toggle("nav-open", open);
    toggle!.setAttribute("aria-expanded", String(open));

    if (open) {
      nav?.classList.add("is-on-dark");
      lenis?.stop();
      tl.play();
    } else {
      if (nav) nav.dataset.menuClosing = "true";
      lenis?.start();
      tl.reverse();
    }
  }

  toggle.addEventListener("click", () => setOpen(!open));
  links.forEach((link) => link.addEventListener("click", () => setOpen(false)));

  const onKeydown = (e: KeyboardEvent) => {
    if (e.key === "Escape" && open) setOpen(false);
  };
  window.addEventListener("keydown", onKeydown);

  return () => window.removeEventListener("keydown", onKeydown);
}
