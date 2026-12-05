// The home's one canvas: {alqode} in chrome, born from dust; its o falls out and can be thrown; scrolling lifts the o
// into a window and every step spins it to the next craft (see crafts.ts). One render loop, and it sleeps whenever
// nothing moves. Everything is placed in viewport pixels (x right, y down) and drawn at z = 0, where the camera's
// view matches the screen exactly.
import * as THREE from "three";
import { CRAFTS, paintCraft } from "./crafts";

export type Floor = { y: number; x0: number; x1: number }; // in document pixels
export type OView = {
  vw: number; // canvas size in CSS pixels
  vh: number;
  ih: number; // the visible height (innerHeight)
  sy: number; // scrollY
  p: number; // scroll in steps: 0 opening, 1 first craft ... CRAFTS.length + 1 "yours"
  word: { left: number; top: number; width: number }; // the word's slot on screen now
  floors: Floor[];
};
export type OScene = {
  wake: () => void;
  resize: () => void;
  /** where the o is on screen (for the grab handle), or null while it is not grabbable */
  oOnScreen: () => { x: number; y: number; r: number } | null;
  grab: (x: number, y: number) => void;
  drag: (x: number, y: number) => void;
  release: () => void;
  stats: { dpr: number; width: number; height: number };
  dispose: () => void;
};

const VB = { x: -40, y: -1024, w: 4292, h: 1356 };
export type Glyph = { x: number; y: number; w: number; h: number; verts: number; tris: number; pos: number; nor: number; idx: number; hole?: { off: number; n: number } };
const O = 4; // { a l q o d e }
const sm = (k: number) => {
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export async function loadWord(): Promise<{ q: number; glyphs: Glyph[]; buf: ArrayBuffer; ds: number }> {
  const r = await fetch("/o/word.bin.gz");
  let buf = await r.arrayBuffer();
  const head = new Uint8Array(buf, 0, 2);
  // some hosts unpack .gz on the way; only unpack it here if it still is gzip
  if (head[0] === 0x1f && head[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const n = new Uint32Array(buf, 0, 1)[0];
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  const ds = 4 + n + ((4 - ((4 + n) % 4)) % 4);
  return { q: json.q, glyphs: json.glyphs, buf, ds };
}

export function studio(renderer: THREE.WebGLRenderer) {
  // My own studio, seen only in reflections: a tall card behind the camera (bright top, dark bottom: the chrome horizon),
  // two strip lights and a softbox above (the bevels catch them), a dark floor.
  const env = new THREE.Scene();
  env.background = new THREE.Color(0.012, 0.013, 0.015);
  const geo = new THREE.PlaneGeometry(1, 1);
  const glow = (w: number, h: number, top: number, bottom: number, at: [number, number, number], ry: number, rx: number, soft: number) => {
    const m = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { a: { value: top }, b: { value: bottom }, s: { value: soft } },
        vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader:
          "uniform float a, b, s; varying vec2 v; void main(){ float e = smoothstep(0.0, s, v.x) * smoothstep(0.0, s, 1.0 - v.x); gl_FragColor = vec4(vec3(mix(b, a, smoothstep(0.35, 0.75, v.y)) * e), 1.0); }",
      }),
    );
    m.scale.set(w, h, 1);
    m.position.set(...at);
    m.rotation.set(rx, ry, 0);
    env.add(m);
  };
  glow(26, 14, 2.6, 0.015, [0, 1.5, 9], Math.PI, 0, 0.18);
  glow(1.4, 16, 6.0, 3.0, [-7, 1, 2], Math.PI / 2.4, 0, 0.5);
  glow(1.4, 16, 5.0, 2.4, [7, 1, 2], -Math.PI / 2.4, 0, 0.5);
  glow(12, 5, 4.0, 4.0, [0, 9, 0], 0, Math.PI / 2, 0.4);
  glow(30, 30, 0.02, 0.02, [0, -6, 0], 0, -Math.PI / 2, 0.01);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(env, 0.015);
  pmrem.dispose();
  env.traverse((o) => {
    if (o instanceof THREE.Mesh) (o.material as THREE.Material).dispose();
  });
  geo.dispose();
  return rt;
}

