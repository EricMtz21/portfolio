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

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: () => `+=${getDistance() + getHold() * 2}`,
        scrub: 0.7,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onRefresh: computeSnapPoints,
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
