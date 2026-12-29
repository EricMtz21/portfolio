// Frame times and transfer size of the production build: PORT=4330 bun scripts/perf.mjs
import { chromium } from "playwright-core";
const run = async (name, opt, cpu) => {
  const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
  const c = await b.newContext(opt), p = await c.newPage(); let bytes = 0; const s = await c.newCDPSession(p); await s.send("Network.enable"); s.on("Network.loadingFinished", (e) => (bytes += e.encodedDataLength));
  if (cpu) await s.send("Emulation.setCPUThrottlingRate", { rate: cpu });
  await p.addInitScript(() => { localStorage.setItem("room:mode", "scroll"); localStorage.setItem("room:mood", "cyber"); window.lcp = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true }); window.cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.cls += e.value; }).observe({ type: "layout-shift", buffered: true }); });
  const t = Date.now(); await p.goto(`http://localhost:${process.env.PORT ?? 4330}/`); await p.waitForSelector("html.is-ready", { state: "attached" }); const ready = Date.now() - t, kb = (bytes / 1024) | 0;
  const f = await p.evaluate(() => new Promise((r) => { const a = []; let l = performance.now(); const e = l + 8000; const H = document.documentElement.scrollHeight - innerHeight; (function k(n) { a.push(n - l); l = n; scrollTo(0, H * (1 - (e - n) / 8000)); n < e ? requestAnimationFrame(k) : r(a.slice(5).sort((x, y) => x - y)); })(l); }));
  console.log(name, { ready_ms: ready, kb_to_ready: kb, median: f[f.length >> 1].toFixed(1), p95: f[(f.length * 0.95) | 0].toFixed(1), worst: f.at(-1).toFixed(1), lcp: (await p.evaluate(() => window.lcp)) | 0, cls: +(await p.evaluate(() => window.cls)).toFixed(3) }); await b.close();
};
await run("desktop 1080p", { viewport: { width: 1920, height: 1080 } });
await run("phone, cpu/4", { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, 4);
