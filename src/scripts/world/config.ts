import type { Mood } from "../../i18n";
import data from "./scene.json"; // written by art/blender/build_room.py: where every sheet, prop and lamp is

/** Light groups, in the order they are packed in the lightmaps (3 per texture). "window" is the sky and the sun. */
export const CHANNELS = ["pendant", "floor", "orb", "led", "window", "fairy"] as const;
export type Channel = (typeof CHANNELS)[number];

export type StopId = "home" | "about" | "skills" | "projects" | "resume" | "contact" | "lights";
export type SurfaceId = keyof typeof data.surfaces;
export type XYZ = [number, number, number];

/** Blender (Z up) -> three.js (Y up). Every coordinate is kept in Blender space so it can be read off the .blend. */
export const b2t = ([x, y, z]: XYZ): XYZ => [x, z, -y];

/** A plane in the room that real HTML is projected on: centre, right and up vectors, metres and CSS pixels. */
export type Surface = { c: XYZ; r: XYZ; u: XYZ; w: number; h: number; px: [number, number]; lean: number };
export const SURFACES = data.surfaces as unknown as Record<SurfaceId, Surface>;
export const PIVOTS = data.pivots as unknown as Record<string, XYZ>;
export const LAMPS = data.lamps as unknown as XYZ[];
export const MUGS = data.mugs as unknown as XYZ[];
/** Sunset lamp: where the lens is and where it points. */
export const SUNS = data.suns as unknown as { p: XYZ; d: XYZ }[];
export const LANTERN = data.lantern as unknown as XYZ;
/** Under the left cloud, where the boards with the controls hang; and the light switch, for the note written beside it. */
export const CLOUD: XYZ = [-3.7, -2.1, 2.28];
export const SWITCH: { side: XYZ; top: XYZ } = { side: [-0.08, 2.05, 1.6], top: [-0.25, 2.05, 1.82] };
export const HOTSPOTS = data.spots as unknown as Record<Exclude<StopId, "home">, XYZ>;

/** A camera position. `frame` = metres (width, height) that must stay visible around the target: it fits any screen shape. */
export type View = { pos: XYZ; look: XYZ; frame: [number, number]; sheets: SurfaceId[] };

const add = (a: XYZ, b: XYZ, k = 1): XYZ => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
/** Stand in front of one or more sheets, square to them; `side` (degrees) keeps a hint of perspective. */
function facing(ids: SurfaceId[], dist: number, frame: [number, number], side = 0, shift: XYZ = [0, 0, 0], up = 0): View {
  const s = SURFACES[ids[0]], [r, u] = [s.r, s.u], rad = Math.PI / 180;
  const n: XYZ = [r[1] * u[2] - r[2] * u[1], r[2] * u[0] - r[0] * u[2], r[0] * u[1] - r[1] * u[0]];
  let c: XYZ = [0, 0, 0]; for (const i of ids) c = add(c, SURFACES[i].c, 1 / ids.length);
  c = add(add(c, shift), u, up);
  const d = add(add([0, 0, 0], n, Math.cos(s.lean * rad)), u, -Math.sin(s.lean * rad));
  return { pos: add(add(c, d, dist), r, Math.sin(side * rad) * dist), look: c, frame, sheets: ids };
}
const NOTES: SurfaceId[] = ["note-1", "note-2", "note-3", "note-4"];
const homePos: XYZ = [8.7, -8.7, 6.9];

