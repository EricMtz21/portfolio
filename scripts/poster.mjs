// Renders the live room into the still images: public/room/poster.webp (no-3D hero) and public/og.jpg (link previews)
import { chromium } from "playwright-core"; import sharp from "sharp";
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const shot = async (w, h, css, plain) => {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.addInitScript(() => { localStorage.setItem("room:mode", "scroll"); localStorage.setItem("room:mood", "warm"); });
  await p.goto(`http://localhost:${process.env.PORT ?? 4321}/`); await p.waitForSelector("html.is-ready:not(.is-loading, .is-entering)", { state: "attached" }); await p.addStyleTag({ content: css }); await p.evaluate((x) => { const w = window.__room.world; w.boards.inner.visible = false; if (x) w.poster(); }, plain); await p.waitForTimeout(3500);
  const r = await p.screenshot(); await p.close(); return r;
};
const [a, o] = await Promise.all([shot(1600, 1200, ".bar,.sheet,.sign,.chip{display:none!important}", true), shot(1200, 630, ".bar,.chip,.sign{display:none!important}")]);
await sharp(a).webp({ quality: 80 }).toFile("public/room/poster.webp"); await sharp(o).jpeg({ quality: 86, mozjpeg: true }).toFile("public/og.jpg"); await b.close();
