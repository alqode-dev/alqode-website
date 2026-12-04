// The pinball table: the whole of alqode.com is this one machine, in one canvas.
//
// - Modelled and lit in Blender (scripts/blender/table.py). Every corner carries a material number; the shader reads
//   that material's lit sphere from one small sheet, so metal and lacquer look like the Cycles stills for almost
//   nothing. The playfield's light and shadow are baked into one picture. Lamps are corners numbered 100 and up,
//   switched on by the page.
// - Scroll is the story: u runs 0 to 6. 0 the dark backglass, 1 through the o to my face, 2 down to the table,
//   2.5 to 4.5 the ball runs through the five targets, 4.7 to 5.3 the flippers are yours, 6 is 0 again.
// - The play is real physics, my own and small: a ball against walls, bumpers, slingshots and two flippers.
// - It draws only when something changed.
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  FrontSide,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  Vector3,
  WebGLRenderer,
} from "three";

type Part = { glass: boolean; count: number; tris: number; q: number; pos: number; nor: number; mat: number; idx: number };
type Seg = { pts: [number, number][]; r: number; kick: number };
type Circ = { x: number; y: number; r: number; kick: number; target?: number };
type Head = {
  mats: string[];
  cols: number;
  table: { pw: number; pl: number; tilt: number; ball: number };
  backglass: { w: number; h: number; z: number; y: number; o: [number, number] };
  flip: { x: number; y: number; len: number; r0: number; r1: number; rest: number; up: number };
  yours: [number, number, number];
  targets: { name: string; x: number; y: number; ins: [number, number]; col: string }[];
  lamps: Record<string, { col: string; at: [number, number, number] }>;
  col: { segs: Seg[]; circles: Circ[]; flippers: { x: number; y: number; side: number }[]; plunger: { x: number; y: number } };
  parts: { static: Part[]; flipper: Part[] };
};

export type TableScene = {
  resize: (w: number, h: number) => void;
  /** the story, 0 to 6 (6 is the opening again) */
  story: (u: number) => void;
  /** which project the backglass shows when it is not my face; null for my face */
  flip: (side: -1 | 1, down: boolean) => void;
  /** a finger flicks the ball: screen position and velocity in pixels per second */
  flick: (x: number, y: number, vx: number, vy: number) => boolean;
  nearBall: (x: number, y: number) => boolean;
  /** filming: time moves only when advance() is called, one video frame at a time */
  film: (on: boolean) => void;
  advance: (dt: number) => void;
  dispose: () => void;
  stats: () => unknown;
};

const clamp = (t: number, a = 0, b = 1) => Math.min(b, Math.max(a, t));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const hex = (h: string) => new Color(h);

async function bytes(url: string): Promise<ArrayBuffer> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(url + " " + res.status);
  const b = new Uint8Array(await res.arrayBuffer());
  // some hosts decompress .gz themselves: accept both
  return b[0] === 0x1f && b[1] === 0x8b
    ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()
    : (b.buffer as ArrayBuffer);
}

function geometry(raw: ArrayBuffer, base: number, p: Part) {
  const n = p.count;
  const dp = new Int16Array(raw, base + p.pos, n * 3);
  const pos = new Float32Array(n * 3);
  for (let a = 0; a < 3; a++) {
    let v = 0;
    for (let i = 0; i < n; i++) {
      v = ((v + dp[a * n + i] + 32768) & 0xffff) - 32768;
      pos[i * 3 + a] = v * p.q;
    }
  }
  const pn = new Int8Array(raw, base + p.nor, n * 3);
  const nor = new Float32Array(n * 3);
  for (let a = 0; a < 3; a++) for (let i = 0; i < n; i++) nor[i * 3 + a] = pn[a * n + i] / 127;
  const mat = new Float32Array(new Uint8Array(raw, base + p.mat, n));
  const di = new Uint32Array(raw, base + p.idx, p.tris * 3);
  const idx = new Uint32Array(di.length);
  let k = 0;
  for (let i = 0; i < di.length; i++) idx[i] = k = (k + di[i]) >>> 0;
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("normal", new BufferAttribute(nor, 3));
  g.setAttribute("aMat", new BufferAttribute(mat, 1));
  g.setIndex(new BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  return g;
}

function image(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, no) => {
    const i = new Image();
    i.decoding = "async";
    i.onload = () => ok(i);
    i.onerror = () => no(new Error(src));
    i.src = src;
  });
}

