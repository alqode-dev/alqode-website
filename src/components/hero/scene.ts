// The chrome {alqode} hero, in plain three.js.
//
// Everything visible is a pure function of scroll progress, so it tracks the
// finger exactly and reverses by itself. No React and no post-processing chain:
// the geometry is baked (scripts/bake-wordmark.mjs) and the light is a small
// environment rendered once.
//
// The letter portal: a disc fills the opening of the "o" and draws the first
// project in SCREEN space, so it reads as a window. When the camera is close
// enough for the disc to cover the screen, the picture lines up exactly with
// the HTML picture on top of it, and the hand-over is invisible.
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  CubeCamera,
  DoubleSide,
  Group,
  HalfFloatType,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Texture,
  Vector2,
  Vector3,
  WebGLCubeRenderTarget,
  WebGLRenderer,
} from "three";

const FOV = 30;
const TAN = Math.tan((FOV * Math.PI) / 360);
// the opening of the "o", measured by the bake (mark is 2 units wide)
const O = { x: 0.05954, y: -0.00407, rx: 0.06241, ry: 0.07006 };

export type Box = { cx: number; cy: number; w: number };
export type Frame = {
  melt: number; // 1 molten, 0 solid
  ignite: number; // brackets lit
  portal: number; // 0 resting, 1 arrived
  light: number; // the window behind the "o"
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
      ? await new Response(
          new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))
        ).arrayBuffer()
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

const VERTEX_HEAD = /* glsl */ `
uniform float uTime, uMelt, uPush, uReach, uDome;
uniform vec3 uCursor;
uniform vec2 uCentre;
attribute float aMask;
varying float vMask;
vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x,289.0);}
vec4 tis(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy; i=mod(i,289.0);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  vec3 ns=(1.0/7.0)*D.wyz-D.xzx; vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw); vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 nm=tis(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3))); p0*=nm.x; p1*=nm.y; p2*=nm.z; p3*=nm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
vec3 displace(vec3 pos, vec3 nrm){
  vec3 p=pos;
  if(uMelt>0.001){
    vec3 q=pos*1.5; float t=uTime*0.35;
    float d=snoise(q+vec3(0.0,0.0,t))+0.5*snoise(q*2.03+vec3(11.0,11.0,11.0+t));
    p+=nrm*d*0.034*uMelt;
  }
  if(uPush>0.0001){
    vec2 c=pos.xy-uCursor.xy; float f=smoothstep(uReach,0.0,length(c))*uPush;
    p.xy+=normalize(c+vec2(0.0001))*f; p.z+=f*0.45;
  }
  return p;
}
`;

