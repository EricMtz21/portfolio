import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// On touch devices, scrolling collapses/expands the browser chrome, which
// fires resize — without this, every one of those triggers a full refresh
// that recalculates the pinned sections mid-scroll and makes them jump.
// Width changes (rotation, real resizes) still refresh as usual.
ScrollTrigger.config({ ignoreMobileResize: true });

/**
 * Turns a vertical scroll into horizontal motion for any section marked
 * [data-horizontal] with an inner [data-horizontal-track]. The section is
 * pinned while the track translates left by exactly its own overflow width,
 * so "scrolling down" reads as "scrolling sideways" until the track ends.
 *
 * The pin opens with a short "hold" (the track sits still) before it starts
 * sliding, and closes with another hold before it unpins — otherwise the
 * very first scroll tick after arriving immediately drags item 1 away
 * before anyone's had a chance to look at it.
 *
 * Runs at every viewport width, including touch: ScrollTrigger's pin works
 * off native scroll position regardless of pointer type, so a vertical
 * finger-swipe drives the same hold/slide/hold sequence a desktop wheel
 * scroll does.
 */
export function initHorizontalScroll() {
  const sections = gsap.utils.toArray<HTMLElement>("[data-horizontal]");
  if (!sections.length) return;

  sections.forEach((section) => {
    const track = section.querySelector<HTMLElement>("[data-horizontal-track]");
    if (!track) return;

    const getDistance = () => Math.max(0, track.scrollWidth - section.clientWidth);
    const getHold = () => Math.min(320, Math.max(140, getDistance() * 0.12));

    // Snapshot the pacing for the hold/slide/hold split. getDistance()/
    // getHold() stay live for the actual x targets and pin length below,
    // so a late font/image reflow still ends the pin in the right place.
    const distance = getDistance();
    const hold = getHold();

    // Sections opting into snapping (e.g. Projects) settle on whichever item
    // is nearest when the user lets go mid-drag, instead of stopping
    // wherever the scroll happened to end. Snap points are each item's
    // scroll progress when it sits centered in the viewport.
    const snapEnabled = section.hasAttribute("data-horizontal-snap");
    let snapPoints: number[] = [];

    const computeSnapPoints = () => {
      if (!snapEnabled) return;
      const d = getDistance();
      const h = getHold();
      const total = d + h * 2;
      if (total <= 0) {
        snapPoints = [0];
        return;
      }
      const viewportWidth = section.clientWidth;
      snapPoints = Array.from(track.children).map((child) => {
        const item = child as HTMLElement;
        const targetX = item.offsetLeft + item.offsetWidth / 2 - viewportWidth / 2;
        const clampedX = Math.min(d, Math.max(0, targetX));
        return (h + clampedX) / total;
      });
    };
    computeSnapPoints();

    // Optional readouts: a fill that tracks how far through the sideways run
    // the user is, an item counter, and the "keep scrolling" cue that has to
    // disappear once the track visibly moves.
    const progressFill = section.querySelector<HTMLElement>("[data-horizontal-progress]");
    const countEl = section.querySelector<HTMLElement>("[data-horizontal-count]");
    const cue = section.querySelector<HTMLElement>("[data-horizontal-cue]");
    const items = Array.from(track.querySelectorAll<HTMLElement>("[data-horizontal-item]"));
    const setFill = progressFill ? gsap.quickSetter(progressFill, "scaleX") : null;
    let itemCenters: number[] = [];
    let lastCount = -1;

    // Measured on refresh rather than per scroll tick: reading offsetLeft
    // inside onUpdate would flush layout on every frame of the scrub.
    const measureItems = () => {
      itemCenters = items.map((item) => item.offsetLeft + item.offsetWidth / 2);
    };
    measureItems();

    const reportProgress = (progress: number) => {
      const d = getDistance();
      const h = getHold();
      const total = d + h * 2;
      // Progress through the slide itself, with the opening/closing holds
      // discounted — otherwise the rail creeps forward while the track is
      // still parked, which is the exact confusion this is meant to fix.
      const slide = d > 0 && total > 0 ? gsap.utils.clamp(0, 1, (progress * total - h) / d) : 0;

      setFill?.(slide);
      cue?.classList.toggle("is-hidden", slide > 0.02);

      if (countEl && itemCenters.length) {
        // Reading point that sweeps from the first item's center to the
        // last one's as the run advances, landing on whichever item it's
        // nearest. Anchoring it to the items instead of the viewport's
        // middle is what keeps the counter honest on wide screens: there
        // several panels share the screen and item 02 already sits dead
        // center before the track has moved at all, which read as the
        // counter starting at 02.
        const firstCenter = itemCenters[0];
        const lastCenter = itemCenters[itemCenters.length - 1];
        const reading = firstCenter + (lastCenter - firstCenter) * slide;
        let nearest = 0;
        let best = Infinity;
        itemCenters.forEach((itemCenter, i) => {
          const gap = Math.abs(itemCenter - reading);
          if (gap < best) {
            best = gap;
            nearest = i;
          }
        });
        if (nearest !== lastCount) {
          lastCount = nearest;
          countEl.textContent = String(nearest + 1).padStart(2, "0");
        }
      }
    };

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: () => `+=${getDistance() + getHold() * 2}`,
        scrub: 0.7,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onRefresh: (self) => {
          computeSnapPoints();
          measureItems();
          reportProgress(self.progress);
        },
        onUpdate: (self) => reportProgress(self.progress),
        snap: snapEnabled
          ? {
              snapTo: (value: number) =>
                snapPoints.length
                  ? snapPoints.reduce((closest, point) =>
                      Math.abs(point - value) < Math.abs(closest - value) ? point : closest
                    )
                  : value,
              duration: { min: 0.2, max: 0.6 },
              ease: "power1.inOut",
            }
          : undefined,
      },
    });

    tl.to(track, { x: 0, duration: hold })
      .to(track, { x: () => -getDistance(), duration: distance, ease: "none" })
      .to(track, { x: () => -getDistance(), duration: hold });
  });

  window.addEventListener("load", () => {
    requestAnimationFrame(() => ScrollTrigger.refresh());
  });
}
