"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from "react";
import { PROJECTS } from "@/lib/work";
import { ViewLink } from "@/components/site/view-nav";
import { Plate } from "@/components/ui/plate";

const N = PROJECTS.length;
const START = Math.floor(N / 2);

/**
 * The work, held as a hand of cards. Slide a thumb across and the card under
 * it rises and floods the room with its colour; tap it and it opens. All five
 * stay in view, so it is a hand to choose from, not slides to sit through.
 *
 * The fan itself is CSS (see .hand), driven by one number: --pos.
 */
export function Hand() {
  const root = useRef<HTMLElement>(null);
  const fan = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(START);
  const s = useRef({ pos: START, target: START, vel: 0, down: false, x: 0, start: 0, moved: 0, raf: 0, last: 0, dealt: false });

  const tick = (now: number) => {
    const m = s.current;
    const dt = Math.min(0.033, (now - m.last) / 1000 || 0.016);
    m.last = now;
    // a firm spring: follows the hand, settles on a card
    m.vel += (m.target - m.pos) * 190 * dt;
    m.vel *= Math.exp(-22 * dt);
    m.pos += m.vel * dt;
    const done = Math.abs(m.target - m.pos) < 0.001 && Math.abs(m.vel) < 0.01;
    if (done) m.pos = m.target;
    fan.current?.style.setProperty("--pos", m.pos.toFixed(4));
    setAt(Math.min(N - 1, Math.max(0, Math.round(m.pos))));
    m.raf = done && !m.down ? 0 : requestAnimationFrame(tick);
  };
  const go = (to: number) => {
    const m = s.current;
    m.target = Math.min(N - 1, Math.max(0, to));
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      m.pos = m.target;
      fan.current?.style.setProperty("--pos", String(m.pos));
      setAt(Math.round(m.pos));
      return;
    }
    if (!m.raf) {
      m.last = performance.now();
      m.raf = requestAnimationFrame(tick);
    }
  };

  useEffect(() => {
    const m = s.current;
    const el = root.current!;
    // the hand is dealt when you arrive: it fans open from a closed deck
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !m.dealt) {
          m.dealt = true;
          el.dataset.dealt = "true";
          window.setTimeout(() => (el.dataset.settled = "true"), 1000);
          io.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(m.raf);
    };
  }, []);

  const step = () => Math.max(46, Math.min(150, (fan.current?.offsetWidth ?? 360) / (N - 0.4)));
  const down = (e: RPointerEvent) => {
    const m = s.current;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    m.down = true;
    m.x = e.clientX;
    m.start = m.target;
    m.moved = 0;
  };
  const move = (e: RPointerEvent) => {
    const m = s.current;
    if (m.down) {
      const dx = e.clientX - m.x;
      m.moved = Math.max(m.moved, Math.abs(dx));
      if (m.moved > 6) go(m.start - dx / step());
      return;
    }
    // with a mouse, passing over the hand is enough
    if (e.pointerType === "mouse") {
      const b = fan.current!.getBoundingClientRect();
      const t = (e.clientX - (b.left + b.width / 2)) / step();
      go(Math.round(Math.min(N - 1, Math.max(0, (N - 1) / 2 + t))));
    }
  };
  const up = () => {
    const m = s.current;
    if (!m.down) return;
    m.down = false;
    go(Math.round(m.target + m.vel * 0.06));
  };

  const p = PROJECTS[at];
  return (
    <section
      className="hand"
      id="work"
      ref={root}
      aria-labelledby="hand-h"
      data-ink={p.groundInk.startsWith("#f") ? "light" : "dark"}
      style={{ "--room": p.ground, "--room-ink": p.groundInk, "--n": N } as CSSProperties}
    >
      <div className="hand-head wrap">
        <h2 id="hand-h">Pick a card.</h2>
        <div className="hand-now" aria-live="polite">
          <p className="hand-name" key={p.slug}>
            {p.name}
          </p>
          <p className="hand-line">{p.line}</p>
        </div>
      </div>
      <div
        className="hand-fan"
        ref={fan}
        style={{ "--pos": START } as CSSProperties}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={up}
      >
        {PROJECTS.map((c, i) => (
          <article key={c.slug} className="hcard" data-on={i === at || undefined} style={{ "--i": i } as CSSProperties}>
            <div className="hcard-in" style={{ background: c.ground, color: c.groundInk }}>
              <span className="hcard-name" aria-hidden="true">
                {c.name}
              </span>
              <Plate project={c} sizes="(min-width: 768px) 24rem, 70vw" />
              <ViewLink
                className="hcard-link"
                href={`/work/${c.slug}`}
                grow=".plate"
                label={`${c.name}. How I built it`}
                onFocus={() => {
                  go(i);
                  // keyboard: keep the whole hand in view
                  if (root.current?.querySelector(".hcard-link:focus-visible")) requestAnimationFrame(() => root.current?.scrollIntoView({ block: "start" }));
                }}
                guard={() => {
                  // a drag is not a tap, and a tap on a lower card lifts it first
                  if (s.current.moved > 8) return false;
                  if (Math.round(s.current.pos) !== i) {
                    go(i);
                    return false;
                  }
                  return true;
                }}
              >
                <span className="hcard-pill">How I built it</span>
              </ViewLink>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
