// Photographs from Blender (art/blender/stills.py) -> public/room/<view>-<mood>.webp and a half-size -s.webp for small screens.   bun scripts/stills.mjs <folder with the PNGs> [views, all by default]
import sharp from "sharp"; import { readdirSync } from "node:fs"; import { join } from "node:path";
const [dir, ...only] = process.argv.slice(2), files = readdirSync(dir).filter((f) => /^\w+-\w+\.png$/.test(f) && (!only.length || only.includes(f.split("-")[0]))); let box, sum = 0;
for (const f of files) {
  const [view, mood] = f.slice(0, -4).split("-"); let im = await sharp(join(dir, f)).png().toBuffer();
  if (view === "house") { // the house alone: every light is cut to the same box
    if (!box) { const { info } = await sharp(im).trim({ threshold: 1 }).toBuffer({ resolveWithObject: true }); box = { left: -info.trimOffsetLeft, top: -info.trimOffsetTop, width: info.width & ~1, height: info.height & ~1 }; }
    im = await sharp(im).extract(box).png().toBuffer();
  }
  const { width, height } = await sharp(im).metadata();
  for (const [end, w] of [["", width], ["-s", width / 2]]) { const o = await sharp(im).resize({ width: w }).webp({ quality: 82, alphaQuality: 90, effort: 6, smartSubsample: true }).toFile(`public/room/${view}-${mood}${end}.webp`); sum += o.size; console.log(view + "-" + mood + end, o.width, o.height, Math.round(o.size / 1024) + " KB"); }
}
console.log(files.length, "photographs,", (sum / 1048576).toFixed(1), "MB in all");
