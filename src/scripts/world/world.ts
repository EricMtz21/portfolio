import {
  BufferAttribute, BufferGeometry, Box3, Color, Group, LinearFilter, LinearMipmapLinearFilter, MathUtils, Matrix4, Mesh, Plane,
  ACESFilmicToneMapping, PerspectiveCamera, PlaneGeometry, Points, Ray, Raycaster, Scene, ShaderMaterial, SRGBColorSpace, Texture,
  Vector2, Vector3, WebGLRenderer, type IUniform, type Object3D,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { gsap } from "gsap";
import type { Mood } from "../../i18n";
import {
  b2t, CHANNELS, LAMP_CHANNEL, LAMPS, LANTERN, MOODS, MUGS, PIVOTS, SUNSETS, SURFACES, TARGETS, VIEWS,
  type Channel, type SurfaceId, type TargetId, type View, type ViewId, type XYZ,
} from "./config";
import {
  createButtonMaterial, createDustMaterial, createEmissiveMaterial, createFanMaterial, createGlassMaterial, createHaloMaterial, createLensMaterial,
  createRoomMaterial, createScreenMaterial, createShared, createSkyMaterial, createSteamMaterial,
} from "./materials";
import { Boards } from "./boards";

export type Insets = { l: number; r: number; t: number; b: number };
type Pose = { x: number; y: number; z: number; yaw: number; pitch: number; dist: number; fw: number; fh: number };
const KEYS = ["x", "y", "z", "yaw", "pitch", "dist", "fov", "ox", "oy"] as const;
type Cam = Record<(typeof KEYS)[number], number>;

const v = (p: XYZ) => new Vector3(...b2t(p));
const CHILD_OF: Partial<Record<TargetId, TargetId>> = { cat: "about", cat2: "about", vinyl: "skills", orb: "contact", warm: "lights", purple: "lights", white: "lights", cyber: "lights", off: "lights",
  curtains: "about", keyboard: "projects", mouse: "projects", coupe: "skills" };
const MOOD_IDS: Mood[] = ["warm", "purple", "white", "cyber", "off"];

const HOVER: Partial<Record<TargetId, string[]>> = {
  cat: ["cat", "tail"], cat2: ["cat2", "tail2"], vinyl: ["vinyl", "tonearm"], skills: ["books"], projects: ["screen"], resume: ["clipboard"], contact: ["phone", "handset"],
  lights: ["switch"], pendant: ["E_pendant"], floor: ["E_floor"], orb: ["E_orb"], neon: ["E_neon"], "sun-0": ["E_sun_0", "sunlamp"], chair: ["chair"],
  curtains: ["curtain-l", "curtain-r"], tomes: ["tome-0", "tome-1", "tome-2", "tome-3"], mouse: ["mouse"], slippers: ["slide-0", "slide-1"], coupe: ["coupe"], truck: ["truck"], sign: ["sign"],
  warm: ["btn_warm"], purple: ["btn_purple"], white: ["btn_white"], cyber: ["btn_cyber"], off: ["btn_off"],
  ...Object.fromEntries(Array.from({ length: 6 }, (_, i) => ["photo-" + i, ["photo-" + i]])),
};

/** Irregular shapes outdoors: a box would catch half the field, so the pointer is tested against the model itself. */
const SHAPED = ["truck", "sign"] as const;
const SIDEWAYS = new Vector3(1, 0, -1).normalize(); // the sign swings on a bar that runs across the overview
/** Seconds each toy takes to wake up and to calm down after the pointer leaves: heavy things keep swinging. */
const CALM: Partial<Record<TargetId, number>> = { pendant: 1.6, sign: 1.1, "sun-0": 0.35, tomes: 0.22, curtains: 0.7, cat: 0.6, cat2: 0.6 };

const CLOCK = new Intl.DateTimeFormat("en-GB", { timeZone: "America/Mexico_City", hour: "2-digit", minute: "2-digit", second: "2-digit" });

/** Firefox (and Zen) clip glyphs drawn under a perspective matrix, so there the sheets are laid with a flat one. */
const FLAT = CSS.supports("-moz-appearance", "none"); // the engine itself, not its name: in the responsive view it says it is an iPhone

/** Critically damped spring: starts and stops softly and can be retargeted mid-flight. */
function damp(cur: Cam, vel: Cam, k: keyof Cam, to: number, time: number, dt: number) {
  const o = 2 / time, x = o * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), d = cur[k] - to, t = (vel[k] + o * d) * dt;
  vel[k] = (vel[k] - o * t) * e; cur[k] = to + (d + t) * e;
}

export class World {
  readonly renderer: WebGLRenderer;
  readonly camera = new PerspectiveCamera(50, 1, 0.1, 60);
  mode: "scroll" | "explore" = "scroll";
  onPick: (id: TargetId) => void = () => {};
  onHover: (id: TargetId | null) => void = () => {};
  onFrame: () => void = () => {};

  private scene = new Scene();
  private shared = createShared();
  boards!: Boards;
  private meshes = new Map<string, Mesh>();
  private pivots = new Map<string, Group>();
  private boxes = Object.entries(TARGETS).map(([id, [a, b]]) => ({ id: id as TargetId, box: new Box3().setFromPoints([v(a), v(b)]) }));
  private power = Object.fromEntries(CHANNELS.map((c) => [c, { on: 1, value: 0, color: new Color(0) }])) as Record<Channel, { on: number; value: number; color: Color }>;
  private boost = { neon: { value: 1 } };
  private dprU: IUniform<number> = { value: 1 };
  private screens: (Texture | null)[] = [];
  private screenAspect: number[] = [];
  private project = -1;
  private paper!: ShaderMaterial;
  private aspect: IUniform<number> = { value: 1 };

