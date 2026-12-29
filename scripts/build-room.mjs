// art/bake (Blender output) -> public/room (what the browser downloads)
import sharp from "sharp";
import { execFileSync } from "node:child_process";
import { mkdirSync, copyFileSync, statSync, readdirSync } from "node:fs";
const B = "art/bake", O = "public/room"; mkdirSync(O + "/screens", { recursive: true });
const jobs = [];
for (const n of ["lm_shell_0", "lm_shell_1", "lm_props_0", "lm_props_1"]) {
  // 4:4:4 matters: each channel is a different lamp, chroma subsampling would bleed one into another
  const im = (s) => sharp(`${B}/${n}.png`).removeAlpha().resize(s, s, { kernel: "cubic" });
  jobs.push(im(2048).avif({ quality: 72, chromaSubsampling: "4:4:4", effort: 5 }).toFile(`${O}/${n}_2k.avif`), im(1024).avif({ quality: 74, chromaSubsampling: "4:4:4", effort: 5 }).toFile(`${O}/${n}_1k.avif`), im(1024).webp({ nearLossless: true, quality: 50 }).toFile(`${O}/${n}_1k.webp`));
}
jobs.push(sharp("art/textures/atlas.png").removeAlpha().webp({ quality: 86, smartSubsample: true }).toFile(`${O}/atlas_2k.webp`), sharp("art/textures/atlas.png").removeAlpha().resize(1024).webp({ quality: 88, smartSubsample: true }).toFile(`${O}/atlas_1k.webp`));
for (const p of ["arqademy", "sict", "deestradas", "elmolino", "biblioteca", "pos"]) jobs.push(sharp(`public/${p}mockup.webp`).resize(1024).webp({ quality: 82 }).toFile(`${O}/screens/${p}.webp`));
await Promise.all(jobs); copyFileSync(`${B}/lightmaps.json`, `${O}/lightmaps.json`);
const cli = ["node_modules/@gltf-transform/cli/bin/cli.js"];
execFileSync(process.execPath, [...cli, "weld", `${B}/room.raw.glb`, `${B}/w.glb`], { stdio: "inherit" });
execFileSync(process.execPath, [...cli, "meshopt", `${B}/w.glb`, `${O}/room.glb`, "--quantize-position", "14", "--quantize-texcoord", "15", "--quantize-normal", "8", "--quantize-color", "8"], { stdio: "inherit" });
for (const f of readdirSync(O)) console.log(f, (statSync(`${O}/${f}`).size / 1024) | 0, "KB");
