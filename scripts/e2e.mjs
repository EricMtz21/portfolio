// Main flows in a real browser: node scripts/e2e.mjs
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
const base = `http://localhost:${process.env.PORT ?? 4321}/`, b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const S = JSON.parse(readFileSync("src/scripts/world/scene.json", "utf8"));
let bad = 0; const ok = (n, v, x = "") => { if (!v) bad++; console.log(v ? "ok  " : "FAIL", n, v ? "" : x); };
const open = async (opts = {}, seed) => { const c = await b.newContext({ viewport: { width: 1280, height: 800 }, ...opts }); const p = await c.newPage(); p.errs = []; p.on("pageerror", (e) => p.errs.push(e.message)); p.on("console", (m) => m.type() === "error" && p.errs.push(m.text().slice(0, 200))); if (seed) await p.addInitScript(([m, l]) => { if (!localStorage.getItem("room:mode")) { localStorage.setItem("room:mode", m); localStorage.setItem("room:mood", l); } }, seed); await p.goto(base); return p; };
const ready = (p) => p.waitForSelector("html.is-ready:not(.is-loading, .is-entering)", { state: "attached", timeout: 40000 }); const ds = (p, k) => p.evaluate((k) => document.documentElement.dataset[k], k);
// the element's on-screen box must match the projected corners of its sheet
const onSheet = (p, id) => p.evaluate((id) => { const r = document.querySelector(`[data-surface="${id}"]`).getBoundingClientRect(), c = window.__room.corners(id), x = c.map((q) => q.x), y = c.map((q) => q.y); return Math.max(Math.abs(r.left - Math.min(...x)), Math.abs(r.right - Math.max(...x)), Math.abs(r.top - Math.min(...y)), Math.abs(r.bottom - Math.max(...y))) < 4; }, id);
// a free point of the screen where the pointer would touch that object: the middle one of all that qualify
const find3d = (p, id) => p.evaluate((id) => { const w = window.__room.world, hit = []; for (let y = 70; y < innerHeight - 8; y += 10) for (let x = 8; x < innerWidth; x += 10) if (w.pick(x, y) === id && !document.elementFromPoint(x, y)?.closest("button, a, .bar, .sheet.is-on")) hit.push({ x, y }); return hit[hit.length >> 1] ?? null; }, id);
const flows = {
  async welcome() {
    const p = await open(); await ready(p); ok("welcome opens", await p.locator("#welcome").evaluate((d) => d.open)); ok("starts dark", (await ds(p, "mood")) === "off");
    await p.locator("#welcome .mood--purple").click(); ok("light previews", (await ds(p, "mood")) === "purple");
    await p.locator('[data-choose="explore"]').click(); await p.waitForTimeout(1200); ok("explore chosen", (await ds(p, "mode")) === "explore" && !(await p.locator("#welcome").evaluate((d) => d.open)));
    await p.reload(); await ready(p); ok("choice remembered", (await ds(p, "mode")) === "explore" && (await ds(p, "mood")) === "purple" && !(await p.locator("#welcome").evaluate((d) => d.open))); ok("welcome: no errors", !p.errs.length, p.errs.join());
  },
  async explore() {
    const p = await open({}, ["explore", "warm"]); await ready(p); await p.waitForTimeout(1500);
    // click a point of the object that is really visible: not under a label and picked as that object
    const click3d = async (id) => { const s = await p.evaluate(([a, b, id]) => { const w = window.__room.world; for (let n = 0; n < 125; n++) { const f = [n % 5, ((n / 5) | 0) % 5, (n / 25) | 0].map((k) => 0.1 + k * 0.2), q = w.toScreen(a.map((v, i) => v + (b[i] - v) * f[i])); if (w.pick(q.x, q.y) === id && !document.elementFromPoint(q.x, q.y)?.closest("button, a, .sheet.is-on")) return q; } return null; }, [...S.targets[id], id]); if (s) await p.mouse.click(s.x, s.y); else console.log("     nothing clickable for", id); return !!s; };
    await p.locator('[data-spot="projects"]').focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(1700); ok("keyboard opens projects", (await ds(p, "at")) === "projects"); ok("focus on heading", await p.evaluate(() => document.activeElement?.id === "projects-title"));
    const cur = p.locator(".slide.is-cur"); ok("text sits on the monitor", await onSheet(p, "monitor")); await cur.locator("summary").click(); await p.waitForTimeout(300); ok("breakdown opens on the screen", await cur.locator(".case__pair").first().isVisible()); await cur.locator("summary").click();
    await p.locator('[data-step="1"]').click(); await p.waitForTimeout(500); ok("next project", (await cur.getAttribute("data-slide")) === "1"); await p.keyboard.press("ArrowLeft"); await p.waitForTimeout(500); ok("arrow key goes back", (await cur.getAttribute("data-slide")) === "0");
    await p.keyboard.press("Escape"); ok("esc returns", (await ds(p, "at")) === "home"); ok("focus returns", await p.evaluate(() => document.activeElement?.dataset.spot === "projects")); await p.waitForTimeout(2200);
    await click3d("lights"); await p.waitForTimeout(2300); ok("3D switch zooms", (await ds(p, "at")) === "lights", await ds(p, "at")); await click3d("cyber"); await p.waitForTimeout(300); ok("3D button sets cyber", (await ds(p, "mood")) === "cyber", await ds(p, "mood")); await p.locator("[data-leave]").click(); await p.waitForTimeout(2300);
    await click3d("cat"); await p.waitForTimeout(200); ok("cat talks", await p.locator(".bubble.is-on").count()); await click3d("cat2"); await p.waitForTimeout(200); ok("second cat talks", await p.locator(".bubble.is-on").count()); await click3d("photo-2"); await p.waitForTimeout(600); ok("print opens its project", (await ds(p, "at")) === "projects" && (await p.locator(".slide.is-cur").getAttribute("data-slide")) === "2"); await p.keyboard.press("Escape"); await p.waitForTimeout(2200); await click3d("about"); await p.waitForTimeout(300); ok("bed opens about", (await ds(p, "at")) === "about", await ds(p, "at"));
    await p.locator(".bar__nav a[href='#contact']").click(); ok("nav works in explore", (await ds(p, "at")) === "contact");
    await p.locator(".bar__settings").click(); await p.locator(".settings [data-music]").click(); await p.waitForTimeout(500); ok("music on", (await p.locator("[data-music]").getAttribute("aria-pressed")) === "true");
    await p.locator(".settings .mode", { hasText: "Con scroll" }).click(); await p.waitForTimeout(600); ok("switch to scroll keeps place", (await ds(p, "at")) === "contact" && (await p.evaluate(() => scrollY)) > 1000); ok("explore: no errors", !p.errs.length, p.errs.join());
  },
  async toys() {
    const p = await open({}, ["explore", "warm"]); await ready(p); await p.waitForTimeout(1500);
    const touch = async (id, how) => { const s = await find3d(p, id); if (!s) { ok(`${id} can be reached`, false); return; } await p.mouse[how](s.x, s.y); await p.waitForTimeout(how === "move" ? 700 : 1900); };
    const get = (f) => p.evaluate(`(() => { const w = window.__room.world, P = (n) => w.pivots.get(n); return ${f}; })()`), over = (f) => p.evaluate(`(async () => { const w = window.__room.world, P = (n) => w.pivots.get(n), v = []; for (const end = performance.now() + 1000; performance.now() < end; ) { v.push(${f}); await new Promise(requestAnimationFrame); } return Math.max(...v) - Math.min(...v); })()`);
    await touch("curtains", "click"); ok("curtains close", (await get("w.rail.uShut.value")) === 1); await touch("curtains", "click"); ok("curtains open", (await get("w.rail.uShut.value")) === 0);
    await touch("sun-0", "move"); ok("corner lamp and its light tremble", (await over("P('sunlamp').rotation.x")) > 0.004 && (await over("w.shared.uSunDir.value[0].y")) > 0.001);
    await touch("cat", "move"); ok("tail moves", (await over("w.meshes.get('tail').material.uniforms.uBend.value")) > 0.05);
    await touch("keyboard", "move"); ok("keys go down", (await over("Math.min(...w.keys.map((k) => k.g.position.y - k.y))")) > 0.003);
    await touch("mouse", "move"); ok("mouse moves", (await over("P('mouse').position.x")) > 0.004);
    const z = await get("P('tome-1').position.z"); await touch("tomes", "move"); ok("books slide out", (await get("P('tome-1').position.z")) - z > 0.03);
    await touch("slippers", "click"); ok("slippers turn", (await get("P('slide-0').rotation.y")) > 0.3);
    await p.mouse.move(640, 90); await p.waitForTimeout(1500); const cam = () => get("w.camera.position.toArray()"), c0 = await cam(), far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
    await p.mouse.move(500, 380); for (let i = 0; i < 5; i++) { await p.mouse.wheel(0, -240); await p.waitForTimeout(60); } await p.waitForTimeout(900); const c1 = await cam(); ok("wheel brings the room closer", far(c0, c1) > 4, far(c0, c1));
    for (let i = 0; i < 9; i++) { await p.mouse.wheel(0, 240); await p.waitForTimeout(60); } await p.mouse.move(640, 90); await p.waitForTimeout(1800); ok("wheel goes back to the same frame", far(c0, await cam()) < 0.15, far(c0, await cam()));
    for (const [key, axis] of [["d", [1, 1]], ["w", [-1, 1]]]) { // right and into the room, seen from the front corner; blender x,y -> site x,-z
      const a = await cam(); await p.keyboard.down(key); await p.waitForTimeout(500); await p.keyboard.up(key); await p.waitForTimeout(700); const b2 = await cam(), go = (b2[0] - a[0]) * axis[0] - (b2[2] - a[2]) * axis[1]; ok(`${key.toUpperCase()} walks`, go > 0.8, go);
      const c = await cam(); await p.waitForTimeout(300); ok(`${key.toUpperCase()} stops when released`, far(c, await cam()) < 0.05);
    }
    await p.keyboard.press("0"); await p.waitForTimeout(1200); ok("0 returns to the start", far(c0, await cam()) < 0.15, far(c0, await cam()));
    await touch("sign", "click"); await p.waitForTimeout(600); ok("name sign opens about", (await ds(p, "at")) === "about");
    await p.locator('[data-flip="1"]').click(); await p.waitForTimeout(1400); ok("page turns", (await p.locator('.leaf.is-cur[data-leaf="1"]').count()) === 2 && (await p.locator('.leaf[data-leaf="1"] .play').isVisible()) && !(await p.locator("html.is-turning").count())); ok("second spread sits on the book", (await onSheet(p, "journal-l")) && (await onSheet(p, "journal-r")));
    await p.locator('[data-flip="0"]').click(); await p.waitForTimeout(1400); ok("page turns back", await p.locator("#about-title").isVisible()); ok("toys: no errors", !p.errs.length, p.errs.join());
  },
  async controls() { // the boards: on screen, clear of the labels, ticked off by doing
    await Promise.all([[1440, 900], [1920, 1080], [1366, 768], [1200, 800], [1024, 768], [1000, 900], [820, 1180, 1], [390, 844, 1], [320, 568, 1], [844, 390, 1], [667, 375, 1]].map(async ([width, height, touch]) => {
      const p = await open({ viewport: { width, height }, hasTouch: !!touch, isMobile: !!touch }, ["explore", "warm"]); await ready(p); await p.waitForTimeout(2500);
      const r = await p.evaluate(() => { const q = (s) => [...document.querySelectorAll(s)].filter((e) => e.offsetWidth).map((e) => ({ n: e.textContent.trim(), r: e.getBoundingClientRect() })), w = window.__room.world, B = w.boards.links.map((g) => { const m = g.children.find((c) => c.geometry.type === "ExtrudeGeometry"), P = m.geometry.attributes.position, X = [], Y = []; m.updateWorldMatrix(true, false); for (let i = 0; i < P.count; i++) { const v = m.position.clone().fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld), s = w.toScreen([v.x, -v.z, v.y]); X.push(s.x); Y.push(s.y); } return { n: "3D", r: { left: Math.min(...X), right: Math.max(...X), top: Math.min(...Y), bottom: Math.max(...Y) } }; }), out = []; for (const b of B) { if (b.r.left < 0 || b.r.right > innerWidth || b.r.top < 0 || b.r.bottom > innerHeight) out.push(b.n + " off screen"); for (const s of q(".spot:not(.is-out), .bar")) if (b.r.left < s.r.right && s.r.left < b.r.right && b.r.top < s.r.bottom && s.r.top < b.r.bottom) out.push(b.n + " x " + s.n.slice(0, 20)); } return { n: B.length, out }; });
      ok(`boards at ${width}x${height}`, r.n === (touch ? 3 : 4) && !r.out.length, JSON.stringify(r)); await p.context().close();
    }));
    const p = await open({}, ["explore", "warm"]); await ready(p); await p.waitForTimeout(1500); const has = (id) => p.locator(`.board--free[data-learn="${id}"].is-learned`).count().then(Boolean);
    await p.mouse.move(640, 90); await p.mouse.down(); await p.mouse.move(700, 100, { steps: 4 }); await p.mouse.up(); ok("dragging ticks its board", (await has("drag")) && !(await has("tap")));
    await p.keyboard.press("d"); await p.mouse.wheel(0, -200); await p.waitForTimeout(200); ok("walking and zooming tick theirs", (await has("walk")) && (await has("zoom")));
    await p.keyboard.press("0"); await p.locator('[data-spot="resume"]').click(); await p.keyboard.press("Escape"); ok("all done: boards go up", await p.locator(".sign.is-done").count()); ok("controls: no errors", !p.errs.length, p.errs.join());
    const q = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, ["explore", "warm"]); await ready(q); await q.waitForTimeout(1500); const row = () => q.evaluate(() => { const b = window.__room.world.boards; return { up: b.links.map((g) => g.position.y > 2), x: b.links.map((g) => +g.position.x.toFixed(2)), on: b.row.visible }; });
    await q.mouse.move(195, 600); await q.mouse.down(); await q.mouse.move(225, 600, { steps: 4 }); await q.mouse.up(); await q.waitForTimeout(2200); const one = await row(); ok("narrow: the learned board is pulled up, the rest close ranks", one.up.join() === "false,true,false" && Math.abs(one.x[0] + one.x[2]) < 0.02 && one.x[2] < 0.7, JSON.stringify(one));
    await q.locator('.dock a[href="#about"]').tap(); await q.waitForTimeout(1500); ok("narrow: out of the way inside a section", !(await row()).on); ok("narrow: no errors", !q.errs.length, q.errs.join());
  },
  async phone() { // the dock, the pager, one step per swipe and the reading sheet
    const phone = (width, height) => ({ viewport: { width, height }, hasTouch: true, isMobile: true });
    const p = await open(phone(390, 664), ["scroll", "warm"]); await ready(p); await p.waitForTimeout(1200); const cdp = await p.context().newCDPSession(p), count = () => p.locator("[data-count]").textContent();
    const swipe = async (by) => { const y = by < 0 ? 520 : 200, touch = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints }); await touch("touchStart", [{ x: 195, y }]); for (let i = 1; i <= 7; i++) { await touch("touchMove", [{ x: 195, y: y + (by * i) / 7 }]); await p.waitForTimeout(8); } await touch("touchEnd", []); await p.waitForTimeout(1500); };
    await swipe(-120); ok("one swipe, first sheet", (await ds(p, "at")) === "about" && (await count()) === "1 / 4", await count()); await swipe(-300); ok("next swipe, next sheet", (await count()) === "2 / 4", await count()); await swipe(260); ok("swipe back", (await count()) === "1 / 4", await count());
    for (const id of ["projects", "skills", "resume", "contact", "home", "projects"]) { await p.locator(`.dock a[href="#${id}"]`).tap(); await p.waitForTimeout(700); ok(`dock to ${id}`, (await ds(p, "at")) === id && (await p.locator(`.dock a[href="#${id}"]`).getAttribute("aria-current")) === "true", await ds(p, "at")); }
    await p.locator('[data-hop="1"]').tap(); await p.waitForTimeout(1500); ok("pager: next project", (await count()) === "2 / 6", await count());
    await p.locator(".slide.is-cur summary").tap(); await p.waitForTimeout(600); ok("breakdown opens as a sheet", (await p.locator(".reader .case__pair").first().isVisible()) && (await p.locator("#reader-title").textContent()) === (await p.locator(".slide.is-cur h3").textContent())); await p.locator("[data-reader-close]").tap(); await p.waitForTimeout(300); ok("sheet closes in the same place", !(await p.locator(".reader").isVisible()) && (await count()) === "2 / 6"); ok("phone: no errors", !p.errs.length, p.errs.join());
    const q = await open(phone(360, 740), ["explore", "warm"]); await ready(q); await q.locator('.dock a[href="#about"]').tap(); await q.waitForTimeout(1500); for (let i = 0; i < 4; i++) { await q.locator('[data-hop="1"]').tap(); await q.waitForTimeout(500); } ok("explore: the pager goes on to the next section", (await ds(q, "at")) === "skills", await ds(q, "at"));
    await Promise.all([[320, 568], [390, 664], [820, 1180]].map(async ([w, h]) => { // every sheet above the arrows, and the arrows by the thumb, right above the dock
      const r = await open(phone(w, h), ["explore", "warm"]); await ready(r); const bad = [];
      for (const [id, n] of [["about", 1], ["skills", 0], ["skills", 1], ["projects", 0], ["resume", 0], ["contact", 0]]) { await r.evaluate(([id, n]) => window.__room.go(id, n), [id, n]); await r.waitForTimeout(2300); const x = await r.evaluate(() => { const d = document.querySelector(".dock").getBoundingClientRect(), t = [...document.querySelectorAll(".sheet.is-on :is(h2,h3,p,.btn,.mail,li)")].filter((e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !e.closest(".leaf:not(.is-cur), .slide:not(.is-cur), details:not([open]) > :not(summary)")).map((e) => e.getBoundingClientRect()).filter((b) => b.left < innerWidth * 0.7 && b.right > innerWidth * 0.3); const g = document.querySelector(".pager").getBoundingClientRect(), s = document.querySelector(".bar").getBoundingClientRect(); return { ok: g.bottom <= d.top && g.top > innerHeight - 160 && g.height < 60 && g.left >= 0 && g.right <= s.left && t.every((b) => b.bottom <= g.top + 1 && b.left >= -1 && b.right <= innerWidth + 1), dock: d.left >= 0 && document.querySelector(".dock ul").scrollWidth <= document.querySelector(".dock ul").clientWidth }; }); if (!x.ok || !x.dock) bad.push(id + n + JSON.stringify(x)); }
      ok(`everything readable at ${w}x${h}`, !bad.length, bad.join()); await r.context().close();
    }));
  },
  async scroll() {
    const p = await open({}, ["scroll", "warm"]); await ready(p);
    for (const id of ["about", "skills", "projects", "resume", "contact"]) { await p.locator(`.bar__nav a[href='#${id}']`).click(); await p.waitForFunction((id) => document.documentElement.dataset.at === id, id, { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(1600); ok(`nav to ${id}`, (await ds(p, "at")) === id && (await p.locator(`.bar__nav a[href='#${id}']`).getAttribute("aria-current")) === "true", await ds(p, "at")); const sh = await p.locator(".sheet.is-on").first().getAttribute("data-surface").catch(() => null); ok(`${id} text on its object`, sh && (await onSheet(p, sh)), sh); }
    await p.locator(".mail").focus(); await p.keyboard.press("Shift+Tab"); await p.waitForTimeout(500); ok("tabbing brings the sheet along", (await ds(p, "at")) === "resume", await ds(p, "at"));
    await p.locator(".bar__nav a[href='#contact']").click(); await p.waitForTimeout(1200);
    const y = await p.evaluate(() => scrollY); await p.locator(".bar__settings").click(); await p.locator("[data-lang]").click(); await p.waitForURL("**/en/**"); await p.waitForTimeout(800);
    ok("english, canvas kept", (await p.locator("html").getAttribute("lang")) === "en" && (await p.locator("html.is-ready").count())); ok("scroll kept", Math.abs((await p.evaluate(() => scrollY)) - y) < 400); ok("no sideways scroll", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); ok("scroll: no errors", !p.errs.length, p.errs.join());
  },
  async plain() {
    for (const width of [1280, 390]) {
      const p = await open({ viewport: { width, height: 844 } }, ["simple", "warm"]); await p.waitForTimeout(800);
      const seen = () => p.locator("#projects .slide").evaluateAll((l) => l.flatMap((s, i) => (getComputedStyle(s).visibility === "visible" ? [i] : [])).join());
      ok(`plain ${width}: one project on screen`, (await seen()) === "0", await seen());
      await p.locator(".slide.is-picked .case > summary").click(); ok(`plain ${width}: breakdown opens`, await p.locator(".slide.is-picked .case__result").isVisible());
      await p.locator("[data-pick='2']").focus(); await p.keyboard.press("Enter"); ok(`plain ${width}: list changes the project`, (await seen()) === "2" && (await p.locator("[data-pick='2']").getAttribute("aria-pressed")) === "true" && !(await p.locator(".case[open]").count()), await seen());
      // slow network: the old photograph must stay until the new one is there
      await p.route("**/room/*-purple*.webp", async (r) => { await new Promise((f) => setTimeout(f, 700)); await r.continue(); });
      await p.locator(".hero__light .mood--purple").click(); await p.waitForTimeout(250); const blank = () => p.locator("[data-pic]").evaluateAll((l) => l.filter((d) => ![...d.children].some((i) => getComputedStyle(i).display !== "none")).length);
      ok(`plain ${width}: no photograph disappears while the light loads`, !(await blank()) && (await p.locator(".hero__art .lit--warm").isVisible()));
      await p.waitForTimeout(3000); ok(`plain ${width}: the light changes the photographs`, !(await blank()) && (await p.locator(".hero__art .lit--purple").isVisible()) && !(await p.locator(".hero__art .lit--warm").isVisible()));
      ok(`plain ${width}: the project sits on the monitor`, await p.evaluate(() => { const d = document.querySelector(".pic--desk").getBoundingClientRect(), s = document.querySelector(".slide.is-picked .slide__shot").getBoundingClientRect(); return s.width > d.width * 0.5 && s.left > d.left && s.right < d.right && s.top > d.top && s.bottom < d.bottom; }));
      ok(`plain ${width}: no sideways scroll, no errors`, (await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)) && !p.errs.length, p.errs.join());
    }
  },
  async lost() { // an address that does not exist, in both languages, and its switch
    for (const [path, home, width] of [["no-existe", "/", 1280], ["en/nope", "/en/", 390]]) {
      const p = await open({ viewport: { width, height: 844 } }); const r = await p.goto(base + path); await p.waitForTimeout(500); const h = p.locator("h1:visible");
      ok(`404 /${path}`, r.status() === 404 && (await h.count()) === 1 && (await p.locator(".btn:visible").first().getAttribute("href")) === home && (await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)));
      await p.locator("[data-light]:visible").click(); await p.waitForTimeout(800); ok(`404 /${path}: the light comes on`, (await p.locator(".lost__lit").evaluate((i) => getComputedStyle(i).opacity)) === "1" && !p.errs.filter((e) => !/404/.test(e)).length, p.errs.join());
    }
  },
  async counts() { // what is sent to the statistics (nothing leaves this computer: window.va is a stand-in)
    const p = await open({ permissions: ["clipboard-read", "clipboard-write"] }, ["simple", "warm"]); await p.waitForTimeout(800); await p.evaluate(() => { window.sent = []; window.va = (t, d) => window.sent.push(t + " " + d?.path); });
    await p.locator("[data-copy]").click(); await p.locator("a[download]").click(); await p.waitForTimeout(400); const s = await p.evaluate(() => window.sent.join()); ok("copies and downloads are counted", s === "pageview /evento/correo-copiado,pageview /evento/cv-descargado-es", s);
  },
  async fallback() {
    const c = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await c.newPage(); await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; }); await p.goto(base); await p.waitForTimeout(2500);
    ok("no WebGL -> plain page", (await ds(p, "mode")) === "simple" && !(await p.locator("#welcome").evaluate((d) => d.open))); ok("content readable", await p.locator("#projects .slide h3").first().isVisible()); ok("plain: no sideways scroll", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const n = await b.newContext({ javaScriptEnabled: false }); const q = await n.newPage(); await q.goto(base); ok("no JS -> content", await q.locator("#contact .mail").isVisible());
    const r = await open({ reducedMotion: "reduce" }, ["scroll", "warm"]); await ready(r); await r.locator(".bar__nav a[href='#skills']").click(); await r.waitForTimeout(400); ok("reduced motion works", !r.errs.length, r.errs.join());
  },
};
const only = process.argv.slice(2); // names of flows, or nothing for all
await Promise.all(Object.entries(flows).filter(([n]) => !only.length || only.includes(n)).map(([n, f]) => f().catch((e) => ok(n + " flow", false, e.message.slice(0, 400)))));
await b.close(); console.log(bad ? `${bad} failed` : "all passed"); process.exit(bad ? 1 : 0);
