// The footer toy's physics. Downloaded, with the physics library, only when
// someone taps the footer. See footer.tsx for what it is.
import { Bodies, Body, Composite, Constraint, Engine } from "matter-js";

export type Api = { stop: (glide: boolean) => void; blast: (x: number, y: number) => void };
type Sample = { x: number; y: number; t: number };

const THROW_MS = 100; // a throw is the finger's speed over its last tenth of a second
const BASE = 1000 / 60;
const GLIDE = 700;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** The box of the letters themselves, not of their line, so a pile sits tight. */
function inkBox(el: HTMLElement, r: DOMRect) {
  if (el.dataset.bit === "pill") return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
  const cs = getComputedStyle(el);
  const ctx = document.createElement("canvas").getContext("2d");
  const text = el.textContent ?? "";
  if (!ctx) return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
  ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const m = ctx.measureText(text);
  const fa = m.fontBoundingBoxAscent;
  const fd = m.fontBoundingBoxDescent;
  const base = r.top + (r.height - (fa + fd)) / 2 + fa;
  const top = base - m.actualBoundingBoxAscent;
  const bottom = base + m.actualBoundingBoxDescent;
  const w = Math.max(6, Math.min(r.width, m.actualBoundingBoxRight + m.actualBoundingBoxLeft));
  const left = r.left - m.actualBoundingBoxLeft;
  return { x: left + w / 2, y: (top + bottom) / 2, w, h: Math.max(6, bottom - top) };
}