function buildEnvironment(renderer: WebGLRenderer, size: number) {
  const s = new Scene();
  type V3 = [number, number, number];
  const bar = (color: string, k: number, pos: V3, w: number, h: number, rot?: V3) => {
    const m = new Mesh(
      new PlaneGeometry(1, 1),
      new MeshBasicMaterial({ color: new Color(color).multiplyScalar(k), side: DoubleSide, toneMapped: false })
    );
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    else m.lookAt(0, 0, 0);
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
      vertexShader: "varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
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
  let dpr = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 1.75);
  await breathe();

  const scene = new Scene();
  const env = buildEnvironment(renderer, phone ? 256 : 512);
  scene.environment = env.texture;
  await breathe();
  const camera = new PerspectiveCamera(FOV, 1, 0.01, 100);

  const u = {
    uTime: { value: 0 },
    uMelt: { value: 1 },
    uPush: { value: 0 },
    uReach: { value: 0.24 },
    uDome: { value: 0.3 },
    uIgnite: { value: 0 },
    uCentre: { value: new Vector2() },
    uCursor: { value: new Vector3() },
  };
  const chrome = new MeshStandardMaterial({ color: "#ffffff", metalness: 1, roughness: 0.05, envMapIntensity: 1.1 });
  chrome.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\n" + VERTEX_HEAD)
      .replace(
        "#include <beginnormal_vertex>",
        /* glsl */ `
        vMask = aMask;
        vec3 objectNormal = vec3(normal);
        vec3 mP0 = displace(position, objectNormal);
        if (uMelt > 0.001 || uPush > 0.0001) {
          vec3 rf = abs(objectNormal.y) > 0.99 ? vec3(1.,0.,0.) : vec3(0.,1.,0.);
          vec3 tg = normalize(cross(objectNormal, rf)); vec3 bt = normalize(cross(objectNormal, tg));
          vec3 nn = normalize(cross(displace(position + tg*0.02, objectNormal) - mP0, displace(position + bt*0.02, objectNormal) - mP0));
          if (dot(nn, objectNormal) < 0.0) nn = -nn;
          objectNormal = normalize(mix(objectNormal, nn, clamp(max(uMelt*1.5, uPush*40.0), 0.0, 1.0)));
        }
        // bend the flat faces slightly so the light bars sweep across the word
        objectNormal = normalize(objectNormal + vec3((position.xy - uCentre) * vec2(uDome, uDome * 1.3), 0.0) * smoothstep(0.0, 1.0, objectNormal.z));
        `
      )
      .replace("#include <begin_vertex>", "vec3 transformed = mP0;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uIgnite; varying float vMask;")
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.02,0.55,0.32), vec3(0.0,0.20,0.075), uIgnite), vMask);`
      )
      .replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>
        metalnessFactor *= 1.0 - 0.45 * vMask * uIgnite;`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.3, vMask * uIgnite);`)
      .replace(
        "#include <emissivemap_fragment>",
        /* glsl */ `#include <emissivemap_fragment>
        totalEmissiveRadiance += vMask * uIgnite * vec3(0.0, 0.215, 0.092);`
      );
  };
  const group = new Group();
  group.add(new Mesh(geometry, chrome));

  // the window in the "o"
  const win = new ShaderMaterial({
    uniforms: {
      uMap: { value: null },
      uHas: { value: 0 },
      uRes: { value: new Vector2(1, 1) },
      uTex: { value: 1 },
      uLight: { value: 0 },
      uZoom: { value: 1 },
      uShift: { value: new Vector2() },
    },
    vertexShader: "void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; uniform float uHas, uTex, uLight, uZoom; uniform vec2 uRes, uShift;
      void main(){
        vec2 p = gl_FragCoord.xy / uRes - 0.5;
        float a = uRes.x / uRes.y;
        vec2 s = a > uTex ? vec2(1.0, uTex / a) : vec2(a / uTex, 1.0);
        vec3 c = uHas > 0.5 ? texture2D(uMap, p * s / uZoom + 0.5 + uShift).rgb : vec3(0.2, 0.011, 0.013);
        gl_FragColor = vec4(mix(vec3(0.0021), c, uLight), 1.0);
        #include <colorspace_fragment>
      }`,
    toneMapped: false,
  });
  const disc = new Mesh(new CircleGeometry(1, 48), win);
  disc.scale.set(O.rx * 1.2, O.ry * 1.2, 1);
  disc.position.set(O.x, O.y, 0);
  group.add(disc);

  // a soft emerald glow behind the lit brackets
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
  for (const x of [-0.9, 0.9]) {
    const g = new Mesh(new PlaneGeometry(0.75, 1.05), glowMat);
    g.position.set(x, 0, -0.08);
    group.add(g);
  }
  scene.add(group);

  let W = opts.width;
  let H = opts.height;
  let box = opts.box;
  const applySize = () => {
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    renderer.getDrawingBufferSize(win.uniforms.uRes.value as Vector2);
  };
  applySize();
  camera.position.z = 4;
  camera.updateProjectionMatrix();
  // compile shaders in parallel where the browser can
  await renderer.compileAsync(scene, camera);

  const ptr = { x: 0, y: 0, tx: 0, ty: 0, on: 0, onT: 0 };
  let last = performance.now();
  let slow = 0;

  const render = (f: Frame, now: number) => {
    const gap = now - last;
    const dt = Math.min(0.05, gap / 1000);
    last = now;
    // drop resolution on devices that cannot hold the frame rate
    slow = gap > 24 && gap < 200 ? slow + 1 : Math.max(0, slow - 0.25);
    if (slow > 14 && dpr > 1) {
      dpr = Math.max(1, dpr - 0.25);
      slow = 0;
      applySize();
    }
    const k = Math.min(1, dt * 6);
    ptr.x += (ptr.tx - ptr.x) * k;
    ptr.y += (ptr.ty - ptr.y) * k;
    ptr.on += (ptr.onT - ptr.on) * k;

    const t = clamp(f.portal);
    u.uTime.value = now / 1000;
    u.uMelt.value = clamp(f.melt);
    u.uIgnite.value = clamp(f.ignite);
    glowMat.uniforms.uA.value = clamp(f.ignite) * (1 - t) * 0.9;

    // up close, bend the ring of the "o" enough to carry the whole wall of light
    const near = t * t * (3 - 2 * t);
    u.uDome.value = lerp(0.3, 2.4, near);
    chrome.envMapIntensity = lerp(1.1, 0.82, near);
    // hold the interesting part of the picture in the opening until it lands
    (win.uniforms.uShift.value as Vector2).set(W < H ? 0.14 * (1 - near) : 0.03 * (1 - near), W < H ? 0.02 * (1 - near) : 0);
    u.uCentre.value.set(O.x * near, O.y * near);

    const calm = (1 - t) * (1 - t);
    group.rotation.y = ptr.x * 0.1 * calm;
    group.rotation.x = ptr.y * 0.05 * calm;
    scene.environmentRotation.y = 0.12 * Math.sin(now / 2600) * (1 - t) + f.portal * 0.5 - (1 - f.melt) * 0.25;

    // camera: fit the mark to its HTML box, then fall into the "o"
    const z0 = ((2 / box.w) * H) / (2 * TAN);
    const hh = 1 / Math.hypot(W / H / O.rx, 1 / O.ry);
    const z1 = (hh / TAN) * 0.95;
    const z = Math.exp(lerp(Math.log(z0), Math.log(z1), t));
    const upp = (2 * z * TAN) / H;
    const upp0 = (2 * z0 * TAN) / H;
    // where the "o" sits on screen: starts in the word, ends dead centre
    const c = 1 - Math.min(1, t * 1.5);
    const sx = (box.cx - W / 2 + O.x / upp0) * c;
    const sy = (box.cy - H / 2 - O.y / upp0) * c;
    camera.position.set(O.x - sx * upp, O.y + sy * upp, z);
    camera.near = Math.max(0.004, z * 0.05);
    camera.far = z + 4;
    camera.updateProjectionMatrix();

    // the pointer parts the metal, only while it is solid and at rest
    u.uCursor.value.set(camera.position.x + ptr.x * W * 0.5 * upp, camera.position.y - ptr.y * H * 0.5 * upp, 0);
    u.uPush.value = 0.045 * ptr.on * clamp(1 - f.melt * 0.8) * calm;

    win.uniforms.uLight.value = clamp(f.light);
    win.uniforms.uZoom.value = lerp(1.35, 1, t * t);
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
    pointer(nx: number, ny: number, on: boolean) {
      ptr.tx = nx;
      ptr.ty = ny;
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
      const long = phone ? 1400 : 2000;
      const c = document.createElement("canvas");
      c.width = Math.round(ratio >= 1 ? long : long * ratio);
      c.height = Math.round(ratio >= 1 ? long / ratio : long);
      c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
      const tex = new Texture(c);
      tex.colorSpace = SRGBColorSpace;
      tex.minFilter = LinearFilter;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
      (win.uniforms.uMap.value as Texture | null)?.dispose();
      win.uniforms.uMap.value = tex;
      win.uniforms.uTex.value = ratio;
      win.uniforms.uHas.value = 1;
      renderer.initTexture(tex);
    },
    get dpr() {
      return dpr;
    },
    dispose() {
      geometry.dispose();
      chrome.dispose();
      win.dispose();
      glowMat.dispose();
      env.dispose();
      (win.uniforms.uMap.value as Texture | null)?.dispose();
      renderer.dispose();
    },
  };
}

export type HeroScene = Awaited<ReturnType<typeof createScene>>;
