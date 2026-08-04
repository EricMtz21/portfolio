/**
 * Light/dark theme toggle. Light is the default; "dark" is expressed as
 * data-theme="dark" on <html>, which global.css maps to the swapped token
 * set. The choice persists in localStorage (a tiny inline script in the
 * <head> re-applies it before first paint so a returning dark-theme visitor
 * never flashes light).
 *
 * The page-wide crossfade runs through the View Transitions API: the old
 * page fades into the new one as two internally consistent snapshots, so
 * every element — muted greys included — settles at the same instant.
 * Per-element CSS colour transitions can't do that: text that *inherits*
 * its colour chases each ancestor's animated value frame by frame, so
 * deeply nested text lagged the rest of the page by ~2x and drifted out of
 * sync with its background. Browsers without the API fall back to the
 * .theme-switching class (global.css), accepting that flaw.
 *
 * Wiring is done once with delegated listeners on document, so it survives
 * ClientRouter swaps without re-init: astro:after-swap re-applies the
 * attribute (the swap replaces <html>'s attributes with the new page's) and
 * the click handler finds whatever [data-theme-toggle] the current DOM has.
 */

type Theme = "light" | "dark";

const STORAGE_KEY = "theme";
const SWITCH_MS = 650;
const META_COLOR: Record<Theme, string> = { light: "#f2ede2", dark: "#1a1a17" };

function storedTheme(): Theme {
  try {
    return localStorage.getItem(STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === "dark") {
    root.setAttribute("data-theme", "dark");
  } else {
    root.removeAttribute("data-theme");
  }

  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", META_COLOR[theme]);

  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(theme === "dark"));
  });
}

export function initTheme() {
  applyTheme(storedTheme());
  document.addEventListener("astro:after-swap", () => applyTheme(storedTheme()));

  let switchTimeout: number | undefined;
  document.addEventListener("click", (event) => {
    const target = event.target as Element | null;
    if (!target?.closest("[data-theme-toggle]")) return;

    const root = document.documentElement;
    const next: Theme = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* private mode etc. — the toggle still works for this visit */
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      applyTheme(next);
      return;
    }

    const startViewTransition = (
      document as Document & {
        startViewTransition?: (update: () => void) => { finished: Promise<void> };
      }
    ).startViewTransition?.bind(document);

    if (startViewTransition) {
      // .theme-vt scopes the crossfade timing in global.css to OUR view
      // transition only, so it can't restyle the ClientRouter's own
      // language-switch transition (same pseudo-elements)
      root.classList.add("theme-vt");
      startViewTransition(() => applyTheme(next)).finished.finally(() => {
        root.classList.remove("theme-vt");
      });
      return;
    }

    root.classList.add("theme-switching");
    window.clearTimeout(switchTimeout);
    switchTimeout = window.setTimeout(() => {
      root.classList.remove("theme-switching");
    }, SWITCH_MS);

    applyTheme(next);
  });
}
