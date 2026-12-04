"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from "react";
import { PROJECTS, src, type Project } from "@/lib/work";
import { ViewLink } from "@/components/site/view-nav";
import { Plate } from "@/components/ui/plate";

/**
 * The work, on a spiral. Five projects and their own screens climb around a
 * column. Scrolling turns it, a sideways drag turns it, and the project that
 * comes to the front floods the room with its colour. Tap it and it opens.
 *
 * One number drives it: where the page is scrolled to. The ribbon has no ends,
 * every place on it is worked out modulo its length.
 */
const N = PROJECTS.length;
const PER = 3; // one project card, then two of its screens
const LAP = N * PER; // once through all the projects
const SLOTS = LAP * 2; // the ribbon repeats, so it runs off both ends of the screen
const TURN = (2 * Math.PI) / 8; // eight places to a full turn
const SMALL = 0.66; // a card on the ribbon, next to the one in front

const clamp = (t: number, a = 0, b = 1) => Math.min(b, Math.max(a, t));
const wrap = (d: number) => d - SLOTS * Math.round(d / SLOTS);
const LAPS = [0, 1];

export function Spiral() {
  const root = useRef<HTMLElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [full, setFull] = useState(false); // the rest of the ribbon, hung up when someone comes near
  const drag = useRef({ down: false, x: 0, y: 0, start: 0, moved: 0 });
  const geo = useRef({ top: 0, run: 1, vh: 1 });

  useEffect(() => {
    const el = root.current!;
    const rg = ring.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // what was last written to each card, so a frame only touches what changed
    let slots: { e: HTMLElement; fog: HTMLElement | null; i: number; tf: string; z: string; vis: string; dim: string }[] = [];
    // phones: no idle sway, and no frames at all once the spiral has settled
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    let ringTf = "";
    const g = geo.current;
    let cw = 200;
    let radius = 260;
    let rise = 30;
    let lean = 0.3;
    let reach = 900;
    let raf = 0;
    let f = -6; // where the ribbon is now, in places
    let last = 0;
    let near = false;
    let shown = -1;
    let mx = 0;
    let my = 0;
    let lx = 0;
    let ly = 0;

    const measure = () => {
      g.vh = innerHeight;
      g.top = el.getBoundingClientRect().top + window.scrollY;
      g.run = Math.max(1, el.offsetHeight - g.vh);
      slots = Array.from(rg.querySelectorAll<HTMLElement>(".sp-slot")).map((e) => ({
        e,
        fog: e.querySelector<HTMLElement>(".sp-fog"),
        i: Number(e.dataset.i),
        tf: "",
        z: "",
        vis: "",
        dim: "",
      }));
      cw = slots[0].e.offsetWidth;
      radius = cw * (innerWidth < 768 ? 0.92 : 1.12);
      rise = cw * 0.25; // steep enough that the ribbon reads as a spiral, not a wall
      lean = Math.atan2(rise, 2 * radius * Math.sin(TURN / 2));
      reach = g.vh * 0.5 + cw * 1.3;
    };
    const aim = () => {
      g.vh = innerHeight;
      const y = window.scrollY - g.top;
      if (y < 0) return clamp(y / g.vh, -1, 0) * 7; // arriving: it spins in
      if (y > g.run) return (N - 1) * PER + clamp((y - g.run) / g.vh) * 6; // leaving
      // each project rests in front for a moment before the next comes round
      const raw = (y / g.run) * (N - 1);
      const base = Math.min(N - 2, Math.floor(raw));
      const t = clamp((raw - base - 0.2) / 0.6);
      return (base + t * t * (3 - 2 * t)) * PER;
    };
    const frame = (now: number) => {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      const goal = aim();
      f += (goal - f) * (1 - Math.exp(-dt * 11));
      lx += (mx - lx) * (1 - Math.exp(-dt * 5));
      ly += (my - ly) * (1 - Math.exp(-dt * 5));
      const settled = Math.abs(goal - f) < 0.002 && Math.abs(mx - lx) + Math.abs(my - ly) < 0.002;
      raf = near && (fine || !settled) ? requestAnimationFrame(frame) : 0;
      if (!raf) last = 0;
      const sway = fine ? Math.sin(now / 2300) * 1.6 : 0;
      const rt = `rotateX(${(-6 - ly * 5).toFixed(2)}deg) rotateZ(-2deg) rotateY(${(lx * 9 + sway).toFixed(2)}deg)`;
      if (rt !== ringTf) rg.style.transform = ringTf = rt;
      for (const s of slots) {
        const { e, i } = s;
        const d = wrap(i - f);
        const a = d * TURN;
        const c = Math.cos(a);
        const main = i % PER === 0;
        // the project that arrives at the front is drawn out of the ribbon
        const out = main ? clamp(1 - Math.abs(d) * 0.9) : 0;
        const o = out * out * (3 - 2 * out);
        const k = SMALL + (1 - SMALL) * o;
        const x = Math.sin(a) * radius;
        const z = (c - 1) * radius - (1 - o) * 30 + o * 50;
        const far = clamp((Math.abs(d) - 12.5) / 2);
        const vis = far >= 1 || Math.abs(d * rise) > reach ? "hidden" : "visible";
        if (vis !== s.vis) e.style.visibility = s.vis = vis;
        // a card out of sight is not moved until it comes back
        if (vis === "hidden") continue;
        const tf = `translate3d(${x.toFixed(1)}px,${(d * rise).toFixed(1)}px,${z.toFixed(1)}px) rotateY(${a.toFixed(4)}rad) rotateZ(${(lean * (1 - o)).toFixed(4)}rad) scale(${k.toFixed(3)})`;
        if (tf !== s.tf) e.style.transform = s.tf = tf;
        // depth order, for engines that do not sort a 3D scene themselves
        const order = String(50 + Math.round(z / 24));
        if (order !== s.z) e.style.zIndex = s.z = order;
        // distance is fog: a plain opacity on its own layer. (A CSS variable here made Chrome
        // recheck every element inside every card on every frame: the lag on Android.)
        const dim = (0.8 * Math.pow((1 - c) * 0.5, 0.75) + 0.06 * (1 - o)).toFixed(2);
        if (dim !== s.dim && s.fog) s.fog.style.opacity = s.dim = dim;
      }
      const on = clamp(Math.round(f / PER), 0, N - 1);
      if (on !== shown) {
        shown = on;
        setAt(on);
      }
    };
    const wake = () => {
      if (!raf && near) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };
    const io = new IntersectionObserver(
      ([e]) => {
        near = e.isIntersecting;
        wake();
      },
      { rootMargin: "20% 0px" }
    );
    const ro = new ResizeObserver(measure);
    const onMouse = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mx = (e.clientX / innerWidth) * 2 - 1;
      my = (e.clientY / innerHeight) * 2 - 1;
    };
    const ahead = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        ahead.disconnect();
        setFull(true);
      },
      { rootMargin: "180% 0px" }
    );
    const hung = new MutationObserver(measure);
    hung.observe(rg, { childList: true });
    measure();
    f = aim();
    ro.observe(el);
    ro.observe(document.body);
    io.observe(el);
    ahead.observe(el);
    addEventListener("pointermove", onMouse, { passive: true });
    addEventListener("scroll", wake, { passive: true });
    return () => {
      removeEventListener("scroll", wake);
      near = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ahead.disconnect();
      hung.disconnect();
      ro.disconnect();
      removeEventListener("pointermove", onMouse);
    };
  }, []);

  /** bring a project to the front, by scrolling there */
  const go = (i: number, smooth = true) => {
    const g = geo.current;
    if (g.run > 1) window.scrollTo({ top: Math.round(g.top + (g.run * i) / (N - 1)), behavior: smooth ? "smooth" : "instant" });
  };

  const down = (e: RPointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    drag.current = { down: true, x: e.clientX, y: e.clientY, start: window.scrollY, moved: 0 };
  };
  const move = (e: RPointerEvent) => {
    const d = drag.current;
    if (!d.down) return;
    const dx = e.clientX - d.x;
    d.moved = Math.max(d.moved, Math.abs(dx));
    if (d.moved < 8) return;
    const g = geo.current;
    const per = g.run / (N - 1);
    window.scrollTo({ top: clamp(d.start - (dx / Math.min(260, innerWidth * 0.5)) * per, g.top, g.top + g.run), behavior: "instant" });
  };
  const up = () => {
    const d = drag.current;
    if (d.down && d.moved >= 8) {
      // settle on the nearest project
      const g = geo.current;
      go(clamp(Math.round(((window.scrollY - g.top) / g.run) * (N - 1)), 0, N - 1));
    }
    d.down = false;
  };

  const p = PROJECTS[at];
  return (
    <section
      className="spiral"
      id="work"
      ref={root}
      aria-labelledby="sp-h"
      data-ink={p.groundInk.startsWith("#f") ? "light" : "dark"}
      style={{ "--room": p.ground, "--room-ink": p.groundInk, "--n": N } as CSSProperties}
    >
      <div className="sp-pin" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={up}>
        <div className="sp-head wrap">
          <h2 id="sp-h">Give it a spin.</h2>
          <div className="sp-now" aria-live="polite">
            <p className="sp-name" key={p.slug}>
              {p.name}
            </p>
            <p className="sp-line">{p.line}</p>
          </div>
        </div>
        <div className="sp-space">
          <div className="sp-ring" ref={ring}>
            {LAPS.map((lap) =>
              PROJECTS.map((c, i) => [
                lap === 1 && !full ? null : lap === 0 ? (
                  <article key={c.slug} className="sp-slot sp-main" data-i={i * PER} data-on={i === at || undefined}>
                    <div className="sp-face" style={{ background: c.ground, color: c.groundInk }}>
                      <span className="sp-title" aria-hidden="true">
                        {c.name}
                      </span>
                      <Plate project={c} sizes="(min-width: 768px) 24rem, 60vw" />
                      <i className="sp-fog" aria-hidden="true" />
                      <ViewLink
                        className="sp-link"
                        href={`/work/${c.slug}`}
                        grow=".plate"
                        label={`${c.name}. How I built it`}
                        onFocus={() => {
                          if (root.current?.querySelector(".sp-link:focus-visible")) go(i, false);
                        }}
                        guard={() => {
                          // a drag is not a tap, and a tap on a card further round brings it to the front
                          if (drag.current.moved >= 8) return false;
                          if (i !== at) {
                            go(i);
                            return false;
                          }
                          return true;
                        }}
                      >
                        <span className="sp-pill">How I built it</span>
                      </ViewLink>
                    </div>
                  </article>
                ) : (
                  <Extra key={`${c.slug}-again`} project={c} at={LAP + i * PER} shot={c.ribbon[0]} full={false} onTap={() => drag.current.moved < 8 && go(i)} />
                ),
                ...(full ? c.ribbon : []).map((r, k) => <Extra key={`${c.slug}-${lap}-${k}`} at={lap * LAP + i * PER + 1 + k} project={c} shot={r} full={k === 1} onTap={() => drag.current.moved < 8 && go(i)} />),
              ])
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/** A card on the ribbon that is only a picture. Tapping it brings its project round. */
function Extra({ project, at, shot, full, onTap }: { project: Project; at: number; shot: Project["ribbon"][number]; full: boolean; onTap: () => void }) {
  return (
    <div className="sp-slot sp-extra" data-i={at} aria-hidden="true" onClick={onTap}>
      <div className="sp-face" style={{ background: project.ground }}>
        {shot ? (
          <picture>
            <source type="image/avif" srcSet={src(shot.name, shot.w, "avif")} />
            <img src={src(shot.name, shot.w, "webp")} alt="" loading="lazy" decoding="async" draggable={false} />
          </picture>
        ) : (
          <span className="sp-form" data-full={full || undefined}>
            {Array.from({ length: 7 }, (_, n) => (
              <i key={n} />
            ))}
          </span>
        )}
        <i className="sp-fog" aria-hidden="true" />
      </div>
    </div>
  );
}
