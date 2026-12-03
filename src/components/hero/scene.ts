// The {alqode} hero, in plain three.js: 90 000 particles you can push around,
// which condense into chrome, which you then fly through.
//
// - Particles: one simulation pass (offset + velocity in a half-float texture)
//   with a spring back home, so touching them feels physical and they always
//   find their place again.
// - Solid: the chrome mesh appears behind a moving front, exactly where the
//   particles disappear. Same function on both sides, so nothing pops.
// - Portal: a disc fills the opening of the "o" and draws the next picture in
//   SCREEN space, so it lands exactly on the HTML picture.
//
// Apart from the particle springs, everything is a pure function of scroll.
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  CubeCamera,
  DataTexture,
  DoubleSide,
  FloatType,
  GLSL3,
  Group,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NearestFilter,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Texture,
  Vector2,
  WebGLCubeRenderTarget,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";

const FOV = 30;
const TAN = Math.tan((FOV * Math.PI) / 360);
// the opening of the "o", measured by the bake (mark is 2 units wide)
const O = { x: 0.05954, y: -0.00407, rx: 0.06241, ry: 0.07006 };
const SIDE = 300; // 300 x 300 = 90 000 particles

export type Box = { cx: number; cy: number; w: number };
export type Frame = {
  solid: number; // 0 dust, 1 chrome
  ignite: number; // braces lit
  portal: number; // 0 resting, 1 arrived
  light: number; // the window behind the "o"
  gather: number; // 0 a swirling swarm, 1 the word
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

async function loadMark(url: string): Promise<BufferGeometry> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("wordmark " + res.status);
  const bytes = new Uint8Array(await res.arrayBuffer());
  // some hosts and proxies decompress .gz themselves: accept both
  const raw: ArrayBuffer =
    bytes[0] === 0x1f && bytes[1] === 0x8b
      ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()
      : (bytes.buffer as ArrayBuffer);
  const [n, m] = Array.from(new Uint32Array(raw, 0, 2));
  let o = 8;
  const dPos = new Int16Array(raw, o, n * 3);
  o += n * 6;
  const dIdx = new Uint16Array(raw, o, m);
  o += m * 2;
  const pNor = new Int8Array(raw, o, n * 3);
  o += n * 3;
  const mask = new Uint8Array(raw, o, n);
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  for (let a = 0; a < 3; a++) {
    let v = 0;
    for (let i = 0; i < n; i++) {
      v += dPos[a * n + i];
      pos[i * 3 + a] = v / 30000;
      nor[i * 3 + a] = pNor[a * n + i] / 127;
    }
  }
  const idx = new Uint16Array(m);
  let k = 0;
  for (let i = 0; i < m; i++) {
    k = (k + dIdx[i]) & 0xffff;
    idx[i] = k;
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("normal", new BufferAttribute(nor, 3));
  g.setAttribute("aMask", new BufferAttribute(Float32Array.from(mask), 1));
  g.setIndex(new BufferAttribute(idx, 1));
  return g;
}

/** Scatter points evenly over the front of the mark. */
async function scatter(g: BufferGeometry, count: number, breathe: () => Promise<void>) {
  const P = g.attributes.position.array as Float32Array;
  const N = g.attributes.normal.array as Float32Array;
  const M = g.attributes.aMask.array as Float32Array;
  const I = g.index!.array as Uint16Array;
  const tris = I.length / 3;
  const sum = new Float32Array(tris);
  let total = 0;
  for (let t = 0; t < tris; t++) {
    const a = I[t * 3] * 3;
    const b = I[t * 3 + 1] * 3;
    const c = I[t * 3 + 2] * 3;
    const abx = P[b] - P[a], aby = P[b + 1] - P[a + 1], abz = P[b + 2] - P[a + 2];
    const acx = P[c] - P[a], acy = P[c + 1] - P[a + 1], acz = P[c + 2] - P[a + 2];
    const area = Math.hypot(aby * acz - abz * acy, abz * acx - abx * acz, abx * acy - aby * acx);
    total += N[a + 2] > 0.05 ? area : N[a + 2] > -0.3 ? area * 0.25 : 0;
    sum[t] = total;
  }
  await breathe();
  const out = new Float32Array(count * 4);
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < count; i++) {
    if (i % 30000 === 29999) await breathe();
    const r = rnd() * total;
    let lo = 0;
    let hi = tris - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (sum[mid] < r) lo = mid + 1;
      else hi = mid;
    }
    const a = I[lo * 3] * 3;
    const b = I[lo * 3 + 1] * 3;
    const c = I[lo * 3 + 2] * 3;
    let u = rnd();
    let v = rnd();
    if (u + v > 1) {
      u = 1 - u;
      v = 1 - v;
    }
    const w = 1 - u - v;
    out[i * 4] = P[a] * w + P[b] * u + P[c] * v;
    out[i * 4 + 1] = P[a + 1] * w + P[b + 1] * u + P[c + 1] * v;
    out[i * 4 + 2] = P[a + 2] * w + P[b + 2] * u + P[c + 2] * v;
    // fraction = random seed, +2 = brace
    out[i * 4 + 3] = rnd() * 0.998 + (M[I[lo * 3]] > 0.5 ? 2 : 0);
  }
  return out;
}