export const VIEWS = {
  home: { pos: homePos, look: [0, 0, 1.0], frame: [6.9, 6.2], sheets: [] },
  "home-tall": { pos: homePos, look: [0, 0, 0.8], frame: [6.2, 6.2], sheets: [] },
  poster: { pos: homePos, look: [0, 0, 0.72], frame: [7.6, 5.7], sheets: [] },
  journal: facing(["journal-l", "journal-r"], 1.35, [0.92, 0.53], 0),
  "journal-top": facing(["journal-l", "journal-r"], 1.35, [0.72, 0.24], 0, [0, 0, 0], 0.105),
  "journal-low": facing(["journal-l", "journal-r"], 1.35, [0.72, 0.24], 0, [0, 0, 0], -0.105),
  "journal-l": facing(["journal-l"], 1.2, [0.345, 0.5]),
  "journal-r": facing(["journal-r"], 1.2, [0.345, 0.5]),
  board: facing(NOTES, 1.75, [1.3, 0.98], -5),
  "board-top": facing(["note-1", "note-2"], 1.6, [1.06, 0.41]),
  "board-low": facing(["note-3", "note-4"], 1.6, [1.06, 0.41]),
  "board-l": { ...facing(["note-1", "note-3"], 1.6, [0.53, 0.86]), sheets: NOTES }, // the neighbours peek in, so they are written too
  "board-r": { ...facing(["note-2", "note-4"], 1.6, [0.53, 0.86]), sheets: NOTES },
  books: { pos: [-0.35, -1.3, 1.12], look: [-1.75, -1.12, 0.76], frame: [1.3, 0.62], sheets: [] },
  "books-tall": { pos: [0.45, -1.4, 1.3], look: [-1.75, -1.12, 0.72], frame: [1.5, 0.62], sheets: [] }, // further back: the whole shelf fits an upright screen
  monitor: facing(["monitor"], 1.5, [1.06, 0.71], 3),
  tablet: facing(["tablet"], 1.1, [0.35, 0.53]),
  cv: facing(["cv"], 1.15, [0.62, 0.47], 0, [0.03, 0, 0]),
  "cv-top": facing(["cv"], 1.15, [0.33, 0.24], 0, [0, 0, 0], 0.095),
  "cv-low": facing(["cv"], 1.15, [0.33, 0.24], 0, [0, 0, 0], -0.095),
  "cv-tall": facing(["cv"], 1.15, [0.335, 0.47]),
  letter: facing(["letter"], 0.95, [0.6, 0.395], 4, [-0.03, 0, 0]),
  "letter-top": facing(["letter"], 0.95, [0.28, 0.2], 0, [0, 0, 0], 0.075),
  "letter-low": facing(["letter"], 0.95, [0.28, 0.2], 0, [0, 0, 0], -0.075),
  "letter-tall": facing(["letter"], 0.95, [0.288, 0.42]),
  lights: { pos: [-0.12, 1.05, 1.5], look: [-0.25, 2.05, 1.46], frame: [0.62, 0.78], sheets: [] },
} satisfies Record<string, View>;
export type ViewId = keyof typeof VIEWS;

/** What each stop of the tour shows, step by step. Tall screens read one sheet at a time, short ones half a sheet. */
/** `page`: which spread of the journal is open. */
export type Step = { stop: StopId; view: ViewId; slide?: number; page?: number };
const PROJECTS = 6;
const slides = (view: ViewId): Step[] => Array.from({ length: PROJECTS }, (_, slide) => ({ stop: "projects", view, slide }));
export type Shape = "wide" | "tall" | "short";
export const TOUR: Record<Shape, Step[]> = {
  wide: [
    { stop: "home", view: "home" }, { stop: "about", view: "journal", page: 0 }, { stop: "about", view: "journal", page: 1 }, { stop: "skills", view: "board" }, { stop: "skills", view: "books" },
    ...slides("monitor"), { stop: "resume", view: "cv" }, { stop: "contact", view: "letter" },
  ],
  tall: [
    { stop: "home", view: "home-tall" }, ...[0, 1].flatMap((page): Step[] => [{ stop: "about", view: "journal-l", page }, { stop: "about", view: "journal-r", page }]),
    { stop: "skills", view: "board-l" }, { stop: "skills", view: "board-r" }, { stop: "skills", view: "books-tall" },
    ...slides("tablet"), { stop: "resume", view: "cv-tall" }, { stop: "contact", view: "letter-tall" },
  ],
  short: [
    { stop: "home", view: "home" }, ...[0, 1].flatMap((page): Step[] => [{ stop: "about", view: "journal-top", page }, { stop: "about", view: "journal-low", page }]),
    { stop: "skills", view: "board-top" }, { stop: "skills", view: "board-low" }, { stop: "skills", view: "books" }, ...slides("monitor"),
    { stop: "resume", view: "cv-top" }, { stop: "resume", view: "cv-low" }, { stop: "contact", view: "letter-top" }, { stop: "contact", view: "letter-low" },
  ],
};

