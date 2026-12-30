import { pageview } from "@vercel/analytics";

/**
 * Counts something the visitor did. Vercel's own events (`track`) need the Pro plan, so each one is sent as a visit to a page that does not
 * exist: in Web Analytics > Pages, search "/evento". With Pro, replace the line below with `track(name)`.
 */
export function tally(name: string) {
  const path = "/evento/" + name; pageview({ route: path, path });
}