// shared by the mesh and the particles: where the metal has formed
const FRONT = /* glsl */ `
float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y);
}
float front(vec2 p){ return abs(p.x) * 0.58 + 0.24 * vnoise(p * 9.0) + 0.10 * vnoise(p * 31.0); }
`;

// where a particle rests: most sit on the word, the rest drift around it
const REST = /* glsl */ `
float rr(float s, float k){ return fract(sin(s * 127.1 + k * 311.7) * 43758.5453); }
vec3 rest(vec4 h, float t, float dust, float share, vec2 spread, float gather){
  float s = fract(h.w);
  float s2 = rr(s, 1.0), s3 = rr(s, 2.0);
  vec3 p = h.xyz;
  p += vec3(sin(t * 0.9 + s * 40.0), cos(t * 0.8 + s * 57.0), sin(t * 0.7 + s * 33.0) * 2.0) * 0.0045 * dust;
  if (s2 > share) {
    float a = s3 * 6.2831 + t * (0.03 + 0.05 * s);
    float r = 0.15 + pow(rr(s, 3.0), 0.9) * 1.02;
    vec3 cloud = vec3(cos(a) * r * spread.x, sin(a) * r * spread.y, (s - 0.5) * 0.7);
    cloud.xy += 0.05 * vec2(sin(t * 0.4 + s * 90.0), cos(t * 0.35 + s * 70.0));
    float go = smoothstep(0.0, 1.0, clamp(dust * 1.35 - s3 * 0.35, 0.0, 1.0));
    p = mix(p, cloud, go);
  }
  if (gather < 0.999) {
    // not gathered yet: a vortex that tightens into the word, outside last
    float k = clamp(gather * 1.7 - 0.7 * s3, 0.0, 1.0);
    k = k * k * (3.0 - 2.0 * k);
    float rad = (0.18 + 1.25 * pow(rr(s, 7.0), 0.65)) * mix(1.5, 1.0, gather);
    float ang = rr(s, 8.0) * 6.2831 + t * (0.5 - 0.22 * rad) + (1.0 - gather) * 5.0 / (0.35 + rad) + rad * 2.2;
    vec3 swarm = vec3(cos(ang) * rad * (spread.x * 0.8 + 0.25), sin(ang) * rad * (spread.y * 1.6 + 0.2), (rr(s, 9.0) - 0.5) * 0.6);
    p = mix(swarm, p, k);
  }
  return p;
}
`;

