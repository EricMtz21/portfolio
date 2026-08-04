/**
 * Keeps the hero's "local time" readout in sync with Mexico City, the
 * timezone the site's author works from — not the visitor's own. The
 * initial value is rendered server-side (so it's correct even without JS),
 * this just re-formats it against the visitor's device clock every tick.
 */
export function initLocalClock(): () => void {
  const el = document.querySelector<HTMLElement>("[data-local-clock]");
  if (!el) return () => {};

  const formatter = new Intl.DateTimeFormat(document.documentElement.lang || "en", {
    timeZone: "America/Mexico_City",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const update = () => {
    el.textContent = formatter.format(new Date());
  };

  update();
  const interval = window.setInterval(update, 30_000);
  return () => window.clearInterval(interval);
}
