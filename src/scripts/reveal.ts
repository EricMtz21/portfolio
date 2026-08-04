import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Reads which [data-reveal] elements have already played their entrance,
 * for handoff across a ClientRouter swap (language switch). Both locales
 * render the same component tree, so the i-th element on the old page is
 * the i-th element on the new one — an index snapshot is enough identity.
 * Taken in astro:before-swap, while the old DOM still exists; fed back to
 * initReveal so an entrance that already played never replays.
 */
export function snapshotRevealState(): boolean[] {
  return gsap.utils.toArray<HTMLElement>("[data-reveal]").map((el) => "revealed" in el.dataset);
}

/**
 * Generic on-scroll reveal for anything tagged [data-reveal]. Elements
 * already inside the first viewport (e.g. the hero) fire immediately since
 * their ScrollTrigger start position is already satisfied on creation.
 *
 * `alreadyRevealed` (a snapshotRevealState() from before a swap) marks
 * elements whose entrance already played on the previous page: those are
 * set straight to their final state instead of fading up again.
 */
export function initReveal(alreadyRevealed: boolean[] = []) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const items = gsap.utils.toArray<HTMLElement>("[data-reveal]");

  items.forEach((el, i) => {
    const isGroup = el.hasAttribute("data-reveal-group");
    const targets = isGroup ? el.children : el;

    if (reduced || alreadyRevealed[i]) {
      el.dataset.revealed = "";
      // the base `[data-reveal] { opacity: 0 }` rule hides the element
      // itself, so the wrapper needs autoAlpha even when the tween would
      // have animated only its children
      gsap.set(el, { autoAlpha: 1 });
      if (isGroup) gsap.set(targets, { autoAlpha: 1, y: 0 });
      return;
    }

    // group wrappers are hidden by the base rule but the tween only ever
    // animates their children — un-hide the wrapper up front (its children
    // start at autoAlpha 0 via immediateRender, so nothing shows early)
    if (isGroup) gsap.set(el, { opacity: 1 });

    const delay = Number(el.dataset.revealDelay || 0);

    gsap.fromTo(
      targets,
      { autoAlpha: 0, y: 28 },
      {
        autoAlpha: 1,
        y: 0,
        duration: 1,
        delay,
        ease: "power3.out",
        stagger: isGroup ? 0.08 : 0,
        onStart: () => {
          el.dataset.revealed = "";
        },
        scrollTrigger: {
          trigger: el,
          start: "top 88%",
          once: true,
        },
      }
    );
  });
}

/**
 * Masked line reveal for above-the-fold display type, e.g. the hero title's
 * individual letters. Markup expects an overflow-hidden wrapper around each
 * [data-line-reveal]. Plays once on the initial load; on ClientRouter swaps
 * pass `instant` so the letters just sit in place instead of replaying.
 *
 * Combines the vertical mask slide with a fade and a soft blur-to-focus —
 * a plain slide reads flat/mechanical, the blur gives it a touch of weight
 * settling into place instead of just sliding into a clip window. Duration
 * and stagger are tuned short/tight (per-letter, not per-word) so the name
 * reads as a fast cascading ripple rather than a slow single block.
 */
export function initLineReveal(instant = false) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lines = gsap.utils.toArray<HTMLElement>("[data-line-reveal]");
  if (!lines.length) return;

  if (reduced || instant) {
    gsap.set(lines, { yPercent: 0, opacity: 1, filter: "blur(0px)" });
    return;
  }

  gsap.fromTo(
    lines,
    { yPercent: 70, opacity: 0, filter: "blur(10px)" },
    {
      yPercent: 0,
      opacity: 1,
      filter: "blur(0px)",
      duration: 0.75,
      ease: "power3.out",
      stagger: 0.032,
      delay: 0.15,
    }
  );
}