/** Prints on the pegboard over the bed, one per project in the order of the site. */
export type Photo = `photo-${0 | 1 | 2 | 3 | 4 | 5}`;
/** Things that only answer to the hand: they move, nothing opens (the sign also leads to the journal). */
export type Toy = "curtains" | "tomes" | "keyboard" | "mouse" | "slippers" | "coupe" | "truck" | "sign";
/** Clickable volumes (Blender space, min/max). */
export type TargetId = Exclude<StopId, "home"> | Toy | "cat" | "cat2" | Photo | "vinyl" | "pendant" | "floor" | "orb" | "chair" | "neon" | "sun-0" | Mood;
export const TARGETS = data.targets as unknown as Record<Exclude<TargetId, "truck" | "sign">, [XYZ, XYZ]>;
export const LAMP_CHANNEL: Partial<Record<TargetId, Channel>> = { pendant: "pendant", floor: "floor", orb: "orb", neon: "led" };

type Lights = Record<Channel, [hex: string, power: number]>;
/** `day`: 1 hides the stars. `sky`: top and horizon, also seen through the window. `read`: colour of a sheet under the reading light. */
/** Sunset lamp in every light: [core, ring] of the disc it throws on the wall. With the room off it starts off, but still answers a tap. */
export const SUNSETS: Record<Mood, { power: number; discs: [core: string, ring: string][] }> = {
  warm: { power: 0.85, discs: [["#ff2f6d", "#ffd23a"]] },
  purple: { power: 0.9, discs: [["#5a2bff", "#ff5ad0"]] },
  white: { power: 0.7, discs: [["#ffb58a", "#ff9fc0"]] },
  cyber: { power: 0.95, discs: [["#6a22ff", "#c8ff2a"]] },
  off: { power: 0, discs: [["#5a2bff", "#c8ff2a"]] },
};
export const MOODS: Record<Mood, { lights: Lights; day: number; exposure: number; sky: [string, string]; read: string }> = {
  warm: {
    day: 0.45, exposure: 1, sky: ["#d9562a", "#ffb46a"], read: "#ffe9c8",
    lights: { pendant: ["#ff6a1c", 1.15], floor: ["#ff4a08", 2.0], orb: ["#ff4205", 2.2], led: ["#ff5a14", 1.4], window: ["#ffbe92", 0.55], fairy: ["#ff8426", 1.4] },
  },
  purple: {
    day: 0, exposure: 1, sky: ["#1d1050", "#7a48c8"], read: "#efe2ff",
    lights: { pendant: ["#8a4dff", 0.95], floor: ["#b04dff", 1.3], orb: ["#ff6a5a", 1.0], led: ["#7a4dff", 1.5], window: ["#b49cff", 0.42], fairy: ["#ffa8ea", 0.8] },
  },
  white: {
    day: 1, exposure: 1, sky: ["#8fb4dc", "#dcebf5"], read: "#fffdf6",
    lights: { pendant: ["#fff0dc", 0.35], floor: ["#ffe4c4", 0.35], orb: ["#ffe0b8", 0.35], led: ["#fff4ea", 0.35], window: ["#fff8ee", 1.12], fairy: ["#ffe6b0", 0.4] },
  },
  cyber: {
    day: 0, exposure: 1, sky: ["#1a0b3c", "#d8486e"], read: "#ffe6ee",
    lights: { pendant: ["#7a34ff", 0.42], floor: ["#ff4808", 2.3], orb: ["#ff4205", 2.1], led: ["#8a3cff", 2.1], window: ["#d08cff", 0.42], fairy: ["#ff8a48", 0.9] },
  },
  off: {
    day: 0, exposure: 1, sky: ["#0b1230", "#36508c"], read: "#e2eaff",
    lights: { pendant: ["#000000", 0], floor: ["#000000", 0], orb: ["#000000", 0], led: ["#6a8cff", 0.12], window: ["#8aa4f0", 0.3], fairy: ["#000000", 0] },
  },
};
