import { BufferAttribute, CanvasTexture, CylinderGeometry, ExtrudeGeometry, Group, Mesh, Quaternion, Shape, SRGBColorSpace, Vector3 } from "three";
import { gsap } from "gsap";
import { b2t, CLOUD } from "./config";
import { createBoardMaterial, type SharedUniforms } from "./materials";

/** Metres. Every board hangs from the one above; the first one, from the cloud. */
const W = 1.6, H = 0.29, GAP = 0.085, DROP = 0.17, THICK = 0.045, ROPE = W * 0.33, PX = 640, UP = new Vector3(0, 1, 0);

/**
 * The controls as real things of the scene: they turn with the island and the walls hide them.
 * What they say (drawings included) is read from the HTML of components/Sign.astro, which stays in the page for screen readers.
 */
export class Boards extends Group {
  private links: Group[] = [];
  private inner = new Group();
  private reeled = false;
  constructor(private shared: SharedUniforms, private anisotropy: number) {
    super(); this.position.set(...b2t(CLOUD)); this.rotation.y = Math.PI / 4 - 0.06; this.add(this.inner); // the same way the name sign faces
  }

  /** `k` enlarges the boards on short screens, to the left and forward, clear of the house and the tree but still behind the wall. `room`: metres from the cloud to the edge of the screen. */
  async paint(els: HTMLElement[], k: number, room: number) {
    await Promise.all([document.fonts.load('10px "Press Start 2P"')]).catch(() => {});
    this.traverse((o) => { if (o instanceof Mesh) { o.geometry.dispose(); o.material.uniforms.map.value?.dispose(); o.material.dispose(); } });
    this.inner.clear(); this.links = [];
    const half = (W * k) / 2, cx = Math.max(0.65 - (k - 1) * 1.2 - half, half - room), cz = Math.min(1, (k - 1) * 1.15); let parent = this.inner;
    els.forEach((el, i) => {
      const g = new Group(), solo = els.length === 1;
      if (i === 0) { g.position.set(cx, -DROP, cz); g.scale.setScalar(k); for (const s of [-1, 1]) this.rope(this.inner, new Vector3(cx + s * ROPE * k, -DROP - 0.03 * k, cz), new Vector3(s * 0.4, 0.14, 0), 0.011 * Math.min(k, 1.5)); }
      else { g.position.set(0, -H - GAP, 0); for (const s of [-1, 1]) this.rope(g, new Vector3(s * ROPE, -0.03, 0), new Vector3(s * ROPE, GAP + 0.03, 0), 0.011); }
      const m = new Mesh(this.plank(), createBoardMaterial(this.shared, this.face(el, solo))); m.position.set(0, -H / 2, -THICK / 2); m.rotation.z = (i % 2 ? 1 : -1) * 0.014; g.add(m);
      parent.add(g); parent = g; this.links.push(g);
    });
  }
  /** Nothing left to teach: the cloud takes them in. */
  reel(up: boolean, instant: boolean) {
    if (up === this.reeled) return; this.reeled = up; gsap.killTweensOf([this.inner.scale, this.inner.position]);
    const d = instant ? 0 : 0.9, o = { duration: d, delay: instant ? 0 : up ? 0.7 : 0, ease: up ? "back.in(1.4)" : "power2.out" };
    this.inner.visible = true; gsap.to(this.inner.position, { y: up ? 0.2 : 0, ...o }); const n = up ? 0.001 : 1; gsap.to(this.inner.scale, { x: n, y: n, z: n, ...o, onComplete: () => { this.inner.visible = !up; } });
  }
  sway(t: number) { this.links.forEach((g, i) => { g.rotation.z = 0.011 * Math.sin(t * 1.25 - i * 0.7); g.rotation.x = 0.02 * Math.sin(t * 0.9 - i * 0.5); }); }

  private plank() {
    const x = W / 2 - 0.012, y = H / 2 - 0.012, r = 0.06, s = new Shape();
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
    const g = new ExtrudeGeometry(s, { depth: THICK - 0.024, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 6 }), p = g.attributes.position, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / W + 0.5; uv[i * 2 + 1] = p.getY(i) / H + 0.5; }
    g.setAttribute("uv", new BufferAttribute(uv, 2)); return g;
  }
  private rope(to: Group, a: Vector3, b: Vector3, r: number) {
    const d = b.clone().sub(a), m = new Mesh(new CylinderGeometry(r, r, d.length(), 8), createBoardMaterial(this.shared, null));
    m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.copy(new Quaternion().setFromUnitVectors(UP, d.normalize())); to.add(m);
  }

  /** One board: wood, the drawing of the gesture and its words, struck through once done. */
  private face(el: HTMLElement, big: boolean) {
    const c = document.createElement("canvas"), S = 2; c.width = PX * S; c.height = Math.round((PX * H) / W) * S;
    const g = c.getContext("2d")!, h = c.height / S, done = el.classList.contains("is-learned"), cream = "#fff6e4"; g.scale(S, S);
    g.fillStyle = "#8a4a2b"; g.fillRect(0, 0, PX, h); g.lineWidth = 1.6;
    for (let y = -6; y < h + 6; y += 9) { g.strokeStyle = `rgb(50 18 4 / ${0.16 + 0.12 * Math.abs(Math.sin(y * 1.7))})`; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(PX * 0.3, y + 5 * Math.sin(y), PX * 0.6, y - 5, PX, y + 4 * Math.cos(y)); g.stroke(); }
    g.lineCap = g.lineJoin = "round"; g.textBaseline = "middle"; g.fillStyle = g.strokeStyle = cream; g.globalAlpha = done ? 0.45 : 1;
    let x = 40; const svg = el.querySelector("svg"), keys = el.querySelectorAll("kbd");
    if (svg) {
      const k = 2.35; g.save(); g.translate(x, h / 2 - 16 * k); g.scale(k, k); g.lineWidth = 2.5;
      svg.querySelectorAll("path").forEach((p) => g.stroke(new Path2D(p.getAttribute("d")!)));
      svg.querySelectorAll("rect").forEach((r) => { const [a, b, w, q, rx] = ["x", "y", "width", "height", "rx"].map((n) => Number(r.getAttribute(n))); g.beginPath(); g.roundRect(a, b, w, q, rx); g.stroke(); });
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
    const size = fit(lines); g.font = `${size}px "Press Start 2P"`; g.textAlign = "left"; g.fillStyle = cream; g.globalAlpha = done ? 0.75 : 1; g.lineWidth = 5;
    lines.forEach((t, i) => { const y = h / 2 + (i - (lines.length - 1) / 2) * size * 1.35 + 2; g.fillText(t, x, y); if (done) { g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + t.length * size + 4, y - 2); g.stroke(); } });
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = this.anisotropy; return t;
  }
}