  private a: ViewId = "home";
  private b: ViewId = "home";
  private t = 0;
  private insets: Insets = { l: 0, r: 0, t: 0, b: 0 };
  private cur: Cam = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, dist: 1, fov: 50, ox: 0, oy: 0 };
  private vel: Cam = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, dist: 0, fov: 0, ox: 0, oy: 0 };
  private fresh = true;
  private pointer = new Vector2();
  private par = new Vector2();
  private orbit = { x: 0, y: 0, tx: 0, ty: 0 };
  private hovered: TargetId | null = null;
  private raycaster = new Raycaster();
  private size = { w: 1, h: 1 };
  private last = 0;
  private time = 0;
  private running = false;
  private spin = 0;
  private second = 0;
  private spinTo = 0;
  private live = Object.fromEntries((["sun-0", "pendant", "cat", "cat2", "slippers", "keyboard", "mouse", "tomes", "coupe", "truck", "sign", "curtains"] as TargetId[]).map((id) => [id, { on: 0, until: 0 }])) as Partial<Record<TargetId, { on: number; until: number }>>;
  private curtain = { shut: 0 };
  private feet = { turn: [0, 0], hop: 0 };
  private keys: { g: Group; y: number; down: number }[] = [];
  private nextKey = 0;
  private tome = { i: -1, out: 0 };
  private drive = { x: 0 };
  private leaf?: Mesh;
  private suns = this.shared.uSunPos.value.map((p, i) => ({ p: p.clone(), d: this.shared.uSunDir.value[i].clone() }));
  private zoom = { z: 1, to: 1, pan: new Vector3(), panTo: new Vector3() };
  private slow = 0;
  private dpr = 1;
  private samples = 0;
  private coarse = matchMedia("(pointer: coarse)").matches;
  reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  mood: Mood = "off";

  constructor(readonly canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", stencil: false });
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.camera.rotation.order = "YXZ";
    this.dpr = Math.min(devicePixelRatio, this.coarse ? 2 : 1.75);
    this.resize();
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.stop(); });
    canvas.addEventListener("webglcontextrestored", () => this.start());
  }

  // ---------------------------------------------------------------- loading
  async load(progress: (p: number) => void) {
    const low = this.coarse || this.renderer.capabilities.maxTextureSize < 4096 || Math.min(innerWidth, innerHeight) < 600;
    const lm = low ? "1k" : "2k";
    let done = 0; const tick = <T,>(x: T) => { progress(++done / 7); return x; };
    const tex = async (url: string, srgb = false) => {
      const blob = await fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.blob(); });
      const bmp = await createImageBitmap(blob, { colorSpaceConversion: "none", premultiplyAlpha: "none" });
      const t = new Texture(bmp); t.flipY = false; t.needsUpdate = true;
      if (srgb) { t.colorSpace = SRGBColorSpace; t.minFilter = LinearMipmapLinearFilter; t.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy()); }
      else { t.minFilter = LinearFilter; t.generateMipmaps = false; }
      return tick(t);
    };
    const light = (n: string) => tex(`/room/${n}_${lm}.avif`).catch(() => tex(`/room/${n}_1k.webp`)); // AVIF is missing on older Safari
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const [gltf, scales, atlas, s0, s1, p0, p1] = await Promise.all([
      loader.loadAsync("/room/room.glb").then(tick), fetch("/room/lightmaps.json").then((r) => r.json()).then(tick),
      tex(`/room/atlas_${lm}.webp`, true), light("lm_shell_0"), light("lm_shell_1"), light("lm_props_0"), light("lm_props_1"),
    ]);
    const S = (k: "shell" | "props") => CHANNELS.map((c) => scales[c][k] as number);
    const shell = createRoomMaterial(this.shared, atlas, s0, s1, S("shell")), props = createRoomMaterial(this.shared, atlas, p0, p1, S("props"));
    this.paper = createRoomMaterial(this.shared, atlas, p0, p1, S("props"), true);

    const list: Mesh[] = [];
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o: Object3D) => { if ((o as Mesh).isMesh) list.push(o as Mesh); });
    for (const m of list) {
      const n = m.name.replace(/^R_/, ""); this.meshes.set(n, m); m.frustumCulled = n !== "shell";
      const em = (ch: Channel, kind: "paper" | "tube" | "glass", gain: number, boost?: IUniform<number>) => createEmissiveMaterial(this.shared, CHANNELS.indexOf(ch), kind, gain, boost);
      m.material =
        n === "shell" ? shell : n === "static" ? props : n === "paper" ? this.paper
        : n === "E_window" ? createSkyMaterial(this.shared, this.aspect, true) : n === "E_pendant" ? em("pendant", "paper", 1.5)
        : n === "E_floor" ? em("floor", "paper", 1.05) : n === "E_orb" ? em("orb", "glass", 0.6) : n === "E_lantern" ? em("fairy", "paper", 2.2)
        : n === "E_pc" ? createEmissiveMaterial(this.shared, CHANNELS.indexOf("led"), "tube", 3.0, undefined, 0.12) : n === "E_pcfan" ? createFanMaterial(this.shared, CHANNELS.indexOf("led")) : n === "glass" ? createGlassMaterial(this.shared)
        : n.startsWith("E_sun_") ? createLensMaterial(this.shared, +n.slice(6))
        : n === "E_led" ? em("led", "tube", 1.8) : n === "E_neon" ? createEmissiveMaterial(this.shared, CHANNELS.indexOf("led"), "tube", 2.4, this.boost.neon, 0.45, true) : n === "E_fairy" ? em("fairy", "tube", 9)
        : n === "screen" ? createScreenMaterial(this.shared, 1.5) : n === "tablet" ? createScreenMaterial(this.shared, 2 / 3) : n.startsWith("btn_") ? this.button(n.slice(4) as Mood)
        : n === "tail" || n === "tail2" ? this.cloneProps(props, { BEND: 1 }, { uPivot: { value: v(PIVOTS[n]) }, uBend: { value: 0 } })
        : n === "curtain-l" || n === "curtain-r" ? this.cloneProps(props, { CURTAIN: n === "curtain-l" ? "-1.0" : "1.0" }, this.rail)
        : this.cloneProps(props);
      if (n.startsWith("curtain")) m.frustumCulled = false;
      if (n === "paper") this.framePaper(m);
      if (n in PIVOTS && !n.startsWith("btn_")) {
        const g = new Group(); g.position.copy(v(PIVOTS[n])); this.scene.add(g); g.updateMatrixWorld(); g.attach(m); this.pivots.set(n, g);
      } else this.scene.attach(m);
      if (n === "glass") m.renderOrder = 3;
      if (n === "static" || n === "shell" || n === "glass" || n.startsWith("E_")) { m.updateMatrix(); m.matrixAutoUpdate = false; }
    }
    this.keys = [...this.pivots].filter(([n]) => n.startsWith("key-")).map(([, g]) => ({ g, y: g.position.y, down: 0 }));
    this.addLeaf();
    this.scene.add((this.boards = new Boards(this.shared, Math.min(8, this.renderer.capabilities.getMaxAnisotropy()))));
    this.addAtmosphere();
    this.applyMood(this.mood, true);
    await this.renderer.compileAsync(this.scene, this.camera);
    for (const t of [atlas, s0, s1, p0, p1]) this.renderer.initTexture(t);
  }

  /** Give every sheet its own 0..1 frame (position quantisation leaves the UVs unusable for that). */
  private framePaper(m: Mesh) {
    const p = m.geometry.attributes.position, uv = new Float32Array(p.count * 2), q = new Vector3(), d = new Vector3();
    const all = Object.values(SURFACES).map((s) => ({ s, c: v(s.c), r: v(s.r), u: v(s.u) }));
    m.updateMatrixWorld(true);
    for (let i = 0; i < p.count; i++) {
      q.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); let best = Infinity;
      for (const { s, c, r, u } of all) {
        d.copy(q).sub(c); const x = d.dot(r) / s.w, y = d.dot(u) / s.h, e = Math.abs(Math.abs(x) - 0.5) + Math.abs(Math.abs(y) - 0.5) + d.addScaledVector(r, -x * s.w).addScaledVector(u, -y * s.h).length() * 9;
        if (e < best) { best = e; uv[i * 2] = x + 0.5; uv[i * 2 + 1] = 0.5 - y; }
      }
    }
    m.geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  }
  private cloneProps(m: ShaderMaterial, defines = {}, uniforms: Record<string, IUniform> = {}) { // same textures, own hover value
    const c = new ShaderMaterial({ side: m.side, defines: { ...m.defines, ...defines }, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader });
    c.uniforms = { ...m.uniforms, uHover: { value: 0 }, ...uniforms }; return c;
  }
  /** Bottom centre of the curtain rail and how far the curtains are drawn, shared by both. */
  private rail = (() => { const l = v(PIVOTS["tie-l"]), r = v(PIVOTS["tie-r"]); return { uRail: { value: new Vector3(l.x, l.y - 0.455, (l.z + r.z) / 2) }, uShut: { value: 0 }, uSway: { value: 0 } }; })();
  /** The page of the journal that turns. It borrows the light baked on the right sheet and only exists while it moves. */
  private addLeaf() {
    const paper = this.meshes.get("paper"); if (!paper) return;
    const s = SURFACES["journal-r"], c = v(s.c), r = v(s.r), u = v(s.u), from = paper.geometry.attributes, q = new Vector3(), corner: Record<string, { x: number; y: number; col: number[] }> = {};
    for (let i = 0; i < from.position.count; i++) {
      q.fromBufferAttribute(from.position, i).applyMatrix4(paper.matrixWorld).sub(c); const x = q.dot(r) / s.w, y = q.dot(u) / s.h;
      if (q.length() < s.h && Math.abs(Math.abs(x) - 0.5) < 0.05 && Math.abs(Math.abs(y) - 0.5) < 0.05) corner[`${x > 0 ? 1 : 0}${y > 0 ? 0 : 1}`] = { x: from.uv1.getX(i), y: from.uv1.getY(i), col: [0, 1, 2, 3].map((k) => from.color.getComponent(i, k)) };
    }
    const [a, b, d, e] = ["00", "10", "01", "11"].map((k) => corner[k]); if (!a || !b || !d || !e) return;
    const g = new PlaneGeometry(1, 1, 28, 1), n = g.attributes.uv.count, lm = new Float32Array(n * 2), col = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const x = g.attributes.uv.getX(i), y = 1 - g.attributes.uv.getY(i), mix = (k: "x" | "y") => (a[k] * (1 - x) + b[k] * x) * (1 - y) + (d[k] * (1 - x) + e[k] * x) * y;
      g.attributes.uv.setY(i, y); lm.set([mix("x"), mix("y")], i * 2); col.set(a.col, i * 4);
    }
    g.setAttribute("uv1", new BufferAttribute(lm, 2)); g.setAttribute("color", new BufferAttribute(col, 4));
    this.leaf = new Mesh(g, this.cloneProps(this.paper, { LEAF: 1 }, { uC: { value: c }, uR: { value: r }, uU: { value: u }, uSize2: { value: new Vector2(s.w, s.h) }, uTurn: { value: 0 } }));
    this.leaf.frustumCulled = false; this.leaf.visible = false; this.scene.add(this.leaf);
  }
  turnPage(dir: number) {
    const m = this.leaf; if (!m || this.reduced) return; const t = (m.material as ShaderMaterial).uniforms.uTurn;
    m.visible = true; gsap.fromTo(t, { value: dir > 0 ? 0 : 1 }, { value: dir > 0 ? 1 : 0, duration: 0.8, ease: "power1.inOut", overwrite: true, onComplete: () => { m.visible = false; } });
  }
  private button(m: Mood) {
    const c = { warm: ["#ff8a3a", "#ff5a1e"], purple: ["#9a4dff", "#6a1fe0"], white: ["#fff6e6", "#f0dfc6"], cyber: ["#ff7a1a", "#8a2bff"], off: ["#4a4250", "#2c2632"] }[m];
    return createButtonMaterial(this.shared, c[0], c[1]);
  }
  private addAtmosphere() {
    const q = new PlaneGeometry(1, 1), halo = (p: XYZ, ch: Channel, w: number, h: number, s: number) => {
      const m = new Mesh(q, createHaloMaterial(this.shared, CHANNELS.indexOf(ch), [w, h], s)); m.position.copy(v(p)); m.frustumCulled = false; m.renderOrder = 5; this.scene.add(m);
    };
    halo(LAMPS[0], "pendant", 2.2, 2, 0.13); halo(LAMPS[1], "floor", 1.3, 2.7, 0.12); halo(LAMPS[2], "orb", 1.2, 1.2, 0.07); halo(LAMPS[5], "fairy", 2.8, 0.7, 0.08); halo(LANTERN, "fairy", 1.1, 1.1, 0.12);
    const sky = new Mesh(new PlaneGeometry(2, 2), createSkyMaterial(this.shared, this.aspect)); sky.frustumCulled = false; sky.renderOrder = 1; this.scene.add(sky);
    if (!this.reduced) {
      const n = this.coarse ? 40 : 90, p = new Float32Array(n * 3), s = new Float32Array(n);
      for (let i = 0; i < n; i++) { p.set([Math.random() * 3.8 - 1.9, Math.random() * 2 + 0.3, 1.9 - Math.random() * 3.8], i * 3); s[i] = Math.random(); }
      const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(p, 3)); g.setAttribute("seed", new BufferAttribute(s, 1));
      const d = new Points(g, createDustMaterial(this.shared, this.dprU)); d.frustumCulled = false; d.renderOrder = 6; this.scene.add(d);
      const steam = createSteamMaterial(this.shared), sg = new PlaneGeometry(0.1, 0.2).translate(0, 0.1, 0);
      for (const c of MUGS) { const m = new Mesh(sg, steam); m.position.copy(v(c)); m.renderOrder = 4; this.scene.add(m); }
    }
  }

  /** Project shots for the monitor; decoded after the room is up so they never delay it. */
  async loadScreens(urls: string[]) {
    for (const [i, u] of urls.entries()) {
      try {
        const bmp = await createImageBitmap(await (await fetch(u)).blob(), { imageOrientation: "flipY" });
        const t = new Texture(bmp); t.flipY = false; t.colorSpace = SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true;
        this.renderer.initTexture(t); this.screens[i] = t; this.screenAspect[i] = bmp.width / bmp.height;
        if (i === 0 && this.project < 0) this.setProject(0);
      } catch { this.screens[i] = null; }
    }
  }
  setProject(i: number) {
    const t = this.screens[i]; if (!t || i === this.project) return;
    const first = this.project < 0; this.project = i;
    for (const n of ["screen", "tablet"]) {
      const u = (this.meshes.get(n)?.material as ShaderMaterial | undefined)?.uniforms; if (!u) continue;
      gsap.killTweensOf(u.uMix);
      if (!first) { u.tA.value = u.tB.value; u.uAspA.value = u.uAspB.value; } else { u.tA.value = t; u.uAspA.value = this.screenAspect[i]; }
      u.tB.value = t; u.uAspB.value = this.screenAspect[i]; u.uMix.value = first || this.reduced ? 1 : 0;
      if (u.uMix.value === 0) gsap.to(u.uMix, { value: 1, duration: 0.9, ease: "power2.inOut" });
    }
  }
  /** Someone is at the desk: used when a project is picked by hand. */
  work() { this.poke("mouse", 0.7); this.poke("keyboard", 0.9); }
  nextProject(n: number) { this.setProject((this.project + 1) % n); }

  // ---------------------------------------------------------------- light
  setMood(mood: Mood) { this.applyMood(mood, this.reduced); }
  private applyMood(mood: Mood, instant: boolean) {
    const prev = this.mood; this.mood = mood; const d = MOODS[mood], dur = instant ? 0 : 1;
    CHANNELS.forEach((c, i) => {
      const p = this.power[c], [hex, val] = d.lights[c], col = new Color(hex); p.on = 1;
      gsap.killTweensOf([p, p.color]);
      const go = { duration: dur * (mood === "off" ? 0.45 : 0.9), delay: instant ? 0 : i * 0.07, ease: "power2.out" };
      if (val === 0) { gsap.to(p, { value: 0, ...go }); return; }
      if (p.value < 0.05) { p.color.copy(col); if (instant) p.value = val; else gsap.fromTo(p, { value: 0 }, { keyframes: [{ value: val * 0.7, duration: 0.06 }, { value: val * 0.15, duration: 0.08 }, { value: val, duration: 0.7 }], delay: i * 0.09 }); }
      else { gsap.to(p.color, { r: col.r, g: col.g, b: col.b, ...go }); gsap.to(p, { value: val, ...go }); }
    });
    const tint = (c: Color, hex: string, raw = false) => { const k = new Color(); if (raw) k.setStyle(hex, "srgb-linear"); else k.set(hex); gsap.to(c, { r: k.r, g: k.g, b: k.b, duration: dur * 1.2, overwrite: true }); };
    tint(this.shared.uSkyT.value, d.sky[0]); tint(this.shared.uSkyB.value, d.sky[1]); tint(this.shared.uRead.value, d.read, true); // applied after encoding, hence raw
    gsap.to(this.shared.uDay, { value: d.day, duration: dur * 1.4 }); gsap.to(this.shared.uExposure, { value: d.exposure, duration: dur });
    SUNSETS[mood].discs.forEach(([core, ring], i) => { tint(this.shared.uSunCore.value[i], core); tint(this.shared.uSunRing.value[i], ring); this.sunset(i, SUNSETS[mood].power > 0, dur * 1.2); });
    for (const m of MOOD_IDS) {
      const mesh = this.meshes.get("btn_" + m); if (!mesh) continue;
      const u = (mesh.material as ShaderMaterial).uniforms.uOn;
      gsap.to(u, { value: m === mood ? 1 : 0, duration: 0.3 });
      mesh.userData.z ??= mesh.position.z;
      gsap.to(mesh.position, { z: mesh.userData.z - (m === mood ? 0.009 : 0), duration: instant ? 0 : 0.18, ease: prev === m ? "back.out(3)" : "power2.out" });
    }
  }
  private sunset(i: number, on: boolean, dur: number) {
    const o = { [i]: on ? SUNSETS[this.mood].power || 0.85 : 0, duration: dur, ease: "power2.out", overwrite: "auto" as const }; gsap.to(this.shared.uSunPow.value, o);
  }
  toggleLamp(id: TargetId) {
    if (id === "sun-0") { return this.sunset(0, this.shared.uSunPow.value[0] < 0.05, this.reduced ? 0 : 0.5); }
    const c = LAMP_CHANNEL[id]; if (!c) return;
    if (id === "neon") { const b = this.boost.neon; gsap.to(b, { keyframes: b.value > 0.5 ? [{ value: 0.05, duration: 0.05 }, { value: 0.8, duration: 0.05 }, { value: 0.04, duration: 0.1 }] : [{ value: 1, duration: 0.04 }, { value: 0.1, duration: 0.08 }, { value: 1, duration: 0.2 }] }); return; }
    const p = this.power[c], base = MOODS[this.mood].lights[c]; p.on = p.value > 0.05 ? 0 : 1;
    if (p.on && base[1] === 0) p.color.set("#ff9a4c"); // lamps still work by hand with the room light off
    gsap.killTweensOf(p); gsap.to(p, { value: p.on ? base[1] || 1 : 0, duration: 0.35, ease: "power2.out" });
  }

  // ---------------------------------------------------------------- props
  spinChair() { const g = this.pivots.get("chair"); if (g && !this.reduced) gsap.to(g.rotation, { y: "+=" + (Math.PI * 2 + 0.0001), duration: 2.4, ease: "power3.out", overwrite: true }); }
  /** A tap: the thing keeps moving for a moment, so it also works without a pointer to hover with. */
  poke(id: TargetId, secs = 1.6) {
    const l = this.live[id]; if (l) l.until = this.time + secs; const d = this.reduced ? 0 : 1;
    if (id === "curtains") {
      const shut = this.curtain.shut ? 0 : 1; this.curtain.shut = shut; gsap.to(this.rail.uShut, { value: shut, duration: 1.5 * d, ease: "power2.inOut", overwrite: true });
      for (const [n, out] of [["tie-l", 1], ["tie-r", -1]] as const) { const g = this.pivots.get(n); if (!g) continue; g.userData.z ??= g.position.z; gsap.to(g.scale, { z: shut ? 0.3 : 1, duration: 0.6 * d, delay: shut ? 0 : 0.9 * d, overwrite: true }); gsap.to(g.position, { z: g.userData.z + (shut ? out * 0.055 : 0), duration: 0.6 * d, delay: shut ? 0 : 0.9 * d, overwrite: true }); }
    } else if (id === "slippers") {
      const f = this.feet, open = Math.abs(f.turn[0]) > 0.1; f.turn = open ? [0, 0] : [0.5, -0.42]; if (d) gsap.fromTo(f, { hop: 0 }, { keyframes: { hop: [0, 1, 0] }, duration: 0.42, ease: "sine.inOut", overwrite: true });
    } else if (id === "tomes" && d) { const t = this.tome; t.i = (t.i + 1) % 4; gsap.fromTo(t, { out: 0 }, { keyframes: { out: [0, 1, 1, 0] }, duration: 2, ease: "power2.inOut", overwrite: true }); }
    else if (id === "coupe" && d) gsap.fromTo(this.drive, { x: 0 }, { keyframes: { x: [0, -0.03, 0.045, 0] }, duration: 1.5, ease: "power2.inOut", overwrite: true });
  }
  petCat(id: "cat" | "cat2" = "cat") { this.poke(id, 2.5); const g = this.pivots.get(id); if (g) gsap.fromTo(g.scale, { x: 1.05, z: 1.04 }, { x: 1, z: 1, duration: 0.9, ease: "elastic.out(1.2,0.35)" }); }
  ring() { const g = this.pivots.get("handset"); if (g && !this.reduced) gsap.fromTo(g.rotation, { z: 0 }, { keyframes: { z: [0, 0.09, -0.08, 0.07, -0.06, 0.04, 0] }, duration: 0.7 }); }
  setMusic(on: boolean) { this.spinTo = on ? 3.5 : 0; const g = this.pivots.get("tonearm"); if (g) gsap.to(g.rotation, { y: on ? -0.16 : 0, duration: this.reduced ? 0 : 1.1, ease: "power2.inOut" }); }

  // ---------------------------------------------------------------- camera
  /** Blend between two views. At rest call with a === b. */
  setView(a: ViewId, b: ViewId = a, t = 0, insets = this.insets) {
    if (a !== this.a) { this.orbit.tx = this.orbit.ty = 0; this.resetZoom(); }
    this.a = a; this.b = b; this.t = t; this.insets = insets;
    const near = (id: ViewId) => (VIEWS[id] as View).sheets.length ? 1 : 0, k = a === b ? near(a) : near(a) * MathUtils.smoothstep(1 - t, 0.5, 1) + near(b) * MathUtils.smoothstep(t, 0.5, 1);
    for (const [n, own] of [["screen", "monitor"], ["tablet", "tablet"]] as const) { const u = (this.meshes.get(n)?.material as ShaderMaterial | undefined)?.uniforms.uFocus; if (u) gsap.to(u, { value: [a, b].includes(own) ? k : 0, duration: this.reduced ? 0 : 0.3, overwrite: true }); }
    if (this.paper) gsap.to(this.paper.uniforms.uFocus, { value: k, duration: this.reduced ? 0 : 0.45, overwrite: true });
  }
  look(dx: number, dy: number) { // drag to turn the room
    const k = this.far ? 1 : 0.22;
    this.orbit.tx = MathUtils.clamp(this.orbit.tx - dx * 0.6, -0.5 * k, 0.5 * k); this.orbit.ty = MathUtils.clamp(this.orbit.ty - dy * 0.6, -0.24 * k, 0.26 * k);
  }
  jump() { this.fresh = true; }
  resetZoom() { this.zoom.to = 1; this.zoom.panTo.set(0, 0, 0); }
  /** Bring the camera closer (k < 1) or further, keeping what is under the pointer in its place. */
  zoomBy(k: number, cx = this.size.w / 2, cy = this.size.h / 2) {
    const s = this.zoom, to = MathUtils.clamp(s.to * k, this.far ? 0.22 : 0.5, 1); if (to === s.to) { if (k > 1) s.panTo.multiplyScalar(0.6); return; } // already as far as it goes: slide back to the middle
    if (to < s.to) {
      const at = this.focus(), P = new Vector3(); this.raycaster.setFromCamera(new Vector2((cx / this.size.w) * 2 - 1, 1 - (cy / this.size.h) * 2), this.camera);
      if (this.raycaster.ray.intersectPlane(new Plane().setFromNormalAndCoplanarPoint(this.camera.getWorldDirection(new Vector3()), at.clone().add(s.pan)), P)) s.panTo.lerp(P.sub(at), 1 - to / s.to);
      const m = this.far ? 2.6 : 0.4; s.panTo.clamp(new Vector3(-m, -m * 0.5, -m), new Vector3(m, m * 0.5, m));
    } else s.panTo.multiplyScalar((1 - to) / (1 - s.to)); // back out the way it came in, ending on the usual frame
    s.to = to;
  }
  /** Walk over the floor plan, relative to where the camera faces: x to the right, z forwards (-1..1, held keys). */
  steer(x: number, z: number) { this.walk.set(x, z); if (x && z) this.walk.normalize(); }
  private walk = new Vector2();
  get zoomed() { return this.zoom.to < 0.97 || this.zoom.panTo.lengthSq() > 0.04; }
  /** The point the resting camera looks at. */
  private focus() { const C = this.cur, c = Math.cos(C.pitch); return new Vector3(C.x - Math.sin(C.yaw) * c * C.dist, C.y + Math.sin(C.pitch) * C.dist, C.z - Math.cos(C.yaw) * c * C.dist); }
  private get far() { return this.a.startsWith("home"); }

  private pose(id: ViewId): Pose {
    const s = VIEWS[id] as View, p = v(s.pos), d = v(s.look).sub(p), dist = d.length();
    return { x: p.x, y: p.y, z: p.z, yaw: Math.atan2(-d.x, -d.z), pitch: Math.asin(d.y / dist), dist, fw: s.frame[0] / dist / 2, fh: s.frame[1] / dist / 2 };
  }
  private goal(): Cam {
    const { w, h } = this.size, i = this.insets, fw = Math.max(w - i.l - i.r, 80), fh = Math.max(h - i.t - i.b, 80);
    const A = this.pose(this.a), B = this.a === this.b ? A : this.pose(this.b), t = this.t, L = (k: keyof Pose) => A[k] + (B[k] - A[k]) * t;
    const tan = Math.min(Math.max(L("fh") * (h / fh), (L("fw") * (w / fw)) / (w / h)), Math.tan(MathUtils.degToRad(39)));
    // rise a little while travelling between two corners, so the move clears the furniture
    const arc = this.a === this.b || A.dist > 5 || B.dist > 5 ? 0 : Math.sin(t * Math.PI) * Math.min(1, Math.hypot(A.x - B.x, A.z - B.z));
    return { x: L("x") + arc * 0.25, y: L("y") + arc * 0.15, z: L("z") + arc * 0.25, yaw: L("yaw"), pitch: L("pitch"), dist: L("dist"), fov: 2 * Math.atan(tan) * MathUtils.RAD2DEG, ox: -(i.l - i.r) / 2, oy: -(i.t - i.b) / 2 };
  }

  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight; this.size = { w, h };
    this.renderer.setPixelRatio(this.dpr); this.dprU.value = this.dpr; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.aspect.value = w / h;
  }
  start() { if (this.running) return; this.running = true; this.last = performance.now(); this.renderer.setAnimationLoop((n) => this.frame(n)); }
  stop() { this.running = false; this.renderer.setAnimationLoop(null); }

  private frame(now: number) {
    const raw = (now - this.last) / 1000, dt = MathUtils.clamp(raw, 0, 0.05); this.last = now; this.time += dt; this.adapt(raw);
    const g = this.goal(), snap = this.fresh || this.reduced, time = this.mode === "scroll" ? 0.22 : 0.55;
    if (snap) { Object.assign(this.cur, g); for (const k of KEYS) this.vel[k] = 0; this.fresh = false; }
    else for (const k of KEYS) damp(this.cur, this.vel, k, g[k], time, dt);
    const e = 1 - Math.exp(-dt * 4), o = this.orbit, close = this.far ? 1 : 0.4;
    if (!this.reduced) this.par.lerp(this.pointer, e);
    o.x += (o.tx - o.x) * (1 - Math.exp(-dt * 9)); o.y += (o.ty - o.y) * (1 - Math.exp(-dt * 9));
    if (this.walk.x || this.walk.y) { // slower the closer you are
      const y = this.cur.yaw + o.x, v = 0.3 * this.cur.dist * this.zoom.to * dt, m = this.far ? 2.6 : 0.4, p = this.zoom.panTo, { x: a, y: f } = this.walk;
      p.x = MathUtils.clamp(p.x + (a * Math.cos(y) - f * Math.sin(y)) * v, -m, m); p.z = MathUtils.clamp(p.z - (a * Math.sin(y) + f * Math.cos(y)) * v, -m, m);
    }
    const s = this.zoom, zk = this.reduced ? 1 : 1 - Math.exp(-dt * 10); s.z += (s.to - s.z) * zk; s.pan.lerp(s.panTo, zk);
    // turn around whatever is being looked at, like holding the diorama
    const c = this.camera, C = this.cur, yaw = C.yaw + o.x + this.par.x * 0.05 * close, pitch = C.pitch + o.y - this.par.y * 0.03 * close;
    const at = this.focus().add(s.pan), D = C.dist * s.z;
    c.position.set(at.x + Math.sin(yaw) * Math.cos(pitch) * D, at.y - Math.sin(pitch) * D, at.z + Math.cos(yaw) * Math.cos(pitch) * D);
    c.rotation.set(pitch, yaw, 0); c.fov = C.fov;
    c.setViewOffset(this.size.w, this.size.h, C.ox, C.oy, this.size.w, this.size.h);
    c.updateMatrixWorld();

    this.boards.place(c, this.size, C, o.x + this.par.x * 0.05 * close, this.size.w / this.size.h < 0.9 ? 58 : 84, this.reduced ? 0 : dt);

    this.shared.uTime.value = this.time;
    CHANNELS.forEach((ch, i) => {
      const p = this.power[ch], fl = this.reduced || p.value === 0 ? 1 : ch === "fairy" ? 0.94 + 0.06 * Math.sin(this.time * 1.7) : 1;
      this.shared.uLight.value[i].set(p.color.r, p.color.g, p.color.b).multiplyScalar(p.value * fl);
    });
    this.animateProps(dt);
    this.renderer.render(this.scene, c);
    this.onFrame();
  }
  private animateProps(dt: number) {
    if (!this.reduced) ["cat", "cat2"].forEach((id, i) => { const g = this.pivots.get(id); if (g) g.scale.y = 1 + 0.016 * Math.sin(this.time * (1.6 - i * 0.25) + i * 2); }); // both breathe, each at its own pace
    this.play(dt);
    this.spin += (this.spinTo - this.spin) * Math.min(1, dt * 1.5); const vy = this.pivots.get("vinyl"); if (vy && !this.reduced) vy.rotation.y -= this.spin * dt;
    const h = this.pivots.get("clock_h"), m = this.pivots.get("clock_m"), s = this.pivots.get("clock_s"), now = Math.floor(Date.now() / 1000);
    if (h && m && s && now !== this.second) { // the real time in Mexico, to the second
      const [hh, mm, ss] = CLOCK.format(now * 1000).split(":").map(Number); this.second = now;
      h.rotation.x = -((hh % 12) + mm / 60) * (Math.PI / 6); m.rotation.x = -(mm + ss / 60) * (Math.PI / 30); s.rotation.x = -ss * (Math.PI / 30);
    }
  }
  /** Everything that answers to the pointer. `on` goes from 0 to 1 and back, and scales the movement of each thing. */
  private play(dt: number) {
    const T = this.time, P = this.pivots, on = (id: TargetId) => this.live[id]?.on ?? 0, uni = (n: string) => (this.meshes.get(n)?.material as ShaderMaterial | undefined)?.uniforms;
    for (const [i, turn] of this.feet.turn.entries()) { // toes in or out; hovering only hints at it
      const g = P.get("slide-" + i); if (!g) continue; const to = turn + (this.reduced ? 0 : on("slippers") * (turn ? -0.12 : 0.16) * (i ? -1 : 1));
      g.rotation.y += (to - g.rotation.y) * (this.reduced ? 1 : 1 - Math.exp(-dt * 9)); g.position.y = this.feet.hop * (i ? 0.03 : 0.045);
      const o = (g.userData.o ??= g.position.clone()) as Vector3, apart = Math.abs(g.rotation.y) * (i ? 0.12 : -0.12); g.position.x = o.x + apart * 0.966; g.position.z = o.z - apart * 0.26; // room to turn without touching
    }
    if (this.reduced) return; this.boards.sway(T);
    for (const [id, l] of Object.entries(this.live) as [TargetId, { on: number; until: number }][]) { const to = this.hovered === id || l.until > T ? 1 : 0; l.on += (to - l.on) * (1 - Math.exp(-dt / (to ? 0.14 : (CALM[id] ?? 0.25)))); if (l.on < 0.001) l.on = 0; }

    const a = on("sun-0"), lamp = P.get("sunlamp"), lens = P.get("E_sun_0"); // the pole shivers and its disc of light with it
    if (lamp && lens) {
      lamp.rotation.set(a * (0.013 * Math.sin(T * 27) + 0.009 * Math.sin(T * 17 + 1)), 0, a * (0.013 * Math.sin(T * 23 + 2) + 0.008 * Math.sin(T * 38))); lens.rotation.copy(lamp.rotation);
      this.suns.forEach((s, i) => { this.shared.uSunPos.value[i].copy(s.p).sub(lamp.position).applyQuaternion(lamp.quaternion).add(lamp.position); this.shared.uSunDir.value[i].copy(s.d).applyQuaternion(lamp.quaternion); });
    }
    const p = on("pendant"); for (const n of ["pendant", "E_pendant"]) P.get(n)?.rotation.set(p * 0.035 * Math.sin(T * 2.3), 0, p * 0.05 * Math.sin(T * 1.9 + 1));
    (["tail", "tail2"] as const).forEach((n, i) => { const u = uni(n), h = on(i ? "cat2" : "cat"); if (u) u.uBend.value = (i ? -1 : 1) * (0.14 * (0.5 + 0.5 * Math.sin(T * (0.9 - i * 0.2) + i * 2)) + h * 0.32 * (0.5 + 0.5 * Math.sin(T * 5 + i))); });
    this.rail.uSway.value = on("curtains");
    P.get("sign")?.quaternion.setFromAxisAngle(SIDEWAYS, 0.022 * Math.sin(T * 1.3) + on("sign") * 0.13 * Math.sin(T * 3.4));

    if (on("keyboard") > 0.4 && T > this.nextKey) { this.keys[(Math.random() * this.keys.length) | 0].down = 1; this.nextKey = T + 0.06 + Math.random() * 0.13; }
    for (const k of this.keys) { k.g.position.y = k.y - 0.0085 * Math.min(1, k.down * 1.6); k.down = Math.max(0, k.down - dt * 6); }
    const m = P.get("mouse"), mo = on("mouse"); if (m) { const o = (m.userData.o ??= m.position.clone()) as Vector3; m.position.set(o.x + mo * 0.013 * Math.sin(T * 3.1), o.y, o.z + mo * 0.01 * Math.sin(T * 4.3 + 1)); m.rotation.y = mo * 0.1 * Math.sin(T * 3.1 + 0.6); }
    for (let i = 0; i < 4; i++) { // spines come forward one after another; a tap pulls one of them out
      const g = P.get("tome-" + i); if (!g) continue; const z = (g.userData.z ??= g.position.z) as number, pull = this.tome.i === i ? this.tome.out : 0;
      g.position.z = z + MathUtils.smoothstep(on("tomes"), i * 0.12, 0.6 + i * 0.12) * [0.03, 0.05, 0.022, 0.042][i] + pull * 0.055; g.rotation.x = pull * 0.16;
    }
    const c = P.get("coupe"); if (c) { const o = (c.userData.o ??= c.position.clone()) as Vector3, d = this.drive.x + on("coupe") * 0.012 * Math.sin(T * 4); c.position.set(o.x + d * 0.523, o.y, o.z + d * 0.852); }
    const t = P.get("truck"), e = on("truck"); if (t) { t.position.y = ((t.userData.y ??= t.position.y) as number) + e * 0.007 * Math.abs(Math.sin(T * 19)); t.rotation.z = e * 0.006 * Math.sin(T * 23); t.rotation.x = e * 0.008 * Math.sin(T * 14); } // engine running
  }
  /** Lower the resolution (never the scene) when the device cannot hold ~45 fps. */
  private adapt(raw: number) {
    if (raw > 0.2 || this.time < 2) return;
    this.samples++; if (raw > 0.0225) this.slow++;
    if (this.samples < 90) return;
    if (this.slow / this.samples > 0.5 && this.dpr > 0.8) { this.dpr = Math.max(0.75, this.dpr * 0.8); this.resize(); }
    this.samples = this.slow = 0;
  }

  // ---------------------------------------------------------------- picking
  setPointer(nx: number, ny: number) { this.pointer.set(nx, ny); }
  pick(cx: number, cy: number): TargetId | null {
    const n = new Vector2((cx / this.size.w) * 2 - 1, -(cy / this.size.h) * 2 + 1);
    this.raycaster.setFromCamera(n, this.camera); const ray: Ray = this.raycaster.ray, p = new Vector3();
    const hits: { id: TargetId; d: number }[] = this.boxes.flatMap(({ id, box }) => (ray.intersectBox(box, p) ? [{ id, d: p.distanceTo(ray.origin) }] : []));
    for (const id of SHAPED) { const m = this.meshes.get(id), hit = m && this.raycaster.intersectObject(m, false)[0]; if (hit) hits.push({ id, d: hit.distance }); }
    hits.sort((x, y) => x.d - y.d);
    if (!hits.length) return null;
    const first = hits[0].id, child = hits.find((h) => CHILD_OF[h.id] === first);
    let id = child?.id ?? first;
    if (CHILD_OF[id] === "lights" && hits[0].d > 3) id = "lights"; // too far away to aim at one button
    return id;
  }
  hover(id: TargetId | null) {
    if (id === this.hovered) return;
    const set = (t: TargetId | null, to: number) => t && HOVER[t]?.forEach((n) => { const u = (this.meshes.get(n)?.material as ShaderMaterial)?.uniforms.uHover; if (u) gsap.to(u, { value: to, duration: 0.25, overwrite: true }); });
    set(this.hovered, 0); set(id, 1); this.hovered = id; this.onHover(id);
    if (id === "contact") this.ring();
  }
  private tmp = new Vector3();
  private m = new Matrix4();
  private n = new Matrix4();
  /** CSS matrix3d that lays an element (its own pixels, origin top left) exactly on a sheet of the room. */
  project3d(id: SurfaceId, [W, H] = SURFACES[id].px): string | null {
    const s = SURFACES[id], { w, h } = this.size, r = v(s.r).multiplyScalar(s.w / W), d = v(s.u).multiplyScalar(-s.h / H);
    const o = v(s.c).addScaledVector(r, -W / 2).addScaledVector(d, -H / 2);
    this.n.makeBasis(r, d, r.clone().cross(d).normalize()).setPosition(o);
    this.m.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse).multiply(this.n);
    const e = this.m.elements; if (e[15] <= 0.05) return null;
    // clip space -> pixels, then drop z: x' = (x + w) * W/2, y' = (w - y) * H/2
    const col = (i: number) => [(e[i] + e[i + 3]) * w / 2, (e[i + 3] - e[i + 1]) * h / 2, 0, e[i + 3]].map((x) => x / e[15]);
    const [a, b, t] = [col(0), col(4), col(12)];
    if (FLAT) { // same place, without the perspective terms: the best parallelogram through the four corners
      const at = (x: number, y: number) => { const q = a[3] * x + b[3] * y + 1; return [(a[0] * x + b[0] * y + t[0]) / q, (a[1] * x + b[1] * y + t[1]) / q]; };
      const [p, q, r2, s2] = [at(0, 0), at(W, 0), at(W, H), at(0, H)], ax = [0, 1].map((i) => (q[i] - p[i] + r2[i] - s2[i]) / 2 / W), ay = [0, 1].map((i) => (s2[i] - p[i] + r2[i] - q[i]) / 2 / H), o2 = [0, 1].map((i) => (p[i] + q[i] + r2[i] + s2[i]) / 4 - (ax[i] * W + ay[i] * H) / 2);
      return `matrix(${[...ax, ...ay, ...o2].map((x) => +x.toFixed(6)).join(",")})`;
    }
    return `matrix3d(${[...a, ...b, 0, 0, 1, 0, ...t].map((x) => +x.toFixed(9)).join(",")})`;
  }
  toScreen(p: XYZ) {
    const q = this.tmp.set(...b2t(p)); const behind = q.clone().sub(this.camera.position).dot(this.camera.getWorldDirection(new Vector3())) < 0; q.project(this.camera);
    return { x: (q.x * 0.5 + 0.5) * this.size.w, y: (-q.y * 0.5 + 0.5) * this.size.h, behind };
  }
  /** The room alone: for the still image of the plain page (scripts/poster.mjs). */
  poster() { this.boards.visible = false; this.setView("poster", "poster", 0, { l: 0, r: 0, t: 0, b: 0 }); this.jump(); this.setView = () => {}; }
  get view() { return this.a === this.b || this.t < 0.5 ? this.a : this.b; }
}
