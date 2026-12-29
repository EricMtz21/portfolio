import { BufferAttribute, CanvasTexture, CylinderGeometry, ExtrudeGeometry, Group, MathUtils, Mesh, type PerspectiveCamera, Quaternion, Shape, SphereGeometry, SRGBColorSpace, Vector3 } from "three";
import { gsap } from "gsap";
import { b2t, CLOUD } from "./config";
import { createBoardMaterial, type SharedUniforms } from "./materials";

/** Metres. Every board hangs from the one above; the first one, from the cloud. */
const W = 1.6, H = 0.29, GAP = 0.085, DROP = 0.17, THICK = 0.045, ROPE = W * 0.33, PX = 640, UP = new Vector3(0, 1, 0);
/** Narrow screens, where the cloud is out of sight. One unit is about 100 px: boards side by side, their gap, and how far they turn from the viewer. */
const TILE = [1.04, 0.86] as const, LONG = [2.5, 0.5] as const, BETWEEN = 0.13, TURN = 0.42, DEPTH = 3;

/**
 * The controls as real things of the scene: they turn with the island and the walls hide them.
 * What they say (drawings included) is read from the HTML of components/Sign.astro, which stays in the page for screen readers.
 */
export class Boards extends Group {
  private links: Group[] = [];
  private inner = new Group();
  private reeled = false;
  private row = new Group();
  private key = "";
  private lift = 1;
  private gone = new Set<number>();
  /** Narrow screens: pull the boards up out of the way. */
  away = false;
  constructor(private shared: SharedUniforms, private anisotropy: number) {
    super(); this.add(this.inner, this.row);
  }

  /** `k` enlarges the boards on short screens, to the left and forward, clear of the house and the tree but still behind the wall. `room`: metres from the cloud to the edge of the screen. */
  async paint(els: HTMLElement[], k: number, room: number) {
    this.key = "";
    await Promise.all([document.fonts.load('10px "Press Start 2P"')]).catch(() => {});
    if (this.key) return; this.wipe(); this.scale.setScalar(1); this.position.set(...b2t(CLOUD)); this.rotation.y = Math.PI / 4 - 0.06; // the same way the name sign faces
    const half = (W * k) / 2, cx = Math.max(0.65 - (k - 1) * 1.2 - half, half - room), cz = Math.min(1, (k - 1) * 1.15); let parent = this.inner;
    els.forEach((el, i) => {
      const g = new Group(), solo = els.length === 1;
      if (i === 0) { g.position.set(cx, -DROP, cz); g.scale.setScalar(k); for (const s of [-1, 1]) this.rope(this.inner, new Vector3(cx + s * ROPE * k, -DROP - 0.03 * k, cz), new Vector3(s * 0.4, 0.14, 0), 0.011 * Math.min(k, 1.5)); }
      else { g.position.set(0, -H - GAP, 0); for (const s of [-1, 1]) this.rope(g, new Vector3(s * ROPE, -0.03, 0), new Vector3(s * ROPE, GAP + 0.03, 0), 0.011); }
      const m = new Mesh(this.plank(), createBoardMaterial(this.shared, this.face(el, solo))); m.position.set(0, -H / 2, -THICK / 2); m.rotation.z = (i % 2 ? 1 : -1) * 0.014; g.add(m);
      parent.add(g); parent = g; this.links.push(g);
    });
  }
  private wipe() {
    this.traverse((o) => { if (o instanceof Mesh) { o.geometry.dispose(); o.material.uniforms.map.value?.dispose(); o.material.dispose(); } });
    for (const g of this.links) gsap.killTweensOf(g.position); this.inner.clear(); this.row.clear(); this.links = []; this.gone.clear();
  }