function texture(img: HTMLImageElement | HTMLCanvasElement, srgb = true) {
  const t = new Texture(img);
  t.colorSpace = srgb ? SRGBColorSpace : "";
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

const LAMPS = 16;

const VERT = /* glsl */ `
attribute float aMat;
varying vec3 vN;
varying vec3 vV;
varying float vMat;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  vMat = aMat;
  gl_Position = projectionMatrix * mv;
}`;

// lit spheres from Blender for metal, lacquer and the toys; lamps take their colour and level from the page
const FRAG = /* glsl */ `
uniform sampler2D uLight;
uniform vec2 uGrid;
uniform vec3 uLampCol[${LAMPS}];
uniform float uLamp[${LAMPS}];
uniform float uGlass;
uniform float uGain;
varying vec3 vN;
varying vec3 vV;
varying float vMat;
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 v = normalize(vV);
  vec3 x = normalize(vec3(v.z, 0.0, -v.x));
  vec3 y = cross(v, x);
  vec2 uv = vec2(dot(x, n), dot(y, n)) * 0.47 + 0.5;
  float m = floor(vMat + 0.5);
  float fr = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  if (m > 99.5) {
    int k = int(m - 100.0);
    float l = uLamp[k];
    vec3 c = uLampCol[k];
    // a lamp: dark coloured glass when off, burning when on, with a white-hot middle at full
    vec3 col = c * (0.07 + l * 1.5) + vec3(1.0) * max(l - 0.7, 0.0) * 0.5 + fr * 0.08;
    gl_FragColor = vec4(col, 1.0);
    return;
  }
  float col = mod(m, uGrid.x);
  float row = floor(m / uGrid.x);
  vec3 c = texture2D(uLight, vec2((col + uv.x) / uGrid.x, 1.0 - (row + 1.0 - uv.y) / uGrid.y)).rgb;
  if (m < 0.5) c *= 0.5;
  c *= uGain;
  float a = 1.0;
  if (uGlass > 0.5) {
    float l = dot(c, vec3(0.333));
    a = clamp(0.06 + max(l - 0.4, 0.0) * 1.8 + fr * 0.35, 0.0, 0.92);
    if (m > 14.5 && m < 15.5) { c = mix(c, vec3(1.0), 0.3) * 1.25; a = clamp(0.8 + fr * 0.2, 0.0, 1.0); }
  }
  gl_FragColor = vec4(c * (uGlass > 0.5 ? 1.0 : 1.0), a);
  #include <colorspace_fragment>
}`;

const PLANE_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

// the playfield: black lacquer, the baked light and shadow, a soft sheen
const FLOOR_FRAG = /* glsl */ `
uniform sampler2D uFloor;
uniform vec3 uSheen;
varying vec2 vUv;
void main() {
  vec3 l = texture2D(uFloor, vUv).rgb;
  vec3 c = vec3(0.012, 0.013, 0.015) + l * vec3(0.05, 0.047, 0.044) + uSheen * smoothstep(0.0, 1.0, vUv.y) * 0.04;
  gl_FragColor = vec4(c, 1.0);
}`;

// lamp glow on the lacquer: soft discs, one draw for all lamps
const GLOW_VERT = /* glsl */ `
attribute float aLamp;
varying vec2 vUv;
varying float vL;
varying vec3 vC;
uniform vec3 uLampCol[${LAMPS}];
uniform float uLamp[${LAMPS}];
void main() {
  vUv = uv;
  int k = int(aLamp + 0.5);
  vL = uLamp[k];
  vC = uLampCol[k];
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const GLOW_FRAG = /* glsl */ `
varying vec2 vUv;
varying float vL;
varying vec3 vC;
void main() {
  float d = length(vUv - 0.5) * 2.0;
  float g = exp(-d * d * 4.0) * (1.0 - smoothstep(0.85, 1.0, d));
  gl_FragColor = vec4(vC * g * vL * 0.55, 1.0);
}`;

// the backglass: my face (dark until it lights, first only inside the o), or a client's site in its colour
const GLASS_FRAG = /* glsl */ `
uniform sampler2D uFace;
uniform sampler2D uShot;
uniform vec3 uShotCol;
uniform float uShotAspect;
uniform float uMix;
uniform float uLit;
uniform float uReveal;
uniform float uDive;
uniform vec2 uO;       // the o's centre on the glass, in uv
uniform vec2 uSize;    // glass size in metres
uniform float uCounter;
varying vec2 vUv;
vec3 face(vec2 uv) {
  // normal: fit the photo's width to the glass, sitting a little high (as in the stills)
  float sy = (uSize.y / uSize.x) * (1408.0 / 1549.0);
  vec2 a = vec2(uv.x, uv.y * sy + (1.0 - sy) * 0.62);
  // diving: my eyes centred in the o, the face as tall as the o's opening
  vec2 m = (uv - uO) * uSize;               // metres from the o
  float k = 0.42 / (uCounter * 2.0);         // image heights per metre
  vec2 b = vec2(0.5, 0.6) + vec2(m.x * k * (1549.0 / 1408.0), m.y * k);
  vec2 t = mix(a, b, uDive);
  if (t.x < 0.0 || t.x > 1.0 || t.y < 0.0 || t.y > 1.0) return vec3(0.02);
  return texture2D(uFace, t).rgb;
}
void main() {
  vec2 m = (vUv - uO) * uSize;
  float r = length(m);
  float reach = mix(uCounter, 0.75, uReveal);
  float open = 1.0 - smoothstep(reach - 0.004, reach + 0.004, r);
  vec3 f = face(vUv) * uLit * open;
  // a client's site: its colour, the phone screenshot centred, rounded corners
  vec2 p = (vUv - 0.5) * uSize;
  float hgt = uSize.y * 0.86, wid = hgt * uShotAspect;
  vec2 q = p / vec2(wid, hgt) + 0.5;
  vec2 e = max(abs(p) - vec2(wid, hgt) * 0.5 + 0.012, 0.0);
  float inside = 1.0 - smoothstep(0.011, 0.013, length(e));
  vec3 s = mix(uShotCol, texture2D(uShot, clamp(q, 0.0, 1.0)).rgb, inside);
  vec3 c = mix(f, s, uMix);
  // the glass itself: a dark sheen, lighter towards the top
  c += vec3(0.004, 0.0045, 0.005) + vec3(0.014) * smoothstep(0.6, 1.0, vUv.y) * (1.0 - uLit * 0.7);
  // a warm lamp along the bottom of the glass, as in a real backbox
  c += vec3(1.0, 0.55, 0.25) * pow(smoothstep(0.42, 0.0, vUv.y), 2.0) * 0.16 * (1.0 - uMix);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

const SHADOW_FRAG = /* glsl */ `
varying vec2 vUv;
void main() {
  float d = length(vUv - 0.5) * 2.0;
  gl_FragColor = vec4(0.0, 0.0, 0.0, (1.0 - smoothstep(0.2, 1.0, d)) * 0.55);
}`;

// ---------------------------------------------------------------- camera keys
// table space: x across, y up the table, z up off the playfield. lens in Blender millimetres across a phone's width.
type Key = { u: number; eye: [number, number, number]; at: [number, number, number]; lens: number };

export async function createTable(opts: {
  canvas: HTMLCanvasElement;
  base: string;
  shots: { src: string; col: string }[];
  onTarget?: (k: number) => void;
}): Promise<TableScene> {
  const [raw, light, floor, faceImg] = await Promise.all([
    bytes(`${opts.base}/table.bin.gz`),
    image(`${opts.base}/light.webp`),
    image(`${opts.base}/floor.webp`),
    image("/images/me2-1408.webp"),
  ]);
  const hl = new DataView(raw).getUint32(0, true);
  const head: Head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, hl)));
  const base = 4 + hl;
  const { pw: PW, pl: PL, tilt: TILT, ball: BR } = head.table;
  const BG = head.backglass;

  const renderer = new WebGLRenderer({ canvas: opts.canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setClearColor(0x060708, 1);
  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, 0.005, 6);
  const table = new Group();
  table.rotation.x = (TILT * Math.PI) / 180;
  scene.add(table);
  const T3 = (x: number, y: number, z: number) => new Vector3(x, z, -y);
  const world = (x: number, y: number, z: number) => table.localToWorld(T3(x, y, z));
  table.updateMatrixWorld(true);

  // lamps: colour and level, shared by every shader that shows them
  const lampCol = Array.from({ length: LAMPS }, () => new Color(0, 0, 0));
  const lamp = new Float32Array(LAMPS);
  for (const [k, l] of Object.entries(head.lamps)) lampCol[+k] = hex(l.col);
  const lampU = { uLampCol: { value: lampCol }, uLamp: { value: Array.from(lamp) } };

  const lightTex = texture(light);
  lightTex.minFilter = LinearFilter;
  lightTex.generateMipmaps = false;
  const rows = Math.ceil(head.mats.length / head.cols);
  const shared = { uLight: { value: lightTex }, uGrid: { value: [head.cols, rows] }, ...lampU };
  const litMat = (glass: boolean) =>
    new ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: { ...shared, uGlass: { value: glass ? 1 : 0 }, uGain: { value: 1 } },
      transparent: glass,
      depthWrite: !glass,
      side: glass ? DoubleSide : FrontSide,
    });
  const opaque = litMat(false);
  const glassy = litMat(true);
  for (const p of head.parts.static) table.add(new Mesh(geometry(raw, base, p), p.glass ? glassy : opaque));

  // playfield
  const floorTex = texture(floor, false);
  const pf = new Mesh(
    new PlaneGeometry(PW, PL),
    new ShaderMaterial({ vertexShader: PLANE_VERT, fragmentShader: FLOOR_FRAG, uniforms: { uFloor: { value: floorTex }, uSheen: { value: new Color(1, 0.86, 0.7) } } }),
  );
  pf.rotation.x = -Math.PI / 2;
  pf.position.copy(T3(0, PL / 2, 0));
  table.add(pf);

  // lamp glow: a soft disc under each lamp
  {
    const ks = Object.keys(head.lamps).map(Number);
    const pos = new Float32Array(ks.length * 12), uv = new Float32Array(ks.length * 8), al = new Float32Array(ks.length * 4), idx: number[] = [];
    ks.forEach((k, i) => {
      const [x, y, r0] = head.lamps[String(k)].at;
      const r = Math.max(0.03, r0 * 2.6);
      const c = [[-r, -r], [r, -r], [r, r], [-r, r]];
      c.forEach(([dx, dy], j) => {
        const v = T3(x + dx, y + dy, 0.0015);
        pos.set([v.x, v.y, v.z], (i * 4 + j) * 3);
        uv.set([j === 1 || j === 2 ? 1 : 0, j >= 2 ? 1 : 0], (i * 4 + j) * 2);
        al[i * 4 + j] = k;
      });
      idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    });
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("uv", new BufferAttribute(uv, 2));
    g.setAttribute("aLamp", new BufferAttribute(al, 1));
    g.setIndex(idx);
    const glow = new Mesh(g, new ShaderMaterial({ vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG, uniforms: lampU, transparent: true, depthWrite: false, blending: AdditiveBlending }));
    glow.renderOrder = 2;
    table.add(glow);
  }

  // flippers
  const flipGeo = geometry(raw, base, head.parts.flipper[0]);
  const F = head.flip;
  const flippers = [-1, 1].map((side) => {
    const m = new Mesh(flipGeo, opaque);
    const pivot = new Group();
    pivot.position.copy(T3(side * F.x, F.y, 0));
    if (side > 0) m.scale.x = -1; // the right one is the left one mirrored
    pivot.add(m);
    table.add(pivot);
    return { side, pivot, a: 0, w: 0, down: false };
  });

  // the ball and its soft shadow
  const ballMat = litMat(false);
  // a chrome ball on black lacquer reflects black: lift it so the eye can follow it
  ballMat.uniforms.uGain.value = 2.1;
  const chromeId = head.mats.indexOf("chrome");
  const ballGeo = new SphereGeometry(BR, 28, 18);
  ballGeo.setAttribute("aMat", new BufferAttribute(new Float32Array(ballGeo.attributes.position.count).fill(chromeId), 1));
  const ball = new Mesh(ballGeo, ballMat);
  table.add(ball);
  const shadow = new Mesh(new PlaneGeometry(BR * 3.2, BR * 3.2), new ShaderMaterial({ vertexShader: PLANE_VERT, fragmentShader: SHADOW_FRAG, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  table.add(shadow);

  // backglass
  const faceTex = texture(faceImg);
  const shots = await Promise.all(opts.shots.map(async (s) => ({ tex: texture(await image(s.src)), col: hex(s.col) })));
  const oU = 0.5 + BG.o[0] / BG.w;
  const oV = 0.5 + (BG.o[1] - BG.z) / BG.h;
  const glassU = {
    uFace: { value: faceTex },
    uShot: { value: shots[0]?.tex ?? faceTex },
    uShotCol: { value: shots[0]?.col ?? new Color(0, 0, 0) },
    uShotAspect: { value: 420 / 909 },
    uMix: { value: 0 },
    uLit: { value: 0 },
    uReveal: { value: 0 },
    uDive: { value: 1 },
    uO: { value: [oU, oV] },
    uSize: { value: [BG.w, BG.h] },
    uCounter: { value: 0.0125 },
  };
  const back = new Mesh(new PlaneGeometry(BG.w, BG.h), new ShaderMaterial({ vertexShader: PLANE_VERT, fragmentShader: GLASS_FRAG, uniforms: glassU }));
  back.position.copy(T3(0, BG.y + 0.01, BG.z));
  table.add(back);

  // ---------------------------------------------------------------- the story's camera
  const [ox, oz] = BG.o;
  const tg = head.targets;
  const KEYS: Key[] = [
    { u: 0.0, eye: [0, PL - 0.62, 0.5], at: [0, PL, BG.z + 0.02], lens: 40 },
    { u: 0.55, eye: [ox * 0.5, PL - 0.42, oz + 0.04], at: [ox, PL, oz], lens: 44 },
    { u: 1.0, eye: [ox, PL - 0.06, oz], at: [ox, PL, oz], lens: 60 },
    { u: 1.3, eye: [ox, PL - 0.075, oz], at: [ox, PL, oz], lens: 60 },
    { u: 1.85, eye: [0, PL - 0.62, 0.5], at: [0, PL, BG.z + 0.02], lens: 40 },
    { u: 2.3, eye: [0.02, 0.05, 0.62], at: [0, 0.75, 0.1], lens: 26 },
    ...tg.map((t, k) => ({ u: 2.6 + k * 0.42, eye: [t.x * 0.6 + 0.02, t.y - 0.36, 0.2] as [number, number, number], at: [t.x * 0.5, t.y + 0.3, 0.08] as [number, number, number], lens: 26 })),
    { u: 4.75, eye: [0.0, -0.03, 0.46], at: [0, 0.44, 0.0], lens: 24 },
    { u: 5.3, eye: [0.0, -0.03, 0.46], at: [0, 0.44, 0.0], lens: 24 },
    { u: 5.65, eye: [PW / 2 - 0.02, 0.15, 0.25], at: [PW / 2 - 0.02, 0.9, 0.12], lens: 26 },
    { u: 6.0, eye: [0, PL - 0.62, 0.5], at: [0, PL, BG.z + 0.02], lens: 40 },
  ];
  const keyAt = (u: number) => {
    let i = 0;
    while (i < KEYS.length - 2 && u > KEYS[i + 1].u) i++;
    const a = KEYS[i], b = KEYS[i + 1];
    const k = smooth(a.u, b.u, u);
    const lerp3 = (p: number[], q: number[]) => [mix(p[0], q[0], k), mix(p[1], q[1], k), mix(p[2], q[2], k)] as const;
    // zoom in log space, so the dive into the o never accelerates into a wall
    const lens = Math.exp(mix(Math.log(a.lens), Math.log(b.lens), k));
    return { eye: lerp3(a.eye, b.eye), at: lerp3(a.at, b.at), lens };
  };

  // ---------------------------------------------------------------- the ball's run through the story
  const PX = PW / 2 - 0.016;
  const lane: [number, number][] = [[PX, 0.04], [PX, 0.5], [PX, 0.82], [0.17, PL - 0.08], [0.0, PL - 0.05], [-0.15, PL - 0.1], [-0.07, 0.82]];
  const RUN: { u: number; p: [number, number]; hit?: number }[] = [
    { u: 2.25, p: [PX, 0.04] },
    ...lane.slice(1).map((p, i) => ({ u: 2.3 + (i + 1) * 0.045, p })),
    ...tg.map((t, k) => ({ u: 2.75 + k * 0.42, p: [t.x * 0.86, t.y - 0.05] as [number, number], hit: k })),
    { u: 4.55, p: [0.0, 0.36] },
    { u: 4.75, p: [F.x * 0.55, F.y + 0.012] },
  ];
  const runAt = (u: number): [number, number] => {
    if (u <= RUN[0].u) return RUN[0].p;
    let i = 0;
    while (i < RUN.length - 2 && u > RUN[i + 1].u) i++;
    const a = RUN[i], b = RUN[i + 1];
    const k = clamp((u - a.u) / (b.u - a.u));
    // ease into each target, as if it struck and bounced
    const e = b.hit !== undefined ? 1 - (1 - k) * (1 - k) : k * k * (3 - 2 * k);
    return [mix(a.p[0], b.p[0], e), mix(a.p[1], b.p[1], e)];
  };

  // ---------------------------------------------------------------- physics for the play (table plane, metres)
  type Seg2 = { ax: number; ay: number; bx: number; by: number; r: number; kick: number };
  const segs: Seg2[] = [];
  for (const s of head.col.segs) for (let i = 0; i < s.pts.length - 1; i++) segs.push({ ax: s.pts[i][0], ay: s.pts[i][1], bx: s.pts[i + 1][0], by: s.pts[i + 1][1], r: s.r, kick: s.kick });
  // the top of the plunger lane: the upper rail leaves a gap on the right, and the corner bends the shot into play
  for (let i = segs.length - 1; i >= 0; i--) if (segs[i].r === 0.006 && segs[i].ax > -0.02 && segs[i].ay > 0.82) segs.splice(i, 1);
  const bend: [number, number][] = [[PW / 2, 0.9], [PW / 2 - 0.012, 0.98], [PW / 2 - 0.045, 1.03], [PW / 2 - 0.1, PL - 0.012], [-PW / 2, PL - 0.012]];
  for (let i = 0; i < bend.length - 1; i++) segs.push({ ax: bend[i][0], ay: bend[i][1], bx: bend[i + 1][0], by: bend[i + 1][1], r: 0, kick: 0 });
  // kickbacks at the bottom of both outlanes: the ball comes back up instead of being lost
  const circles: Circ[] = [...head.col.circles, { x: -0.239, y: 0.13, r: 0.006, kick: 2.6 }, { x: 0.207, y: 0.13, r: 0.006, kick: 2.6 }];
  const G = 2.0;
  const ballP = { x: PX, y: 0.04, vx: 0, vy: 0, free: false };
  let lit = new Float32Array(6); // which project lamps the run has lit
  let flash = new Float32Array(LAMPS);
  let launchAt = 0;
  let stillFor = 0;
  const hitTarget = (k: number) => {
    flash[k + 1] = 1;
    opts.onTarget?.(k);
  };
  const collidePoint = (px: number, py: number, cx: number, cy: number, r: number, kick: number, sx = 0, sy = 0) => {
    const dx = ballP.x - px, dy = ballP.y - py;
    const d = Math.hypot(dx, dy);
    const min = BR + r;
    if (d >= min || d < 1e-6) return false;
    const nx = dx / d, ny = dy / d;
    ballP.x += nx * (min - d);
    ballP.y += ny * (min - d);
    // relative to the surface (flippers move)
    const rvx = ballP.vx - sx, rvy = ballP.vy - sy;
    const vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      const e = 0.45;
      ballP.vx -= (1 + e) * vn * nx;
      ballP.vy -= (1 + e) * vn * ny;
      if (kick) {
        ballP.vx += nx * kick;
        ballP.vy += ny * kick;
      }
    }
    void cx; void cy;
    return true;
  };
  const closest = (s: Seg2, x: number, y: number) => {
    const ex = s.bx - s.ax, ey = s.by - s.ay;
    const t = clamp(((x - s.ax) * ex + (y - s.ay) * ey) / (ex * ex + ey * ey || 1));
    return [s.ax + ex * t, s.ay + ey * t];
  };
  const flipAngle = (f: (typeof flippers)[number]) => ((F.rest + f.a * (F.up - F.rest)) * Math.PI) / 180;
  const physics = (dt: number) => {
    const N = 6;
    const h = dt / N;
    for (const f of flippers) {
      const target = f.down ? 1 : 0;
      const sp = f.down ? 14 : 7; // up fast, down slower (per second, of the full swing)
      const prev = f.a;
      f.a = target > f.a ? Math.min(target, f.a + sp * dt) : Math.max(target, f.a - sp * dt);
      f.w = ((f.a - prev) / dt) * (((F.up - F.rest) * Math.PI) / 180);
    }
    if (!ballP.free) return;
    for (let s = 0; s < N; s++) {
      ballP.vy -= G * h;
      ballP.x += ballP.vx * h;
      ballP.y += ballP.vy * h;
      for (const g of segs) {
        const [px, py] = closest(g, ballP.x, ballP.y);
        collidePoint(px, py, 0, 0, g.r, g.kick);
      }
      for (const c of circles) {
        if (collidePoint(c.x, c.y, c.x, c.y, c.r, c.kick) && c.target !== undefined) hitTarget(c.target);
      }
      for (const f of flippers) {
        const ang = flipAngle(f);
        const dir = f.side < 0 ? ang : Math.PI - ang;
        const px0 = f.side * F.x, py0 = F.y;
        const tx = px0 + Math.cos(dir) * F.len, ty = py0 + Math.sin(dir) * F.len;
        const seg = { ax: px0, ay: py0, bx: tx, by: ty, r: 0, kick: 0 };
        const [cx, cy] = closest(seg, ballP.x, ballP.y);
        const along = Math.hypot(cx - px0, cy - py0) / F.len;
        const r = mix(F.r0, F.r1, along);
        // the surface moves: angular speed times distance from the pivot
        const w = f.w * (f.side < 0 ? 1 : -1);
        const sx = -(cy - py0) * w, sy = (cx - px0) * w;
        collidePoint(cx, cy, 0, 0, r, 0, sx, sy);
      }
      // the guide rail at the top of the lane carries the shot round to the left, into the bumpers
      if (ballP.y > 0.975 && ballP.x > 0.1 && ballP.vx > -0.6) {
        const v = Math.max(1.3, Math.hypot(ballP.vx, ballP.vy));
        ballP.vx = -v * 0.72;
        ballP.vy = -v * 0.32;
      }
      const sp = Math.hypot(ballP.vx, ballP.vy);
      // a ball that sits still away from the flippers gets a nudge, as on a real machine
      if (sp < 0.06 && ballP.y > 0.16) stillFor += h; else stillFor = 0;
      if (stillFor > 0.8) { ballP.vx = (Math.random() - 0.5) * 1.2; ballP.vy = -0.6; stillFor = 0; }
      if (sp > 4) { ballP.vx *= 4 / sp; ballP.vy *= 4 / sp; }
    }
    // drained, or fallen back down the lane: the plunger fires it again
    if (ballP.y < -0.03 || (ballP.x > PW / 2 - 0.034 && ballP.y < 0.06 && ballP.vy <= 0)) {
      ballP.free = false;
      launchAt = now + 450;
      ballP.x = PX; ballP.y = 0.04; ballP.vx = 0; ballP.vy = 0;
    }
  };
  // the plunger: a shot up the lane, round the top and back into play
  const launch = () => {
    ballP.x = PX; ballP.y = 0.05; ballP.vx = 0; ballP.vy = 3.3 + Math.random() * 0.4;
    ballP.free = true;
  };

  // ---------------------------------------------------------------- state and drawing
  let u = 0;
  let playing = false;
  let w = 1, h = 1, dpr = 1;
  let now = performance.now();
  let raf = 0;
  let dead = false;
  let dirty = true;
  let lastShot = -1;
  let frames = 0;
  let filming = false;
  let filmDt = 1 / 30;

  const placeCamera = () => {
    const k = keyAt(u);
    camera.position.copy(world(...k.eye));
    camera.up.set(0, 1, 0);
    camera.lookAt(world(...k.at));
    const aspect = w / h;
    camera.aspect = aspect;
    const half = Math.atan(18 / k.lens);
    // a phone: the lens is measured across the width; a wide screen: across the height
    camera.fov = ((aspect < 1 ? 2 * Math.atan(Math.tan(half) / aspect) : 2 * half) * 180) / Math.PI;
    camera.updateProjectionMatrix();
  };

  const story = (v: number) => {
    const nu = clamp(v, 0, 6);
    if (nu === u && !dirty) return;
    u = nu;
    // the backglass: dark, then my face inside the o, then all of it
    // a faint glimpse of my face inside the o from the first second: something is behind it
    glassU.uLit.value = 0.24 + 0.76 * smooth(0.1, 0.7, u) * (1 - smooth(5.7, 6.0, u));
    glassU.uReveal.value = smooth(1.05, 1.7, u) * (1 - smooth(5.6, 5.95, u));
    glassU.uDive.value = 1 - smooth(1.15, 1.75, u) + smooth(5.6, 5.95, u);
    // the run: lamps light as the ball reaches them; the backglass shows that client's site
    const active = tg.findIndex((_, k) => u >= 2.75 + k * 0.42 - 0.02 && u < 2.75 + (k + 1) * 0.42 - 0.02);
    for (let k = 0; k < 5; k++) lit[k] = u >= 2.73 + k * 0.42 && u < 5.6 ? 1 : 0;
    const showShot = active >= 0 && u < 4.6;
    glassU.uMix.value = showShot ? smooth(2.62, 2.75, u) : 0;
    if (showShot && active !== lastShot && shots[active]) {
      glassU.uShot.value = shots[active].tex;
      glassU.uShotCol.value = shots[active].col;
      lastShot = active;
    }
    const wasPlaying = playing;
    playing = u > 4.7 && u < 5.35;
    if (playing && !wasPlaying && !ballP.free) {
      const [x, y] = runAt(u);
      ballP.x = x; ballP.y = y; ballP.vx = 0; ballP.vy = 0;
      ballP.free = true;
    }
    if (!playing && wasPlaying) ballP.free = false;
    dirty = true;
    wake();
  };

  const updateLamps = (dt: number) => {
    let moving = false;
    for (let k = 0; k < LAMPS; k++) {
      let target = 0;
      if (k >= 1 && k <= 5) target = lit[k - 1];
      else if (k === 6) target = u > 4.5 && u < 5.6 ? 0.55 + 0.45 * Math.sin(now / 260) : 0;
      else if (k >= 7) target = u > 2.0 && u < 5.8 ? 0.6 : 0.25;
      if (k === 6 && target > 0) moving = true;
      if (flash[k] > 0) { flash[k] = Math.max(0, flash[k] - dt * 2.5); moving = true; }
      const want = Math.min(1.6, target + flash[k]);
      const cur = lamp[k];
      lamp[k] = cur + (want - cur) * Math.min(1, dt * 10);
      if (Math.abs(lamp[k] - want) > 0.004) moving = true;
    }
    lampU.uLamp.value = Array.from(lamp);
    return moving;
  };

  const frame = (t: number) => {
    raf = 0;
    if (dead) return;
    const dt = filming ? filmDt : Math.min(0.05, Math.max(0.001, (t - now) / 1000));
    now = filming ? now + filmDt * 1000 : t;
    let moving = updateLamps(dt);
    if (playing) {
      if (!ballP.free && launchAt && t > launchAt) { launchAt = 0; launch(); }
      physics(dt);
      moving = true;
    }
    // ball: scripted by the story outside play
    const [bx, by] = playing ? [ballP.x, ballP.y] : u > 5.3 ? [PX, mix(0.04, 0.9, smooth(5.35, 5.9, u))] : runAt(u);
    ball.position.copy(T3(bx, by, BR));
    ball.visible = u > 2.0 && u < 5.95;
    shadow.position.copy(T3(bx + 0.004, by - 0.004, 0.0008));
    shadow.visible = ball.visible;
    for (const f of flippers) f.pivot.rotation.y = flipAngle(f) * (f.side < 0 ? 1 : -1);
    placeCamera();
    renderer.render(scene, camera);
    frames++;
    dirty = false;
    if (moving) wake();
  };
  const wake = () => {
    if (!raf && !dead && !filming) raf = requestAnimationFrame(frame);
  };

  const resize = (nw: number, nh: number) => {
    w = Math.max(1, nw);
    h = Math.max(1, nh);
    dpr = Math.min(devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    dirty = true;
    wake();
  };

  // upload every picture now, while nothing moves, so no frame waits for one later
  renderer.initTexture(lightTex);
  renderer.initTexture(floorTex);
  renderer.initTexture(faceTex);
  for (const s of shots) renderer.initTexture(s.tex);
  renderer.compile(scene, camera);

  const toScreen = (x: number, y: number) => {
    const v = world(x, y, BR).project(camera);
    return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h };
  };

  return {
    resize,
    story,
    flip(side, down) {
      const f = flippers.find((q) => q.side === side);
      if (!f || !playing) return;
      f.down = down;
      if (down && !ballP.free && !launchAt) launch();
      wake();
    },
    nearBall(x, y) {
      if (!playing) return false;
      const s = toScreen(ballP.x, ballP.y);
      return Math.hypot(s.x - x, s.y - y) < 48;
    },
    flick(x, y, vx, vy) {
      if (!playing) return false;
      // screen velocity to table velocity: measure how far a small step on the table moves on screen
      const s0 = toScreen(ballP.x, ballP.y), sx = toScreen(ballP.x + 0.05, ballP.y), sy = toScreen(ballP.x, ballP.y + 0.05);
      const ax = (sx.x - s0.x) / 0.05, ay = (sx.y - s0.y) / 0.05, bx = (sy.x - s0.x) / 0.05, by = (sy.y - s0.y) / 0.05;
      const det = ax * by - bx * ay || 1;
      ballP.vx = clamp((vx * by - vy * bx) / det, -3.5, 3.5);
      ballP.vy = clamp((ax * vy - ay * vx) / det, -3.5, 3.5);
      ballP.free = true;
      void x; void y;
      wake();
      return true;
    },
    film(on) {
      filming = on;
      cancelAnimationFrame(raf);
      raf = 0;
      if (!on) wake();
    },
    advance(dt) {
      filmDt = dt;
      // physics in small steps, so a long video frame behaves like several screen frames
      const n = Math.max(1, Math.round(dt / (1 / 60)));
      filmDt = dt / n;
      for (let i = 0; i < n; i++) frame(now + filmDt * 1000);
    },
    dispose() {
      dead = true;
      cancelAnimationFrame(raf);
      renderer.dispose();
      scene.traverse((o) => {
        const m = o as Mesh;
        m.geometry?.dispose();
      });
    },
    stats: () => ({ frames, u, playing, ball: [+ballP.x.toFixed(3), +ballP.y.toFixed(3)], free: ballP.free, lamps: Array.from(lamp.slice(0, 7), (x) => +x.toFixed(2)), w: renderer.domElement.width, h: renderer.domElement.height, dpr, calls: renderer.info.render.calls, tris: renderer.info.render.triangles }),
  };
}
