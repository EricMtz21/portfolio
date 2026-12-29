// bun scripts/sheet.mjs out.jpg cols w h a.png b.png ...   contact sheet for visual review
import sharp from "sharp";
const [out, c, w, h, ...f] = process.argv.slice(2); const C = +c, W = +w, H = +h;
const comp = await Promise.all(f.map(async (p, i) => ({ input: await sharp(p).resize(W, H, { fit: "contain" }).toBuffer(), left: (i % C) * W, top: Math.floor(i / C) * H })));
await sharp({ create: { width: C * W, height: Math.ceil(f.length / C) * H, channels: 3, background: "#000" } }).composite(comp).jpeg({ quality: 90 }).toFile(out);