  /** Narrow screens: the same boards side by side, hanging from above the screen. The learned ones are pulled up and the rest close ranks. */
  async paintRow(els: HTMLElement[], instant: boolean) {
    const key = els.map((e) => e.textContent).join("|"), solo = els.length === 1;
    if (key !== this.key) {
      this.key = key; await document.fonts.load('10px "Press Start 2P"').catch(() => {}); if (this.key !== key) return; this.wipe(); this.lift = instant ? 0 : 1;
      const [w, h] = solo ? LONG : TILE;
      els.forEach((el, i) => {
        const g = new Group(), t = 0.22, m = new Mesh(this.plank(w, h, t, 0.04, 0.12), createBoardMaterial(this.shared, solo ? this.face(el, true, w, h) : this.tile(el), true)); m.position.set(0, -h / 2, -t / 2); m.rotation.z = (i % 2 ? 1 : -1) * 0.02; g.add(m);
        for (const s of [-1, 1]) { // each rope comes down in front and ends in a knot
          const x = s * w * (solo ? 0.46 : 0.36), z = t / 2 + 0.012; this.rope(g, new Vector3(x, -0.1, z), new Vector3(x, 4, z), 0.02, true);
          const k = new Mesh(new SphereGeometry(0.05, 14, 10), createBoardMaterial(this.shared, null, true)); k.position.set(x, -0.11, z); k.scale.y = 0.85; g.add(k);
        }
        g.position.set(this.slot(i, els.length), this.low(i, els.length), 0); this.row.add(g); this.links.push(g);
      });
    }
    els.forEach((el, i) => {
      if (solo || !el.classList.contains("is-learned") || this.gone.has(i)) return; this.gone.add(i); const p = this.links[i].position;
      if (instant) p.y = 3; else gsap.timeline().to(p, { y: p.y - 0.09, duration: 0.25, delay: 0.2, ease: "power2.out" }).to(p, { y: 3, duration: 0.7, ease: "power2.in" });
    });
    const left = this.links.filter((_, i) => !this.gone.has(i));
    left.forEach((g, i) => gsap.to(g.position, { x: this.slot(i, left.length), duration: instant ? 0 : 0.6, delay: instant ? 0 : 0.95, ease: "power2.inOut" }));
  }
  private slot(i: number, n: number) { return (i - (n - 1) / 2) * (TILE[0] + BETWEEN); }
  private low(i: number, n: number) { return n > 1 && i % 2 === 0 ? -0.09 : 0; }
  /** Every frame, on narrow screens: they keep their place on screen, `top` px from the edge, but face a fixed way in the room, so turning the island shows their sides. */
  place(c: PerspectiveCamera, size: { w: number; h: number }, off: { ox: number; oy: number }, orbit: number, top: number, dt: number) {
    if (!this.key) return;
    this.lift = dt ? MathUtils.damp(this.lift, this.away ? 1 : 0, 5, dt) : this.away ? 1 : 0; this.row.visible = this.lift < 0.98; this.row.position.y = this.lift * 2.4;
    const n = this.links.length, u = n === 1 ? Math.min(100, (size.w - 40) / LONG[0]) : Math.min(size.w > 700 ? 115 : 104, (size.w - 14) / (n * TILE[0] + (n - 1) * BETWEEN));
    const metre = size.h / (2 * Math.tan(MathUtils.degToRad(c.fov / 2)) * DEPTH); // pixels, at that distance from the camera
    this.position.set(off.ox / metre, (size.h / 2 - top - off.oy) / metre, -DEPTH).applyMatrix4(c.matrixWorld); this.rotation.y = c.rotation.y; this.scale.setScalar(u / metre);
    for (const g of this.links) g.rotation.y = (n === 1 ? TURN * 0.6 : TURN) - orbit;
  }

  /** Nothing left to teach: the cloud takes them in. */
  reel(up: boolean, instant: boolean) {
    if (up === this.reeled) return; this.reeled = up; gsap.killTweensOf([this.inner.scale, this.inner.position]);
    const d = instant ? 0 : 0.9, o = { duration: d, delay: instant ? 0 : up ? 0.7 : 0, ease: up ? "back.in(1.4)" : "power2.out" };
    this.inner.visible = true; gsap.to(this.inner.position, { y: up ? 0.2 : 0, ...o }); const n = up ? 0.001 : 1; gsap.to(this.inner.scale, { x: n, y: n, z: n, ...o, onComplete: () => { this.inner.visible = !up; } });
  }
  sway(t: number) { this.links.forEach((g, i) => { g.rotation.z = 0.011 * Math.sin(t * 1.25 - i * 0.7); g.rotation.x = 0.02 * Math.sin(t * 0.9 - i * 0.5); }); }

