// "Yours is next": five things I made lie around the empty "o", which is yours.
//
// - The objects were modelled and lit in Blender (scripts/blender). Every corner
//   carries a material number; the shader reads that material's lit sphere from
//   one small sheet (light.webp), so they look like the Cycles stills for almost
//   no work on the phone.
// - Physics is my own and small: they slide on the floor, knock each other and
//   the o, hop when the floor is tapped and rock like weighted toys.
// - The opening of the o is a real hole in the picture. Behind it is the opening
//   of the page, so diving into it (the loop) needs no trick at the end.
// - It only draws while something moves.
import {
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  DoubleSide,
  FrontSide,
  Group,
  LinearFilter,
  Matrix4,
  Mesh,
  NoBlending,
  NormalBlending,
  AdditiveBlending,
  PerspectiveCamera,
  PlaneGeometry,
  Plane,
  Raycaster,
  Scene,
  ShaderMaterial,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";

export type YoursScene = {
  resize: (w: number, h: number, mark: { x: number; y: number }) => void;
  /** the loop: 0 is the scene at rest, 1 is through the o */
  dive: (e: number) => void;
  drop: () => void;
  reset: () => void;
  dispose: () => void;
  stats: () => unknown;
};

type Head = {
  mats: string[];
  glass: number[];
  cols: number;
  cam: { pos: number[]; target: number[]; hfov: number };
  objects: {
    name: string;
    rest: [number, number, number];
    r: number;
    h: number;
    hole?: [number, number];
    parts: { glass: boolean; count: number; tris: number; q: number; pos: number; nor: number; mat: number; idx: number }[];
  }[];
};

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

async function bytes(url: string): Promise<ArrayBuffer> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(url + " " + res.status);
  const b = new Uint8Array(await res.arrayBuffer());
  // some hosts decompress .gz themselves: accept both
  return b[0] === 0x1f && b[1] === 0x8b
    ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()
    : (b.buffer as ArrayBuffer);
}

