"use client";

import { useEffect, useRef, useState } from "react";
import { MSG, SITE, mailUrl } from "@/lib/site";
import { WaIcon, WaLink } from "@/components/ui/wa-link";

/**
 * The footer. Tap anywhere that is not a link and every piece comes loose:
 * it drops, piles up, and can be thrown around with a mouse or a finger.
 * Links still work (a tap opens them, a drag throws them).
 * The physics library is only downloaded when someone does this.
 */
type Api = { stop: () => void; kick: () => void };

export function Footer() {
  const root = useRef<HTMLElement>(null);
  const api = useRef<Api | null>(null);
  const busy = useRef(false);
  const [loose, setLoose] = useState(false);

  useEffect(() => () => api.current?.stop(), []);

  const putBack = () => {
    api.current?.stop();
    api.current = null;
    setLoose(false);
  };

  const letGo = async (px?: number, py?: number) => {
    if (busy.current || api.current) return api.current?.kick();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    busy.current = true;
    const M = await import("matter-js").catch(() => null);
    busy.current = false;
    const el = root.current;
    if (!M || !el) return;

    const { Engine, Bodies, Body, Composite, Query } = M;
    const box = el.getBoundingClientRect();
    const bits = Array.from(el.querySelectorAll<HTMLElement>("[data-bit]"));
    const engine = Engine.create({ gravity: { x: 0, y: 0, scale: 0.0012 } });
    const items = bits.map((b) => {
      const r = b.getBoundingClientRect();
      const x = r.left - box.left + r.width / 2;
      const y = r.top - box.top + r.height / 2;
      const body = Bodies.rectangle(x, y, Math.max(8, r.width), Math.max(8, r.height), {
        restitution: 0.42,
        friction: 0.35,
        frictionAir: 0.012,
        density: 0.0012,
        chamfer: { radius: Math.min(r.height / 2 - 1, b.dataset.bit === "pill" ? 99 : 6) },
      });
      return { b, body, x, y };
    });
    const W = box.width;
    const H = box.height;
    const floor = H - (el.querySelector<HTMLElement>(".foot-end")?.offsetHeight ?? 0) - 12;
    const wall = { isStatic: true, restitution: 0.4 };
    Composite.add(engine.world, [
      ...items.map((i) => i.body),
      Bodies.rectangle(W / 2, floor + 60, W * 3, 120, wall),
      Bodies.rectangle(-60, H / 2, 120, H * 4, wall),
      Bodies.rectangle(W + 60, H / 2, 120, H * 4, wall),
      Bodies.rectangle(W / 2, -70, W * 3, 120, wall),
    ]);
    setLoose(true);

    // first they lift, weightless, then gravity finds them
    const push = (cx: number, cy: number, force: number) => {
      for (const { body } of items) {
        const dx = body.position.x - cx;
        const dy = body.position.y - cy;
        const d = Math.max(40, Math.hypot(dx, dy));
        Body.setVelocity(body, {
          x: body.velocity.x + (dx / d) * force * Math.min(1, 260 / d),
          y: body.velocity.y + (dy / d) * force * Math.min(1, 260 / d) - 2.2,
        });
        Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.12);
      }
    };
    push(px ?? W / 2, py ?? H, 7);
    const fall = window.setTimeout(() => {
      engine.gravity.y = 1;
    }, 620);

    // tilting the phone moves them, where the phone offers it without asking
    const tilt = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null || engine.gravity.y === 0) return;
      engine.gravity.x = Math.max(-1, Math.min(1, e.gamma / 35));
    };
    // (the sensor does not exist at all on an insecure address, so look it up on window)
    const sensor = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: unknown } }).DeviceOrientationEvent;
    if (sensor && !sensor.requestPermission) addEventListener("deviceorientation", tilt);

    // throwing
    let held: { body: Matter.Body; ox: number; oy: number; id: number; moved: number } | null = null;
    let hx = 0;
    let hy = 0;
    const at = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onDown = (e: PointerEvent) => {
      const bit = (e.target as HTMLElement).closest<HTMLElement>("[data-bit]");
      const item = bit && items.find((i) => i.b === bit);
      if (!item) return;
      const q = at(e);
      held = { body: item.body, ox: q.x - item.body.position.x, oy: q.y - item.body.position.y, id: e.pointerId, moved: 0 };
      hx = q.x;
      hy = q.y;
    };
    const onMove = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      const q = at(e);
      held.moved += Math.abs(q.x - hx) + Math.abs(q.y - hy);
      hx = q.x;
      hy = q.y;
      e.preventDefault();
    };
    const onUp = (e: PointerEvent) => {
      if (held && e.pointerId === held.id) {
        dragged = held.moved > 8;
        held = null;
      }
    };
    let dragged = false;
    const onClick = (e: MouseEvent) => {
      if (dragged) {
        e.preventDefault();
        e.stopPropagation();
        dragged = false;
      }
    };
    const onDragStart = (e: Event) => e.preventDefault();
    el.addEventListener("pointerdown", onDown);
    addEventListener("pointermove", onMove, { passive: false });
    addEventListener("pointerup", onUp);
    addEventListener("pointercancel", onUp);
    el.addEventListener("click", onClick, true);
    el.addEventListener("dragstart", onDragStart);

    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(33, now - last);
      last = now;
      if (held) {
        const b = held.body;
        Body.setVelocity(b, {
          x: Math.max(-46, Math.min(46, (hx - held.ox - b.position.x) * 0.42)),
          y: Math.max(-46, Math.min(46, (hy - held.oy - b.position.y) * 0.42)),
        });
      }
      for (let left = dt; left > 0; left -= 16) Engine.update(engine, Math.min(16, left));
      for (const i of items) {
        i.b.style.transform = `translate3d(${(i.body.position.x - i.x).toFixed(1)}px,${(i.body.position.y - i.y).toFixed(1)}px,0) rotate(${i.body.angle.toFixed(3)}rad)`;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    api.current = {
      kick: () => {
        const w = engine.world.bodies.filter((b) => !b.isStatic);
        if (Query.region(w, { min: { x: 0, y: 0 }, max: { x: W, y: H } }).length) push(W / 2, H + 40, 16);
      },
      stop: () => {
        cancelAnimationFrame(raf);
        clearTimeout(fall);
        removeEventListener("deviceorientation", tilt);
        el.removeEventListener("pointerdown", onDown);
        removeEventListener("pointermove", onMove);
        removeEventListener("pointerup", onUp);
        removeEventListener("pointercancel", onUp);
        el.removeEventListener("click", onClick, true);
        el.removeEventListener("dragstart", onDragStart);
        Composite.clear(engine.world, false);
        Engine.clear(engine);
        for (const i of items) i.b.style.transform = "";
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
        if ((e.target as HTMLElement).closest("a,button")) return;
        const r = root.current!.getBoundingClientRect();
        void letGo(e.clientX - r.left, e.clientY - r.top);
      }}
    >
      <p className="foot-say">
        {"Tell me what is costing you time or money.".split(" ").map((w, i) => (
          <span key={i} data-bit="word">
            {w}
          </span>
        ))}
      </p>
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
      <div className="foot-end">
        <span>Cape Town. © 2026 Alqode</span>
        <button type="button" className="link" onClick={() => (loose ? putBack() : void letGo())}>
          {loose ? "Put it back" : "Let go of gravity"}
        </button>
      </div>
    </footer>
  );
}
