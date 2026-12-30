import type { Mode, Mood } from "../i18n";
import type { World, Insets } from "./world/world";
import { tally } from "./tally";
import { HOTSPOTS, SURFACES, SWITCH, TARGETS, TOUR, VIEWS, type Shape, type Step, type StopId, type SurfaceId, type TargetId, type View, type XYZ } from "./world/config";

const root = document.documentElement;
const $ = <T extends Element = HTMLElement>(s: string, el: ParentNode = document) => el.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, el: ParentNode = document) => [...el.querySelectorAll<T>(s)];
const store = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

const state = { mode: (root.dataset.mode ?? "scroll") as Mode, mood: (root.dataset.mood ?? "off") as Mood, at: "home" as StopId, sub: 0, isNew: root.classList.contains("is-new") };
let world: World | null = null;
let booting: Promise<void> | null = null;
let music: import("./world/audio").Lofi | null = null;
let page = new AbortController();
let opener: HTMLElement | null = null;

let loading = root.classList.contains("is-loading"); // the first screen, only once per visit
const syncRoot = () => { root.classList.add("js"); root.classList.toggle("is-loading", loading); $$("body > :not(.loader, script)").forEach((e) => (e.inert = loading)); root.classList.toggle("is-ready", !!world); root.dataset.mode = state.mode; root.dataset.mood = state.mood; root.dataset.at = state.at; };
const say = (t: string) => { const s = $("[data-status]"); if (s) s.textContent = t; };

// ------------------------------------------------------------------ 3D, loaded on demand
function progress(p: number) {
  $$<HTMLProgressElement>("progress").forEach((b) => (b.value = p));
  if (loading) { goal = Math.floor(p * PIECES + 1e-6); furnish(); }
}
/** The drawing of components/Loader.astro: one piece at a time, however fast the files arrive. The last one is the light. */
const PIECES = 7;
let goal = 0, placed = 0, pacing = 0;
function furnish() {
  $$("[data-piece]").forEach((g) => g.classList.toggle("is-in", +g.dataset.piece! <= placed));
  $(".loader")?.classList.toggle("is-lit", placed === PIECES);
  if (pacing || placed >= goal) return;
  pacing = window.setTimeout(() => { pacing = 0; placed++; furnish(); if (placed === PIECES) setTimeout(enter, 700); }, 130);
}
/** From the first screen into the page: the curtain goes up (html.is-entering in global.css, 1.2 s) and then the welcome comes in. */
function enter() {
  if (!loading) return;
  loading = false; root.classList.add("is-entering"); syncRoot();
  dispatchEvent(new Event("resize")); // the scrollbar is back
  setTimeout(() => { if (state.isNew && state.mode !== "simple") openWelcome(); }, 1000);
  setTimeout(() => root.classList.remove("is-entering"), 1200);
}
function boot() {
  return (booting ??= (async () => {
    const canvas = $<HTMLCanvasElement>("#room")!;
    try {
      const { World } = await import("./world/world");
      const w = new World(canvas); w.mood = state.mood;
      await w.load((p) => progress(p * 0.9)); // the rest is the first frame
      world = w; w.onPick = pick; w.onFrame = frame;
      w.onHover = (id) => { canvas.classList.toggle("is-hot", !!id); $$("[data-spot]").forEach((b) => b.classList.toggle("is-hot", b.dataset.spot === id)); };
      w.setMood(state.mood); applyMode(); layout(); if (state.mode === "explore") go(state.at, state.sub, false); else update(true); if (state.mode !== "simple") w.start(); syncRoot(); progress(1);
      const urls: string[] = JSON.parse(canvas.dataset.screens!);
      const idle = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 300));
      idle(() => w.loadScreens(urls).then(() => setInterval(() => { if (state.mode !== "simple" && !/^(monitor|tablet)$/.test(w.view) && !document.hidden) w.nextProject(urls.length); }, 4500)));
    } catch (err) {
      console.error("3D room unavailable", err);
      say($("[data-status]")?.dataset.unavailable ?? "");
      closeWelcome(); setMode("simple", false);
    }
  })());
}

