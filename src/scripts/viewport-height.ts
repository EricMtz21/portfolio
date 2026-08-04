/**
 * `100vh` lies on mobile browsers — it's based on the viewport with the
 * address bar collapsed, not what's actually visible on load. Sections that
 * rely on the real viewport height (pinned horizontal scroll, its edge
 * lines) read `--vh` instead.
 *
 * Crucially, `--vh` does NOT track every `window.innerHeight` change: on
 * mobile, scrolling itself resizes the viewport (the address bar collapses
 * and expands), and updating `--vh` mid-scroll makes the pinned sections'
 * heights jump around under the visitor. A resize where only the height
 * changed is that address-bar dance, so it's ignored; the value only
 * refreshes when the width changes too (rotation, real window resize).
 */
export function initViewportHeight() {
  let lastWidth = window.innerWidth;

  const setVh = () => {
    document.documentElement.style.setProperty("--vh", `${window.innerHeight * 0.01}px`);
  };

  setVh();

  window.addEventListener("resize", () => {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    setVh();
  });

  window.addEventListener("orientationchange", () => {
    lastWidth = window.innerWidth;
    setVh();
  });
}
