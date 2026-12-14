"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { PROJECTS } from "@/lib/work";
import { ViewLink } from "@/components/site/view-nav";
import { Plate } from "@/components/ui/plate";

/**
 * The work, as a stack. Each project is a card that sticks to the top of the
 * screen; the next one slides up over it, and the ones underneath sink back a
 * little, so the deck stays in view. Plain CSS sticky does the stacking (it works
 * without JavaScript); the script only shrinks and dims the covered cards.
 *
 * One swipe is one project. Phones: the browser's own snapping, switched on only
 * while the page is between "What I do" and the budget, with a stop at every card
 * it may not pass. Mouse: one flick of the wheel moves one card (Lenis does the
 * move, see lenis-provider.tsx).
 */
const N = PROJECTS.length;

export function Stack() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current!;
    const html = document.documentElement;
    const cards = Array.from(el.querySelectorAll<HTMLElement>(".stack-card"));
    const marks = Array.from(el.querySelectorAll<HTMLElement>(".stack-mark"));
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    let stops: number[] = []; // where the page rests on each card
    let entry = 0; // "What I do"
    let exit = 0; // the budget
    let step = 1;
    // where the browser rests on a snap area: its top, less its own margin, less the room the page keeps for the bar
    const rest = (e: Element, y: number) =>
      e.getBoundingClientRect().top + y - parseFloat(getComputedStyle(e).scrollMarginTop || "0") - parseFloat(getComputedStyle(html).scrollPaddingTop || "0");
    const measure = () => {
      const y = scrollY;
      stops = marks.map((m) => rest(m, y));
      step = Math.max(1, (stops[N - 1] - stops[0]) / Math.max(1, N - 1));
      const top = (id: string) => {
        const e = document.getElementById(id);
        return e ? rest(e, y) : 1e9;
      };
      entry = top("what");
      exit = top("budget");
    };

    // the covered cards sink back: write only what changed
    const last: string[] = cards.map(() => "");
    // Snapping is on only while a finger moves the page inside the stack (touching, or still gliding after a swipe).
    // Jumps made by code (links, the loop, tests) never meet it, so they land where they were sent.
    let snapping = false;
    let touching = false;
    let gliding = false;
    let glideTimer = 0;
    const sync = () => {
      const y = scrollY;
      const on = !fine && (touching || gliding) && y >= entry - 2 && y <= exit + 2;
      if (on !== snapping) html.classList.toggle("stack-snap", (snapping = on));
    };
    const settle = () => {
      clearTimeout(glideTimer);
      glideTimer = window.setTimeout(() => {
        gliding = false;
        sync();
      }, 350);
    };
    let raf = 0;
    const paint = () => {
      raf = 0;
      const y = scrollY;
      for (let i = 0; i < N - 1; i++) {
        const d = Math.min(N - 1 - i, Math.max(0, (y - stops[i]) / step));
        const v = `${(1 - Math.min(d, 3) * 0.045).toFixed(3)}|${Math.min(0.62, d * 0.32).toFixed(2)}`;
        if (v === last[i]) continue;
        last[i] = v;
        const [s, o] = v.split("|");
        cards[i].style.transform = `scale(${s})`;
        (cards[i].querySelector(".stack-dim") as HTMLElement).style.opacity = o;
      }
      sync();
    };
    const onScroll = () => {
      if (gliding) settle();
      if (!raf) raf = requestAnimationFrame(paint);
    };

    // mouse wheel: one flick, one card
    let busy = false;
    let lastT = 0;
    let lastAbs = 0;
    const points = () => [entry, ...stops, exit];
    const onWheel = (e: WheelEvent) => {
      if (!fine || e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      const y = scrollY;
      const down = e.deltaY > 0;
      if (y < entry - innerHeight * 0.6 || y > exit + 2) return; // outside: the page scrolls as always
      const target = down ? points().find((p) => p > y + 2) : [...points()].reverse().find((p) => p < y - 2);
      if (target === undefined || (!down && y <= entry + 2)) return; // above the first stop, up is free
      e.preventDefault();
      e.stopImmediatePropagation();
      const t = performance.now();
      const gap = t - lastT;
      const abs = Math.abs(e.deltaY);
      // a new flick starts after a pause or when the wheel speeds up again; a trackpad's glide only slows down
      const fresh = gap > 160 || abs > lastAbs * 1.25 + 1;
      lastT = t;
      lastAbs = abs;
      if (busy || !fresh || abs < 4) return;
      busy = true;
      // Lenis answers if it is running; otherwise the browser moves the page itself
      if (dispatchEvent(new CustomEvent("step-to", { detail: target, cancelable: true }))) scrollTo({ top: target, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      window.setTimeout(() => (busy = false), 720);
    };

    // phones: a slow, deliberate drag also means "next card" (the browser alone would spring back to the same
    // card unless the drag passed half a card). Fast flicks get there natively; this only helps the slow ones.
    let fromY = -1;
    let fingerY = 0;
    const onTouchStart = (e: TouchEvent) => {
      touching = true;
      gliding = false;
      clearTimeout(glideTimer);
      sync();
      const y = scrollY;
      fromY = !fine && e.touches.length === 1 && y >= entry - 2 && y <= exit + 2 ? y : -1;
      fingerY = e.touches[0].clientY;
    };
    const onTouchEnd = (e: TouchEvent) => {
      touching = e.touches.length > 0;
      gliding = true;
      settle();
      if (fromY < 0) return;
      const dy = fingerY - (e.changedTouches[0]?.clientY ?? fingerY);
      const pts = points();
      const here = pts.reduce((b, p, i) => (Math.abs(p - fromY) < Math.abs(pts[b] - fromY) ? i : b), 0);
      fromY = -1;
      if (Math.abs(dy) < 48 || Math.abs(pts[here] - scrollY) > Math.abs(dy) + 40) return;
      const target = pts[here + (dy > 0 ? 1 : -1)];
      if (target !== undefined) scrollTo({ top: target, behavior: "smooth" });
    };

    measure();
    paint();
    const ro = new ResizeObserver(() => {
      measure();
      paint();
    });
    ro.observe(document.body);
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("wheel", onWheel, { passive: false, capture: true });
    addEventListener("touchstart", onTouchStart, { passive: true });
    addEventListener("touchend", onTouchEnd, { passive: true });
    addEventListener("touchcancel", onTouchEnd, { passive: true });
    return () => {
      removeEventListener("touchstart", onTouchStart);
      removeEventListener("touchend", onTouchEnd);
      removeEventListener("touchcancel", onTouchEnd);
      ro.disconnect();
      cancelAnimationFrame(raf);
      clearTimeout(glideTimer);
      removeEventListener("scroll", onScroll);
      removeEventListener("wheel", onWheel, { capture: true });
      html.classList.remove("stack-snap");
    };
  }, []);

  return (
    <section className="stack" id="work" ref={root} aria-labelledby="stack-h" style={{ "--n": N } as CSSProperties}>
      <div className="stack-head wrap">
        <h2 id="stack-h">The work.</h2>
        <p>Five I built. One at a time.</p>
      </div>
      <ol className="stack-list">
        {PROJECTS.map((p, i) => (
          <li
            key={p.slug}
            className="stack-card"
            data-ink={p.groundInk.startsWith("#f") ? "light" : "dark"}
            style={{ "--i": i, "--ground": p.ground, "--ink": p.groundInk } as CSSProperties}
          >
            <article className="stack-face">
              <header className="stack-title">
                <span className="stack-n">
                  {String(i + 1).padStart(2, "0")} / {String(N).padStart(2, "0")}
                </span>
                <h3>{p.name}</h3>
                <p>{p.line}</p>
              </header>
              <Plate project={p} sizes="(min-width: 768px) 30rem, 80vw" className="stack-plate" />
              <ViewLink className="stack-link" href={`/work/${p.slug}`} grow=".plate" label={`${p.name}. How I built it`}>
                <span className="stack-pill">How I built it</span>
              </ViewLink>
              <i className="stack-dim" aria-hidden="true" />
            </article>
          </li>
        ))}
        {PROJECTS.map((p, i) => (
          <i key={`m-${p.slug}`} className="stack-mark" style={{ "--i": i } as CSSProperties} aria-hidden="true" />
        ))}
      </ol>
    </section>
  );
}