export async function createOScene(opts: {
  canvas: HTMLCanvasElement;
  phone: boolean;
  reduced: boolean;
  seen: boolean;
  font: string;
  read: () => OView;
  onFrame?: (o: { x: number; y: number; r: number } | null) => void;
}): Promise<OScene> {
  const { canvas, reduced } = opts;
  // the start is cut into pieces with a breath between them, so the phone never freezes for long
  const breathe = () => new Promise((r) => setTimeout(r, 0));
  const word = await loadWord();
  await breathe();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  const dpr = Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.localClippingEnabled = true;
  renderer.setClearColor("#060708", 1);

  const scene = new THREE.Scene();
  const envRT = studio(renderer);
  scene.environment = envRT.texture;
  await breathe();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 10);
  const root = new THREE.Group();
  scene.add(root);
  const HH = 2 * 10 * Math.tan(THREE.MathUtils.degToRad(15));
  let vw = 1, vh = 1, s = 1;
  const resize = () => {
    vw = canvas.clientWidth || innerWidth;
    vh = canvas.clientHeight || innerHeight;
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    camera.updateProjectionMatrix();
    s = HH / vh;
    root.scale.setScalar(s);
    root.position.set((-vw / 2) * s, (vh / 2) * s, 0);
  };
  resize();

  // ---- materials ----
  const sweep = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1e5); // keeps x <= constant: the reveal
  const chrome = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.09, clippingPlanes: [sweep] });
  const emerald = new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 1, roughness: 0.2, emissive: 0x0a5e43, emissiveIntensity: 0.5, clippingPlanes: [sweep] });
  const ringMat = chrome.clone();
  ringMat.clippingPlanes = [sweep];

  // ---- the word, built at a reference width; a group follows its slot on the page ----
  const REF = 1000; // px
  const k0 = REF / VB.w; // px per font unit at the reference width
  const wordGroup = new THREE.Group();
  root.add(wordGroup);
  const geos: THREE.BufferGeometry[] = [];
  const meshes = word.glyphs.map((g, i) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Int16Array(word.buf, word.ds + g.pos, g.verts * 3), 3, true));
    geo.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(word.buf, word.ds + g.nor, g.verts * 3), 3, true));
    geo.setIndex(new THREE.BufferAttribute(new Uint16Array(word.buf, word.ds + g.idx, g.tris * 3), 1));
    geos.push(geo);
    const m = new THREE.Mesh(geo, i === 0 || i === word.glyphs.length - 1 ? emerald : i === O ? ringMat : chrome);
    m.scale.setScalar(word.q * k0);
    m.frustumCulled = false;
    if (i !== O) {
      m.position.set((g.x - VB.x) * k0, -(g.y - VB.y) * k0, 0);
      wordGroup.add(m);
    }
    return m;
  });
  const og = word.glyphs[O];
  const oHome = { x: (og.x - VB.x) * k0, y: (og.y - VB.y) * k0 }; // in the reference word, y down
  const r0 = (og.w / 2) * k0; // the o's outer radius at the reference width

  // ---- the o: its own group, with the craft window in its counter ----
  const ring = new THREE.Group();
  root.add(ring);
  ring.add(meshes[O]);
  const FACE = 512;
  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = faceCanvas.height = FACE;
  const fx = faceCanvas.getContext("2d")!;
  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.anisotropy = 4;
  const hp = new Float32Array(word.buf, word.ds + og.hole!.off, og.hole!.n * 2);
  const holePts: THREE.Vector2[] = [];
  let hx0 = Infinity, hx1 = -Infinity, hy0 = Infinity, hy1 = -Infinity;
  for (let i = 0; i < og.hole!.n; i++) {
    const v = new THREE.Vector2(hp[i * 2], hp[i * 2 + 1]);
    holePts.push(v);
    hx0 = Math.min(hx0, v.x); hx1 = Math.max(hx1, v.x); hy0 = Math.min(hy0, v.y); hy1 = Math.max(hy1, v.y);
  }
  const discGeo = new THREE.ShapeGeometry(new THREE.Shape(holePts), 16);
  {
    const P = discGeo.attributes.position, U = discGeo.attributes.uv;
    const cx = (hx0 + hx1) / 2, cy = (hy0 + hy1) / 2, m = Math.max(hx1 - hx0, hy1 - hy0) / 2;
    for (let i = 0; i < P.count; i++) U.setXY(i, 0.5 + (P.getX(i) - cx) / (2 * m), 0.5 + (P.getY(i) - cy) / (2 * m));
    discGeo.translate(0, 0, 79.5); // flush with the front face (depth 110 / 2 + bevel 24)
  }
  const discMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { map: { value: faceTex }, uMix: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D map; uniform float uMix; varying vec2 vUv;
      void main(){ vec2 uv = vUv; if (!gl_FrontFacing) uv.x = 1.0 - uv.x;
        gl_FragColor = vec4(texture2D(map, uv).rgb * uMix, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const disc = new THREE.Mesh(discGeo, discMat);
  disc.scale.setScalar(k0);
  disc.frustumCulled = false;
  ring.add(disc);
  disc.visible = false;

  await breathe();
  // ---- dust: points on the front faces of the letters, gathering into the word ----
  let dust: THREE.Points | null = null;
  if (!reduced && !opts.seen) {
    const n = opts.phone ? 9000 : 16000;
    const tris: { a: THREE.Vector3; b: THREE.Vector3; c: THREE.Vector3; area: number; green: number; dx: number; dy: number }[] = [];
    let total = 0;
    word.glyphs.forEach((g, gi) => {
      const geo = geos[gi], P = geo.attributes.position, N = geo.attributes.normal, I = geo.index!;
      const sc = word.q * k0;
      const dx = gi === O ? oHome.x : (g.x - VB.x) * k0, dy = gi === O ? oHome.y : (g.y - VB.y) * k0;
      for (let t = 0; t < I.count; t += 3) {
        const ia = I.getX(t), ib = I.getX(t + 1), ic = I.getX(t + 2);
        if (N.getZ(ia) < 0.8 || N.getZ(ib) < 0.8 || N.getZ(ic) < 0.8) continue;
        const a = new THREE.Vector3(P.getX(ia) * sc, P.getY(ia) * sc, 0);
        const b = new THREE.Vector3(P.getX(ib) * sc, P.getY(ib) * sc, 0);
        const c = new THREE.Vector3(P.getX(ic) * sc, P.getY(ic) * sc, 0);
        const area = Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2;
        total += area;
        tris.push({ a, b, c, area: total, green: gi === 0 || gi === word.glyphs.length - 1 ? 1 : 0, dx, dy });
      }
    });
    let seed = 7;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const pos = new Float32Array(n * 3), start = new Float32Array(n * 3), rn = new Float32Array(n * 3), gr = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const u = rnd() * total;
      let lo = 0, hi = tris.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (tris[mid].area < u) lo = mid + 1;
        else hi = mid;
      }
      const T = tris[lo];
      let p = rnd(), q = rnd();
      if (p + q > 1) { p = 1 - p; q = 1 - q; }
      pos[i * 3] = T.dx + T.a.x + (T.b.x - T.a.x) * p + (T.c.x - T.a.x) * q;
      pos[i * 3 + 1] = -T.dy + T.a.y + (T.b.y - T.a.y) * p + (T.c.y - T.a.y) * q;
      pos[i * 3 + 2] = (rnd() - 0.5) * 8;
      const ang = rnd() * Math.PI * 2, rad = REF * (0.15 + 0.5 * Math.sqrt(rnd()));
      start[i * 3] = REF / 2 + Math.cos(ang) * rad;
      start[i * 3 + 1] = -REF * 0.16 + Math.sin(ang) * rad * 1.1;
      start[i * 3 + 2] = (rnd() - 0.5) * REF * 0.6;
      rn[i * 3] = rnd(); rn[i * 3 + 1] = rnd(); rn[i * 3 + 2] = rnd();
      gr[i] = T.green;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aStart", new THREE.BufferAttribute(start, 3));
    geo.setAttribute("aRand", new THREE.BufferAttribute(rn, 3));
    geo.setAttribute("aG", new THREE.BufferAttribute(gr, 1));
    dust = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({
        uniforms: { uT: { value: 0 }, uPx: { value: 1.7 * dpr }, uFade: { value: 1 }, uSwirl: { value: REF * 0.13 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `attribute vec3 aStart; attribute vec3 aRand; attribute float aG; uniform float uT, uPx, uFade, uSwirl; varying float vA, vG;
          void main(){ float k = clamp((uT - aRand.x * 0.9) / 1.35, 0.0, 1.0); float e = 1.0 - pow(1.0 - k, 3.0);
            vec3 p = mix(aStart, position, e); float sw = 1.0 - e;
            p.xy += sw * uSwirl * vec2(sin(uT * 1.7 + aRand.y * 6.283), cos(uT * 1.3 + aRand.z * 6.283));
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = uPx * (0.65 + aRand.z * 0.9) * (1.0 + sw * 0.8); vA = uFade * (0.22 + 0.78 * e); vG = aG; }`,
        fragmentShader: `varying float vA, vG; void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d); if (r > 0.25) discard;
            vec3 c = mix(vec3(0.82, 0.86, 0.92), vec3(0.05, 0.72, 0.48), vG); gl_FragColor = vec4(c * (1.0 - r * 3.2) * vA, 1.0); }`,
      }),
    );
    dust.frustumCulled = false;
    wordGroup.add(dust);
  }

  await breathe();
  // compile every shader before the first frame, off the main thread where the browser can
  await renderer.compileAsync(scene, camera);
  // ---- state ----
  const t0 = performance.now();
  const INTRO = reduced ? 0 : opts.seen ? 0.9 : 2.8; // seconds until the word is whole
  const FALL = INTRO + (opts.seen ? 0.4 : 0.5); // when the o lets go, if nobody has scrolled
  const phys = { on: false, held: false, rest: false, x: 0, y: 0, vx: 0, vy: 0, a: 0, w: 0, py: 0 };
  let fallen = false;
  let wobbleFrom = -1;
  const hist: { x: number; y: number; t: number }[] = [];
  let grabOff = { x: 0, y: 0 };
  let lastP = -1, lastW = -1, lastTop = -1;
  let face = -1, faceAt = 0, faceDone = true;
  let oNow: { x: number; y: number; r: number } | null = null;
  let raf = 0, last = 0, dead = false, dirty = true;
  const stats = { dpr, width: 0, height: 0 };

  const paint = (i: number, k: number) => {
    paintCraft(fx, FACE, i, k, opts.font);
    faceTex.needsUpdate = true;
  };

  const step = (dt: number, v: OView, r: number) => {
    // the o in document pixels: it rests on the words, so it scrolls with them
    const g = 2700;
    phys.py = phys.y;
    phys.vy += g * dt;
    phys.x += phys.vx * dt;
    phys.y += phys.vy * dt;
    if (phys.x < r) { phys.x = r; phys.vx = Math.abs(phys.vx) * 0.55; phys.w *= -0.6; }
    if (phys.x > v.vw - r) { phys.x = v.vw - r; phys.vx = -Math.abs(phys.vx) * 0.55; phys.w *= -0.6; }
    if (phys.y < r + 8) { phys.y = r + 8; phys.vy = Math.abs(phys.vy) * 0.4; }
    let on = false;
    const floors = [...v.floors, { y: v.ih - 6, x0: -1e4, x1: 1e4 }];
    for (const f of floors) {
      if (phys.vy > 0 && phys.x > f.x0 && phys.x < f.x1 && phys.y + r > f.y && phys.py + r <= f.y + 0.5) {
        phys.y = f.y - r;
        phys.vy = phys.vy > 160 ? -phys.vy * 0.42 : 0;
        phys.vx *= 0.9;
        phys.w = phys.vx / r;
        on = true;
      }
    }
    if (on || phys.vy === 0) {
      phys.vx *= 1 - 1.5 * dt;
      phys.w = phys.vx / r;
    }
    phys.a += phys.w * dt;
    phys.rest = phys.vy === 0 && Math.abs(phys.vx) < 4;
  };

  const frame = (now: number) => {
    raf = 0;
    if (dead) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    const t = (now - t0) / 1000;
    const v = opts.read();
    let moving = false;

    // the word follows its slot on the page
    const ws = v.word.width / REF;
    wordGroup.position.set(v.word.left, -v.word.top, 0);
    wordGroup.scale.setScalar(ws);
    const oR = r0 * ws; // the o's radius in the word now

    // intro: dust gathers, the chrome sweeps in under it
    if (t < INTRO + 0.5) moving = true;
    if (dust) {
      const m = dust.material as THREE.ShaderMaterial;
      m.uniforms.uT.value = t;
      m.uniforms.uFade.value = 1 - sm((t - 2.0) / 1.0);
      dust.visible = t < 3.0;
    }
    const sweepX = reduced || opts.seen ? 1e5 : v.word.left - 20 + (v.word.width + 50) * sm((t - 1.5) / 1.2);
    sweep.constant = (sweepX - vw / 2) * s;
    if (!reduced) scene.environmentRotation.y = lerp(-0.9, 0.35, sm((t - 1.4) / 1.8));

    // the o: home in the word, falling and thrown on the first screen, lifted into the window by scrolling
    const home = { x: v.word.left + oHome.x * ws, y: v.word.top + oHome.y * ws };
    const atTop = v.p < 0.02;
    if (!fallen && !reduced && atTop && t > FALL - 0.5 && wobbleFrom < 0) wobbleFrom = t;
    if (!fallen && wobbleFrom >= 0 && t > wobbleFrom + 0.5 && atTop) {
      fallen = true;
      Object.assign(phys, { on: true, x: home.x, y: home.y + v.sy, py: home.y + v.sy, vx: 60, vy: -320, a: 0, w: -3, rest: false });
    }
    if (fallen && atTop && !phys.held && !phys.rest) {
      // fixed steps, so a slow phone throws the same way as a fast one
      let left = dt;
      while (left > 1e-6) {
        const h = Math.min(1 / 240, left);
        step(h, v, oR);
        left -= h;
      }
      moving = true;
    }
    let bx = home.x, by = home.y, ba = 0;
    if (fallen) {
      bx = phys.x;
      by = phys.y - v.sy;
      ba = phys.a;
    } else if (wobbleFrom >= 0) {
      const k = Math.min(1, t - wobbleFrom) / 0.5;
      by += Math.sin(k * 30) * 1.2 * k;
      ba = -Math.sin(k * 38) * 0.16 * k;
      moving = true;
    }
    const R = Math.min(v.vw * 0.44, v.ih * 0.27, 300);
    const win = { x: v.vw / 2, y: v.ih * 0.55 };
    const lift = reduced ? (v.p > 0.5 ? 1 : 0) : sm(v.p);
    const ox = lerp(bx, win.x, lift);
    const oy = lerp(by, win.y, lift);
    const size = Math.exp(lerp(0, Math.log(R / oR), lift)) * ws;
    const az = lerp(ba, Math.round(ba / (Math.PI * 2)) * Math.PI * 2, lift);
    const f = Math.max(0, v.p - 1); // crafts, continuous
    const ry = reduced ? Math.PI * Math.round(f) : Math.PI * f;
    ring.position.set(ox, -oy, 0);
    ring.rotation.set(0, ry, -az);
    ring.scale.setScalar(size);
    oNow = atTop ? { x: ox, y: oy, r: oR * 1.15 } : null;

    // the window: which craft shows, and its clock
    disc.visible = v.p > 0.35;
    discMat.uniforms.uMix.value = sm((v.p - 0.4) / 0.5);
    const c = Math.min(CRAFTS.length, Math.max(0, Math.round(f)));
    if (c !== face) {
      face = c;
      faceAt = now;
      faceDone = false;
    }
    if (!faceDone && disc.visible) {
      const k = reduced ? 99 : (now - faceAt) / 1000;
      paint(face, k);
      if (face >= CRAFTS.length || k > CRAFTS[face].dur) faceDone = true;
      moving = true;
    }

    if (v.p !== lastP || v.word.width !== lastW || v.word.top !== lastTop) moving = true;
    lastP = v.p;
    lastW = v.word.width;
    lastTop = v.word.top;
    renderer.render(scene, camera);
    stats.width = renderer.domElement.width;
    stats.height = renderer.domElement.height;
    opts.onFrame?.(oNow);
    if (moving || phys.held || dirty) {
      dirty = false;
      raf = requestAnimationFrame(frame);
    } else last = 0;
  };

  const wake = () => {
    if (!raf && !dead) raf = requestAnimationFrame(frame);
  };
  wake();

  return {
    wake,
    resize: () => {
      resize();
      dirty = true;
      wake();
    },
    oOnScreen: () => oNow,
    grab: (x, y) => {
      const v = opts.read();
      if (v.p >= 0.02 || !oNow) return;
      if (!fallen) {
        fallen = true;
        Object.assign(phys, { x: oNow.x, y: oNow.y + v.sy, py: oNow.y + v.sy, vx: 0, vy: 0, a: 0, w: 0 });
      }
      phys.held = true;
      phys.rest = false;
      grabOff = { x: phys.x - x, y: phys.y - (y + v.sy) };
      hist.length = 0;
      hist.push({ x, y, t: performance.now() });
      wake();
    },
    drag: (x, y) => {
      if (!phys.held) return;
      const v = opts.read();
      const nx = x + grabOff.x, ny = y + v.sy + grabOff.y;
      phys.a += (nx - phys.x) / Math.max(10, r0 * (v.word.width / REF)) * 0.4;
      phys.x = nx;
      phys.y = ny;
      phys.py = ny;
      hist.push({ x, y, t: performance.now() });
      while (hist.length > 2 && hist[hist.length - 1].t - hist[0].t > 90) hist.shift();
      wake();
    },
    release: () => {
      if (!phys.held) return;
      phys.held = false;
      const a = hist[0], b = hist[hist.length - 1];
      const dtt = Math.max(16, b.t - a.t) / 1000;
      const cap = (q: number) => Math.max(-4200, Math.min(4200, q));
      phys.vx = cap((b.x - a.x) / dtt);
      phys.vy = cap((b.y - a.y) / dtt);
      phys.w = -phys.vx / 60;
      phys.rest = false;
      wake();
    },
    stats,
    dispose: () => {
      dead = true;
      cancelAnimationFrame(raf);
      geos.forEach((g) => g.dispose());
      discGeo.dispose();
      dust?.geometry.dispose();
      (dust?.material as THREE.Material | undefined)?.dispose();
      [chrome, emerald, ringMat, discMat].forEach((m) => m.dispose());
      faceTex.dispose();
      envRT.dispose();
      renderer.dispose();
    },
  };
}