export function gravity(opts: {
  el: HTMLElement; // the footer
  bar: HTMLElement; // the strip with "Put it back"
  px?: number;
  py?: number;
  /** true: nothing falls by itself, pieces come loose as a mouse knocks them */
  sweep?: boolean;
  setLoose: (on: boolean) => void; // must take effect at once
  stopped: () => void;
}): Api {
  const { el, bar, px, py, sweep = false, setLoose, stopped } = opts;
  // a piece still in its place is not in the way of the ones that fall
  const HOME = { category: 2, mask: 0, group: 0 };
  const FREE = { category: 1, mask: 1 | 4, group: 0 };
  const engine = Engine.create({ gravity: { x: 0, y: 0, scale: 0.0013 }, positionIterations: 8, velocityIterations: 6 });

  // ---- lift every piece off the page and onto the screen, without moving it
  const bits = Array.from(el.querySelectorAll<HTMLElement>("[data-bit]"));
  const held0 = bits.map((b) => ({ b, r: b.getBoundingClientRect(), size: getComputedStyle(b).fontSize }));
  const inks = held0.map(({ b, r }) => inkBox(b, r));
  const frozen = [el, ...Array.from(el.querySelectorAll<HTMLElement>(".foot-say, .foot-mark, .foot-links"))];
  for (const f of frozen) f.style.minHeight = `${f.getBoundingClientRect().height}px`;

  const items = held0.map(({ b, r, size }, i) => {
    const k = inks[i];
    const mat = { restitution: 0.36, friction: 0.42, frictionStatic: 0.6, frictionAir: 0.009, density: 0.0012, slop: 0.04 };
    const c = b.textContent ?? "";
    const body =
      c === "o"
        ? Bodies.circle(k.x, k.y, k.w / 2, mat) // it rolls
        : Bodies.rectangle(k.x, k.y, k.w, k.h, {
            ...mat,
            restitution: b.dataset.bit === "pill" ? 0.46 : 0.36,
            chamfer: { radius: b.dataset.bit === "pill" ? k.h / 2 - 1 : "ae".includes(c) ? k.w * 0.4 : Math.min(8, k.h / 4, k.w / 4) },
          });
    Object.assign(b.style, {
      position: "fixed",
      left: `${r.left}px`,
      top: `${r.top}px`,
      width: `${r.width}px`,
      height: `${r.height}px`,
      margin: "0",
      fontSize: size,
      transformOrigin: `${k.x - r.left}px ${k.y - r.top}px`,
    });
    body.collisionFilter = { ...(sweep ? HOME : FREE) };
    if (sweep) Body.setStatic(body, true);
    return { b, body, x: k.x, y: k.y, pill: b.dataset.bit === "pill", free: !sweep, knocked: 0 };
  });
  setLoose(true);
  document.documentElement.dataset.loose = "true";

  // ---- the room: the screen's own edges, and the strip with "Put it back" as floor
  const wall = { isStatic: true, restitution: 0.4, friction: 0.5, collisionFilter: { category: 4, mask: 1, group: 0 } };
  const T = 600;
  // a thrown piece may leave the top and come back; a knocked one may not
  const roof = () => (sweep ? 0 : -innerHeight * 1.6);
  let W = document.documentElement.clientWidth;
  let floor = bar.getBoundingClientRect().top;
  const ground = Bodies.rectangle(W / 2, floor + T / 2, 6000, T, wall);
  const left = Bodies.rectangle(4 - T / 2, 0, T, 12000, wall);
  const right = Bodies.rectangle(W - 4 + T / 2, 0, T, 12000, wall);
  const lid = Bodies.rectangle(W / 2, roof() - T / 2, 6000, T, wall);
  Composite.add(engine.world, [...items.map((i) => i.body), ground, left, right, lid]);

  const room = () => {
    W = document.documentElement.clientWidth;
    floor = bar.getBoundingClientRect().top;
    Body.setPosition(ground, { x: W / 2, y: floor + T / 2 });
    Body.setPosition(right, { x: W - 4 + T / 2, y: 0 });
    Body.setPosition(lid, { x: W / 2, y: roof() - T / 2 });
    for (const { body, free } of items) {
      if (!free) continue;
      const hw = (body.bounds.max.x - body.bounds.min.x) / 2;
      const hh = (body.bounds.max.y - body.bounds.min.y) / 2;
      const x = clamp(body.position.x, hw, Math.max(hw, W - hw));
      const y = Math.min(body.position.y, floor - hh);
      if (x !== body.position.x || y !== body.position.y) {
        Body.setPosition(body, { x, y });
        Body.setVelocity(body, { x: 0, y: 0 });
      }
    }
    wake();
  };

  const push = (cx: number, cy: number, force: number, lift: number) => {
    for (const { body } of items) {
      const dx = body.position.x - cx;
      const dy = body.position.y - cy;
      const d = Math.max(40, Math.hypot(dx, dy));
      const f = force * Math.min(1, 260 / d);
      Body.setVelocity(body, { x: body.velocity.x + (dx / d) * f, y: body.velocity.y + (dy / d) * f - lift });
      Body.setAngularVelocity(body, body.angularVelocity + (Math.random() - 0.5) * 0.12);
    }
  };
  const loosen = (i: (typeof items)[number]) => {
    if (i.free) return;
    i.free = true;
    Body.setStatic(i.body, false);
    i.body.collisionFilter = { ...FREE };
  };
  // the hardest knock or throw peaks about one and a half screens up
  const highest = () => Math.sqrt(2 * 0.361 * 1.5 * innerHeight);
  // first they lift, weightless, then gravity finds them
  let fall = 0;
  if (sweep) engine.gravity.y = 1;
  else {
    push(px ?? W / 2, py ?? floor, 7, 2.2);
    fall = window.setTimeout(() => {
      engine.gravity.y = 1;
      wake();
    }, 620);
  }

  // ---- a mouse needs no click: it knocks the pieces it passes over, and the
  // faster it moves the higher they fly. Moving slowly touches nothing, so the
  // buttons can still be pressed.
  let mouse: Sample | null = null;
  const onMouse = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const now: Sample = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    const was = mouse;
    mouse = now;
    if (!was || grips.size || e.buttons) return;
    const dt = Math.max(6, now.t - was.t);
    if (dt > 120) return;
    const vx = (now.x - was.x) / dt;
    const vy = (now.y - was.y) / dt;
    const speed = Math.hypot(vx, vy); // px a millisecond
    if (speed < 0.45) return;
    let hit = false;
    for (const i of items) {
      // one pass of the mouse is one knock, however many events it takes
      if (speed < (i.pill ? 1.5 : 0.45) || now.t - i.knocked < 170) continue;
      const { min, max } = i.body.bounds;
      const near = 16;
      // does the stretch the mouse just travelled cross this piece?
      let inside = false;
      const steps = Math.max(1, Math.ceil(Math.hypot(now.x - was.x, now.y - was.y) / 14));
      for (let s = 0; s <= steps && !inside; s++) {
        const x = was.x + ((now.x - was.x) * s) / steps;
        const y = was.y + ((now.y - was.y) * s) / steps;
        inside = x > min.x - near && x < max.x + near && y > min.y - near && y < max.y + near;
      }
      if (!inside) continue;
      hit = true;
      loosen(i);
      i.knocked = now.t;
      // a hop of a letter's height when slow, most of a screen when fast
      const go = Math.min(24, speed * 5.5);
      const b = i.body;
      // never off the screen: at its hardest a knock just reaches the top
      const most = Math.sqrt(2 * 0.361 * Math.max(40, b.position.y - 60));
      const lift = Math.min(most, 2 + speed * 5);
      Body.setVelocity(b, {
        x: clamp(b.velocity.x * 0.3 + (vx / speed) * go, -36, 36),
        y: clamp(b.velocity.y * 0.3 + (vy / speed) * go * 0.5 - lift, -most, 30),
      });
      Body.setAngularVelocity(b, clamp(b.angularVelocity + (vx / speed) * 0.05 * Math.min(4, speed) * (now.y < b.position.y ? 1 : -1), -0.25, 0.25));
    }
    if (hit) wake();
  };
  addEventListener("pointermove", onMouse, { passive: true });

  // ---- hands: as many as there are fingers
  type Grip = { body: Matter.Body; rope: Matter.Constraint; trail: Sample[]; moved: number; air: number };
  const grips = new Map<number, Grip>();
  let dragged = false;
  const onDown = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const bit = (e.target as HTMLElement).closest<HTMLElement>("[data-bit]");
    const item = bit && items.find((i) => i.b === bit);
    if (!item) return;
    loosen(item);
    const { body } = item;
    const rope = Constraint.create({
      pointA: { x: e.clientX, y: e.clientY },
      bodyB: body,
      pointB: { x: clamp(e.clientX - body.position.x, -60, 60), y: clamp(e.clientY - body.position.y, -60, 60) },
      length: 0,
      stiffness: 0.24,
      damping: 0.08,
    });
    Composite.add(engine.world, rope);
    grips.set(e.pointerId, { body, rope, trail: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }], moved: 0, air: body.frictionAir });
    body.frictionAir = 0.04; // it hangs from the finger instead of spinning like a fan
    item.b.dataset.held = "true";
    dragged = false;
    wake();
  };
  const onMove = (e: PointerEvent) => {
    const g = grips.get(e.pointerId);
    if (!g) return;
    const last = g.trail[g.trail.length - 1];
    g.moved += Math.hypot(e.clientX - last.x, e.clientY - last.y);
    g.trail.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
    while (g.trail.length > 2 && e.timeStamp - g.trail[0].t > THROW_MS) g.trail.shift();
    g.rope.pointA = { x: e.clientX, y: e.clientY };
    if (g.moved > 8) dragged = true;
    wake();
  };
  const onUp = (e: PointerEvent) => {
    const g = grips.get(e.pointerId);
    if (!g) return;
    grips.delete(e.pointerId);
    Composite.remove(engine.world, g.rope);
    g.body.frictionAir = g.air;
    for (const i of items) if (i.body === g.body) delete i.b.dataset.held;
    if (g.moved > 8) {
      dragged = true;
      // Speed of the last tenth of a second of movement. A finger that stopped
      // before letting go has none left to give.
      const to = g.trail[g.trail.length - 1];
      const from = g.trail.find((q) => to.t - q.t <= THROW_MS) ?? to;
      const span = Math.max(16, to.t - from.t);
      const idle = e.timeStamp - to.t;
      const fade = clamp(1 - (idle - 45) / 60, 0, 1);
      const vx = ((to.x - from.x) / span) * BASE * 1.1 * fade;
      const vy = ((to.y - from.y) / span) * BASE * 1.1 * fade;
      const high = highest();
      Body.setVelocity(g.body, { x: clamp(vx, -44, 44), y: clamp(vy, -high, 44) });
      Body.setAngularVelocity(g.body, clamp(g.body.angularVelocity + clamp(vx, -44, 44) * 0.004, -0.3, 0.3));
    }
    wake();
  };
  const onClick = (e: MouseEvent) => {
    if (dragged) {
      e.preventDefault();
      e.stopPropagation();
      dragged = false;
    }
  };
  const stopDrag = (e: Event) => e.preventDefault();
  // belt and braces on touch screens: a held piece never scrolls the page
  const onTouch = (e: TouchEvent) => {
    if (grips.size && e.cancelable) e.preventDefault();
  };
  el.addEventListener("pointerdown", onDown);
  addEventListener("pointermove", onMove);
  addEventListener("pointerup", onUp);
  addEventListener("pointercancel", onUp);
  el.addEventListener("touchmove", onTouch, { passive: false });
  el.addEventListener("click", onClick, true);
  el.addEventListener("dragstart", stopDrag);
  el.addEventListener("contextmenu", stopDrag);
  addEventListener("resize", room);
  visualViewport?.addEventListener("resize", room);

  // ---- the clock. It stops when everything has come to rest.
  let raf = 0;
  let last = 0;
  let spare = 0;
  let quiet = 0;
  const draw = () => {
    for (const i of items) {
      i.b.style.transform = `translate3d(${(i.body.position.x - i.x).toFixed(1)}px,${(i.body.position.y - i.y).toFixed(1)}px,0) rotate(${i.body.angle.toFixed(3)}rad)`;
    }
  };
  const frame = (now: number) => {
    spare = Math.min(66, spare + (last ? now - last : BASE));
    last = now;
    while (spare >= BASE / 2) {
      Engine.update(engine, BASE / 2);
      spare -= BASE / 2;
    }
    let fastest = 0;
    for (const { body, free } of items) {
      if (!free) continue;
      fastest = Math.max(fastest, body.speed, body.angularSpeed * 30);
      // nothing is ever lost: whatever slips through a wall comes back in
      if (body.position.x < -80 || body.position.x > W + 80 || body.position.y > floor + 200) {
        Body.setPosition(body, { x: clamp(body.position.x, 40, W - 40), y: 40 });
        Body.setVelocity(body, { x: 0, y: 0 });
      }
    }
    draw();
    quiet = fastest < 0.12 && !grips.size && engine.gravity.y > 0 ? quiet + 1 : 0;
    raf = quiet > 45 ? 0 : requestAnimationFrame(frame);
    if (!raf) last = 0;
  };
  function wake() {
    quiet = 0;
    if (!raf) raf = requestAnimationFrame(frame);
  }
  wake();

  // with a mouse, scrolling on tidies up
  const from = window.scrollY;
  const onScroll = () => {
    if (Math.abs(window.scrollY - from) > 90) api.stop(true);
  };
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) addEventListener("scroll", onScroll, { passive: true });

  // gone from view: put it back quietly
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) api.stop(false);
  });
  io.observe(el);

  const api: Api = {
    blast: (x, y) => {
      for (const i of items) loosen(i);
      push(x, y, 15, 3);
      wake();
    },
    stop: (glide) => {
      stopped();
      cancelAnimationFrame(raf);
      clearTimeout(fall);
      removeEventListener("pointermove", onMouse);
      removeEventListener("scroll", onScroll);
      io.disconnect();
      el.removeEventListener("pointerdown", onDown);
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", onUp);
      removeEventListener("pointercancel", onUp);
      el.removeEventListener("touchmove", onTouch);
      el.removeEventListener("click", onClick, true);
      el.removeEventListener("dragstart", stopDrag);
      el.removeEventListener("contextmenu", stopDrag);
      removeEventListener("resize", room);
      visualViewport?.removeEventListener("resize", room);
      Composite.clear(engine.world, false);
      Engine.clear(engine);
      delete document.documentElement.dataset.loose;

      // back into the page, then glide home from wherever each piece was
      const was = items.map((i) => ({ x: i.body.position.x, y: i.body.position.y, a: Math.atan2(Math.sin(i.body.angle), Math.cos(i.body.angle)) }));
      setLoose(false);
      for (const i of items) {
        delete i.b.dataset.held;
        i.b.removeAttribute("style");
      }
      for (const f of frozen) f.style.minHeight = "";
      if (!glide) return;
      el.style.overflow = "visible";
      const now = items.map((i) => inkBox(i.b, i.b.getBoundingClientRect()));
      const base = items.map((i) => i.b.getBoundingClientRect());
      items.forEach((i, n) => {
        i.b.style.transformOrigin = `${now[n].x - base[n].left}px ${now[n].y - base[n].top}px`;
        const anim = i.b.animate(
          [{ transform: `translate(${was[n].x - now[n].x}px,${was[n].y - now[n].y}px) rotate(${was[n].a}rad)` }, { transform: "none" }],
          { duration: GLIDE, easing: "cubic-bezier(0.22, 1, 0.36, 1)", delay: n * 8, fill: "backwards" }
        );
        anim.onfinish = () => i.b.removeAttribute("style");
      });
      window.setTimeout(() => (el.style.overflow = ""), GLIDE + items.length * 8 + 50);
    },
  };
  return api;
}
