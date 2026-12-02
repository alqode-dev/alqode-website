"use client";

import { useEffect, useRef } from "react";
import { MSG } from "@/lib/site";
import { PROJECTS } from "@/lib/work";
import { Mark } from "@/components/ui/mark";
import { WaIcon, WaLink } from "@/components/ui/wa-link";
import { ViewLink } from "@/components/site/view-nav";
import type { HeroScene, Box } from "./scene";

/**
 * The hero and the letter portal.
 *
 * All words, links and pictures are in the server HTML, so the page reads
 * before any script runs. The chrome is an enhancement drawn over a still of
 * itself. With reduced motion, no WebGL or no JavaScript the same content is
 * stacked as two plain screens (see .still in hero.css).
 */
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const lead = PROJECTS[0];

export function Hero() {
  const track = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const markBox = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const mast = useRef<HTMLDivElement>(null);
  const beat = useRef<HTMLParagraphElement>(null);
  const arrival = useRef<HTMLElement>(null);
  const arrivalCopy = useRef<HTMLDivElement>(null);
  const arrivalImg = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const tr = track.current!;
    const st = stage.current!;
    const cv = canvas.current!;
    const pic = arrivalImg.current;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) return;

    let scene: HeroScene | null = null;
    let dead = false;
    let raf = 0;
    let onScreen = true;
    let trackTop = 0;
    let travel = 1;
    let drawn = false;
    const t0 = performance.now();
    const frozen = new URLSearchParams(location.search).get("p");

    const measure = (): { w: number; h: number; box: Box } => {
      const s = st.getBoundingClientRect();
      const b = markBox.current!.getBoundingClientRect();
      trackTop = tr.getBoundingClientRect().top + window.scrollY;
      travel = Math.max(1, tr.offsetHeight - st.offsetHeight);
      return { w: s.width, h: s.height, box: { cx: b.left - s.left + b.width / 2, cy: b.top - s.top + b.height / 2, w: b.width } };
    };

    const paint = (now: number) => {
      const p = frozen !== null ? Number(frozen) : Math.min(1, Math.max(0, (window.scrollY - trackTop) / travel));
      const first = 1 - smooth(0.05, 0.16, p);
      if (copy.current) {
        copy.current.style.opacity = String(first);
        copy.current.style.transform = `translate3d(0,${(1 - first) * -24}px,0)`;
      }
      const b = smooth(0.2, 0.28, p) * (1 - smooth(0.42, 0.5, p));
      if (beat.current) beat.current.style.opacity = String(b);
      const arrived = smooth(0.9, 0.95, p);
      if (arrival.current) arrival.current.style.opacity = scene ? String(arrived) : String(smooth(0.5, 0.8, p));
      const words = smooth(0.91, 0.99, p);
      if (arrivalCopy.current) {
        arrivalCopy.current.style.opacity = String(words);
        arrivalCopy.current.style.transform = `translate3d(0,${(1 - words) * 28}px,0)`;
      }
      const live = p > 0.93;
      if (arrival.current && arrival.current.dataset.live !== String(live)) arrival.current.dataset.live = String(live);
      if (mast.current) mast.current.style.opacity = String(1 - smooth(0.46, 0.54, p));
      if (scene && p < 0.985) {
        // zoom is even in log space; ease both ends so it starts and lands softly
        const z = Math.min(1, Math.max(0, (p - 0.44) / 0.46));
        scene.render(
          {
            melt: 1 - smooth(0.02, 0.28, p),
            ignite: smooth(0.22, 0.36, p),
            portal: z * z * (3 - 2 * z) * 0.35 + z * 0.65,
            light: smooth(0.4, 0.62, p),
          },
          frozen !== null ? 600 : now - t0
        );
        if (!drawn) {
          drawn = true;
          st.dataset.live = "true";
        }
      }
    };
    const loop = (now: number) => {
      if (onScreen) paint(now);
      raf = requestAnimationFrame(loop);
    };

    const giveUp = () => {
      // no WebGL, or it was lost: show the still, stacked version
      scene?.dispose();
      scene = null;
      delete st.dataset.live;
      root.classList.add("still");
      cancelAnimationFrame(raf);
      for (const el of [mast.current, copy.current, beat.current, arrival.current, arrivalCopy.current]) el?.removeAttribute("style");
    };

    const onResize = () => {
      const m = measure();
      scene?.resize(m.w, m.h, m.box);
    };
    const onMove = (e: PointerEvent) => {
      if (!onScreen) return;
      scene?.pointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1, true);
    };
    const onLeave = () => scene?.pointer(0, 0, false);
    const onPicture = () => {
      if (pic) void scene?.setWindow(pic);
    };

    measure();
    raf = requestAnimationFrame(loop);
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
    });
    io.observe(tr);
    const ro = new ResizeObserver(onResize);
    ro.observe(st);
    ro.observe(tr);
    ro.observe(markBox.current!);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointerup", onLeave);
    window.addEventListener("pointercancel", onLeave);
    pic?.addEventListener("load", onPicture);
    const onLost = (e: Event) => {
      e.preventDefault();
      giveUp();
    };
    cv.addEventListener("webglcontextlost", onLost);

    const boot = async () => {
      try {
        // ask first, so a device without WebGL never downloads the 3D code
        const probe = document.createElement("canvas").getContext("webgl2");
        if (!probe) return giveUp();
        probe.getExtension("WEBGL_lose_context")?.loseContext();
        const { createScene } = await import("./scene");
        if (dead) return;
        const m = measure();
        const made = await createScene({
          canvas: cv,
          width: m.w,
          height: m.h,
          box: m.box,
          phone: Math.min(innerWidth, innerHeight) < 700,
        });
        if (dead) return made.dispose();
        scene = made;
        if (pic) void scene.setWindow(pic);
      } catch {
        if (!dead) giveUp();
      }
    };
    // Words and the still come first. The 3D starts once the page has loaded
    // and the phone is idle, or the moment someone touches the page.
    let started = false;
    const start = () => {
      if (started || dead) return;
      started = true;
      for (const t of wake) window.removeEventListener(t, start);
      void boot();
    };
    const wake = ["pointerdown", "touchstart", "wheel", "scroll", "keydown"] as const;
    for (const t of wake) window.addEventListener(t, start, { passive: true, once: true });
    let idle = 0;
    const whenIdle = () => {
      idle = window.setTimeout(() => (window.requestIdleCallback ? window.requestIdleCallback(start, { timeout: 1200 }) : start()), 200);
    };
    if (document.readyState === "complete") whenIdle();
    else window.addEventListener("load", whenIdle, { once: true });

    return () => {
      dead = true;
      clearTimeout(idle);
      window.removeEventListener("load", whenIdle);
      for (const t of wake) window.removeEventListener(t, start);
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointerup", onLeave);
      window.removeEventListener("pointercancel", onLeave);
      pic?.removeEventListener("load", onPicture);
      cv.removeEventListener("webglcontextlost", onLost);
      scene?.dispose();
    };
  }, []);

  // a keyboard user who tabs into the arrival must be able to see it
  const reveal = () => {
    if (!document.documentElement.classList.contains("still")) document.getElementById("work")?.scrollIntoView({ block: "start" });
  };
  const toTop = () => {
    if (window.scrollY > 4) window.scrollTo(0, 0);
  };

  return (
    <header className="hero" id="top" ref={track}>
      <div className="hero-stage" ref={stage}>
        <canvas className="hero-canvas" ref={canvas} aria-hidden="true" />

        <div className="hero-first">
          <div className="hero-mast" ref={mast}>
            <Mark />
            <span className="hero-place">Cape Town</span>
          </div>
          <div className="hero-mark" ref={markBox} aria-hidden="true">
            <picture>
              <source media="(orientation: portrait)" type="image/avif" srcSet="/hero/mark-portrait.avif" />
              <source media="(orientation: portrait)" type="image/webp" srcSet="/hero/mark-portrait.webp" />
              <source type="image/avif" srcSet="/hero/mark-wide.avif" />
              <img className="hero-still" src="/hero/mark-wide.webp" alt="" width={1620} height={540} fetchPriority="high" decoding="sync" />
            </picture>
          </div>
          <div className="hero-copy" ref={copy}>
            <h1>Websites that do the work.</h1>
            <div className="hero-act">
              <p>I am Hamdaan. I design and build sites, online stores and automations, start to finish.</p>
              <div className="hero-buttons" onFocus={toTop}>
                <WaLink className="btn btn-go" text={MSG.hero}>
                  <WaIcon />
                  Message me on WhatsApp
                </WaLink>
                <a className="btn btn-quiet" href="#work">
                  See the work
                </a>
              </div>
            </div>
          </div>
        </div>

        <p className="hero-beat" ref={beat}>
          Every layer. Built to earn.
        </p>

        <article className="arrival" ref={arrival} aria-labelledby="lead-name">
          <picture className="arrival-pic">
            <source media="(max-aspect-ratio: 3/5)" type="image/avif" srcSet="/work/bochi-stage-portrait-540.avif 540w, /work/bochi-stage-portrait-900.avif 900w" sizes="100vw" />
            <source media="(max-aspect-ratio: 3/5)" type="image/webp" srcSet="/work/bochi-stage-portrait-540.webp 540w, /work/bochi-stage-portrait-900.webp 900w" sizes="100vw" />
            <source media="(max-aspect-ratio: 1/1)" type="image/avif" srcSet="/work/bochi-stage-mid-1400.avif" />
            <source media="(max-aspect-ratio: 1/1)" type="image/webp" srcSet="/work/bochi-stage-mid-1400.webp" />
            <source type="image/avif" srcSet="/work/bochi-stage-wide-1600.avif 1600w, /work/bochi-stage-wide-2400.avif 2400w" sizes="100vw" />
            <img
              ref={arrivalImg}
              src="/work/bochi-stage-wide-1600.webp"
              alt="Bochi Croffle on a phone: the Croffle Tower game and the home page"
              width={2400}
              height={1400}
              decoding="async"
              fetchPriority="low"
            />
          </picture>
          <div className="arrival-copy" ref={arrivalCopy}>
            <h2 id="lead-name">{lead.name}</h2>
            <p>{lead.line}</p>
            <div className="arrival-links">
              <ViewLink className="btn btn-light" href={`/work/${lead.slug}`} grow=".arrival-pic" onFocus={reveal}>
                How I built it
              </ViewLink>
              <a className="btn btn-quiet" href="https://bochinsh.com/tower" target="_blank" rel="noopener noreferrer" onFocus={reveal}>
                Play the game
              </a>
            </div>
          </div>
        </article>
      </div>
      <span id="work" className="hero-anchor" aria-hidden="true" />
    </header>
  );
}
