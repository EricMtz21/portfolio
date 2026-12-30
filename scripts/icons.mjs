// Objects from Blender (art/blender/icons.py, plus house-warm.png of stills.py saved as home.png) -> public/room/dock/<section>.webp, all standing on the same line.   bun scripts/icons.mjs <folder with the PNGs>
import sharp from "sharp"; import { mkdirSync, readdirSync } from "node:fs"; import { join } from "node:path";
const W = 168, H = 144, out = "public/room/dock"; mkdirSync(out, { recursive: true });
/** Crumbs of the furniture around the monitor: anything loose and tiny goes. */
const clean = async (file) => {
  const { data: d, info: { width: w, height: h } } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), seen = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) if (!seen[i] && d[i * 4 + 3]) {
    const isle = [i]; seen[i] = 1;
    for (let k = 0; k < isle.length; k++) { const q = isle[k], x = q % w; for (const [n, ok] of [[q - 1, x > 0], [q + 1, x < w - 1], [q - w, q >= w], [q + w, q < w * (h - 1)]]) if (ok && !seen[n] && d[n * 4 + 3]) { seen[n] = 1; isle.push(n); } }
    if (isle.length < 200) for (const q of isle) d[q * 4 + 3] = 0;
  }
  return sharp(d, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
};
await Promise.all(readdirSync(process.argv[2]).filter((f) => f.endsWith(".png")).map(async (f) => {
  const cut = await sharp(await clean(join(process.argv[2], f))).trim({ threshold: 8 }).png().toBuffer(), { data, info } = await sharp(cut).resize({ width: W, height: H, fit: "inside" }).sharpen({ sigma: 0.6 }).png().toBuffer({ resolveWithObject: true });
  const o = await sharp({ create: { width: W, height: H, channels: 4, background: "#0000" } }).composite([{ input: data, left: (W - info.width) >> 1, top: H - info.height }]).webp({ quality: 86, alphaQuality: 95, effort: 6 }).toFile(join(out, f.replace("png", "webp"))); console.log(f, info.width, info.height, (o.size / 1024).toFixed(1) + " KB");
}));