// ------------------------------------------------------------------ choices
/** Plain page: the photograph in use stays until the one with the new light is ready, then the new one fades in over it. */
function relight(from: Mood, to: Mood) {
  $$("[data-pic]").forEach(async (pic) => {
    const of = (m: string) => $<HTMLImageElement>(`[data-lit="${m}"]`, pic)!, all = $$<HTMLImageElement>("[data-lit]", pic);
    if (state.mode !== "simple") { pic.classList.remove("is-set"); all.forEach((i) => i.classList.remove("is-on", "is-under")); return; } // out of sight: the stylesheet picks the light
    if (!pic.classList.contains("is-set")) { pic.classList.add("is-set"); of(from).classList.add("is-on"); }
    const next = of(to); next.loading = "eager"; await next.decode().catch(() => {});
    if (state.mood !== to || next.classList.contains("is-on") || !pic.classList.contains("is-set")) return; // another light was picked meanwhile
    all.forEach((i) => { i.classList.toggle("is-under", i.classList.contains("is-on")); i.classList.toggle("is-on", i === next); });
    next.addEventListener("animationend", () => { if (next.classList.contains("is-on")) all.forEach((i) => i.classList.remove("is-under")); }, { once: true });
  });
}
function setMood(m: Mood, save = true) {
  state.mood = m; if (save) store.set("room:mood", m);
  if (m !== root.dataset.mood) relight(root.dataset.mood as Mood, m); root.dataset.mood = m; world?.setMood(m);
  $$<HTMLInputElement>("[data-mood-input]").forEach((i) => (i.checked = i.value === m));
}
function setMode(m: Mode, save = true) {
  const from = state.at;
  state.mode = m; if (save) store.set("room:mode", m);
  if (m !== "simple") boot();
  root.dataset.mode = m; applyMode(); layout();
  if (m === "simple") enter();
  if (m === "explore") { scrollTo({ top: 0, behavior: "instant" }); go("home", 0, false); return; }
  if (from !== "home" && from !== "lights") $("#" + from)?.scrollIntoView({ behavior: "instant" }); else scrollTo({ top: 0, behavior: "instant" });
  update(true);
}
function applyMode() {
  $$<HTMLInputElement>("[data-mode-input]").forEach((i) => (i.checked = i.value === state.mode));
  hang();
  if (!world) return;
  if (state.mode === "simple") return world.stop();
  world.mode = state.mode; world.resetZoom(); world.resize(); world.start();
}