function buildEnvironment(renderer: WebGLRenderer, size: number) {
  const s = new Scene();
  type V3 = [number, number, number];
  const bar = (color: string, k: number, pos: V3, w: number, h: number, rot: V3) => {
    const m = new Mesh(
      new PlaneGeometry(1, 1),
      new MeshBasicMaterial({ color: new Color(color).multiplyScalar(k), side: DoubleSide, toneMapped: false })
    );
    m.position.set(...pos);
    m.rotation.set(...rot);
    m.scale.set(w, h, 1);
    s.add(m);
  };
  // one wall of soft-edged light in front of the metal: dark, with bright bars,
  // so flat faces carry a gradient instead of a single grey
  const wall = new Mesh(
    new PlaneGeometry(26, 18),
    new ShaderMaterial({
      side: DoubleSide,
      toneMapped: false,
      vertexShader:
        "varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: `
        varying vec2 vP;
        float g(float x, float c, float w){ float d = (x - c) / w; return exp(-d * d); }
        void main(){
          float tilt = vP.x + vP.y * 0.22;
          float v = 0.035 + 0.05 * smoothstep(-6.0, 7.0, vP.y);
          v += 1.5 * g(tilt, -5.4, 0.55) + 0.35 * g(tilt, -4.2, 1.5);
          v += 2.4 * g(tilt, -1.9, 0.34) + 0.30 * g(tilt, -1.1, 1.1);
          v += 0.9 * g(tilt, 0.55, 0.22);
          v += 2.8 * g(tilt, 2.1, 0.42) + 0.34 * g(tilt, 3.1, 1.2);
          v += 1.7 * g(tilt, 5.7, 0.6);
          gl_FragColor = vec4(v * vec3(0.86, 0.92, 1.06), 1.0);
        }`,
    })
  );
  wall.position.set(0, 0, 8);
  s.add(wall);
  bar("#dfe8ff", 2.4, [0, 5, 5], 10, 3, [Math.PI / 2, 0, 0]);
  bar("#9fb6e6", 1.6, [-7, 1, -3], 4, 7, [0, Math.PI / 2, 0]);
  // the one warm note
  bar("#ff9742", 4.2, [6.5, 1.5, -3.5], 3.5, 7, [0, -Math.PI / 2, 0]);
  const rt = new WebGLCubeRenderTarget(size, { type: HalfFloatType });
  new CubeCamera(0.1, 100, rt).update(renderer, s);
  s.traverse((o) => {
    if (o instanceof Mesh) {
      o.geometry.dispose();
      (o.material as MeshBasicMaterial | ShaderMaterial).dispose();
    }
  });
  return rt;
}

export async function createScene(opts: {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  box: Box;
  phone: boolean;
}) {
  const { canvas, phone } = opts;
  // hand the main thread back between steps, so taps are answered while it loads
  const breathe = () => new Promise<void>((r) => setTimeout(r, 0));
  const geometry = await loadMark("/hero/wordmark.bin.gz");
  await breathe();
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", alpha: false });
  renderer.setClearColor("#060708", 1);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  // Quality ladder, best first: resolution goes before particles.
  const best = Math.min(window.devicePixelRatio || 1, phone ? 2 : 1.75);
  const ladder = [best, 1.5, 1.25, 1].filter((v, i) => i === 0 || v < best).map((v) => ({ dpr: v, n: SIDE * SIDE }));
  const floor = ladder[ladder.length - 1].dpr;
  const sharpOnly = ladder.length - 1;
  ladder.push({ dpr: floor, n: 60000 }, { dpr: floor, n: 40000 });
  let rung = 0;
  let dpr = ladder[0].dpr;
  await breathe();

  const scene = new Scene();
  const env = buildEnvironment(renderer, phone ? 256 : 512);
  scene.environment = env.texture;
  await breathe();
  const camera = new PerspectiveCamera(FOV, 1, 0.01, 100);
  const group = new Group();
  scene.add(group);

  // ------------------------------------------------------------------ chrome
  const u = {
    uDome: { value: 0.3 },
    uIgnite: { value: 0 },
    uSolid: { value: -0.1 },
    uCentre: { value: new Vector2() },
  };
  const chrome = new MeshStandardMaterial({ color: "#ffffff", metalness: 1, roughness: 0.05, envMapIntensity: 1.1 });
  chrome.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float uDome; uniform vec2 uCentre; attribute float aMask; varying float vMask; varying vec2 vObj;"
      )
      .replace(
        "#include <beginnormal_vertex>",
        `vMask = aMask; vObj = position.xy;
        // bend the flat faces slightly so the light bars sweep across the word
        vec3 objectNormal = normalize(vec3(normal) + vec3((position.xy - uCentre) * vec2(uDome, uDome * 1.3), 0.0) * smoothstep(0.0, 1.0, normal.z));`
      );
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uIgnite, uSolid; varying float vMask; varying vec2 vObj;\n" + FRONT)
      .replace(
        "#include <clipping_planes_fragment>",
        "#include <clipping_planes_fragment>\n float fr = front(vObj); if (fr > uSolid) discard;"
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.02,0.55,0.32), vec3(0.0,0.20,0.075), uIgnite), vMask);`
      )
      .replace(
        "#include <metalnessmap_fragment>",
        `#include <metalnessmap_fragment>
        metalnessFactor *= 1.0 - 0.45 * vMask * uIgnite;`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.3, vMask * uIgnite);`
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += vMask * uIgnite * vec3(0.0, 0.215, 0.092);
        // the edge of the forming metal is hot
        totalEmissiveRadiance += smoothstep(0.05, 0.0, uSolid - fr) * step(uSolid, 1.0) * vec3(0.01, 0.42, 0.20);`
      );
  };
  const metal = new Mesh(geometry, chrome);
  group.add(metal);

  // --------------------------------------------------------------- particles
  const home = new DataTexture(await scatter(geometry, SIDE * SIDE, breathe), SIDE, SIDE, RGBAFormat, FloatType);
  home.minFilter = home.magFilter = NearestFilter;
  home.needsUpdate = true;
  await breathe();
  const canSim = renderer.extensions.has("EXT_color_buffer_float") || renderer.extensions.has("EXT_color_buffer_half_float");
  const rt = () =>
    new WebGLRenderTarget(SIDE, SIDE, {
      type: HalfFloatType,
      format: RGBAFormat,
      minFilter: NearestFilter,
      magFilter: NearestFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });
  let simA = rt();
  let simB = rt();
  const shared = {
    uHome: { value: home },
    uTime: { value: 0 },
    uDust: { value: 1 },
    uShare: { value: phone ? 0.56 : 0.71 },
    uSpread: { value: new Vector2(1, 1) },
    uGather: { value: 1 },
  };
  const sim = new ShaderMaterial({
    glslVersion: GLSL3,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      ...shared,
      uState: { value: simA.texture },
      uPtr: { value: new Vector2(9, 9) },
      uVel: { value: new Vector2() },
      uOn: { value: 0 },
      uR: { value: 0.3 },
      uDt: { value: 0.016 },
      uHold: { value: 0 },
    },
    vertexShader: "out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: /* glsl */ `
      precision highp float;
      in vec2 vUv; out vec4 outState;
      uniform sampler2D uState, uHome; uniform vec2 uPtr, uVel, uSpread; uniform float uOn, uR, uDt, uTime, uDust, uShare, uHold, uGather;
      ${REST}
      void main(){
        vec4 s = texture(uState, vUv); vec4 h = texture(uHome, vUv);
        vec2 o = s.xy, v = s.zw; float seed = fract(h.w), s2 = rr(seed, 5.0);
        vec2 d = rest(h, uTime, uDust, uShare, uSpread, uGather).xy + o - uPtr;
        float f = smoothstep(uR, 0.0, length(d)) * uOn;
        // pushed out of the way, and dragged along with the hand
        v += normalize(d + 1e-4) * f * (7.0 + 9.0 * s2) * uDt;
        v += uVel * f * (2.0 + 5.0 * seed) * uDt * 6.0;
        v += vec2(-d.y, d.x) * f * 10.0 * (s2 - 0.3) * uDt;
        v -= o * mix(9.0, 24.0, seed) * (1.0 + 7.0 * uHold) * uDt;
        v *= exp(-mix(1.7, 3.2, s2) * (1.0 + 2.0 * uHold) * uDt);
        v = clamp(v, vec2(-6.0), vec2(6.0));
        outState = vec4(clamp(o + v * uDt, vec2(-3.0), vec2(3.0)), v);
      }`,
  });
  const simScene = new Scene();
  simScene.add(new Mesh(new PlaneGeometry(2, 2), sim));
  const simCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // ------------------------------------------------------- another word to spell
  // The same particles can spell whatever a visitor types. When the word changes,
  // one pass rewrites every particle's offset so it starts exactly where it is
  // and the springs carry it to its new place.
  const seeds = home.image.data as unknown as Float32Array;
  // made the first time they are needed, so they cost nothing while the page loads
  let nameTex: DataTexture[] = [];
  let picks = new Float32Array(0);
  const readyNames = () => {
    if (nameTex.length) return;
    picks = new Float32Array(SIDE * SIDE * 2);
    for (let i = 0, n = 12345; i < picks.length; i++) {
      n = (n * 16807) % 2147483647;
      picks[i] = n / 2147483647;
    }
    nameTex = [0, 1].map(() => {
      const t = new DataTexture(seeds.slice(), SIDE, SIDE, RGBAFormat, FloatType);
      t.minFilter = t.magFilter = NearestFilter;
      t.needsUpdate = true;
      return t;
    });
  };
  let nameAt = 0;
  let spelled = "";
  let ink = 1; // how much there is to fill, next to {alqode}
  let inkRef = 0;
  let word: "mark" | "name" = "mark";
  const rebase = new ShaderMaterial({
    glslVersion: GLSL3,
    depthTest: false,
    depthWrite: false,
    uniforms: { uState: { value: null as Texture | null }, uOld: { value: home as Texture }, uNew: { value: home as Texture }, uShare: shared.uShare, uKick: { value: 0 } },
    vertexShader: "out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: /* glsl */ `
      precision highp float;
      in vec2 vUv; out vec4 outState;
      uniform sampler2D uState, uOld, uNew; uniform float uShare, uKick;
      float rr(float s, float k){ return fract(sin(s * 127.1 + k * 311.7) * 43758.5453); }
      void main(){
        vec4 s = texture(uState, vUv); vec4 a = texture(uOld, vUv); vec4 b = texture(uNew, vUv);
        float seed = fract(b.w);
        if (rr(seed, 1.0) <= uShare) s.xy += a.xy - b.xy;
        float an = rr(seed, 12.0) * 6.2831;
        vec2 out2 = normalize(b.xy + 1e-4 + 0.4 * vec2(cos(an), sin(an)));
        s.zw += out2 * uKick * (0.4 + rr(seed, 13.0));
        outState = vec4(clamp(s.xy, vec2(-3.0), vec2(3.0)), clamp(s.zw, vec2(-6.0), vec2(6.0)));
      }`,
  });
  const rebaseScene = new Scene();
  rebaseScene.add(new Mesh(new PlaneGeometry(2, 2), rebase));
  const moveTo = (to: Texture, kick: number) => {
    if (!canSim) {
      shared.uHome.value = to as DataTexture;
      return;
    }
    rebase.uniforms.uState.value = simA.texture;
    rebase.uniforms.uOld.value = shared.uHome.value;
    rebase.uniforms.uNew.value = to;
    rebase.uniforms.uKick.value = kick;
    renderer.setRenderTarget(simB);
    renderer.render(rebaseScene, simCam);
    renderer.setRenderTarget(null);
    [simA, simB] = [simB, simA];
    shared.uHome.value = to as DataTexture;
  };
  const inkCanvas = document.createElement("canvas");
  /** Put a place in the text for every particle. ratio is the room's height over its width. */
  const spell = (text: string, family: string, ratio: number) => {
    readyNames();
    const cw = 900;
    const ch = Math.round(cw * ratio);
    inkCanvas.width = cw;
    inkCanvas.height = ch;
    const x = inkCanvas.getContext("2d", { willReadFrequently: true });
    if (!x) return false;
    // long names take two lines, split at the space nearest the middle
    let lines = [text];
    if (text.length > 11 && text.includes(" ")) {
      const mid = text.length / 2;
      let cut = -1;
      for (let i = text.indexOf(" "); i > 0; i = text.indexOf(" ", i + 1)) if (cut < 0 || Math.abs(i - mid) < Math.abs(cut - mid)) cut = i;
      lines = [text.slice(0, cut), text.slice(cut + 1)];
    }
    const font = (px: number) => `700 ${px}px ${family}`;
    x.font = font(100);
    const wide = Math.max(...lines.map((l) => x.measureText(l).width));
    const n = lines.length;
    const braceSize = n === 1 ? 108 : 100 * n * 0.98;
    x.font = font(braceSize);
    const bw = x.measureText("{").width;
    const gap = 6;
    const total = wide + (bw + gap) * 2;
    const k = Math.min((cw * 0.985) / total, (ch * 0.94) / (n === 1 ? 122 : 100 * n * 1.02));
    x.setTransform(k, 0, 0, k, cw / 2, ch / 2);
    x.textBaseline = "alphabetic";
    x.textAlign = "center";
    x.fillStyle = "#ffffff";
    x.font = font(100);
    lines.forEach((l, i) => x.fillText(l, 0, (i - (n - 1) / 2) * 98 + 30));
    x.fillStyle = "#00ff00";
    x.font = font(braceSize);
    const by = n === 1 ? 32 : braceSize * 0.31;
    x.fillText("{", -total / 2 + bw / 2, by);
    x.fillText("}", total / 2 - bw / 2, by);
    x.setTransform(1, 0, 0, 1, 0, 0);
    const px = x.getImageData(0, 0, cw, ch).data;
    const on = (i: number, j: number) => i >= 0 && j >= 0 && i < cw && j < ch && px[(j * cw + i) * 4 + 3] > 128;
    const all: number[] = [];
    const rim: number[] = [];
    // column by column, so a particle keeps its place along the word as it grows
    for (let i = 0; i < cw; i++)
      for (let j = 0; j < ch; j++)
        if (on(i, j)) {
          all.push(j * cw + i);
          if (!on(i - 2, j) || !on(i + 2, j) || !on(i, j - 2) || !on(i, j + 2)) rim.push(j * cw + i);
        }
    if (!all.length) return false;
    ink = all.length / (cw * cw);
    nameAt = 1 - nameAt;
    const tex = nameTex[nameAt];
    const out = tex.image.data as unknown as Float32Array;
    for (let i = 0; i < SIDE * SIDE; i++) {
      const u0 = picks[i * 2];
      const list = rim.length && picks[i * 2 + 1] < 0.34 ? rim : all;
      const q = list[Math.min(list.length - 1, Math.floor(u0 * list.length))];
      const jx = ((i * 7919) % 101) / 101;
      const jy = ((i * 104729) % 103) / 103;
      out[i * 4] = (((q % cw) + jx) / cw) * 2 - 1;
      out[i * 4 + 1] = (0.5 - (Math.floor(q / cw) + jy) / ch) * 2 * ratio;
      out[i * 4 + 2] = (((i * 31) % 97) / 97 - 0.5) * 0.07;
      out[i * 4 + 3] = (seeds[i * 4 + 3] % 1) + (px[q * 4] < 128 ? 2 : 0);
    }
    tex.needsUpdate = true;
    return true;
  };

  const dustGeo = new BufferGeometry();
  dustGeo.setAttribute("position", new BufferAttribute(new Int8Array(SIDE * SIDE * 3), 3));
  const dustMat = new ShaderMaterial({
    glslVersion: GLSL3,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
    uniforms: { ...shared, uState: { value: simA.texture }, uSolid: u.uSolid, uPx: { value: 1.6 }, uGain: { value: 0.5 } },
    vertexShader: /* glsl */ `
      uniform sampler2D uState, uHome; uniform float uTime, uDust, uShare, uSolid, uPx, uGain, uGather; uniform vec2 uSpread;
      out vec3 vC;
      ${FRONT}
      ${REST}
      float g(float x, float c, float w){ float d = (x - c) / w; return exp(-d * d); }
      void main(){
        ivec2 t = ivec2(gl_VertexID % ${SIDE}, gl_VertexID / ${SIDE});
        vec4 s = texelFetch(uState, t, 0); vec4 h = texelFetch(uHome, t, 0);
        float seed = fract(h.w), s2 = rr(seed, 1.0), brace = step(1.5, h.w);
        float word = step(s2, uShare);
        vec3 p = rest(h, uTime, uDust, uShare, uSpread, uGather);
        p.xy += s.xy;
        float fr = front(h.xy);
        float near = smoothstep(0.16, 0.0, abs(fr - uSolid));
        p.z += near * 0.05 * seed;
        float alive = smoothstep(uSolid - 0.03, uSolid + 0.01, fr);
        float tilt = p.x + p.y * 0.22 + sin(uTime * 0.35) * 0.35;
        float L = 0.20 + 1.15 * g(tilt, -0.62, 0.11) + 0.9 * g(tilt, -0.12, 0.16) + 1.3 * g(tilt, 0.38, 0.10) + 0.8 * g(tilt, 0.86, 0.12);
        L *= 0.55 + 0.9 * rr(seed, 6.0);
        vec3 c = mix(vec3(0.80, 0.86, 0.98), vec3(0.0, 0.50, 0.13), brace) * mix(L, 0.36 + L * 0.58, brace);
        float speed = length(s.zw);
        c = mix(c, vec3(1.0, 0.56, 0.24) * 1.2, clamp(speed * 0.34 - 0.12, 0.0, 0.85));
        c += near * vec3(0.01, 0.42, 0.18) * 0.7;
        float far = (1.0 - word) * uDust;
        c *= mix(1.0, (0.12 + 0.26 * seed) * smoothstep(1.15, 0.2, length(p.xy / (uSpread + 0.2))), far);
        vC = c * alive * uGain;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = uPx * (0.65 + 0.8 * fract(seed * 47.0)) * mix(1.0, 1.15, far) * alive + 0.001;
        if (alive < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: "precision mediump float; in vec3 vC; out vec4 o; void main(){ o = vec4(pow(vC, vec3(0.8)), 1.0); }",
  });
  const dust = new Points(dustGeo, dustMat);
  dust.frustumCulled = false;
  dust.renderOrder = 2;
  group.add(dust);

  // ------------------------------------------------------ the window in the "o"
  const win = new ShaderMaterial({
    uniforms: {
      uMap: { value: null },
      uHas: { value: 0 },
      uRes: { value: new Vector2(1, 1) },
      uTex: { value: 1 },
      uLight: { value: 0 },
      uZoom: { value: 1 },
      uShift: { value: new Vector2() },
      uHole: { value: new Vector2() },
    },
    vertexShader: "void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; uniform float uHas, uTex, uLight, uZoom; uniform vec2 uRes, uShift, uHole;
      void main(){
        vec2 p = gl_FragCoord.xy / uRes - 0.5;
        float a = uRes.x / uRes.y;
        vec2 s = a > uTex ? vec2(1.0, uTex / a) : vec2(a / uTex, 1.0);
        vec3 c = uHas > 0.5 ? texture2D(uMap, (p - uHole) * s / uZoom + 0.5 + uShift).rgb : vec3(0.02, 0.018, 0.017);
        gl_FragColor = vec4(mix(vec3(0.0021), c, uLight), 1.0);
        #include <colorspace_fragment>
      }`,
    toneMapped: false,
  });
  const disc = new Mesh(new CircleGeometry(1, 48), win);
  disc.scale.set(O.rx * 1.2, O.ry * 1.2, 1);
  disc.position.set(O.x, O.y, 0);
  group.add(disc);

  // a soft emerald glow behind the lit braces
  const glowMat = new ShaderMaterial({
    uniforms: { uA: { value: 0 } },
    vertexShader:
      "varying vec2 vU; void main(){ vU = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader:
      "uniform float uA; varying vec2 vU; void main(){ float d = smoothstep(0.5, 0.0, length(vU)); gl_FragColor = vec4(vec3(0.0,0.30,0.14) * d * d * uA, 1.0); }",
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
  });
  const glows = [-0.9, 0.9].map((x) => {
    const g = new Mesh(new PlaneGeometry(0.75, 1.05), glowMat);
    g.position.set(x, 0, -0.08);
    group.add(g);
    return g;
  });

  let W = opts.width;
  let H = opts.height;
  let box = opts.box;
  let drawn = SIDE * SIDE;
  let gain = 0.78;
  const applySize = () => {
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    renderer.getDrawingBufferSize(win.uniforms.uRes.value as Vector2);
    // drifting dust fills the screen around the word
    const units = 2 / box.w;
    // kept clear of the words below it
    shared.uSpread.value.set(Math.max(0.75, (W * units) / 2.4), Math.max(0.26, (H * units) * (W < 700 ? 0.14 : 0.2)));
    // Light per square pixel must not depend on how big the word is drawn, or a
    // small word burns white and its braces turn cyan.
    const small = box.w < 700;
    const px = small ? 1 : 1.5 * Math.min(1.6, Math.max(1, W / 1440));
    dustMat.uniforms.uPx.value = Math.max(1, px * dpr);
    gain = (small ? 0.5 * (box.w / 376) ** 2 * 1.02 : 0.78) * ((SIDE * SIDE) / drawn) ** 0.85;
    // a short word has less to fill, and would burn
    if (word === "name" && inkRef) gain *= Math.min(1.25, Math.max(0.4, ink / inkRef));
  };
  applySize();
  camera.position.z = 4;
  camera.updateProjectionMatrix();
  // start every particle at rest: a tinted clear colour would be read as speed
  renderer.setClearColor(0x000000, 0);
  for (const t of [simA, simB]) {
    renderer.setRenderTarget(t);
    renderer.clear();
  }
  renderer.setRenderTarget(null);
  renderer.setClearColor("#060708", 1);
  // compile shaders in parallel where the browser can
  await renderer.compileAsync(scene, camera);

  const ptr = { x: 9, y: 9, px: 9, py: 9, on: 0, onT: 0, last: -9, tiltX: 0, tiltY: 0 };
  let last = -1;

  // ---------------------------------------------------------------- governor
  // Judges whole windows of frames, never single ones. It cuts only when the
  // phone is really struggling, gives quality back when it recovers, and if
  // cutting changes nothing (a frame rate capped by the phone) it undoes the cuts.
  const WINDOW = 40;
  const gaps: number[] = [];
  let deaf = 1500; // ignore the first moments, while everything is still loading
  let slowRuns = 0;
  let goodRuns = 0;
  let top = 0; // best rung still allowed
  let trouble: { rung: number; mean: number } | null = null;
  let locked = false;
  let mean = 0;
  const step = (to: number, now: number) => {
    rung = Math.max(top, Math.min(ladder.length - 1, to));
    dpr = ladder[rung].dpr;
    drawn = ladder[rung].n;
    dustGeo.setDrawRange(0, drawn);
    applySize();
    gaps.length = 0;
    slowRuns = goodRuns = 0;
    deaf = now + 350;
  };
  const judge = (gap: number, now: number) => {
    if (gap > 250) {
      // the tab was away, or the page was busy: start listening again
      gaps.length = 0;
      deaf = now + 600;
      return;
    }
    if (now < deaf) return;
    gaps.push(gap);
    if (gaps.length < WINDOW) return;
    gaps.sort((x, y) => x - y);
    const kept = gaps.slice(0, Math.round(WINDOW * 0.9)); // single hitches do not count
    mean = kept.reduce((x, y) => x + y, 0) / kept.length;
    gaps.length = 0;
    if (locked) return;
    if (mean > 22) {
      goodRuns = 0;
      slowRuns++;
      if (!trouble) {
        if (slowRuns < 2) return;
        // a better picture was just tried and was too much: do not try it again
        trouble = { rung, mean };
        return step(rung + 1, now);
      }
      const helped = mean < trouble.mean * 0.85;
      if (rung >= sharpOnly && !helped) {
        // softer pictures changed nothing, so the pictures are not the problem
        locked = true;
        return step(trouble.rung, now);
      }
      if (rung < ladder.length - 1) step(rung + 1, now);
      return;
    }
    slowRuns = 0;
    if (trouble) {
      // it holds here. Remember, so a climb that fails is not repeated
      trouble = null;
      if (tried === rung - 1) top = rung;
    }
    if (rung > top && mean < 18.5 && ++goodRuns >= 5) {
      tried = rung - 1;
      step(rung - 1, now);
    }
  };
  let tried = -1;

  const render = (f: Frame, now: number) => {
    const first = last < 0;
    const gap = first ? 16 : now - last;
    const dt = Math.min(0.033, Math.max(0.001, gap / 1000)); // never zero: it divides below
    last = now;
    if (!first) judge(gap, now);

    const time = now / 1000;
    const t = clamp(f.portal);
    const s = clamp(f.solid);
    // Once the dust has become metal there is far less to draw, so a phone that is
    // coping spends the difference on sharpness: the face comes through the "o".
    const want = phone && rung === 0 && s >= 1 ? Math.min(window.devicePixelRatio || 1, 2.6) : ladder[rung].dpr;
    if (want !== dpr) {
      dpr = want;
      applySize();
      gaps.length = 0;
      deaf = now + 350;
    }
    u.uSolid.value = lerp(-0.06, 1.0, s) + (s >= 1 ? 0.2 : 0);
    u.uIgnite.value = clamp(f.ignite);
    shared.uTime.value = time;
    shared.uDust.value = 1 - clamp(s * 1.5);
    shared.uGather.value = clamp(f.gather);
    glowMat.uniforms.uA.value = clamp(f.ignite) * (1 - t) * 0.9;
    // as the dust packs tighter it would burn white, so it dims as it gathers
    dustMat.uniforms.uGain.value = gain * (1 - (box.w < 700 ? 0.62 : 0.5) * clamp(s * 2.2));
    metal.visible = s > 0;
    dust.visible = s < 1;
    disc.visible = s > 0.9;
    for (const g of glows) g.visible = f.ignite > 0 && t < 1;

    // up close, bend the ring of the "o" enough to carry the whole wall of light
    const near = t * t * (3 - 2 * t);
    u.uDome.value = lerp(0.3, 2.4, near);
    u.uCentre.value.set(O.x * near, O.y * near);
    chrome.envMapIntensity = lerp(1.1, 0.82, near);

    // camera: fit the mark to its HTML box, then fall into the "o"
    const z0 = ((2 / box.w) * H) / (2 * TAN);
    const hh = 1 / Math.hypot(W / H / O.rx, 1 / O.ry);
    const z1 = (hh / TAN) * 0.95;
    const z = Math.exp(lerp(Math.log(z0), Math.log(z1), t));
    const upp = (2 * z * TAN) / H;
    const upp0 = (2 * z0 * TAN) / H;
    const c = 1 - Math.min(1, t * 1.5);
    const sx = (box.cx - W / 2 + O.x / upp0) * c;
    const sy = (box.cy - H / 2 - O.y / upp0) * c;
    camera.position.set(O.x - sx * upp, O.y + sy * upp, z);
    camera.near = Math.max(0.004, z * 0.05);
    camera.far = z + 4;
    camera.updateProjectionMatrix();

    // the hand: a real pointer, or a ghost that passes through now and then to
    // show the particles can be touched
    const k = Math.min(1, dt * 5);
    let hx = ptr.x;
    let hy = ptr.y;
    let on = ptr.onT;
    if (time - ptr.last > 4 && s < 0.04) {
      const phase = ((time - ptr.last - 4) % 13) / 1.8;
      if (phase < 1) {
        const bx = (box.cx / W) * 2 - 1;
        const by = (box.cy / H) * 2 - 1;
        hx = bx + lerp(-1.15, 1.15, phase) * (box.w / W);
        hy = by + Math.sin(phase * 5) * 0.16 * (box.w / H) * 0.5;
        on = phone ? 0.12 : 0.18;
      } else on = 0;
    }
    ptr.on += (on - ptr.on) * Math.min(1, dt * 14);
    const ox = camera.position.x + hx * W * 0.5 * upp;
    const oy = camera.position.y - hy * H * 0.5 * upp;
    const jump = Math.abs(ox - ptr.px) > 1.2 || first;
    (sim.uniforms.uVel.value as Vector2).set(jump ? 0 : clamp((ox - ptr.px) / dt, -5, 5), jump ? 0 : clamp((oy - ptr.py) / dt, -5, 5));
    ptr.px = ox;
    ptr.py = oy;
    (sim.uniforms.uPtr.value as Vector2).set(ox, oy);
    const calm = (1 - t) * (1 - t);
    ptr.tiltX += ((ptr.onT ? clamp(ptr.x, -1, 1) : 0) - ptr.tiltX) * k;
    ptr.tiltY += ((ptr.onT ? clamp(ptr.y, -1, 1) : 0) - ptr.tiltY) * k;
    group.rotation.y = ptr.tiltX * 0.07 * calm;
    group.rotation.x = ptr.tiltY * 0.04 * calm;
    scene.environmentRotation.y = 0.12 * Math.sin(now / 2600) * (1 - t) + t * 0.5 - s * 0.25;

    if (dust.visible && canSim) {
      sim.uniforms.uState.value = simA.texture;
      sim.uniforms.uOn.value = ptr.on * (1 - s);
      sim.uniforms.uR.value = (ptr.onT ? 1 : 0.6) * (phone ? 0.24 : 0.24);
      sim.uniforms.uDt.value = dt;
      // typed letters should land quickly, the opening may drift
      sim.uniforms.uHold.value = word === "name" ? 0.42 : clamp(s * 2);
      renderer.setRenderTarget(simB);
      renderer.render(simScene, simCam);
      renderer.setRenderTarget(null);
      [simA, simB] = [simB, simA];
      dustMat.uniforms.uState.value = simA.texture;
    }

    win.uniforms.uLight.value = clamp(f.light);
    const fit = Math.min(1, (O.ry / upp / (H / 2)) * 1.22);
    // the face stays centred on the opening, wherever the opening is on screen
    (win.uniforms.uHole.value as Vector2).set(sx / W, -sy / H);
    win.uniforms.uZoom.value = fit;
    (win.uniforms.uShift.value as Vector2).set(0, 0.085 * (1 - fit));
    renderer.render(scene, camera);
  };

  return {
    render,
    resize(w: number, h: number, b: Box) {
      W = w;
      H = h;
      box = b;
      applySize();
    },
    /** x and y run from -1 to 1 across the stage */
    pointer(nx: number, ny: number, on: boolean, now: number) {
      if (on) {
        ptr.x = nx;
        ptr.y = ny;
        ptr.last = now / 1000;
      }
      ptr.onT = on ? 1 : 0;
    },
    async setWindow(img: HTMLImageElement) {
      try {
        await img.decode();
      } catch {
        return; // keep the plain colour
      }
      if (!img.naturalWidth) return;
      // a srcset picture reports a density-corrected size, so draw it at a known one
      const ratio = img.naturalWidth / img.naturalHeight;
      const long = Math.min(Math.max(img.naturalWidth, img.naturalHeight), phone ? 1408 : 1600);
      const c = document.createElement("canvas");
      c.width = Math.round(ratio >= 1 ? long : long * ratio);
      c.height = Math.round(ratio >= 1 ? long / ratio : long);
      c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
      const tex = new Texture(c);
      tex.colorSpace = SRGBColorSpace;
      // smaller copies of the picture, so it is clean while it is still tiny in the "o"
      tex.minFilter = LinearMipmapLinearFilter;
      tex.generateMipmaps = true;
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      (win.uniforms.uMap.value as Texture | null)?.dispose();
      win.uniforms.uMap.value = tex;
      win.uniforms.uTex.value = ratio;
      win.uniforms.uHas.value = 1;
      renderer.initTexture(tex);
    },
    /** Which word the particles spell, and where on the stage. */
    use(which: "mark" | "name", b: Box) {
      box = b;
      if (which !== word) {
        word = which;
        if (which === "name") readyNames();
        moveTo(which === "mark" ? home : nameTex[nameAt], 0);
      }
      applySize();
    },
    /** Spell what a visitor typed. */
    name(text: string, family: string, ratio: number) {
      const key = text + ratio.toFixed(3);
      if (key === spelled) return;
      if (!inkRef && spell("alqode", family, 0.6)) inkRef = ink;
      if (!spell(text, family, ratio)) return;
      spelled = key;
      applySize();
      if (word === "name") moveTo(nameTex[nameAt], 0.25);
    },
    /** Everything flies outwards, and comes home. */
    burst() {
      moveTo(shared.uHome.value, 3.4);
    },
    get stats() {
      return { dpr, particles: drawn, rung, rungs: ladder.length, locked, mean, width: canvas.width, height: canvas.height };
    },
    dispose() {
      geometry.dispose();
      dustGeo.dispose();
      for (const m of [chrome, win, glowMat, dustMat, sim, rebase]) m.dispose();
      for (const t of nameTex) t.dispose();
      for (const x of [env, simA, simB]) x.dispose();
      home.dispose();
      (win.uniforms.uMap.value as Texture | null)?.dispose();
      renderer.dispose();
    },
  };
}

export type HeroScene = Awaited<ReturnType<typeof createScene>>;