  private plank(w = W, h = H, thick = THICK, b = 0.012, r = 0.06) {
    const x = w / 2 - b, y = h / 2 - b, s = new Shape();
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
    const g = new ExtrudeGeometry(s, { depth: thick - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 6 }), p = g.attributes.position, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / w + 0.5; uv[i * 2 + 1] = p.getY(i) / h + 0.5; }
    g.setAttribute("uv", new BufferAttribute(uv, 2)); return g;
  }
  private rope(to: Group, a: Vector3, b: Vector3, r: number, thick = false) {
    const d = b.clone().sub(a), m = new Mesh(new CylinderGeometry(r, r, d.length(), 8), createBoardMaterial(this.shared, null, thick));
    m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.copy(new Quaternion().setFromUnitVectors(UP, d.normalize())); to.add(m);
  }

  /** One board: wood, the drawing of the gesture and its words. Once done, a tick takes the place of the drawing. */
  private face(el: HTMLElement, big: boolean, bw = W, bh = H) {
    const c = document.createElement("canvas"), S = 2; c.width = PX * S; c.height = Math.round((PX * bh) / bw) * S;
    const g = c.getContext("2d")!, h = c.height / S, done = el.classList.contains("is-learned"), cream = "#fff6e4"; g.scale(S, S);
    this.wood(g, PX, h);
    g.lineCap = g.lineJoin = "round"; g.textBaseline = "middle"; g.fillStyle = g.strokeStyle = cream;
    let x = 40; const svg = done ? null : el.querySelector("svg"), keys = done ? [] : [...el.querySelectorAll("kbd")];
    if (done) { g.lineWidth = 9; g.strokeStyle = "#ffc46b"; g.beginPath(); g.moveTo(x + 12, h / 2 + 2); g.lineTo(x + 30, h / 2 + 20); g.lineTo(x + 64, h / 2 - 20); g.stroke(); x += 99; }
    if (svg) {
      const k = 2.35; g.save(); g.translate(x, h / 2 - 16 * k); g.scale(k, k); g.lineWidth = 2.5;
      this.draw(g, svg);
      g.restore(); x += 32 * k + 24;
    }
    keys.forEach((key) => {
      g.fillStyle = "#cdb78f"; g.beginPath(); g.roundRect(x, h / 2 - 24, 50, 56, 12); g.fill(); g.fillStyle = cream; g.beginPath(); g.roundRect(x, h / 2 - 28, 50, 54, 12); g.fill();
      g.fillStyle = "#5b2d1a"; g.font = '22px "Press Start 2P"'; g.textAlign = "center"; g.fillText(key.textContent!, x + 26, h / 2 + 1); x += 56;
    });
    if (keys.length) x += 20;
    const text = el.querySelector(":scope > span:last-child")!.textContent!, room = PX - x - 30, most = big ? 34 : 32, fit = (l: string[]) => Math.min(most, Math.floor(room / Math.max(...l.map((t) => t.length)))); // every pixel letter is as wide as it is tall
    let lines = [text]; if (fit(lines) < most) { // two lines, broken where the longest one is shortest
      const w = text.split(" "), cuts = w.slice(1).map((_, i) => [w.slice(0, i + 1).join(" "), w.slice(i + 1).join(" ")]).sort((a, b) => fit(b) - fit(a)); if (cuts[0] && fit(cuts[0]) > fit(lines)) lines = cuts[0];
    }
    const size = fit(lines); g.font = `${size}px "Press Start 2P"`; g.textAlign = "left"; g.fillStyle = cream; g.globalAlpha = done ? 0.6 : 1;
    lines.forEach((t, i) => { const y = h / 2 + (i - (lines.length - 1) / 2) * size * 1.35 + 2; g.fillText(t, x, y); });
    return this.texture(c);
  }
  /** A small board: the drawing on top and a single word under it. */
  private tile(el: HTMLElement) {
    const c = document.createElement("canvas"), U = 400, [w, h] = [TILE[0] * U, TILE[1] * U]; c.width = w; c.height = h; const g = c.getContext("2d")!, cream = "#fff6e4";
    this.wood(g, w, h, 2.2); g.lineCap = g.lineJoin = "round"; g.textBaseline = "middle"; g.textAlign = "center"; g.strokeStyle = cream;
    const svg = el.querySelector("svg"), keys = [...el.querySelectorAll("kbd")], word = el.querySelector(".board__word")!.textContent!;
    if (svg) { const k = 4.7; g.save(); g.translate(w / 2 - 16 * k, h * 0.42 - 16 * k); g.scale(k, k); g.lineWidth = 2.5; this.draw(g, svg); g.restore(); }
    keys.forEach((key, i) => { // W above A S D, as on the keyboard
      const s = 62, x = w / 2 + (i ? i - 2 : 0) * (s + 8) - s / 2, y = h * 0.42 + (i ? 2 : -s - 6);
      g.fillStyle = "#cdb78f"; g.beginPath(); g.roundRect(x, y + 5, s, s, 13); g.fill(); g.fillStyle = cream; g.beginPath(); g.roundRect(x, y, s, s, 13); g.fill(); g.fillStyle = "#5b2d1a"; g.font = '26px "Press Start 2P"'; g.fillText(key.textContent!, x + s / 2 + 2, y + s / 2 + 2);
    });
    g.fillStyle = cream; g.font = `${Math.min(52, Math.floor((w * 0.84) / word.length))}px "Press Start 2P"`; g.fillText(word, w / 2 + 3, h * 0.79); return this.texture(c);
  }
  private wood(g: CanvasRenderingContext2D, w: number, h: number, k = 1) {
    g.fillStyle = "#8a4a2b"; g.fillRect(0, 0, w, h); g.lineWidth = 1.6 * k;
    for (let y = -6; y < h + 6; y += 9 * k) { g.strokeStyle = `rgb(50 18 4 / ${0.16 + 0.12 * Math.abs(Math.sin(y * 1.7))})`; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 5 * k * Math.sin(y), w * 0.6, y - 5 * k, w, y + 4 * k * Math.cos(y)); g.stroke(); }
  }
  private draw(g: CanvasRenderingContext2D, svg: SVGElement) {
    svg.querySelectorAll("path").forEach((p) => g.stroke(new Path2D(p.getAttribute("d")!)));
    svg.querySelectorAll("rect").forEach((r) => { const [a, b, w, q, rx] = ["x", "y", "width", "height", "rx"].map((n) => Number(r.getAttribute(n))); g.beginPath(); g.roundRect(a, b, w, q, rx); g.stroke(); });
  }
  private texture(c: HTMLCanvasElement) {
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = this.anisotropy; return t;
  }
}
