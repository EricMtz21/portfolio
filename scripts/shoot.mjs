// bun scripts/shoot.mjs outDir  name:WxH:mode:mood:stop[+step] (explore) | #stop[+screens] (scroll)[:lang] ...
import { chromium } from "playwright-core";
const [out, ...jobs] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const run = async (j) => {
  const [name, size, mode, mood, at = "home", lang = "es"] = j.split(":"); const [width, height] = size.split("x").map(Number);
  const c = await b.newContext({ viewport: { width, height }, hasTouch: width < 700, isMobile: width < 700, deviceScaleFactor: 1 });
  const p = await c.newPage(); p.on("console", (m) => ["error", "warning"].includes(m.type()) && console.log(name, m.text().slice(0, 600))); p.on("pageerror", (e) => console.log(name, "PAGEERROR", e.message));
  if (mode !== "new") await p.addInitScript(([m, l]) => { localStorage.setItem("room:mode", m); localStorage.setItem("room:mood", l); }, [mode, mood]);
  await p.goto(`http://localhost:${process.env.PORT ?? 4321}/${lang === "en" ? "en/" : ""}`);
  if (mode !== "simple") await p.waitForSelector("html.is-ready:not(.is-loading, .is-entering)", { timeout: 45000, state: "attached" }).catch(() => console.log(name, "NOT READY"));
  await p.waitForTimeout(1500);
  if (at !== "home") {
    if (mode === "explore") await p.evaluate(([id, n]) => window.__room.go(id, +n || 0), at.split("+"));
    else if (mode === "scroll") await p.evaluate(([id, n]) => { const e = document.getElementById(id); scrollTo({ top: e.offsetTop + n * innerHeight, behavior: "instant" }); }, [at.slice(1).split("+")[0], +(at.split("+")[1] ?? 0)]);
    else if (at[0] === "#") await p.evaluate((s) => document.querySelector(s).scrollIntoView({ behavior: "instant" }), at);
    else await p.evaluate((f) => scrollTo({ top: f * (document.documentElement.scrollHeight - innerHeight), behavior: "instant" }), +at);
  }
  await p.waitForTimeout(3300); await p.screenshot({ path: `${out}/${name}.png` }); await c.close();
};
while (jobs.length) await Promise.all(jobs.splice(0, 4).map(run));
await b.close();
