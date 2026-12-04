"use client";

// The whole home page is one pinball table (scene.ts). The words are plain HTML that scroll over one fixed canvas;
// scrolling moves the camera through the story. Without 3D, without motion or without JavaScript, each part shows
// its Cycles still instead, and every word and link is the same.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PROJECTS } from "@/lib/work";
import { MSG, SITE, mailUrl } from "@/lib/site";
import { WaIcon, WaLink } from "@/components/ui/wa-link";
import type { TableScene } from "./scene";

const SHOTS = [
  { src: "/work/bochi-home-420.webp", col: "#7d1b1e" },
  { src: "/work/tiffany-home-phone-420.webp", col: "#f1c3b8" },
  { src: "/work/trophy-home-phone-420.webp", col: "#c9992e" },
  { src: "/work/masjid-times-phone-420.webp", col: "#0f7a6c" },
  { src: "/table/faida-screen.webp", col: "#c7a8f2" },
];
// where each project's words sit, in screens from the top (the ball reaches target k at 2.75 + 0.42 k)
const HIT = (k: number) => 2.75 + k * 0.42;
const SCREENS = 7; // .pb height in screens; the story runs 0 to 6, the last screen is the opening again

function Still({ name, alt }: { name: string; alt: string }) {
  return (
    <picture className="pb-still">
      <source type="image/avif" srcSet={`/table/still-${name}.avif`} />
      <img src={`/table/still-${name}.webp`} alt={alt} width={780} height={1688} loading={name === "open" ? "eager" : "lazy"} decoding="async" />
    </picture>
  );
}

function Opening({ copy }: { copy?: boolean }) {
  const hide = copy ? { "aria-hidden": true, inert: "" as unknown as boolean } : {};
  return (
    <div className="pb-open-words wrap" {...hide}>
      {copy ? <p className="pb-h1">Websites that do the work.</p> : <h1 className="pb-h1">Websites that do the work.</h1>}
      <p className="pb-lede">I design them and I build them, in Cape Town.</p>
      <div className="pb-acts">
        <WaLink className="btn btn-go" text={MSG.hero}>
          <WaIcon />
          Message me on WhatsApp
        </WaLink>
        <a className="pb-link" href="#work">
          See the work
        </a>
      </div>
    </div>
  );
}

