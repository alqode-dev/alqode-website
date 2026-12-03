"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { MSG, SITE, mailUrl } from "@/lib/site";
import { WaIcon, WaLink } from "@/components/ui/wa-link";

/**
 * The footer. Tap anywhere that is not a link and every piece comes loose: it
 * lifts, drops and piles up at the bottom of the screen. Grab a piece and throw
 * it: it flies across the whole screen, out of the top if you throw hard
 * enough, and gravity brings it back.
 *
 * While loose, the pieces sit on the screen itself (position: fixed), not in
 * the footer's box. They stay the same elements, so a tap still opens a link.
 * The physics library is only downloaded when someone does this.
 */
type Api = { stop: (glide: boolean) => void; blast: (x: number, y: number) => void };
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

export function Footer() {
  const root = useRef<HTMLElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  const busy = useRef(false);
  const [loose, setLoose] = useState(false);

  useEffect(() => () => api.current?.stop(false), []);

  const letGo = async (px?: number, py?: number) => {
    if (busy.current) return;
    if (api.current) return api.current.blast(px ?? innerWidth / 2, py ?? innerHeight);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    busy.current = true;
    const M = await import("matter-js").catch(() => null);
    busy.current = false;
    const el = root.current;
    const bar = end.current;
    if (!M || !el || !bar) return;

    const { Engine, Bodies, Body, Composite, Constraint } = M;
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
      return { b, body, x: k.x, y: k.y };
    });
    flushSync(() => setLoose(true));
    document.documentElement.dataset.loose = "true";

    // ---- the room: the screen's own edges, and the strip with "Put it back" as floor
    const wall = { isStatic: true, restitution: 0.4, friction: 0.5 };
    const T = 600;
    let W = document.documentElement.clientWidth;
    let floor = bar.getBoundingClientRect().top;
    const ground = Bodies.rectangle(W / 2, floor + T / 2, 6000, T, wall);
    const left = Bodies.rectangle(4 - T / 2, 0, T, 12000, wall);
    const right = Bodies.rectangle(W - 4 + T / 2, 0, T, 12000, wall);
    const lid = Bodies.rectangle(W / 2, -innerHeight * 1.6 - T / 2, 6000, T, wall);
    Composite.add(engine.world, [...items.map((i) => i.body), ground, left, right, lid]);

    const room = () => {
      W = document.documentElement.clientWidth;
      floor = bar.getBoundingClientRect().top;
      Body.setPosition(ground, { x: W / 2, y: floor + T / 2 });
      Body.setPosition(right, { x: W - 4 + T / 2, y: 0 });
      Body.setPosition(lid, { x: W / 2, y: -innerHeight * 1.6 - T / 2 });
      for (const { body } of items) {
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
    // first they lift, weightless, then gravity finds them
    push(px ?? W / 2, py ?? floor, 7, 2.2);
    const fall = window.setTimeout(() => {
      engine.gravity.y = 1;
      wake();
    }, 620);

    // ---- hands: as many as there are fingers
    type Grip = { body: Matter.Body; rope: Matter.Constraint; trail: Sample[]; moved: number; air: number };
    const grips = new Map<number, Grip>();
    let dragged = false;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const bit = (e.target as HTMLElement).closest<HTMLElement>("[data-bit]");
      const item = bit && items.find((i) => i.b === bit);
      if (!item) return;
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
        // the hardest throw peaks about one and a half screens up, so it is never
        // gone for long
        const high = Math.sqrt(2 * 0.361 * 1.5 * innerHeight);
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
      for (const { body } of items) {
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

    // gone from view: put it back quietly
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) api.current?.stop(false);
    });
    io.observe(el);

    api.current = {
      blast: (x, y) => {
        push(x, y, 15, 3);
        wake();
      },
      stop: (glide) => {
        api.current = null;
        cancelAnimationFrame(raf);
        clearTimeout(fall);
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
        if (glide) flushSync(() => setLoose(false));
        else setLoose(false);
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
  };

  return (
    <footer
      className="foot"
      id="contact"
      ref={root}
      data-loose={loose || undefined}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a,button,[data-loose] [data-bit]")) return;
        void letGo(e.clientX, e.clientY);
      }}
    >
      <p className="foot-say">
        {"Tell me what is costing you time or money.".split(" ").map((w, i) => (
          <span key={i} data-bit="word">
            {w}
          </span>
        ))}
      </p>
      <div className="foot-mid">
        <p className="foot-mark" role="img" aria-label="Alqode">
          {"{alqode}".split("").map((c, i, a) => (
            <span key={i} data-bit="glyph" className={i === 0 || i === a.length - 1 ? "mark-b" : undefined} aria-hidden="true">
              {c}
            </span>
          ))}
        </p>
        <nav className="foot-links" aria-label="Contact and profiles">
          <WaLink className="btn btn-go" text={MSG.footer} bit="pill">
            <WaIcon />
            WhatsApp
          </WaLink>
          <a className="btn btn-quiet" data-bit="pill" href={mailUrl("A project for Alqode")}>
            Email
          </a>
          <a className="btn btn-quiet" data-bit="pill" href={SITE.instagram} target="_blank" rel="noopener noreferrer">
            Instagram
          </a>
          <a className="btn btn-quiet" data-bit="pill" href={SITE.github} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
        </nav>
      </div>
      <div className="foot-end" ref={end}>
        <span>Cape Town. © 2026 Alqode</span>
        <button type="button" className="link" onClick={() => (loose ? api.current?.stop(true) : void letGo())}>
          {loose ? "Put it back" : "Let go of gravity"}
        </button>
      </div>
    </footer>
  );
}
