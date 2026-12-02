// Bakes the {alqode} wordmark SVG into one compact mesh, so phones download
// finished geometry instead of extruding and tessellating it on the main thread.
// Usage: node scripts/bake-wordmark.mjs   (writes public/hero/wordmark.bin.gz)
import { chromium } from "playwright";
import fs from "fs";
import path from "path";
import { gzipSync, constants } from "zlib";

const root = process.cwd();
const EDGE = Number(process.argv[2] ?? 130);
const svg = fs.readFileSync(path.join(root, "public/brand/alqode-wordmark.svg"), "utf8");
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
await page.route("http://bake.local/**", (route) => {
  const p = new URL(route.request().url()).pathname;
  if (p === "/") return route.fulfill({ contentType: "text/html", body: "<!doctype html><title>bake</title>" });
  return route.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(root, "node_modules/three", p)) });
});
await page.goto("http://bake.local/");
await page.addScriptTag({ type: "importmap", content: JSON.stringify({ imports: { three: "/build/three.module.js", "three/": "/" } }) });
const out = await page.evaluate(async ({ svg, EDGE }) => {
  const THREE = await import("/build/three.module.js");
  const { SVGLoader } = await import("/examples/jsm/loaders/SVGLoader.js");
  const { TessellateModifier } = await import("/examples/jsm/modifiers/TessellateModifier.js");
  const BGU = await import("/examples/jsm/utils/BufferGeometryUtils.js");
  const data = new SVGLoader().parse(svg);
  const opt = { depth: 150, bevelEnabled: true, bevelThickness: 34, bevelSize: 22, bevelOffset: 0, bevelSegments: 6, curveSegments: 12 };
  const geos = [];
  data.paths.forEach((path, i) => {
    const bracket = i === 0 || i === data.paths.length - 1 ? 1 : 0;
    SVGLoader.createShapes(path).forEach((shape) => {
      let g = new THREE.ExtrudeGeometry(shape, opt);
      if (g.index) g = g.toNonIndexed();
      g.deleteAttribute("uv");
      const a = g.attributes.position.array;
      for (let k = 1; k < a.length; k += 3) a[k] = -a[k];
      for (let t = 0; t < a.length; t += 9) for (let k = 0; k < 3; k++) { const x = a[t + 3 + k]; a[t + 3 + k] = a[t + 6 + k]; a[t + 6 + k] = x; }
      g.deleteAttribute("normal");
      g = new TessellateModifier(EDGE, 8).modify(g);
      g = BGU.toCreasedNormals(g, 0.62);
      // flat faces stay exactly flat, and the bevel meets them smoothly
      {
        const P = g.attributes.position, N = g.attributes.normal, caps = new Map();
        const id = (i) => P.getX(i).toFixed(1) + "," + P.getY(i).toFixed(1) + "," + P.getZ(i).toFixed(1);
        const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
        const flat = [];
        for (let t = 0; t < P.count; t += 3) {
          A.fromBufferAttribute(P, t); B.fromBufferAttribute(P, t + 1); C.fromBufferAttribute(P, t + 2);
          B.sub(A); C.sub(A); B.cross(C).normalize();
          const cap = Math.abs(B.z) > 0.999; flat.push(cap);
          if (cap) for (let k = 0; k < 3; k++) { caps.set(id(t + k), Math.sign(B.z)); N.setXYZ(t + k, 0, 0, Math.sign(B.z)); }
        }
        for (let i = 0; i < P.count; i++) { if (flat[(i / 3) | 0]) continue; const sgn = caps.get(id(i)); if (sgn) N.setXYZ(i, 0, 0, sgn); }
      }
      const n = g.attributes.position.count;
      g.setAttribute("mask", new THREE.BufferAttribute(new Float32Array(n).fill(bracket), 1));
      g.userData.letter = i;
      geos.push(g);
    });
  });
  const boxes = geos.map((g) => { g.computeBoundingBox(); return { letter: g.userData.letter, min: g.boundingBox.min.toArray(), max: g.boundingBox.max.toArray() }; });
  let m = BGU.mergeGeometries(geos, false);
  m.computeBoundingBox();
  const c = new THREE.Vector3(), s = new THREE.Vector3();
  m.boundingBox.getCenter(c); m.boundingBox.getSize(s);
  m.translate(-c.x, -c.y, -c.z);
  // normalise: width becomes 2 units (-1..1)
  const k = 2 / s.x; m.scale(k, k, k);
  m = BGU.mergeVertices(m, 1e-5);
  // the opening of the "o" (path index 4): its inner contour, in the same space
  const oPath = data.paths[4];
  const hole = SVGLoader.createShapes(oPath)[0].holes[0].getPoints(64).map((p) => [(p.x - c.x) * k, (-p.y - c.y) * k]);
  return { pos: Array.from(m.attributes.position.array), nor: Array.from(m.attributes.normal.array), mask: Array.from(m.attributes.mask.array), idx: Array.from(m.index.array), size: [s.x * k, s.y * k, s.z * k], bevel: 22 * k, hole, boxes: boxes.length };
}, { svg, EDGE });
await browser.close();

const n = out.pos.length / 3;
if (n > 65535) throw new Error("too many vertices for 16-bit index: " + n);
// opening ellipse, shrunk by the bevel that grows into it
const xs = out.hole.map((p) => p[0]), ys = out.hole.map((p) => p[1]);
const o = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, rx: (Math.max(...xs) - Math.min(...xs)) / 2 - out.bevel, ry: (Math.max(...ys) - Math.min(...ys)) / 2 - out.bevel };

// layout: u32 vertexCount, u32 indexCount, then i16 xyz (planar, delta), i8 normals (planar), u8 mask, u16 index (delta, planar)
const pos = new Int16Array(n * 3), nor = new Int8Array(n * 3), mask = Uint8Array.from(out.mask);
for (let a = 0; a < 3; a++) { let prev = 0; for (let i = 0; i < n; i++) { const v = Math.round(out.pos[i * 3 + a] * 30000); pos[a * n + i] = v - prev; prev = v; nor[a * n + i] = Math.round(out.nor[i * 3 + a] * 127); } }
const idx = new Uint16Array(out.idx.length); let pi = 0; out.idx.forEach((v, i) => { idx[i] = v - pi; pi = v; });
const head = new Uint32Array([n, idx.length]);
const raw = Buffer.concat([head, pos, idx, nor, mask].map((t) => Buffer.from(t.buffer)));
const gz = gzipSync(raw, { level: 9, strategy: constants.Z_DEFAULT_STRATEGY });
fs.mkdirSync(path.join(root, "public/hero"), { recursive: true });
fs.writeFileSync(path.join(root, "public/hero/wordmark.bin.gz"), gz);
console.log({ vertices: n, triangles: idx.length / 3, rawKB: Math.round(raw.length / 1024), gzKB: Math.round(gz.length / 1024), size: out.size, o });