export function Table() {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const el = root.current!;
    const cv = canvas.current!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    let scene: TableScene | null = null;
    let dead = false;
    let started = false;
    let endSince = 0;
    let fingers = 0;
    let raf = 0;

    const unit = () => el.offsetHeight / SCREENS;
    const read = () => {
      raf = 0;
      if (!scene) return;
      const top = el.getBoundingClientRect().top + scrollY;
      const u = (scrollY - top) / unit();
      scene.story(u);
      // one project's words at a time, while the ball is at its target
      // the same moment the backglass changes to that client's site
      const k = Math.floor((u - HIT(0) + 0.02) / 0.42);
      const on = u > HIT(0) - 0.02 && u < 4.55 && k >= 0 && k < PROJECTS.length ? String(k) : "";
      if ((el.dataset.p || "") !== on) on ? (el.dataset.p = on) : delete el.dataset.p;
      // the end is the opening again, to the pixel: once the page rests there, it is quietly put back at its start
      const now = performance.now();
      if (u >= 5.995 && fingers === 0) {
        endSince ||= now;
        if (now - endSince > 160) {
          endSince = 0;
          const jump = new CustomEvent("loop-top", { cancelable: true });
          if (window.dispatchEvent(jump)) window.scrollTo(0, 0);
        } else raf = requestAnimationFrame(read);
      } else endSince = 0;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };

    const start = async () => {
      if (started || dead) return;
      started = true;
      try {
        const probe = document.createElement("canvas").getContext("webgl2");
        if (!probe) return;
        const { createTable } = await import("./scene");
        if (dead) return;
        scene = await createTable({ canvas: cv, base: "/table", shots: SHOTS });
        if (dead) {
          scene.dispose();
          return;
        }
        const size = () => scene?.resize(innerWidth, cv.parentElement!.clientHeight);
        size();
        ro.observe(cv.parentElement!);
        (window as { tableStats?: () => unknown }).tableStats = () => scene?.stats();
        // a hidden filming mode for the Instagram video (/?film=1): time moves one video frame at a time
        if (new URLSearchParams(location.search).has("film")) {
          const s = scene;
          (window as { tableFilm?: unknown }).tableFilm = { on: () => s.film(true), step: (dt: number) => s.advance(dt), flip: (side: -1 | 1, d: boolean) => s.flip(side, d) };
        }
        read();
        requestAnimationFrame(() => setLive(true));
      } catch (e) {
        console.warn("table: staying with the stills", e);
      }
    };
    const ro = new ResizeObserver(() => scene?.resize(innerWidth, cv.parentElement!.clientHeight));

    // the words come first; the table wakes after the page has loaded and the phone is idle, or at the first touch
    const kick = () => start();
    const idle = () => ("requestIdleCallback" in window ? requestIdleCallback(kick, { timeout: 1500 }) : setTimeout(kick, 300));
    if (document.readyState === "complete") idle();
    else addEventListener("load", idle, { once: true });
    addEventListener("touchstart", kick, { once: true, passive: true });
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);

    // play: a finger on the left or right half works that flipper; a flick from the ball throws it
    let flickFrom: { x: number; y: number; t: number; id: number } | null = null;
    const interactive = (t: EventTarget | null) => !!(t as HTMLElement | null)?.closest?.("a, button");
    const press = (x: number, y: number, down: boolean, id = 0) => {
      if (!scene) return;
      if (down && scene.nearBall(x, y)) {
        flickFrom = { x, y, t: performance.now(), id };
        return;
      }
      scene.flip(x < innerWidth / 2 ? -1 : 1, down);
    };
    const onTouchStart = (e: TouchEvent) => {
      fingers = e.touches.length;
      if (interactive(e.target)) return;
      for (const t of Array.from(e.changedTouches)) press(t.clientX, t.clientY, true, t.identifier);
    };
    const onTouchEnd = (e: TouchEvent) => {
      fingers = e.touches.length;
      for (const t of Array.from(e.changedTouches)) {
        if (flickFrom && flickFrom.id === t.identifier) {
          const dt = Math.max(16, performance.now() - flickFrom.t) / 1000;
          scene?.flick(t.clientX, t.clientY, (t.clientX - flickFrom.x) / dt, (t.clientY - flickFrom.y) / dt);
          flickFrom = null;
        } else press(t.clientX, t.clientY, false);
      }
      if (!fingers) onScroll();
    };
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || interactive(e.target)) return;
      if (e.type === "pointerdown") press(e.clientX, e.clientY, true, -1);
      else if (flickFrom) {
        const dt = Math.max(16, performance.now() - flickFrom.t) / 1000;
        scene?.flick(e.clientX, e.clientY, (e.clientX - flickFrom.x) / dt, (e.clientY - flickFrom.y) / dt);
        flickFrom = null;
      } else {
        scene?.flip(-1, false);
        scene?.flip(1, false);
      }
    };
    const KEYS: Record<string, -1 | 1> = { ArrowLeft: -1, KeyZ: -1, ShiftLeft: -1, ArrowRight: 1, KeyM: 1, Slash: 1, ShiftRight: 1 };
    const onKey = (e: KeyboardEvent) => {
      const s = KEYS[e.code];
      if (s && scene) scene.flip(s, e.type === "keydown");
    };
    addEventListener("touchstart", onTouchStart, { passive: true });
    addEventListener("touchend", onTouchEnd, { passive: true });
    addEventListener("touchcancel", onTouchEnd, { passive: true });
    addEventListener("pointerdown", onPointer);
    addEventListener("pointerup", onPointer);
    addEventListener("keydown", onKey);
    addEventListener("keyup", onKey);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      removeEventListener("touchstart", kick);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      removeEventListener("touchstart", onTouchStart);
      removeEventListener("touchend", onTouchEnd);
      removeEventListener("touchcancel", onTouchEnd);
      removeEventListener("pointerdown", onPointer);
      removeEventListener("pointerup", onPointer);
      removeEventListener("keydown", onKey);
      removeEventListener("keyup", onKey);
      scene?.dispose();
    };
  }, []);

  return (
    <div className="pb" ref={root} data-live={live || undefined}>
      <div className="pb-stage" aria-hidden="true">
        <Still name="open" alt="" />
        <canvas className="pb-canvas" ref={canvas} />
      </div>

      <section className="pb-sec pb-open" id="top" aria-labelledby="top-h">
        <Still name="open" alt="A dark pinball backglass with {alqode} in chrome letters" />
        <span id="top-h" hidden>
          Alqode
        </span>
        <Opening />
      </section>

      <section className="pb-sec pb-me" id="me" aria-labelledby="me-h">
        <Still name="face" alt="Hamdaan Dhaler on the lit backglass of the pinball table" />
        <div className="pb-words wrap">
          <h2 id="me-h">I&apos;m Hamdaan.</h2>
          <p>I design it and I build it. Give your competitors ten years to catch up.</p>
        </div>
      </section>

      <section className="pb-sec pb-work" id="work" aria-labelledby="work-h">
        <Still name="work" alt="The chrome ball running past the lit targets in each client's colour" />
        <div className="pb-words wrap pb-work-head">
          <h2 id="work-h">Every path leads to the target.</h2>
          <p>Five of mine, one target each.</p>
        </div>
        <ol className="pb-projects">
          {PROJECTS.map((p, k) => (
            <li key={p.slug} className="pb-project wrap" style={{ top: `calc(${(HIT(k) - 2 + 0.5).toFixed(2)} * var(--pb-u))` }}>
              <Link href={`/work/${p.slug}`} className="pb-name">
                {p.name} <span aria-hidden="true">→</span>
              </Link>
              <p>{p.line}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="pb-sec pb-yours" id="contact" aria-labelledby="yours-h">
        <Still name="yours" alt="The flippers and the last target, unlit, marked yours" />
        <div className="pb-words wrap">
          <h2 id="yours-h">Now let&apos;s do yours.</h2>
          <p>Five targets are lit. The last one is yours.</p>
          <WaLink className="btn btn-go pb-go" text={MSG.yours}>
            <WaIcon />
            Message me on WhatsApp
          </WaLink>
          <p className="pb-hint">Or play: tap left or right to flip.</p>
        </div>
        <div className="pb-end wrap">
          <p className="pb-foot">
            <span>© 2026 Alqode</span>
            <a href={mailUrl("A project for Alqode")}>Email</a>
            <a href={SITE.instagram} target="_blank" rel="noopener noreferrer">
              Instagram
            </a>
            <a href={SITE.github} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
          </p>
        </div>
      </section>

      {/* where the end turns back into the beginning */}
      <div className="pb-sec pb-loop" id="loop" aria-hidden="true">
        <Opening copy />
      </div>
    </div>
  );
}