function geometry(raw: ArrayBuffer, base: number, p: Head["objects"][number]["parts"][number]) {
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
  const di = new Uint16Array(raw, base + p.idx, p.tris * 3);
  const idx = new Uint16Array(di.length);
  let k = 0;
  for (let i = 0; i < di.length; i++) idx[i] = k = (k + di[i]) & 0xffff;
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("normal", new BufferAttribute(nor, 3));
  g.setAttribute("aMat", new BufferAttribute(mat, 1));
  g.setIndex(new BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  return g;
}

const VERT = /* glsl */ `
attribute float aMat;
varying vec3 vN;
varying vec3 vV;
varying float vMat;
varying float vY;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vY = w.y;
  vec4 mv = viewMatrix * w;
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  vMat = aMat;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
uniform sampler2D uLight;
uniform vec2 uGrid;
uniform float uMirror;
uniform float uFade;
uniform float uGlow;
varying vec3 vN;
varying vec3 vV;
varying float vMat;
varying float vY;
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 v = normalize(vV);
  // the lit sphere is seen from the camera: turn the normal into its picture
  vec3 x = normalize(vec3(v.z, 0.0, -v.x));
  vec3 y = cross(v, x);
  vec2 uv = vec2(dot(x, n), dot(y, n)) * 0.47 + 0.5;
  float m = floor(vMat + 0.5);
  float col = mod(m, uGrid.x);
  float row = floor(m / uGrid.x);
  vec3 c = texture2D(uLight, vec2((col + uv.x) / uGrid.x, 1.0 - (row + 1.0 - uv.y) / uGrid.y)).rgb;
  float fr = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  float a = 1.0;
  // glass: the highlights stay, the body lets the room through
  float l = dot(c, vec3(0.333));
  if (m > 3.5 && m < 4.5) {
    // the stone: bright and sparkling, never a dark lump
    c = mix(c, vec3(1.0), 0.3) * 1.25 + fr * 0.4;
    a = clamp(0.85 + fr * 0.15, 0.0, 1.0);
  }
  if (m > 4.5 && m < 5.5) {
    // clear plastic: only its highlights and edges show, the tea and pearls show through
    a = clamp(0.05 + max(l - 0.42, 0.0) * 1.8 + fr * 0.3, 0.0, 0.9);
  }
  if (m > 10.5) {
    a = clamp(0.6 + fr * 0.35, 0.0, 1.0);
    c += vec3(0.02, 0.28, 0.13) * uGlow;
  }
  if (uMirror > 0.5) {
    // the floor reflects, darker and fading with depth
    float k = exp(vY * 7.0);
    c *= 0.42;
    a *= k * 0.9;
  }
  a *= uFade;
  gl_FragColor = vec4(c * a, a);
}`;

const FLOOR_VERT = /* glsl */ `
varying vec2 vXZ;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vXZ = w.xz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

// the floor shows the reflections near the middle and turns into the page's
// ground further out; a soft pool of studio light sits behind the objects
const FLOOR_FRAG = /* glsl */ `
uniform vec3 uGround;
uniform vec2 uCentre;
uniform float uFade;
varying vec2 vXZ;
void main() {
  float d = length((vXZ - uCentre) * vec2(0.85, 1.0));
  float a = mix(0.52, 1.0, smoothstep(0.35, 1.5, d));
  a = mix(1.0, a, uFade);
  vec2 q = (vXZ - vec2(0.42, -0.62)) * vec2(1.1, 1.6);
  vec3 c = uGround + vec3(0.11, 0.115, 0.12) * exp(-dot(q, q) * 1.7) * (1.0 - smoothstep(0.5, 2.0, d)) * uFade;
  gl_FragColor = vec4(c * a, a);
}`;

const SPOT_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uAlpha;
varying vec2 vUv;
void main() {
  float r = length(vUv - 0.5) * 2.0;
  float a = (1.0 - smoothstep(0.0, 1.0, r)) * uAlpha;
  gl_FragColor = vec4(uColor * a, a);
}`;
const SPOT_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

type Body = {
  name: string;
  g: Group; // position and rocking
  spin: Group; // turn about the vertical
  mirror: Group;
  shadow: Mesh;
  r: number;
  h: number;
  m: number;
  x: number;
  z: number;
  y: number;
  vx: number;
  vz: number;
  vy: number;
  a: number;
  w: number;
  tx: number; // rocking, as a small tilt towards x and z
  tz: number;
  tvx: number;
  tvz: number;
  rest: [number, number, number];
  held: boolean;
};

export async function createYours(opts: {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  mark: { x: number; y: number };
  phone: boolean;
  onTap: (name: string | null, x: number, y: number) => void;
}): Promise<YoursScene> {
  const [raw, img] = await Promise.all([
    bytes("/yours/objects.bin.gz"),
    new Promise<HTMLImageElement>((ok, no) => {
      const i = new Image();
      i.decoding = "async";
      i.onload = () => ok(i);
      i.onerror = no;
      i.src = "/yours/light.webp";
    }),
  ]);
  const jl = new Uint32Array(raw, 0, 1)[0];
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, jl))) as Head;
  const base = 4 + jl;

  const renderer = new WebGLRenderer({ canvas: opts.canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  const dprMax = Math.min(window.devicePixelRatio || 1, opts.phone ? 2 : 1.75);
  let dpr = dprMax;
  renderer.setClearColor(new Color(0x060708), 1);
  renderer.autoClear = true;

  const light = new Texture(img);
  light.colorSpace = ""; // the sheet is already the final colour, straight from Blender
  light.needsUpdate = true;
  light.generateMipmaps = false;
  light.minFilter = LinearFilter;
  light.magFilter = LinearFilter;

  const rows = Math.ceil(head.mats.length / head.cols);
  const mat = (mirror: boolean, glass: boolean) =>
    new ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        uLight: { value: light },
        uGrid: { value: new Vector2(head.cols, rows) },
        uMirror: { value: mirror ? 1 : 0 },
        uFade: { value: 1 },
        uGlow: { value: 0 },
      },
      transparent: glass || mirror,
      depthWrite: !glass && !mirror,
      side: glass || mirror ? DoubleSide : FrontSide,
      premultipliedAlpha: true,
    });
  const solid = mat(false, false);
  const glassy = mat(false, true);
  const mirrorMat = mat(true, true);
  const mats = [solid, glassy, mirrorMat];

  const scene = new Scene();
  const camera = new PerspectiveCamera(40, opts.width / opts.height, 0.006, 30);
  const POS = new Vector3(...(head.cam.pos as [number, number, number]));
  const TGT = new Vector3(...(head.cam.target as [number, number, number]));
  // Blender is z up, y away; here y is up and z comes towards us
  POS.set(POS.x, POS.z, -POS.y);
  TGT.set(TGT.x, TGT.z, -TGT.y);
  const HFOV = (head.cam.hfov * Math.PI) / 180;
  const ZOOM = 1.14;

  // floor, then the hole in it, drawn in a fixed order around the objects
  const floorMat = new ShaderMaterial({
    vertexShader: FLOOR_VERT,
    fragmentShader: FLOOR_FRAG,
    uniforms: { uGround: { value: new Vector3(6 / 255, 7 / 255, 8 / 255) }, uCentre: { value: new Vector2(0, 0.05) }, uFade: { value: 1 } },
    transparent: true,
    depthWrite: false,
    premultipliedAlpha: true,
  });
  const floor = new Mesh(new PlaneGeometry(14, 14), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.renderOrder = 1;
  scene.add(floor);

  const spot = (color: Color, alpha: number, additive = false) =>
    new ShaderMaterial({
      vertexShader: SPOT_VERT,
      fragmentShader: SPOT_FRAG,
      uniforms: { uColor: { value: color }, uAlpha: { value: alpha } },
      transparent: true,
      depthWrite: false,
      blending: additive ? AdditiveBlending : NormalBlending,
      premultipliedAlpha: true,
    });
  const shadowMat = spot(new Color(0, 0, 0), 0.62);
  const plane = new PlaneGeometry(1, 1);
  plane.rotateX(-Math.PI / 2);

  const bodies: Body[] = [];
  let ring = { x: 0, z: 0, r: 0.3, hole: [0.12, 0.12] as [number, number] };
  let oGroup: Group | null = null;
  let oMirror: Group | null = null;
  const S = new Matrix4().makeScale(1, -1, 1);

  for (const o of head.objects) {
    const g = new Group();
    const spin = new Group();
    const mirror = new Group();
    g.add(spin);
    for (const p of o.parts) {
      const geo = geometry(raw, base, p);
      const m = new Mesh(geo, p.glass ? glassy : solid);
      m.renderOrder = p.glass ? 6 : 4;
      spin.add(m);
      const mm = new Mesh(geo, mirrorMat);
      mm.renderOrder = 0;
      mirror.add(mm);
    }
    mirror.matrixAutoUpdate = false;
    scene.add(g, mirror);
    const [x, z, rot] = o.rest;
    if (o.name === "o") {
      ring = { x, z, r: o.r, hole: o.hole ?? [0.12, 0.12] };
      g.position.set(x, 0, z);
      oGroup = g;
      oMirror = mirror;
      continue;
    }
    const shadow = new Mesh(plane, shadowMat);
    shadow.renderOrder = 2;
    shadow.scale.setScalar(o.r * 2.6);
    scene.add(shadow);
    bodies.push({
      name: o.name,
      g,
      spin,
      mirror,
      shadow,
      r: o.r * (o.name === "trophy" ? 0.78 : 0.92),
      h: o.h,
      m: o.r * o.r,
      x,
      z,
      y: 0,
      vx: 0,
      vz: 0,
      vy: 0,
      a: (rot * Math.PI) / 180,
      w: 0,
      tx: 0,
      tz: 0,
      tvx: 0,
      tvz: 0,
      rest: [x, z, (rot * Math.PI) / 180],
      held: false,
    });
  }

  // the o's light on the floor, and the hole: it writes "nothing here", so the
  // opening of the page behind this canvas shows through
  const glowMat = spot(new Color(0.06, 0.72, 0.42), 0.3, true);
  const glow = new Mesh(plane, glowMat);
  glow.position.set(ring.x, 0.001, ring.z);
  glow.scale.set(ring.r * 3.4, 1, ring.r * 3.0);
  glow.renderOrder = 3;
  scene.add(glow);
  const holeMat = new ShaderMaterial({
    vertexShader: "void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader: "void main(){gl_FragColor=vec4(0.0);}",
    blending: NoBlending,
    depthWrite: true,
  });
  const hole = new Mesh(new CircleGeometry(1, 72), holeMat);
  hole.rotation.x = -Math.PI / 2;
  hole.position.set(ring.x, 0.0006, ring.z);
  hole.scale.set(ring.hole[0] * 0.98, ring.hole[1] * 0.98, 1);
  hole.renderOrder = 3.5;
  scene.add(hole);

  // ------------------------------------------------------------ camera and size
  let W = opts.width;
  let H = opts.height;
  let mark = opts.mark;
  let side = false; // wide screens: the scene sits to the right of the words
  let diveE = 0;
  const camPos = new Vector3();
  const camTgt = new Vector3();
  const up = new Vector3();
  // the floor on screen is wider at the back than at the front: a trapezoid
  // the screen's side edges are straight lines on the floor; x may go as far as those lines
  const bounds = { nx: 0.45, nz: 0.6, slope: -0.4, z0: -0.7, z1: 0.75 };
  const xLim = (z: number) => Math.max(0.15, bounds.nx + bounds.slope * (z - bounds.nz));
  let covered = false;

  const frame = () => {
    const aspect = W / H;
    side = aspect > 1.15;
    camera.aspect = aspect;
    // phones: the width is fixed, so the scene is as wide on every phone
    // phones come in a little closer, so five small things still read on a small screen
    const vfov = side ? 2 * Math.atan(Math.tan(HFOV / 2) / 1.1) : 2 * Math.atan(Math.tan(HFOV / 2) / ZOOM / aspect);
    camera.fov = (vfov * 180) / Math.PI;
    const e = diveE;
    // 1. from the resting view to straight above the o; 2. down into it, even in log space
    const a = smooth(0, 0.34, e);
    const b = smooth(0.26, 1, e);
    const hgt = Math.exp(mix(Math.log(0.95), Math.log(0.012), b));
    camPos.set(mix(POS.x, ring.x, a), mix(POS.y, hgt, a), mix(POS.z, ring.z + 0.0001, a));
    camTgt.set(mix(TGT.x, ring.x, a), mix(TGT.y, 0, a), mix(TGT.z, ring.z, a));
    up.set(0, 1 - a, -a).normalize();
    camera.position.copy(camPos);
    camera.up.copy(up);
    camera.lookAt(camTgt);
    // the o lands where the word of the opening is, so the hole frames it
    const k = smooth(0.2, 0.7, e);
    const sx = side ? W * 0.17 * (1 - k) : 0;
    const ox = (mark.x - W / 2) * k + sx;
    const oy = (mark.y - H / 2) * k;
    camera.setViewOffset(W, H, -ox, -oy, W, H);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    for (const m of mats) m.uniforms.uFade.value = 1;
    mirrorMat.uniforms.uFade.value = 1 - smooth(0.05, 0.3, e);
    floorMat.uniforms.uFade.value = 1 - smooth(0.05, 0.3, e);
    shadowMat.uniforms.uAlpha.value = 0.62 * (1 - smooth(0.1, 0.4, e));
    // where the objects may go: the part of the floor that is on screen
    const top = floorAt(0, 0.22);
    const bottom = floorAt(0, -0.62);
    const near = floorAt(0.88, -0.62);
    const mid = floorAt(0.88, -0.1);
    if (top && bottom && near && mid && e < 0.01) {
      bounds.z0 = Math.max(top.z, -1.1);
      bounds.z1 = Math.min(bottom.z, 1.0);
      bounds.nx = near.x;
      bounds.nz = near.z;
      bounds.slope = (mid.x - near.x) / Math.min(-0.01, mid.z - near.z);
    }
    // once the opening of the o covers the whole screen, this picture has nothing left to show
    covered = e > 0.3 && [[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([u, v]) => {
      const q = floorAt(u, v);
      if (!q) return false;
      const dx = (q.x - ring.x) / (ring.hole[0] * 0.97);
      const dz = (q.z - ring.z) / (ring.hole[1] * 0.97);
      return dx * dx + dz * dz < 1;
    });
  };

  const ray = new Raycaster();
  const floorPlane = new Plane(new Vector3(0, 1, 0), 0);
  const ndc = new Vector2();
  const hit = new Vector3();
  function floorAt(u: number, v: number): Vector3 | null {
    ndc.set(u, v);
    ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(floorPlane, hit) ? hit.clone() : null;
  }

  const applySize = () => {
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    frame();
  };
  applySize();
  await renderer.compileAsync(scene, camera);

  // ----------------------------------------------------------------- physics
  const G = 3.6;
  let awake = 0;
  let raf = 0;
  let dead = false;
  let last = 0;
  let acc = 0;

  const step = (dt: number) => {
    let motion = 0;
    for (const b of bodies) {
      if (!b.held) {
        // up and down: drops and hops land with a bounce or two
        if (b.y > 0 || b.vy !== 0) {
          b.vy -= G * dt;
          b.y += b.vy * dt;
          if (b.y <= 0) {
            b.y = 0;
            if (b.vy < -0.35) {
              const kick = Math.min(1, -b.vy * 0.5);
              b.tvx += (Math.random() - 0.5) * 3 * kick;
              b.tvz += (Math.random() - 0.5) * 3 * kick;
              b.vy = -b.vy * 0.32;
            } else b.vy = 0;
          }
        }
        const ground = b.y < 0.002;
        const f = Math.exp(-(ground ? 2.6 : 0.2) * dt);
        b.vx *= f;
        b.vz *= f;
        b.w *= Math.exp(-(ground ? 3.2 : 0.3) * dt);
        b.x += b.vx * dt;
        b.z += b.vz * dt;
        b.a += b.w * dt;
      }
      // rocking: a spring back upright, like a weighted toy
      b.tvx += (-b.tx * 160 - b.tvx * 9) * dt;
      b.tvz += (-b.tz * 160 - b.tvz * 9) * dt;
      b.tx = Math.max(-0.3, Math.min(0.3, b.tx + b.tvx * dt));
      b.tz = Math.max(-0.3, Math.min(0.3, b.tz + b.tvz * dt));
      motion += Math.abs(b.vx) + Math.abs(b.vz) + Math.abs(b.vy) + Math.abs(b.w) * 0.1 + Math.abs(b.tvx) + Math.abs(b.tvz) + b.y;
    }
    // knocks between objects
    for (let i = 0; i < bodies.length; i++)
      for (let j = i + 1; j < bodies.length; j++) {
        const A = bodies[i];
        const B = bodies[j];
        if (Math.abs(A.y - B.y) > Math.min(A.h, B.h)) continue;
        collide(A, B.x, B.z, B.r, B);
      }
    // the o stays where it is; objects bounce off it, and off the edges of the screen
    for (const b of bodies) {
      collide(b, ring.x, ring.z, ring.r, null);
      const lim = xLim(b.z) - b.r;
      if (b.x < -lim) ((b.x = -lim), (b.vx = Math.abs(b.vx) * 0.45));
      if (b.x > lim) ((b.x = lim), (b.vx = -Math.abs(b.vx) * 0.45));
      if (b.z < bounds.z0 + b.r) ((b.z = bounds.z0 + b.r), (b.vz = Math.abs(b.vz) * 0.45));
      if (b.z > bounds.z1 - b.r) ((b.z = bounds.z1 - b.r), (b.vz = -Math.abs(b.vz) * 0.45));
    }
    return motion;
  };

  const collide = (A: Body, x: number, z: number, r: number, B: Body | null) => {
    const dx = A.x - x;
    const dz = A.z - z;
    const d = Math.hypot(dx, dz);
    const min = A.r + r;
    if (d >= min || d < 1e-6) return;
    const nx = dx / d;
    const nz = dz / d;
    const over = min - d;
    const ia = A.held ? 0 : 1 / A.m;
    const ib = B && !B.held ? 1 / B.m : 0;
    const sum = ia + ib || 1;
    A.x += nx * over * (ia / sum);
    A.z += nz * over * (ia / sum);
    if (B) {
      B.x -= nx * over * (ib / sum);
      B.z -= nz * over * (ib / sum);
    }
    const rvx = A.vx - (B ? B.vx : 0);
    const rvz = A.vz - (B ? B.vz : 0);
    const vn = rvx * nx + rvz * nz;
    if (vn >= 0) return;
    const j = (-(1 + 0.55) * vn) / sum;
    A.vx += j * nx * ia;
    A.vz += j * nz * ia;
    // a glancing knock turns it, and every knock rocks it
    const vt = rvx * -nz + rvz * nx;
    A.w += vt * 18 * ia * 0.002;
    A.tvx += -nx * Math.min(3, j * ia) * 1.2;
    A.tvz += -nz * Math.min(3, j * ia) * 1.2;
    if (B) {
      B.vx -= j * nx * ib;
      B.vz -= j * nz * ib;
      B.w -= vt * 18 * ib * 0.002;
      B.tvx += nx * Math.min(3, j * ib) * 1.2;
      B.tvz += nz * Math.min(3, j * ib) * 1.2;
    }
  };

  const place = () => {
    for (const b of bodies) {
      b.g.position.set(b.x, b.y, b.z);
      b.g.rotation.set(b.tz, 0, -b.tx);
      b.spin.rotation.y = b.a;
      b.g.updateMatrixWorld(true);
      b.mirror.matrix.multiplyMatrices(S, b.spin.matrixWorld);
      b.mirror.matrixWorldNeedsUpdate = true;
      b.shadow.position.set(b.x, 0.0008, b.z);
      const s = b.r * 2.8 * (1 + b.y * 2.5);
      b.shadow.scale.set(s, 1, s);
    }
    if (oGroup && oMirror) {
      oGroup.updateMatrixWorld(true);
      oMirror.matrix.multiplyMatrices(S, oGroup.matrixWorld);
      oMirror.matrixWorldNeedsUpdate = true;
    }
    // the o glows a little brighter when something comes close
    let near = 0;
    for (const b of bodies) near = Math.max(near, 1 - clamp((Math.hypot(b.x - ring.x, b.z - ring.z) - b.r - ring.r) / 0.12));
    glassy.uniforms.uGlow.value = 0.35 + near * 0.9;
    glowMat.uniforms.uAlpha.value = (0.26 + near * 0.22) * (1 - smooth(0.25, 0.45, diveE));
  };

  // fixed small steps, drawn only while something is moving
  const tick = (now: number) => {
    raf = 0;
    if (dead) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    acc += dt;
    let motion = 0;
    while (acc > 1 / 120) {
      motion = step(1 / 120);
      acc -= 1 / 120;
    }
    place();
    renderer.render(scene, camera);
    frames++;
    if (motion > 0.004 || dragging) awake = 30;
    if (--awake > 0) raf = requestAnimationFrame(tick);
    else last = 0;
  };
  let frames = 0;
  const wake = () => {
    awake = Math.max(awake, 30);
    if (!raf && !dead) raf = requestAnimationFrame(tick);
  };

  // ------------------------------------------------------------- hands on
  const cv = opts.canvas;
  let dragging: Body | null = null;
  let downAt = { x: 0, y: 0, t: 0 };
  let trail: { x: number; z: number; t: number }[] = [];
  let mode: "" | "wait" | "grab" | "scroll" = "";
  let tapped: Body | null = null;

  const toFloor = (cx: number, cy: number) => {
    const r = cv.getBoundingClientRect();
    return floorAt(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  };
  const screenOf = (b: Body) => {
    const v = new Vector3(b.x, b.y + b.h * 0.55, b.z).project(camera);
    const r = cv.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  };
  // how far from its middle an object can be touched, on screen (a fingertip is wide)
  const reachOf = (b: Body, s: { x: number; y: number }) => {
    const edge = new Vector3(b.x + b.r, b.y + b.h * 0.55, b.z).project(camera);
    const rr = cv.getBoundingClientRect();
    return Math.max(34, Math.abs(((edge.x + 1) / 2) * rr.width + rr.left - s.x) * 1.25 + 10);
  };
  // the nearest object under the finger
  const pick = (cx: number, cy: number): Body | null => {
    let best: Body | null = null;
    let bd = 1e9;
    for (const b of bodies) {
      const s = screenOf(b);
      const reach = reachOf(b, s);
      const d = Math.hypot(cx - s.x, cy - s.y);
      if (d < reach && d < bd) ((best = b), (bd = d));
    }
    return best;
  };
  const grab = (b: Body, cx: number, cy: number) => {
    dragging = b;
    b.held = true;
    b.vx = b.vz = b.vy = 0;
    trail = [];
    const p = toFloor(cx, cy);
    if (p) trail.push({ x: p.x, z: p.z, t: performance.now() });
    cv.dataset.held = "true";
    wake();
  };
  const follow = (cx: number, cy: number) => {
    const b = dragging;
    if (!b) return;
    const p = toFloor(cx, cy);
    if (!p) return;
    const now = performance.now();
    trail.push({ x: p.x, z: p.z, t: now });
    while (trail.length > 2 && now - trail[0].t > 90) trail.shift();
    b.z = Math.min(bounds.z1 - b.r, Math.max(bounds.z0 + b.r, p.z));
    const lim = xLim(b.z) - b.r;
    b.x = Math.min(lim, Math.max(-lim, p.x));
    b.y = 0.035;
    wake();
  };
  const letGo = () => {
    const b = dragging;
    if (!b) return;
    dragging = null;
    b.held = false;
    delete cv.dataset.held;
    // the throw is measured to the last movement, then faded by how long the finger rested
    if (trail.length > 1) {
      const a = trail[0];
      const z = trail[trail.length - 1];
      const dt = Math.max(16, z.t - a.t) / 1000;
      const rest = Math.max(0, performance.now() - z.t) / 1000;
      const keep = Math.exp(-rest * 12);
      b.vx = Math.max(-5, Math.min(5, ((z.x - a.x) / dt) * keep));
      b.vz = Math.max(-5, Math.min(5, ((z.z - a.z) / dt) * keep));
      b.w = (Math.random() - 0.5) * 10 * Math.min(1, Math.hypot(b.vx, b.vz));
      b.vy = 0.4 * Math.min(1, Math.hypot(b.vx, b.vz));
    }
    wake();
  };
  const hop = (cx: number, cy: number) => {
    const p = toFloor(cx, cy);
    for (const b of bodies) {
      const d = p ? Math.hypot(b.x - p.x, b.z - p.z) : 0.5;
      const k = Math.max(0.35, 1.2 - d);
      b.vy = 0.9 * k + Math.random() * 0.25;
      if (p && d > 0.01) {
        b.vx += ((b.x - p.x) / d) * 0.5 * k;
        b.vz += ((b.z - p.z) / d) * 0.5 * k;
      }
      b.w += (Math.random() - 0.5) * 6;
    }
    wake();
  };
  const tap = (cx: number, cy: number) => {
    const b = pick(cx, cy);
    if (b) {
      b.vy = 0.55;
      b.tvx += (Math.random() - 0.5) * 5;
      wake();
      const s = screenOf(b);
      tapped = b;
      opts.onTap(b.name, s.x, s.y);
    } else {
      tapped = null;
      opts.onTap(null, 0, 0);
      hop(cx, cy);
    }
  };

  // Fingers: decided on the first real movement. A swipe up carries the page on,
  // like everywhere else; any other pull on an object takes the object.
  const onTouchStart = (e: TouchEvent) => {
    if (diveE > 0.02 || e.touches.length !== 1) return;
    const t = e.touches[0];
    downAt = { x: t.clientX, y: t.clientY, t: performance.now() };
    mode = "wait";
  };
  const onTouchMove = (e: TouchEvent) => {
    if (!mode || mode === "scroll") return;
    const t = e.touches[0];
    const dx = t.clientX - downAt.x;
    const dy = t.clientY - downAt.y;
    if (mode === "wait") {
      if (Math.hypot(dx, dy) < 5) return;
      const b = pick(downAt.x, downAt.y);
      if (!b || !e.cancelable || (dy < 0 && -dy > Math.abs(dx) * 1.1)) {
        mode = "scroll";
        return;
      }
      mode = "grab";
      grab(b, downAt.x, downAt.y);
    }
    e.preventDefault();
    follow(t.clientX, t.clientY);
  };
  const onTouchEnd = (e: TouchEvent) => {
    if (mode === "grab") letGo();
    else if (mode === "wait" && performance.now() - downAt.t < 450) {
      const t = e.changedTouches[0];
      tap(t.clientX, t.clientY);
    }
    mode = "";
  };
  cv.addEventListener("touchstart", onTouchStart, { passive: true });
  cv.addEventListener("touchmove", onTouchMove, { passive: false });
  cv.addEventListener("touchend", onTouchEnd);
  const onTouchCancel = () => {
    if (mode === "grab") letGo();
    mode = "";
  };
  cv.addEventListener("touchcancel", onTouchCancel);

  // A mouse: press and throw, or just pass over them. A fast pass knocks them;
  // a slow one does nothing, so the button and links stay easy to use.
  let lastMouse: { x: number; y: number; t: number; p: Vector3 | null } | null = null;
  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || diveE > 0.02) return;
    downAt = { x: e.clientX, y: e.clientY, t: performance.now() };
    const b = pick(e.clientX, e.clientY);
    if (b) {
      cv.setPointerCapture(e.pointerId);
      grab(b, e.clientX, e.clientY);
    }
  };
  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    if (dragging) return follow(e.clientX, e.clientY);
    const p = toFloor(e.clientX, e.clientY);
    const was = lastMouse;
    lastMouse = { x: e.clientX, y: e.clientY, t: e.timeStamp, p };
    cv.style.cursor = pick(e.clientX, e.clientY) ? "grab" : "";
    if (!was || !was.p || !p || diveE > 0.02) return;
    const dt = Math.max(0.006, (e.timeStamp - was.t) / 1000);
    if (dt > 0.12) return;
    const vx = (p.x - was.p.x) / dt;
    const vz = (p.z - was.p.z) / dt;
    const speed = Math.hypot(vx, vz);
    if (speed < 0.9) return;
    for (const b of bodies) {
      // judged on screen, along the whole stretch since the last reading: a fast mouse jumps
      const sb = screenOf(b);
      const ex = e.clientX - was.x;
      const ey = e.clientY - was.y;
      const t = clamp(((sb.x - was.x) * ex + (sb.y - was.y) * ey) / Math.max(1, ex * ex + ey * ey));
      const d = Math.hypot(was.x + ex * t - sb.x, was.y + ey * t - sb.y);
      if (d > reachOf(b, sb)) continue;
      const k = Math.min(1.6, speed / 3);
      b.vx += vx * 0.45 * k;
      b.vz += vz * 0.45 * k;
      b.vy = Math.max(b.vy, 0.25 * k);
      b.tvx += vx * 0.6;
      b.tvz += vz * 0.6;
      b.w += (Math.random() - 0.5) * 8 * k;
      wake();
    }
  };
  const onPointerUp = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
    if (dragging) {
      if (moved < 5 && performance.now() - downAt.t < 450) {
        const b = dragging;
        dragging = null;
        b.held = false;
        b.y = 0.035;
        delete cv.dataset.held;
        tap(e.clientX, e.clientY);
      } else letGo();
    } else if (moved < 5 && performance.now() - downAt.t < 450) tap(e.clientX, e.clientY);
  };
  cv.addEventListener("pointerdown", onPointerDown);
  cv.addEventListener("pointermove", onPointerMove, { passive: true });
  cv.addEventListener("pointerup", onPointerUp);

  place();
  renderer.render(scene, camera);

  return {
    resize(w, h, m) {
      W = Math.max(1, w);
      H = Math.max(1, h);
      mark = m;
      applySize();
      place();
      renderer.render(scene, camera);
    },
    dive(e) {
      const was = diveE;
      diveE = clamp(e);
      if (Math.abs(was - diveE) < 1e-4) return;
      // while the opening behind is running too, draw a little softer
      const want = diveE > 0.02 ? Math.min(dprMax, 1.5) : dprMax;
      if (want !== dpr) {
        dpr = want;
        renderer.setPixelRatio(dpr);
        renderer.setSize(W, H, false);
      }
      frame();
      // once the hole fills the screen there is nothing left to draw
      cv.style.visibility = covered ? "hidden" : "";
      if (dragging) letGo();
      if (tapped) ((tapped = null), opts.onTap(null, 0, 0));
      place();
      renderer.render(scene, camera);
    },
    drop() {
      bodies.forEach((b, i) => {
        b.x = b.rest[0];
        b.z = b.rest[1];
        b.a = b.rest[2] + (Math.random() - 0.5) * 0.6;
        b.y = 0.55 + i * 0.16;
        b.vy = 0;
        b.vx = (Math.random() - 0.5) * 0.15;
        b.vz = (Math.random() - 0.5) * 0.15;
        b.w = (Math.random() - 0.5) * 3;
      });
      wake();
    },
    reset() {
      for (const b of bodies) {
        b.x = b.rest[0];
        b.z = b.rest[1];
        b.a = b.rest[2];
        b.y = b.vy = b.vx = b.vz = b.w = b.tx = b.tz = b.tvx = b.tvz = 0;
        b.held = false;
      }
      dragging = null;
      place();
      renderer.render(scene, camera);
    },
    dispose() {
      dead = true;
      cancelAnimationFrame(raf);
      cv.removeEventListener("touchstart", onTouchStart);
      cv.removeEventListener("touchmove", onTouchMove);
      cv.removeEventListener("touchend", onTouchEnd);
      cv.removeEventListener("touchcancel", onTouchCancel);
      cv.removeEventListener("pointerdown", onPointerDown);
      cv.removeEventListener("pointermove", onPointerMove);
      cv.removeEventListener("pointerup", onPointerUp);
      scene.traverse((o) => {
        if (o instanceof Mesh) o.geometry.dispose();
      });
      for (const m of [...mats, floorMat, shadowMat, glowMat, holeMat]) m.dispose();
      light.dispose();
      renderer.dispose();
    },
    stats: () => ({
      frames,
      dpr,
      covered,
      tris: head.objects.reduce((n, o) => n + o.parts.reduce((k, p) => k + p.tris, 0), 0),
      bounds: { ...bounds },
      bodies: bodies.map((b) => ({ name: b.name, ...screenOf(b), wx: +b.x.toFixed(3), wz: +b.z.toFixed(3), wy: +b.y.toFixed(3) })),
    }),
  };
}