// ------------------------------------------------------------------ the controls, on boards that hang inside the scene
const learned = new Set<string>(); // what the visitor has already tried
let sign: HTMLElement | null = null, scrawl: HTMLElement | null = null;
/** The boards are part of the 3D scene (world/boards.ts): under the cloud where there is free sky for them, or else in a row that comes down from the top edge. The HTML says the same to screen readers. */
const fromCloud = () => innerWidth / innerHeight >= 1.5;
function hang() {
  sign = $("[data-sign]"); scrawl = $("[data-scrawl]"); if (!sign) return;
  if (scrawl) scrawl.dataset.side = shape === "tall" ? "top" : "right";
  ticks();
}
function ticks() {
  const free = $$(".board--free").filter((b) => getComputedStyle(b).display !== "none");
  $$("[data-learn]").forEach((b) => b.classList.toggle("is-learned", learned.has(b.dataset.learn!)));
  const done = state.mode === "explore" && free.length > 0 && free.every((b) => learned.has(b.dataset.learn!)), boards = state.mode === "scroll" ? $$(".board--scroll") : free; sign?.classList.toggle("is-done", done); // nothing left to teach: up it goes
  if (!world || state.mode === "simple") return; if (!fromCloud()) return void world.boards.paintRow(boards, world.reduced);
  const i = insets({ stop: "home" }), metre = 0.93 * Math.min((innerHeight - i.t - i.b + hidden) / 6.2, innerWidth / 6.9); // pixels, at the cloud
  world.boards.paint(boards, Math.max(1, Math.min(1.75, 112 / metre)), (innerWidth + i.l) / 2 / metre - 4.8); world.boards.reel(done, world.reduced);
}
function learn(id: "tap" | "drag" | "walk" | "zoom") { if (state.mode !== "explore" || learned.has(id)) return; learned.add(id); ticks(); }
function swing() {
  if (!world) return;
  world.boards.away = state.at !== "home" || (state.mode === "explore" && world.zoomed);
  if (scrawl && state.at === "lights") { const p = world.toScreen(SWITCH[scrawl.dataset.side === "top" ? "top" : "side"]); scrawl.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`; }
}

// ------------------------------------------------------------------ sheets: HTML lying on the objects of the room
type Sheet = { el: HTMLElement; id: SurfaceId; px: [number, number]; on: boolean; until: number };
let sheets: Sheet[] = [];
let slides: HTMLElement[] = [];
let shape: Shape = "wide";
let hidden = 0; // part of the canvas under a collapsing mobile URL bar
const tour = () => TOUR[shape];
const stepsOf = (stop: StopId) => tour().filter((s) => s.stop === stop);

function layout() {
  const W = innerWidth, H = innerHeight; shape = W / H < 0.9 ? "tall" : H < 500 ? "short" : "wide";
  root.dataset.shape = shape;
  hidden = Math.max(0, ($("#room")?.clientHeight ?? H) - H);
  sheets = $$("[data-surface]").map((el) => {
    const id = (shape === "tall" && el.dataset.tall ? el.dataset.tall : el.dataset.surface) as SurfaceId, px: [number, number] = shape === "short" && id === "monitor" ? [600, 400] : [...SURFACES[id].px];
    el.style.width = state.mode === "simple" ? "" : px[0] + "px"; el.style.height = state.mode === "simple" ? "" : px[1] + "px";
    if (state.mode === "simple") { el.style.transform = ""; el.inert = false; el.classList.remove("is-on"); }
    return { el, id, px, on: false, until: 0 };
  });
  slides = $$("[data-slide]"); if (state.mode === "simple") slides.forEach((s) => (s.inert = false));
  shown = null; leaves(); measure(); hang();
}
/** Which sheets can be read right now. In explore mode everything else is out of the tab order. */
let shown: Step | null | undefined = null;
function show(step: Step | undefined) {
  if (step === shown) return; const first = shown === null; shown = step;
  const on = step ? (VIEWS[step.view] as View).sheets : [], strict = state.mode === "explore";
  for (const s of sheets) {
    const was = s.on; s.on = on.includes(s.id); s.el.classList.toggle("is-on", s.on); s.el.inert = strict && !s.on;
    if (was && !s.on) s.until = performance.now() + 500;
  }
  if (step?.slide === undefined) { if (strict || first) slides.forEach((s) => (s.inert = strict)); return; }
  slides.forEach((s, i) => { const cur = i === step.slide; if (!cur && s.classList.contains("is-cur")) $$<HTMLDetailsElement>("details", s).forEach((d) => (d.open = false)); s.classList.toggle("is-cur", cur); s.inert = strict && !cur; });
  world?.setProject(step.slide);
}
/** Plain page: one project at a time on the monitor. */
function showProject(n: number) {
  $$("[data-pick]").forEach((b, i) => b.setAttribute("aria-pressed", String(i === n)));
  $$("[data-slide]").forEach((s, i) => { s.classList.toggle("is-picked", i === n); if (i !== n) $$<HTMLDetailsElement>("details", s).forEach((d) => (d.open = false)); });
}
/** The journal has two spreads: the text fades, the 3D page swings over and the other text comes up. */
let spread = 0, turning = 0;
function leaves() { $$("[data-leaf]").forEach((l) => { const cur = Number(l.dataset.leaf) === spread; l.classList.toggle("is-cur", cur); l.inert = state.mode === "explore" && !cur; }); }
function turn(n: number | undefined) {
  if (n === undefined || n === spread) return; const dir = n - spread; spread = n; clearTimeout(turning);
  if (!world || world.reduced) { root.classList.remove("is-turning"); return leaves(); }
  root.classList.add("is-turning"); world.turnPage(dir);
  turning = window.setTimeout(() => { leaves(); turning = window.setTimeout(() => root.classList.remove("is-turning"), 380); }, 320);
}
/** The corner of a page: on to the first sheet of the next spread, or back to the last one of the previous. */
function flip(to: number) {
  const list = stepsOf("about"), i = to > spread ? list.findIndex((s) => s.page === to) : list.findLastIndex((s) => s.page === to); if (i < 0) return;
  if (state.mode === "explore") go("about", i, false); else scrollTo({ top: marks[tour().indexOf(list[i])], behavior: "instant" });
}
function glue() {
  const now = performance.now();
  for (const s of sheets) if (s.on || s.until > now) { const m = world!.project3d(s.id, s.px); if (m) s.el.style.transform = m; }
}
const DOCK = 85; // height of the bar with the sections, on upright screens
const ROW = 58; // the arrows and the settings button right above it
function insets(step: { stop: StopId }): Insets {
  const small = shape === "short", none = { l: 0, r: 0 };
  if (step.stop === "home" && shape === "tall") { // the island halfway between the boards and the dock; it hangs 0.19 W below the point the camera looks at, and its roof 0.41 W above
    const W = innerWidth, H = innerHeight, y = Math.max((170 + H - DOCK) / 2 - 0.19 * W, 182 + 0.41 * W);
    return { ...none, t: Math.min(168, 2 * y - H + DOCK), b: DOCK + hidden };
  }
  if (step.stop === "home") return { l: small ? Math.max(0, Math.min(100, 800 - innerWidth)) : 0, r: 0, t: small ? 48 : fromCloud() ? 60 : 168, b: (small ? 8 : 28) + hidden }; // room for the boards: under the menu, or beside the house on small phones lying down
  if (shape === "tall" && step.stop !== "lights") return { ...none, t: 14, b: DOCK + ROW + hidden };
  if (state.mode === "explore") return { ...none, t: small ? 8 : step.stop === "lights" && shape === "tall" ? 160 : 76, b: small ? 60 : 84 };
  return { ...none, t: small ? 8 : 76, b: (small ? 60 : 24) + hidden };
}

// ------------------------------------------------------------------ explore mode
function go(id: StopId, sub = 0, focus = true) {
  const prev = state.at, list = stepsOf(id), step: Step = id === "lights" ? { stop: "lights", view: "lights" } : list[Math.max(0, Math.min(list.length - 1, sub))];
  state.at = id; state.sub = Math.max(0, list.indexOf(step)); root.dataset.at = id; root.classList.toggle("has-steps", list.length > 1);
  $$<HTMLButtonElement>("[data-step]").forEach((b) => { const n = state.sub + Number(b.dataset.step); b.disabled = n < 0 || n >= list.length; });
  world?.setView(step.view, step.view, 0, insets(step)); turn(step.page); if (id === "projects") world?.work();
  const token = step, near = id === prev && !!shown && shown.view === step.view;
  if (near || !world || world.reduced) show(step); else { show(undefined); setTimeout(() => { if (stepNow() === token) show(step); }, 420); }
  current = step; pager(step); markNav(id);
  history.replaceState(history.state, "", id === "home" || id === "lights" ? location.pathname : "#" + id);
  if (!focus || id === prev) return;
  if (id === "home") { (opener ?? $(`[data-spot="${prev}"]`))?.focus({ preventScroll: true }); opener = null; }
  else if (id === "lights") $("[data-leave]")?.focus({ preventScroll: true });
  else { const h = $("#" + id + " h2")!, sheet = h.closest<HTMLElement>(".sheet"); if (sheet) sheet.inert = false; h.focus({ preventScroll: true }); }
}
let current: Step | null = null;
const stepNow = () => (state.mode === "explore" ? current : null);
const move = (d: number) => { const n = state.sub + d; if (state.at !== "home" && state.at !== "lights" && n >= 0 && n < stepsOf(state.at).length) go(state.at, n, false); };
function pick(id: TargetId) {
  if (!world) return; learn("tap");
  switch (id) {
    case "cat": case "cat2": { world.petCat(id); music?.purr(); const [a, b] = TARGETS[id]; return bubble([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, b[2] + 0.04]); }
    case "photo-0": case "photo-1": case "photo-2": case "photo-3": case "photo-4": case "photo-5": return openProject(+id.slice(6));
    case "vinyl": return void toggleMusic();
    case "pendant": case "floor": case "orb": case "neon": case "sun-0": world.poke(id, 1); return world.toggleLamp(id);
    case "chair": return world.spinChair();
    case "curtains": case "tomes": case "keyboard": case "mouse": case "slippers": case "coupe": case "truck": return world.poke(id);
    case "sign": world.poke(id); return state.mode === "explore" ? go("about") : $("#about")?.scrollIntoView();
    case "warm": case "purple": case "white": case "cyber": case "off": return setMood(id);
    case "lights":
      if (state.mode === "explore") return go("lights");
      { const all: Mood[] = ["warm", "purple", "white", "cyber", "off"]; return setMood(all[(all.indexOf(state.mood) + 1) % all.length]); }
    default: return state.mode === "explore" ? go(id) : $("#" + id)?.scrollIntoView();
  }
}
/** A print on the pegboard opens its own project. */
function openProject(i: number) {
  if (state.mode === "explore") return go("projects", i);
  const n = tour().findIndex((s) => s.stop === "projects" && s.slide === i); if (n >= 0) scrollTo({ top: marks[n], behavior: "instant" });
}
let line = 0;
function bubble(at: XYZ) {
  const b = $("[data-bubble]"); if (!b || !world) return;
  const lines: string[] = JSON.parse(b.dataset.lines!), p = world.toScreen(at);
  b.textContent = lines[line++ % lines.length]; b.style.transform = `translate(${p.x}px, ${p.y - 20}px)`;
  b.classList.remove("is-on"); void b.offsetWidth; b.classList.add("is-on");
}
async function toggleMusic() {
  music ??= new (await import("./world/audio")).Lofi();
  const on = await music.toggle(); world?.setMusic(on);
  $$("[data-music]").forEach((b) => { b.setAttribute("aria-pressed", String(on)); b.textContent = on ? b.dataset.on! : b.dataset.off!; });
}

// ------------------------------------------------------------------ scroll mode: page position -> camera
let marks: number[] = []; // scroll position where each step sits still
function measure() {
  const stops = $$("[data-stop]"); if (state.mode !== "scroll") { root.classList.remove("is-snap"); stops.forEach((s) => (s.style.height = "")); return; }
  const vh = innerHeight, snap = shape !== "wide", len = (s: Step) => vh * (snap ? 0.7 : s.slide === undefined ? 1 : 0.75); marks = []; here = null;
  stops.forEach((el, i) => { const l = stepsOf(el.id as StopId); el.style.height = Math.max(i === stops.length - 1 ? (l.length - 1) * vh + vh : 0, l.reduce((a, s) => a + len(s), 0)) + "px"; });
  for (const el of stops) { let y = el.getBoundingClientRect().top + scrollY; for (const s of stepsOf(el.id as StopId)) { marks.push(y); y += len(s); } }
  root.classList.toggle("is-snap", snap); $$(".snap").forEach((e) => e.remove()); if (!snap) return;
  const main = $("#main")!, top = main.getBoundingClientRect().top + scrollY; // one resting place per step: a swipe always ends on a whole sheet
  main.append(...marks.map((y) => { const e = document.createElement("i"); e.className = "snap"; e.style.top = y - top + "px"; return e; }));
}
function update(jump = false) {
  if (state.mode !== "scroll" || !marks.length) return;
  const T = tour(), y = scrollY + 1; let i = 0; while (i < marks.length - 1 && y >= marks[i + 1]) i++;
  const a = T[i], b = T[i + 1] as Step | undefined, f = b ? (y - marks[i]) / (marks[i + 1] - marks[i]) : 0, same = b?.view === a.view;
  let t = Math.min(1, Math.max(0, (f - 0.2) / 0.6)); t = t * t * (3 - 2 * t);
  const cur = t > 0.5 && b ? b : a; state.at = cur.stop; root.dataset.at = cur.stop;
  show(same || !b || world?.reduced ? cur : t < 0.12 ? a : t > 0.88 ? b : undefined);
  if (world) {
    if (same || !b || t === 0 || world.reduced) world.setView(cur.view, cur.view, 0, insets(cur)); // reduced motion: cuts, no travelling
    else { const A = insets(a), B = insets(b), m = (k: keyof Insets) => A[k] + (B[k] - A[k]) * t; world.setView(a.view, b.view, t, { l: m("l"), r: m("r"), t: m("t"), b: m("b") }); }
    if (jump) world.jump();
  }
  turn(cur.page); pager(cur); markNav(cur.stop);
}
/** Small screens: "2 / 6" and two arrows that go on through the whole tour, section after section. */
let here: Step | null = null;
function pager(step: Step) {
  if (step === here) return; here = step; const list = stepsOf(step.stop), i = tour().indexOf(step), c = $("[data-count]");
  if (c) c.textContent = list.length > 1 ? `${list.indexOf(step) + 1} / ${list.length}` : "";
  $$<HTMLButtonElement>("[data-hop]").forEach((b) => (b.disabled = i < 0 || !tour()[i + Number(b.dataset.hop)]));
}
function hop(d: number) {
  const i = here ? tour().indexOf(here) + d : -1, to = tour()[i]; if (!to) return;
  if (state.mode === "explore") go(to.stop, stepsOf(to.stop).indexOf(to), false); else scrollTo({ top: marks[i], behavior: world?.reduced ? "instant" : "smooth" });
}
/** On a phone the breakdown of a project opens as a sheet of its own instead of inside the little tablet. */
function read(d: HTMLDetailsElement) {
  const r = $<HTMLDialogElement>("[data-reader]")!, body = $("[data-reader-body]")!;
  $("#reader-title")!.textContent = $("h3", d.closest(".slide")!)!.textContent;
  body.replaceChildren(...[...d.children].filter((c) => c.tagName !== "SUMMARY").map((c) => c.cloneNode(true))); r.showModal(); r.scrollTop = 0;
}
/** Keyboard focus landing on a sheet that is not in view: take the reader there. */
function reveal(el: Element) {
  const sheet = sheets.find((s) => s.el.contains(el)); if (!sheet || state.mode !== "scroll") return;
  const slide = el.closest<HTMLElement>("[data-slide]")?.dataset.slide, leaf = el.closest<HTMLElement>("[data-leaf]")?.dataset.leaf;
  const i = tour().findIndex((s) => (VIEWS[s.view] as View).sheets.includes(sheet.id) && (slide === undefined || s.slide === Number(slide)) && (leaf === undefined || s.page === Number(leaf)));
  if (i >= 0 && tour()[i] !== shown) scrollTo({ top: marks[i], behavior: "instant" });
}
let marked = "";
function markNav(id: string) { if (id === marked) return; marked = id; $$<HTMLAnchorElement>("[data-nav]").forEach((a) => (!a.classList.contains("btn") && a.hash === "#" + id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"))); }

// ------------------------------------------------------------------ per frame: labels follow their objects
let spots: { el: HTMLElement; id: Exclude<StopId, "home">; w: number }[] = [];
function frame() {
  glue(); swing();
  if (state.mode !== "explore" || state.at !== "home" || !world) return;
  const W = innerWidth, near = world.zoomed, placed: { x: number; y: number; w: number }[] = [];
  for (const s of spots) {
    s.w ||= s.el.offsetWidth; const p = world.toScreen(HOTSPOTS[s.id]);
    const out = near && (p.x < 0 || p.x > W || p.y < 60 || p.y > innerHeight - 60); s.el.classList.toggle("is-out", out); if (out) continue; // zoomed in: only what is on screen keeps its label
    const x = Math.max(8, Math.min(W - s.w - 8, p.x - s.w / 2)); let y = Math.max(72, Math.min(innerHeight - 120, p.y - 22));
    for (const o of placed) if (Math.abs(o.y - y) < 50 && x < o.x + o.w + 6 && o.x < x + s.w + 6) y = o.y + (y >= o.y ? 52 : -52); // never overlap on narrow screens
    placed.push({ x, y, w: s.w }); s.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  }
}

// ------------------------------------------------------------------ welcome
function openWelcome() { const d = $<HTMLDialogElement>("#welcome"); if (d && !d.open) d.showModal(); }
function closeWelcome() {
  const d = $<HTMLDialogElement>("#welcome"); if (!d?.open) return;
  d.classList.add("is-leaving"); setTimeout(() => { d.close(); d.classList.remove("is-leaving"); }, world?.reduced ? 0 : 430);
}
function choose(m: Mode) {
  const picked = $<HTMLInputElement>('#welcome [data-mood-input]:checked')?.value as Mood | undefined;
  state.isNew = false; root.classList.remove("is-new"); closeWelcome();
  setMode(m); setTimeout(() => setMood(picked ?? "warm"), picked ? 0 : 350);
}

// ------------------------------------------------------------------ wiring, once per document (language switches swap it)
function setup() {
  page.abort(); page = new AbortController(); const o = { signal: page.signal }, passive = { ...o, passive: true };
  marked = ""; here = null; syncRoot();
  spots = $$("[data-spot]").map((el) => ({ el, id: el.dataset.spot as Exclude<StopId, "home">, w: 0 }));
  document.fonts.ready.then(() => { spots.forEach((s) => (s.w = 0)); hang(); });
  $$<HTMLInputElement>("[data-mood-input]").forEach((i) => { i.checked = !state.isNew && i.value === state.mood; i.addEventListener("change", () => setMood(i.value as Mood, !state.isNew), o); });
  $$<HTMLInputElement>("[data-mode-input]").forEach((i) => i.addEventListener("change", () => setMode(i.value as Mode), o));
  $$("[data-choose]").forEach((b) => b.addEventListener("click", () => choose(b.dataset.choose as Mode), o));
  $("#welcome")?.addEventListener("cancel", (e) => { e.preventDefault(); choose("scroll"); }, o);
  $$("[data-music]").forEach((b) => { if (music?.playing) { b.textContent = b.dataset.on!; b.setAttribute("aria-pressed", "true"); } b.addEventListener("click", toggleMusic, o); });
  spots.forEach(({ el, id }) => {
    el.addEventListener("click", () => { opener = el; learn("tap"); go(id); }, o);
    el.addEventListener("pointerenter", () => world?.hover(id), o); el.addEventListener("pointerleave", () => world?.hover(null), o);
    el.addEventListener("focus", () => world?.hover(id), o); el.addEventListener("blur", () => world?.hover(null), o);
  });
  $$("[data-hop]").forEach((b) => b.addEventListener("click", () => hop(Number(b.dataset.hop)), o));
  $$<HTMLAnchorElement>("[data-tab]").forEach((a) => a.addEventListener("click", (e) => { // straight there, without flying over everything in between
    if (state.mode === "scroll") { e.preventDefault(); scrollTo({ top: marks[tour().findIndex((s) => "#" + s.stop === a.hash)], behavior: "instant" }); }
  }, o));
  $$(".case > summary").forEach((s) => s.addEventListener("click", (e) => { if (shape === "wide" || state.mode === "simple") return; e.preventDefault(); read(s.parentElement as HTMLDetailsElement); }, o));
  $("[data-reader]")?.addEventListener("click", (e) => { const t = e.target as Element; if (t.matches("[data-reader]") || t.closest("[data-reader-close]")) (e.currentTarget as HTMLDialogElement).close(); }, o);
  $$("[data-leave]").forEach((b) => b.addEventListener("click", () => go("home"), o));
  $$<HTMLDetailsElement>(".case").forEach((d) => d.addEventListener("toggle", () => { // bring the breakdown into the screen
    const s = d.closest<HTMLElement>(".slide")!; if (state.mode !== "simple") s.scrollTo({ top: d.open ? d.offsetTop - 20 : 0, behavior: world?.reduced ? "instant" : "smooth" });
  }, o));
  $$("[data-pick]").forEach((b) => b.addEventListener("click", () => showProject(Number(b.dataset.pick)), o));
  $$("[data-flip]").forEach((b) => b.addEventListener("click", () => flip(Number(b.dataset.flip)), o));
  $$("[data-step]").forEach((b) => b.addEventListener("click", () => move(Number(b.dataset.step)), o));
  $("#main")?.addEventListener("focusin", (e) => { if ((e.target as Element).matches(":focus-visible")) reveal(e.target as Element); }, o);
  $("a[download]")?.addEventListener("click", () => tally("cv-descargado-" + root.lang), o);
  $("[data-copy]")?.addEventListener("click", async (e) => {
    const b = e.currentTarget as HTMLElement, label = $("span", b)!; if (b.classList.contains("is-done")) return; const old = label.textContent!; try { await navigator.clipboard.writeText(b.dataset.copy!); } catch { location.href = "mailto:" + b.dataset.copy; return; }
    label.textContent = b.dataset.done!; b.classList.add("is-done"); say(b.dataset.done!); tally("correo-copiado"); setTimeout(() => { label.textContent = old; b.classList.remove("is-done"); }, 2200);
  }, o);
  document.addEventListener("click", (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]'); if (!a) return;
    $<HTMLElement>("#settings:popover-open")?.hidePopover();
    if (state.mode !== "explore") return;
    e.preventDefault(); opener = a.closest("#settings") ? null : a; go((a.hash.slice(1) || "home") as StopId, 0);
  }, o);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && state.mode === "explore" && state.at !== "home" && !$("dialog[open], :popover-open")) go("home");
    if (state.mode === "explore" && (e.key === "ArrowRight" || e.key === "ArrowLeft") && !$("dialog[open], :popover-open")) move(e.key === "ArrowRight" ? 1 : -1);
    if (state.mode === "explore" && /^[-+=0]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !$("dialog[open], :popover-open")) { if (e.key === "0") world?.resetZoom(); else { learn("zoom"); world?.zoomBy(e.key === "-" ? 1.25 : 0.8); } }
  }, o);
  // WASD walks around in explore mode; by position on the keyboard, whatever its layout
  const held = new Set<string>(), walk = () => world?.steer(+held.has("KeyD") - +held.has("KeyA"), +held.has("KeyW") - +held.has("KeyS")), halt = () => { held.clear(); walk(); };
  document.addEventListener("keydown", (e) => {
    if (!/^Key[WASD]$/.test(e.code) || state.mode !== "explore" || e.ctrlKey || e.metaKey || e.altKey || $("dialog[open], :popover-open")) return;
    held.add(e.code); walk(); learn("walk");
  }, o);
  document.addEventListener("keyup", (e) => { if (held.delete(e.code)) walk(); }, o);
  addEventListener("blur", halt, o); page.signal.addEventListener("abort", halt);
  $$("[data-lang], .welcome__lang").forEach((a) => a.addEventListener("click", () => { langY = scrollY; }, o));

  // the room itself: tap, hover and drag
  let down: { x: number; y: number; px: number; py: number; moved: boolean } | null = null;
  const free = (t: EventTarget | null) => !(t as Element)?.closest?.("a, button, input, label, dialog, .settings, .bar, .steer, .sheet.is-on"), canvas = $("#room")!;
  const fingers = new Map<number, { x: number; y: number }>(); // two of them pinch
  addEventListener("pointermove", (e) => {
    if (!world || state.mode === "simple") return;
    if (fingers.has(e.pointerId)) {
      const span = () => { const [a, b] = [...fingers.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }, was = fingers.size === 2 ? span() : null;
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (was) { const now = span(); down = null; if (now.d > 10) { if (Math.abs(now.d - was.d) > 1) learn("zoom"); world.zoomBy(was.d / now.d, now.x, now.y); } return; }
    }
    if (e.pointerType !== "touch") world.setPointer((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    if (down && state.mode === "explore") {
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { down.moved = true; learn("drag"); canvas.classList.add("is-drag"); }
      if (down.moved) { const k = 2.1 / innerHeight; world.look((e.clientX - down.px) * k, (e.clientY - down.py) * k * 0.6); }
      down.px = e.clientX; down.py = e.clientY;
    } else if (e.pointerType !== "touch") { if (free(e.target)) world.hover(world.pick(e.clientX, e.clientY)); else if (!(e.target as Element).closest("[data-spot]")) world.hover(null); }
  }, passive);
  addEventListener("pointerdown", (e) => { if (e.pointerType === "touch" && state.mode === "explore") fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); down = fingers.size > 1 ? null : free(e.target) && e.button === 0 ? { x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, moved: false } : null; }, passive);
  addEventListener("pointerup", (e) => {
    fingers.delete(e.pointerId);
    canvas.classList.remove("is-drag"); const d = down; down = null;
    if (!d || d.moved || !world || state.mode === "simple" || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) return;
    const id = world.pick(e.clientX, e.clientY); if (id && id !== state.at) pick(id);
  }, passive);
  addEventListener("wheel", (e) => { // the wheel brings the room closer; a long breakdown on the monitor still scrolls
    const el = e.target as Element, text = el.closest<HTMLElement>(".slide.is-cur"); if (state.mode !== "explore" || e.ctrlKey || el.closest("dialog, .settings") || (text && text.scrollHeight > text.clientHeight + 2)) return;
    learn("zoom"); world?.zoomBy(Math.exp(Math.max(-0.3, Math.min(0.3, e.deltaY * (e.deltaMode ? 33 : 1) * 0.0016))), e.clientX, e.clientY);
  }, passive);
  let touch: { x: number; y: number } | null = null;
  addEventListener("touchstart", (e) => { touch = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, passive);
  addEventListener("touchend", (e) => {
    if (!touch || state.mode === "simple" || state.at === "home" || (state.mode === "scroll" && shape === "wide") || $("dialog[open], :popover-open")) return; const c = e.changedTouches[0], dx = c.clientX - touch.x;
    if (Math.abs(dx) > 55 && Math.abs(dx) > 1.6 * Math.abs(c.clientY - touch.y)) (shape === "wide" ? move : hop)(dx < 0 ? 1 : -1);
  }, passive);
  addEventListener("pointercancel", (e) => { fingers.delete(e.pointerId); down = null; canvas.classList.remove("is-drag"); }, passive);

  addEventListener("scroll", () => update(), passive);
  let lastW = innerWidth;
  addEventListener("resize", () => {
    if (state.mode === "scroll" && innerWidth === lastW && matchMedia("(pointer: coarse)").matches) return; // mobile URL bar showing and hiding
    const at = state.at, old = shape; lastW = innerWidth; world?.resize(); spots.forEach((s) => (s.w = 0)); layout();
    if (state.mode === "explore") go(at, old === shape ? state.sub : 0, false);
    else { if (old !== shape && state.mode === "scroll" && at !== "home") $("#" + at)?.scrollIntoView({ behavior: "instant" }); update(true); }
  }, passive);
  document.addEventListener("visibilitychange", () => { if (!world || state.mode === "simple") return; if (document.hidden) world.stop(); else world.start(); }, o);
  const clock = $("[data-clock]"), fmt = new Intl.DateTimeFormat(root.lang, { timeZone: "America/Mexico_City", hour: "numeric", minute: "2-digit" });
  const tick = () => { if (clock) clock.textContent = fmt.format(new Date()); }; tick(); const ti = setInterval(tick, 20000); page.signal.addEventListener("abort", () => clearInterval(ti));

  if (world) progress(1);
  applyMode(); layout();
  if (loading) furnish(); else if (state.isNew) openWelcome();
  if (state.mode === "explore") { const h = location.hash.slice(1); go(stepsOf(h as StopId).length ? (h as StopId) : state.at, state.sub, false); }
  else update(true);
}
let langY = 0;
document.addEventListener("astro:after-swap", () => { syncRoot(); layout(); if (state.mode !== "explore") scrollTo({ top: langY, behavior: "instant" }); });
document.addEventListener("astro:page-load", () => { setup(); if (state.mode !== "simple") boot(); });
if (import.meta.env.DEV) Object.assign(window, { __room: {
  get world() { return world; }, setMood, setMode, go,
  corners: (id: SurfaceId) => { const q = SURFACES[id]; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => world!.toScreen(q.c.map((c, i) => c + (q.r[i] * x * q.w) / 2 + (q.u[i] * y * q.h) / 2) as XYZ)); },
} });
