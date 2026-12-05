// /work: every o is a door. Each client is a world in its colour (name, line, the real screen); a chrome o sits in the
// name (or the line) where its letter o was, and the next world is seen through it. Scrolling one step zooms through
// that o into the next world; the last world is "Now let's do yours." Drawn only when the scroll changes.
import * as THREE from "three";
import { loadWord, studio } from "@/components/o/scene";

export type World = { name: string[]; line: string; ground: string; ink: string; img?: string; door: { line: number; at: number } | { word: string } };
const O = 4;
type Built = { group: THREE.Group; plane: THREE.Mesh; mat: THREE.ShaderMaterial; ring: THREE.Mesh; ringMat: THREE.MeshStandardMaterial; tex: THREE.CanvasTexture; hole: { x: number; y: number; r: number }; f: number };
const MASK = "uniform vec4 uMA; uniform vec4 uMB;\nvoid main() {\n if (uMA.w > 0.5 && distance(gl_FragCoord.xy, uMA.xy) > uMA.z) discard;\n if (uMB.w > 0.5 && distance(gl_FragCoord.xy, uMB.xy) > uMB.z) discard;";
const sm = (k: number) => {
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
};

export async function createDoors(opts: { canvas: HTMLCanvasElement; worlds: World[]; font: string; read: () => { p: number } }) {
  const { canvas, worlds } = opts;
  const word = await loadWord();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  const dpr = Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor("#060708", 1);
  const scene = new THREE.Scene();
  const envRT = studio(renderer);
  scene.environment = envRT.texture;
  const vw = canvas.clientWidth || innerWidth;
  const vh = canvas.clientHeight || innerHeight;
  const ih = innerHeight;
  renderer.setSize(vw, vh, false);
  const camera = new THREE.OrthographicCamera(0, vw, 0, -vh, -1e5, 1e5);

  const og = word.glyphs[O];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Int16Array(word.buf, word.ds + og.pos, og.verts * 3), 3, true));
  geo.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(word.buf, word.ds + og.nor, og.verts * 3), 3, true));
  geo.setIndex(new THREE.BufferAttribute(new Uint16Array(word.buf, word.ds + og.idx, og.tris * 3), 1));
  const hp = new Float32Array(word.buf, word.ds + og.hole!.off, og.hole!.n * 2);
  let hx0 = Infinity, hx1 = -Infinity, hy0 = Infinity, hy1 = -Infinity;
  for (let i = 0; i < og.hole!.n; i++) {
    hx0 = Math.min(hx0, hp[i * 2]); hx1 = Math.max(hx1, hp[i * 2]); hy0 = Math.min(hy0, hp[i * 2 + 1]); hy1 = Math.max(hy1, hp[i * 2 + 1]);
  }
  const holeR = (Math.max(hx1 - hx0, hy1 - hy0) / 2) * 1.03, holeX = (hx0 + hx1) / 2, holeY = (hy0 + hy1) / 2;

  const img = async (u: string) => {
    const i = new Image();
    i.src = u;
    await i.decode();
    return i;
  };
  const pics = await Promise.all(worlds.map((w) => (w.img ? img(w.img) : Promise.resolve(null))));

  // ---- draw every world once, at the screen's sharpness ----
  const F = Math.min(vw * 0.22, 104), F2 = Math.min(Math.max(vw * 0.05, 15), 22), X = Math.max(22, (vw - Math.min(vw - 44, 560)) / 2);
  const breathe = () => new Promise((r) => setTimeout(r, 0));
  const built: Built[] = [];
  for (let wi = 0; wi < worlds.length; wi++) {
    await breathe();
    const w = worlds[wi];
    const cv = document.createElement("canvas");
    cv.width = Math.round(vw * dpr);
    cv.height = Math.round(vh * dpr);
    const x = cv.getContext("2d")!;
    x.scale(dpr, dpr);
    x.fillStyle = w.ground;
    x.fillRect(0, 0, vw, vh);
    x.fillStyle = w.ink;
    let door = { x: vw / 2, y: vh / 2, F };
    const y0 = ih * 0.1 + F * 0.82;
    x.font = `500 ${F}px ${opts.font}`;
    w.name.forEach((s, li) => {
      const base = y0 + li * F * 0.96;
      const d = w.door;
      if ("line" in d && d.line === li) {
        const pre = s.slice(0, d.at), post = s.slice(d.at + 1);
        const a = x.measureText(pre).width, ow = x.measureText(pre + "o").width - a;
        x.fillText(pre, X, base);
        x.fillText(post, X + a + ow, base);
        door = { x: X + a + ow / 2, y: base - 0.2465 * F, F };
      } else x.fillText(s, X, base);
    });
    // the line, wrapped; the door may be the o of one of its words
    x.font = `500 ${F2}px ${opts.font}`;
    x.globalAlpha = 0.85;
    let ly = y0 + (w.name.length - 1) * F * 0.96 + F2 * 2.1;
    const lines: string[] = [];
    let cur = "";
    for (const t of w.line.split(" ")) {
      if (cur && x.measureText(cur + " " + t).width > vw - X * 2) {
        lines.push(cur);
        cur = t;
      } else cur = cur ? cur + " " + t : t;
    }
    lines.push(cur);
    for (const s of lines) {
      const d = w.door;
      const dw = "word" in d ? d.word : "";
      const hit = dw ? s.indexOf(dw) : -1;
      if (hit >= 0) {
        const at = hit + dw.indexOf("o");
        const pre = s.slice(0, at), post = s.slice(at + 1);
        const a = x.measureText(pre).width, ow = x.measureText(pre + "o").width - a;
        x.fillText(pre, X, ly);
        x.fillText(post, X + a + ow, ly);
        door = { x: X + a + ow / 2, y: ly - 0.2465 * F2, F: F2 };
      } else x.fillText(s, X, ly);
      ly += F2 * 1.35;
    }
    x.globalAlpha = 1;
    const pic = pics[wi];
    if (pic) {
      const sw = Math.min(vw * 0.56, 270), sh = sw * (pic.height / pic.width), sx = (vw - sw) / 2, sy = ly + 14;
      x.save();
      x.beginPath();
      x.roundRect(sx, sy, sw, sh, sw * 0.1);
      x.clip();
      x.drawImage(pic, sx, sy, sw, sh);
      x.restore();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    const mat = new THREE.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      uniforms: { map: { value: tex }, uMA: { value: new THREE.Vector4() }, uMB: { value: new THREE.Vector4() } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: MASK.replace("void main() {", "uniform sampler2D map; varying vec2 vUv;\nvoid main() {") + "\n gl_FragColor = vec4(texture2D(map, vUv).rgb, 1.0);\n #include <colorspace_fragment>\n}",
    });
    const group = new THREE.Group();
    scene.add(group);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(vw, vh), mat);
    plane.position.set(vw / 2, -vh / 2, -1); // near 0: the zoom scales depth too, and a far plane would fall out of view
    group.add(plane);
    const ringMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.09 });
    ringMat.userData.mA = { value: new THREE.Vector4() };
    ringMat.userData.mB = { value: new THREE.Vector4() };
    ringMat.onBeforeCompile = (sh) => {
      sh.uniforms.uMA = ringMat.userData.mA;
      sh.uniforms.uMB = ringMat.userData.mB;
      sh.fragmentShader = sh.fragmentShader.replace("void main() {", MASK);
    };
    const ring = new THREE.Mesh(geo, ringMat);
    const sc = door.F / 1000;
    ring.scale.setScalar(word.q * sc);
    ring.position.set(door.x, -door.y, 0);
    ring.frustumCulled = false;
    group.add(ring);
    const hole = { x: door.x + holeX * sc, y: door.y - holeY * sc, r: holeR * sc };
    built.push({ group, plane, mat, ring, ringMat, tex, hole, f: (2 * hole.r * 1.12) / vw });
  }
  await breathe();
  await renderer.compileAsync(scene, camera);

  const c0 = { x: vw / 2, y: vh / 2 };
  const setMask = (u: { value: THREE.Vector4 }, m?: { x: number; y: number; r: number }) =>
    u.value.set(m ? m.x * dpr : 0, m ? (vh - m.y) * dpr : 0, m ? m.r * dpr : 0, m ? 1 : 0);

  let raf = 0, dead = false, lastP = -1;
  const frame = () => {
    raf = 0;
    if (dead) return;
    const n = built.length;
    const p = Math.min(n - 1, Math.max(0, opts.read().p));
    if (p === lastP) return;
    lastP = p;
    const j = Math.min(n - 1, Math.floor(p)), u = j >= n - 1 ? 0 : p - j;
    const wj = built[j], f = wj.f;
    // zoom about the point that carries the whole screen onto the next world, in log space
    const e = sm(u), sig = Math.pow(f, e);
    const F0 = { x: (wj.hole.x - f * c0.x) / (1 - f), y: (wj.hole.y - f * c0.y) / (1 - f) };
    const C = { x: F0.x + sig * (c0.x - F0.x), y: F0.y + sig * (c0.y - F0.y) };
    let a = 1 / sig;
    let b = { x: c0.x - C.x / sig, y: c0.y - C.y / sig };
    let mask: ({ x: number; y: number; r: number } | undefined)[] = [];
    const shown = new Set<number>();
    for (let l = 0; l < 3 && j + l < n; l++) {
      const w = built[j + l];
      shown.add(j + l);
      w.group.visible = true;
      w.group.scale.setScalar(a);
      w.group.position.set(b.x, -b.y, 0);
      w.plane.renderOrder = l;
      w.ring.renderOrder = 10 + l;
      setMask(w.mat.uniforms.uMA, mask[0]);
      setMask(w.mat.uniforms.uMB, mask[1]);
      setMask(w.ringMat.userData.mA, mask[0]);
      setMask(w.ringMat.userData.mB, mask[1]);
      const hs = { x: a * w.hole.x + b.x, y: a * w.hole.y + b.y, r: a * w.hole.r };
      // the last world's door leads home, not into another world
      if (j + l === n - 1) break;
      mask = [hs, mask[0]];
      b = { x: a * (w.hole.x - c0.x * w.f) + b.x, y: a * (w.hole.y - c0.y * w.f) + b.y };
      a = a * w.f;
    }
    built.forEach((w, i) => (w.group.visible = shown.has(i)));
    renderer.render(scene, camera);
  };
  const wake = () => {
    if (!raf && !dead) raf = requestAnimationFrame(frame);
  };
  wake();
  return {
    wake,
    stats: { dpr, width: renderer.domElement.width, height: renderer.domElement.height },
    dispose: () => {
      dead = true;
      cancelAnimationFrame(raf);
      built.forEach((w) => {
        w.tex.dispose();
        w.mat.dispose();
        w.ringMat.dispose();
        w.plane.geometry.dispose();
      });
      geo.dispose();
      envRT.dispose();
      renderer.dispose();
    },
  };
}
