"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MSG, SITE } from "@/lib/site";
import { WaIcon, WaLink } from "@/components/ui/wa-link";
import { CRAFTS, paintCraft } from "./crafts";
import { WORD_PATHS } from "./word-paths";
import type { Floor, OScene, OView } from "./scene";

/**
 * The home: one world. {alqode} in chrome, its o falls out and can be thrown; every swipe or tap spins the o to the
 * next thing I do; the last spin lands empty: yours. The words are real HTML in steps of one screen each (the page
 * snaps to them); one canvas behind draws the 3D and sleeps when nothing moves. Without WebGL each step shows its
 * craft as a still in a ring, without JavaScript the words and links stand on their own.
 */
export function OHome() {
  const root = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const grab = useRef<HTMLDivElement>(null);
  const [flat, setFlat] = useState(false);

  useEffect(() => {
    const el = root.current!;
    const html = document.documentElement;
    html.classList.add("oh-snap");
    let scene: OScene | null = null;
    let dead = false;
    let floors: Floor[] = [];
    // the opening can be taller than a craft step (a phone on its side): scroll is counted in steps of each
    let openH = innerHeight;
    let stepH = innerHeight;

    const measure = () => {
      const c = el.querySelector(".oh-craft") as HTMLElement | null;
      openH = c?.offsetTop || innerHeight;
      stepH = c?.offsetHeight || innerHeight;
      html.style.setProperty("--ih", `${innerHeight}px`);
      // the tops of the opening's lines of text are floors the o can land on (document pixels)
      floors = [];
      const sy = scrollY;
      for (const sel of [".oh-h1", ".oh-lede"]) {
        const n = el.querySelector(sel);
        if (!n) continue;
        const r = document.createRange();
        r.selectNodeContents(n);
        for (const b of Array.from(r.getClientRects())) if (b.width > 8) floors.push({ y: b.top + sy + b.height * (sel === ".oh-h1" ? 0.2 : 0.28), x0: b.left, x1: b.right });
      }
      const cta = el.querySelector(".oh-cta")?.getBoundingClientRect();
      if (cta) floors.push({ y: cta.top + sy, x0: cta.left, x1: cta.right });
    };
    measure();

    const read = (): OView => {
      const w = slot.current!.getBoundingClientRect();
      return { vw: cv.current!.clientWidth, vh: cv.current!.clientHeight, ih: innerHeight, sy: scrollY, p: scrollY <= openH ? scrollY / openH : 1 + (scrollY - openH) / stepH, word: { left: w.left, top: w.top, width: w.width }, floors };
    };
    const onFrame = (o: { x: number; y: number; r: number } | null) => {
      const g = grab.current;
      if (!g) return;
      if (!o) {
        if (g.dataset.on) {
          delete g.dataset.on;
          g.style.transform = "translate(-999px,-999px)";
        }
        return;
      }
      g.dataset.on = "1";
      g.style.width = g.style.height = `${Math.round(o.r * 2 + 24)}px`;
      g.style.transform = `translate(${Math.round(o.x - o.r - 12)}px,${Math.round(o.y - o.r - 12)}px)`;
    };

    const onScroll = () => scene?.wake();
    const onResize = () => {
      measure();
      scene?.resize();
    };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onResize);
    void document.fonts?.ready.then(() => !dead && measure());

    // throwing the o: a handle that follows it on the first screen
    const g = grab.current!;
    const down = (e: PointerEvent) => {
      if (!scene) return;
      g.setPointerCapture(e.pointerId);
      scene.grab(e.clientX, e.clientY);
      e.preventDefault();
    };
    const move = (e: PointerEvent) => scene?.drag(e.clientX, e.clientY);
    const up = () => scene?.release();
    g.addEventListener("pointerdown", down);
    g.addEventListener("pointermove", move);
    g.addEventListener("pointerup", up);
    g.addEventListener("pointercancel", up);

    const giveUp = () => {
      if (dead) return;
      el.classList.remove("oh-live");
      setFlat(true);
    };
    const boot = async () => {
      try {
        const probe = document.createElement("canvas").getContext("webgl2");
        if (!probe) return giveUp();
        probe.getExtension("WEBGL_lose_context")?.loseContext();
        const { createOScene } = await import("./scene");
        if (dead) return;
        const made = await createOScene({
          canvas: cv.current!,
          phone: Math.min(innerWidth, innerHeight) < 700,
          reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
          seen: html.classList.contains("seen"),
          font: getComputedStyle(document.body).fontFamily,
          read,
          onFrame,
        });
        if (dead) return made.dispose();
        scene = made;
        el.classList.add("oh-live");
        (window as { heroStats?: () => unknown }).heroStats = () => scene?.stats;
      } catch {
        giveUp();
      }
    };
    cv.current!.addEventListener("webglcontextlost", giveUp);
    // the words come first; the 3D starts once the page has loaded and the phone is idle, or at the first touch
    let started = false;
    const wakeOn = ["pointerdown", "touchstart", "wheel", "scroll", "keydown"] as const;
    const start = () => {
      if (started || dead) return;
      started = true;
      for (const t of wakeOn) removeEventListener(t, start);
      void boot();
    };
    for (const t of wakeOn) addEventListener(t, start, { passive: true, once: true });
    let idle = 0;
    const whenIdle = () => {
      idle = window.setTimeout(() => (window.requestIdleCallback ? window.requestIdleCallback(start, { timeout: 900 }) : start()), 100);
    };
    if (document.readyState === "complete") whenIdle();
    else addEventListener("load", whenIdle, { once: true });

    return () => {
      dead = true;
      html.classList.remove("oh-snap");
      clearTimeout(idle);
      removeEventListener("load", whenIdle);
      for (const t of wakeOn) removeEventListener(t, start);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onResize);
      g.removeEventListener("pointerdown", down);
      g.removeEventListener("pointermove", move);
      g.removeEventListener("pointerup", up);
      g.removeEventListener("pointercancel", up);
      scene?.dispose();
    };
  }, []);

  // a tap on the window spins the o: one step on
  const next = (i: number) => {
    const step = root.current?.querySelectorAll<HTMLElement>(".oh-step")[i + 1];
    if (!step) return;
    scrollTo({ top: step.offsetTop, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <div className="oh" ref={root} data-flat={flat || undefined}>
      <canvas className="oh-canvas" ref={cv} aria-hidden="true" />
      <div className="oh-grab" ref={grab} aria-hidden="true" />

      <section className="oh-step oh-open" id="top" aria-labelledby="oh-h1">
        <div className="oh-col">
          <div className="oh-word" ref={slot} aria-hidden="true">
            <svg className="oh-still" viewBox="-40 -1024 4292 1356" focusable="false">
              <defs>
                <linearGradient id="oh-chrome" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0.1" stopColor="#f4f6f8" />
                  <stop offset="0.52" stopColor="#9aa1a9" />
                  <stop offset="0.55" stopColor="#2a2e33" />
                  <stop offset="1" stopColor="#6d747c" />
                </linearGradient>
              </defs>
              <g transform="scale(1,-1)">
                {WORD_PATHS.map(([x, d], i) => (
                  <path key={i} transform={`translate(${x},0)`} d={d} fill={i === 0 || i === WORD_PATHS.length - 1 ? "#10b981" : "url(#oh-chrome)"} />
                ))}
              </g>
            </svg>
          </div>
          <h1 className="oh-h1" id="oh-h1">
            I design it.
            <br />I build it.
          </h1>
          <p className="oh-lede">Websites, online stores, software, automations and animation for businesses in Cape Town.</p>
          <div className="oh-acts">
            <WaLink className="oh-cta" text={MSG.hero}>
              <WaIcon />
              Message me on WhatsApp
            </WaLink>
            <Link className="oh-more" href="/work">
              See the work
            </Link>
          </div>
          <p className="oh-hint" aria-hidden="true">
            Swipe. The o does the talking.
          </p>
        </div>
      </section>

      {CRAFTS.map((c, i) => (
        <section className="oh-step oh-craft" key={c.id} aria-labelledby={`oh-${c.id}`}>
          <div className="oh-col">
            <p className="oh-kick">{c.kick}</p>
            <h2 className="oh-line" id={`oh-${c.id}`}>
              {c.line}
            </h2>
          </div>
          <button className="oh-window" type="button" onClick={() => next(i + 1)} aria-label={i < CRAFTS.length - 1 ? `Next: ${CRAFTS[i + 1].kick}` : "Next"}>
            {flat && <Flat i={i} />}
          </button>
        </section>
      ))}

      <section className="oh-step oh-yours" id="contact" aria-labelledby="oh-yours">
        <div className="oh-col">
          <h2 className="oh-h1" id="oh-yours">
            Now let&rsquo;s
            <br />
            do yours.
          </h2>
          <p className="oh-lede">I reply the same day.</p>
        </div>
        <div className="oh-window oh-empty" aria-hidden="true" />
        <div className="oh-col oh-end">
          <div className="oh-acts">
            <WaLink className="oh-cta" text={MSG.yours}>
              <WaIcon />
              Message me on WhatsApp
            </WaLink>
            <Link className="oh-more" href="/work">
              See the work
            </Link>
          </div>
          <p className="oh-foot">
            <span>&copy; 2026 Alqode</span>
            <a href={`mailto:${SITE.email}`}>Email</a>
            <a href={SITE.instagram} target="_blank" rel="noopener noreferrer">
              Instagram
            </a>
            <a href={SITE.github} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
          </p>
        </div>
      </section>
    </div>
  );
}

/** Without WebGL: the craft as a still, in a ring. */
function Flat({ i }: { i: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const size = Math.round(c.clientWidth * Math.min(2, devicePixelRatio || 1)) || 360;
    c.width = c.height = size;
    paintCraft(c.getContext("2d")!, size, i, 99, getComputedStyle(document.body).fontFamily);
  }, [i]);
  return <canvas className="oh-flat" ref={ref} aria-hidden="true" />;
}
