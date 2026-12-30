// Renders the live room into public/og.jpg (link previews). Needs the dev server.   The photographs of the page without 3D come from Blender: art/blender/stills.py
import { chromium } from "playwright-core"; import sharp from "sharp";
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] }), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.addInitScript(() => { localStorage.setItem("room:mode", "scroll"); localStorage.setItem("room:mood", "warm"); });
await p.goto(`http://localhost:${process.env.PORT ?? 4321}/`); await p.waitForSelector("html.is-ready:not(.is-loading, .is-entering)", { state: "attached" });
await p.addStyleTag({ content: ".bar,.chip,.sign{display:none!important}" }); await p.evaluate(() => { window.__room.world.boards.inner.visible = false; }); await p.waitForTimeout(3500);
await sharp(await p.screenshot()).jpeg({ quality: 86, mozjpeg: true }).toFile("public/og.jpg");
await b.close();
