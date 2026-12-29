// Renders art/textures/atlas.html -> art/textures/atlas.png + cells.json
import { chromium } from "playwright-core";
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 2048, height: 2048 } });
const { icons } = JSON.parse(readFileSync("node_modules/@iconify-json/simple-icons/icons.json", "utf8"));
await p.addInitScript((i) => { window.ICONS = i; }, Object.fromEntries(["html5", "css", "javascript", "react", "nextdotjs", "tailwindcss", "nodedotjs", "express", "supabase", "postgresql", "git", "github", "figma", "vercel", "rust", "python"].map((k) => [k, icons[k].body]))); // logos on the book spines
await p.goto(pathToFileURL(resolve("art/textures/atlas.html")).href);
await p.evaluate(() => window.READY.then(() => document.fonts.ready));
await p.waitForTimeout(400);
await p.screenshot({ path: "art/textures/atlas.png" });
writeFileSync("art/textures/cells.json", JSON.stringify(await p.evaluate(() => window.CELLS)));
await b.close();
