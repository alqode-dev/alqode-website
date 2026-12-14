"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import { MSG, NAME_HINT } from "@/lib/site";
import { Mark } from "@/components/ui/mark";
import { WaIcon, WaLink } from "@/components/ui/wa-link";
import { Lanyard } from "./lanyard";
import type { Box, HeroScene } from "./scene";

/**
 * Particles, chrome, through the "o", into my face, out to my card.
 *
 * All words, links and pictures are in the server HTML, so the page reads
 * before any script runs. With reduced motion, no WebGL or no JavaScript the
 * same content is two plain screens (see .still in globals.css).
 */
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// drawn in public/brand/tools.svg, so their shapes are not part of the script
const TOOLS = ["nextjs", "react", "supabase", "n8n", "whatsapp", "wordpress", "python", "airtable", "figma", "github"];

const PHOTO = { w: 900, h: 990 };

// How far the opening scrolls, in screens. Must match .hero height in globals.css
// (this plus one). Every moment below is in screens of scroll.
const LENGTH = 2.55;

/** The word as a picture: what you see until the particles are running. */
function Still({ glow }: { glow?: boolean }) {
  return (
    <picture>
      <source media="(orientation: portrait)" type="image/avif" srcSet="/hero/mark-portrait.avif" />
      <source media="(orientation: portrait)" type="image/webp" srcSet="/hero/mark-portrait.webp" />
      <source type="image/avif" srcSet="/hero/mark-wide.avif" />
      <img
        className={glow ? "hero-glow" : "hero-still"}
        src="/hero/mark-wide.webp"
        alt=""
        width={1620}
        height={540}
        fetchPriority={glow ? "low" : "high"}
        decoding={glow ? "async" : "sync"}
      />
    </picture>
  );
}

export function Hero() {
  const track = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const markBox = useRef<HTMLDivElement>(null);
  const mast = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const beat = useRef<HTMLParagraphElement>(null);
  const me = useRef<HTMLElement>(null);
  const badge = useRef<HTMLDivElement>(null);
  const id = useRef<HTMLButtonElement>(null);
  const photo = useRef<HTMLSpanElement>(null);
  const strap = useRef<SVGPathElement>(null);
  const weave = useRef<SVGPathElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const flight = useRef<HTMLDivElement>(null);
  const face = useRef<HTMLImageElement>(null);
  const rope = useRef<Lanyard | null>(null);
  const drag = useRef({ down: false, moved: 0, x: 0, y: 0 });
  const ropeHold = useRef(false);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const tr = track.current!;
    const st = stage.current!;
    const cv = canvas.current!;
    const img = face.current;
    const card = id.current!;
    const ropeNow = (rope.current = new Lanyard());
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;

    let scene: HeroScene | null = null;
    let dead = false;
    let gone = false; // the still version took over
    let raf = 0;
    let trackTop = 0;
    let travel = 1;
    // where the other sections that borrow this stage begin, in page pixels
    const at = { work: 1e9, talk: 1e9, foot: 1e9, loop: 1e9, max: 1e9 };
    let vh = innerHeight;
    let zone = "";
    let heroBox: Box = { cx: 0, cy: 0, w: 1 };
    let talkBox: Box | null = null;
    let talkRatio = 0.5;
    let word = NAME_HINT;
    let endSince = 0;
    let fingers = 0;
    let drawn = false;
    let live = false; // the card is loose on its strap
    let hung = false; // the strap is drawn as it stands
    const t0 = performance.now();
    const frozen = new URLSearchParams(location.search).get("p");
    const fly = { w: 1, h: 1, s: 1, x: 0, y: 0, sw: 1, sh: 1 };

    const measure = (): { w: number; h: number; box: Box } => {
      const s = st.getBoundingClientRect();
      const b = markBox.current!.getBoundingClientRect();
      trackTop = tr.getBoundingClientRect().top + window.scrollY;
      travel = Math.max(1, tr.offsetHeight - st.offsetHeight);
      vh = innerHeight;
      const top = (id: string) => {
        const e = document.getElementById(id);
        return e ? e.getBoundingClientRect().top + window.scrollY : 1e9;
      };
      at.work = Math.min(top("what"), top("work")); // the first section after the hero
      at.talk = top("talk");
      at.foot = top("contact");
      at.loop = top("loop");
      at.max = document.documentElement.scrollHeight - vh;
      const room = document.querySelector(".talk-dust")?.getBoundingClientRect();
      const pin = document.querySelector(".talk-pin")?.getBoundingClientRect();
      talkBox = room && pin && room.width ? { cx: room.left - s.left + room.width / 2, cy: room.top - pin.top + room.height / 2, w: room.width } : null;
      if (room && room.width) talkRatio = room.height / room.width;
      // the card's resting place, from layout (its transform does not count)
      const ph = photo.current!;
      const cx = card.offsetLeft + card.offsetWidth / 2;
      ropeNow.layout(cx, card.offsetTop, card.offsetHeight);
      live = false;
      hung = false;
      // the photo that fills the screen, and where it must land
      const k = Math.max(s.width / PHOTO.w, s.height / PHOTO.h) * 1.002;
      fly.w = PHOTO.w * k;
      fly.h = PHOTO.h * k;
      fly.s = ph.offsetWidth / fly.w;
      let px = ph.offsetLeft + ph.offsetWidth / 2;
      let py = ph.offsetTop + ph.offsetHeight / 2;
      for (let n = ph.offsetParent as HTMLElement | null; n && n !== me.current; n = n.offsetParent as HTMLElement | null) {
        px += n.offsetLeft;
        py += n.offsetTop;
      }
      fly.x = px - s.width / 2;
      fly.y = py - s.height / 2;
      fly.sw = s.width;
      fly.sh = s.height;
      const f = flight.current!;
      f.style.width = `${fly.w}px`;
      f.style.height = `${fly.h}px`;
      f.style.borderRadius = `${10 / fly.s}px`;
      heroBox = { cx: b.left - s.left + b.width / 2, cy: b.top - s.top + b.height / 2, w: b.width };
      return { w: s.width, h: s.height, box: zone === "talk" && talkBox ? talkBox : heroBox };
    };

    const family = getComputedStyle(document.body).fontFamily;
    const spellNow = () => scene?.name(word || NAME_HINT, family, talkRatio);
    const enter = (z: string) => {
      zone = z;
      st.dataset.zone = z;
      if (!scene) return;
      if (z === "talk" && talkBox) {
        spellNow();
        scene.use("name", talkBox);
      } else if (z === "hero" || z === "loop") scene.use("mark", heroBox);
    };

    const hang = () => {
      const d = ropeNow.path();
      strap.current?.setAttribute("d", d);
      weave.current?.setAttribute("d", d);
      strap.current?.style.setProperty("--thin", (1 / Math.sqrt(ropeNow.stretch)).toFixed(3));
      const { x, y, angle, spin } = ropeNow.pose;
      card.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${angle.toFixed(4)}rad) perspective(900px) rotateY(${(spin * 16).toFixed(2)}deg)`;
    };

    const paint = (now: number) => {
      const y = window.scrollY;
      vh = innerHeight; // phones change this as their toolbar folds away
      const inLoop = frozen === null && y + vh > at.loop;
      const inTalk = !inLoop && frozen === null && y + vh > at.talk && y < at.foot;
      const inHero = !inLoop && !inTalk && (frozen !== null || y < at.work);
      const z = inLoop ? "loop" : inTalk ? "talk" : inHero ? "hero" : "off";
      if (z !== zone) enter(z);
      if (z === "off") return; // another section covers the stage

      const p = frozen !== null ? Number(frozen) : clamp((y - trackTop) / travel);
      const v = z === "hero" ? p * LENGTH : 0;
      // the loop: how far the dust has gathered itself back into the word
      const e = z === "loop" ? clamp((y + vh - at.loop) / Math.max(1, at.max + vh - at.loop)) : 0;
      const gather = z === "loop" ? smooth(0.1, 0.86, e) : z === "talk" ? smooth(0.45, 1, (y + vh - at.talk) / vh) : 1;

      const first = z === "loop" ? smooth(0.7, 0.985, e) : 1 - smooth(0.05, 0.23, v);
      if (copy.current) {
        copy.current.style.opacity = String(first);
        copy.current.style.transform = `translate3d(0,${((1 - first) * (z === "loop" ? 24 : -24)).toFixed(1)}px,0)`;
        copy.current.style.pointerEvents = first < 0.4 ? "none" : "";
      }
      if (mast.current) mast.current.style.opacity = String(z === "loop" ? first : 1 - smooth(0.72, 0.88, v));
      if (z === "talk" || z === "loop") {
        if (scene) {
          scene.render({ solid: 0, ignite: 0, portal: 0, light: 0, gather }, now - t0);
          if (!drawn) {
            drawn = true;
            st.dataset.live = "true";
          }
        }
        if (z === "loop") turn(e, now);
        return;
      }
      if (beat.current) {
        const b = smooth(0.19, 0.32, v);
        beat.current.style.opacity = String(b * (1 - smooth(0.66, 0.82, v)));
        beat.current.style.transform = `translate3d(0,${((1 - b) * 24).toFixed(1)}px,0)`;
      }

      // The face fills the screen, then the whole badge pulls back around it:
      // photo, card and strap shrink as one picture, so nothing has to fade in.
      const a = smooth(1.62, 2.12, v);
      const face = flight.current!;
      const seen = a >= 1 ? 0 : scene ? smooth(1.515, 1.575, v) : smooth(0.95, 1.4, v);
      face.style.opacity = String(seen);
      // hidden, not only clear: a clear layer on top of the card makes the browser
      // scroll the page instead of giving the card the finger
      face.style.visibility = seen > 0 ? "visible" : "hidden";
      const s = Math.exp(Math.log(fly.s) * a);
      const g = fly.s < 0.999 ? (1 - s) / (1 - fly.s) : a;
      face.style.transform = `translate(-50%,-50%) translate3d(${fly.x * g}px,${fly.y * g}px,0) scale(${s})`;
      const k = s / fly.s;
      const bx = fly.sw / 2 + fly.x * g - k * (fly.sw / 2 + fly.x);
      const by = fly.sh / 2 + fly.y * g - k * (fly.sh / 2 + fly.y);
      badge.current!.style.transform = a >= 1 ? "none" : `translate3d(${bx.toFixed(2)}px,${by.toFixed(2)}px,0) scale(${k.toFixed(4)})`;
      me.current!.style.opacity = v > 1.59 ? "1" : "0";
      me.current!.style.transform = v > 1.59 ? "none" : "translate3d(0,-300%,0)";
      const w = smooth(2.08, 2.32, v);
      words.current!.style.opacity = String(w);
      words.current!.style.transform = `translate3d(0,${((1 - w) * 24).toFixed(1)}px,0)`;

      if (a >= 1) {
        if (!live) {
          live = true;
          hung = false;
          ropeNow.nudge(5, -14);
        }
        if (!ropeNow.asleep || !hung) {
          ropeNow.step(now);
          hang();
          hung = true;
        }
      } else if (live || !hung) {
        live = false;
        ropeNow.rest();
        hang();
        hung = true;
      }

      if (scene && v < 1.6) {
        // zoom is even in log space; ease both ends so it starts and lands softly
        const z = clamp((v - 0.7) / 0.84);
        scene.render(
          {
            solid: smooth(0.1, 0.54, v),
            ignite: smooth(0.42, 0.64, v),
            portal: z * z * (3 - 2 * z) * 0.35 + z * 0.65,
            light: smooth(0.68, 1.1, v),
            gather: 1,
          },
          frozen !== null ? 600 : now - t0
        );
        if (!drawn) {
          drawn = true;
          st.dataset.live = "true";
        }
      }
    };

    // The end of the page is the opening again, to the pixel. Once the scroll has
    // come to rest there (phones ignore a jump while they are still gliding), the
    // page is quietly put back at its start.
    const turn = (e: number, now: number) => {
      // from here on every frame is already the opening
      if (e < 0.987 || fingers > 0) {
        endSince = 0;
        return;
      }
      endSince ||= now;
      if (now - endSince < (fine ? 30 : 160)) return;
      endSince = 0;
      const jump = new CustomEvent("loop-top", { cancelable: true });
      // Lenis keeps its own idea of where the page is; it answers if it is running
      if (window.dispatchEvent(jump)) window.scrollTo(0, 0);
    };

    const onResize = () => {
      const m = measure();
      scene?.resize(m.w, m.h, m.box);
      if (still || gone) hang();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(st);
    ro.observe(tr);
    ro.observe(markBox.current!);
    ro.observe(card);
    ro.observe(document.body);
    measure();

    // the still version keeps the card straight and the strap drawn
    if (still) {
      hang();
      return () => ro.disconnect();
    }

    const loop = (now: number) => {
      if (!gone) paint(now);
      raf = requestAnimationFrame(loop);
    };
    const giveUp = () => {
      gone = true;
      scene?.dispose();
      scene = null;
      delete st.dataset.live;
      delete st.dataset.zone;
      root.classList.add("still");
      root.classList.remove("dust");
      cancelAnimationFrame(raf);
      for (const el of [mast.current, copy.current, beat.current, me.current, words.current, badge.current, card]) el?.removeAttribute("style");
      onResize();
    };
    const onMove = (e: PointerEvent) => {
      if (zone === "off" || drag.current.down) return;
      const b = st.getBoundingClientRect();
      scene?.pointer(((e.clientX - b.left) / b.width) * 2 - 1, ((e.clientY - b.top) / b.height) * 2 - 1, true, performance.now() - t0);
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") scene?.pointer(0, 0, false, 0);
    };
    const onOut = () => scene?.pointer(0, 0, false, 0);
    const onPicture = () => {
      if (img) void scene?.setWindow(img);
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      giveUp();
    };

    // ---- pulling the card with a finger. Down, sideways and diagonal pulls take
    // the card; a swipe up still carries the page on. Decided once, on the first
    // real movement, and from then on the finger has the card until it lets go.
    let mode: "" | "wait" | "pull" | "scroll" = "";
    let sx = 0;
    let sy = 0;
    const place = (t: Touch) => {
      const b = st.getBoundingClientRect();
      return { x: t.clientX - b.left, y: t.clientY - b.top };
    };
    const onTouchStart = (e: TouchEvent) => {
      mode = e.touches.length === 1 && live ? "wait" : "";
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      drag.current.moved = 0;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!mode || mode === "scroll") return;
      const t = e.touches[0];
      const dx = t.clientX - sx;
      const dy = t.clientY - sy;
      if (mode === "wait") {
        if (Math.hypot(dx, dy) < 4) return;
        if (!e.cancelable || (dy < 0 && -dy > Math.abs(dx) * 1.1)) {
          mode = "scroll";
          return;
        }
        mode = "pull";
        drag.current.down = true;
        drag.current.moved = 99; // not a tap
        const b = st.getBoundingClientRect();
        ropeNow.hold(sx - b.left, sy - b.top);
        card.dataset.held = "true";
      }
      e.preventDefault();
      const q = place(t);
      ropeNow.move(q.x, q.y);
    };
    const onTouchEnd = () => {
      if (mode === "pull") {
        drag.current.down = false;
        ropeNow.release();
        delete card.dataset.held;
      }
      mode = "";
    };
    card.addEventListener("touchstart", onTouchStart, { passive: true });
    card.addEventListener("touchmove", onTouchMove, { passive: false });
    card.addEventListener("touchend", onTouchEnd);
    card.addEventListener("touchcancel", onTouchEnd);

    raf = requestAnimationFrame(loop);
    const onName = (e: Event) => {
      word = (e as CustomEvent<string>).detail;
      if (zone === "talk") spellNow();
    };
    const onBurst = () => scene?.burst();
    const onFinger = (e: TouchEvent) => {
      fingers = e.touches.length;
    };
    addEventListener("dust-name", onName);
    addEventListener("dust-burst", onBurst);
    for (const t of ["touchstart", "touchend", "touchcancel"] as const) addEventListener(t, onFinger, { passive: true });
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("pointerdown", onMove, { passive: true });
    addEventListener("pointerup", onLeave);
    addEventListener("pointercancel", onLeave);
    document.addEventListener("pointerleave", onOut);
    img?.addEventListener("load", onPicture);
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
        root.classList.add("dust");
        enter(zone || "hero");
        (window as { heroStats?: () => unknown }).heroStats = () => scene?.stats;
        if (img?.currentSrc) void scene.setWindow(img);
      } catch {
        if (!dead) giveUp();
      }
    };
    // Words and the still come first. The 3D starts once the page has loaded
    // and the phone is idle, or the moment someone touches the page.
    let started = false;
    const wake = ["pointerdown", "touchstart", "wheel", "scroll", "keydown"] as const;
    const start = () => {
      if (started || dead) return;
      started = true;
      for (const t of wake) removeEventListener(t, start);
      flight.current?.querySelectorAll<HTMLElement>("[data-later]").forEach((e) => {
        if (e instanceof HTMLImageElement) e.src = e.dataset.later!;
        else e.setAttribute("srcset", e.dataset.later!);
      });
      void boot();
    };
    for (const t of wake) addEventListener(t, start, { passive: true, once: true });
    let idle = 0;
    const whenIdle = () => {
      idle = window.setTimeout(() => (window.requestIdleCallback ? window.requestIdleCallback(start, { timeout: 1200 }) : start()), 200);
    };
    if (document.readyState === "complete") whenIdle();
    else addEventListener("load", whenIdle, { once: true });

    return () => {
      dead = true;
      clearTimeout(idle);
      removeEventListener("load", whenIdle);
      for (const t of wake) removeEventListener(t, start);
      cancelAnimationFrame(raf);
      ro.disconnect();
      root.classList.remove("dust");
      removeEventListener("dust-name", onName);
      removeEventListener("dust-burst", onBurst);
      for (const t of ["touchstart", "touchend", "touchcancel"] as const) removeEventListener(t, onFinger);
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerdown", onMove);
      removeEventListener("pointerup", onLeave);
      removeEventListener("pointercancel", onLeave);
      document.removeEventListener("pointerleave", onOut);
      img?.removeEventListener("load", onPicture);
      cv.removeEventListener("webglcontextlost", onLost);
      card.removeEventListener("touchstart", onTouchStart);
      card.removeEventListener("touchmove", onTouchMove);
      card.removeEventListener("touchend", onTouchEnd);
      card.removeEventListener("touchcancel", onTouchEnd);
      scene?.dispose();
    };
  }, []);

  // ---- pulling the card with a mouse or a pen (fingers: see onTouchMove)
  const at = (e: RPointerEvent) => {
    const b = stage.current!.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  };
  const down = (e: RPointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === "touch") return;
    drag.current = { down: true, moved: 0, x: e.clientX, y: e.clientY };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const q = at(e);
    ropeHold.current = true;
    rope.current?.hold(q.x, q.y);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: RPointerEvent) => {
    if (e.pointerType === "touch" || !ropeHold.current) return;
    drag.current.moved = Math.max(drag.current.moved, Math.hypot(e.clientX - drag.current.x, e.clientY - drag.current.y));
    const q = at(e);
    rope.current?.move(q.x, q.y);
  };
  const up = (e: RPointerEvent) => {
    if (e.pointerType === "touch") return;
    drag.current.down = false;
    ropeHold.current = false;
    rope.current?.release();
  };

  const show = (hash: string) => {
    if (!document.documentElement.classList.contains("still")) document.getElementById(hash)?.scrollIntoView({ block: "start" });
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
            {/* while the 3D is on its way, a light passes through the dust; when it
                arrives the word switches on. Nothing on the page waits for this. */}
            <div className="hero-wait">
              <Still />
              <span className="sheen">
                <Still glow />
              </span>
            </div>
          </div>
          <div className="hero-copy" ref={copy}>
            <h1>Websites that do the work.</h1>
            <div className="hero-act">
              <p>I am Hamdaan. I design and build websites, online stores and automations for Cape Town businesses.</p>
              <div className="hero-buttons" onFocus={toTop}>
                <WaLink className="btn btn-go" text={MSG.hero}>
                  <WaIcon />
                  Message me on WhatsApp
                </WaLink>
                <a className="link" href="#work">
                  See the work
                </a>
              </div>
            </div>
          </div>
        </div>

        <p className="hero-beat" ref={beat}>
          Every layer. Built to earn.
        </p>

        <section className="me on-paper" ref={me} aria-labelledby="me-h">
          <div className="badge" ref={badge}>
            <svg className="strap" aria-hidden="true">
              <path ref={strap} className="strap-band" />
              <path ref={weave} id="weave" className="strap-line" />
              <text className="strap-text" dy="4.5">
                <textPath href="#weave" startOffset="6">
                  {"{alqode}  {alqode}  {alqode}  {alqode}  {alqode}  {alqode}  {alqode}  {alqode}"}
                </textPath>
              </text>
            </svg>
            <button
              type="button"
              className="id"
              ref={id}
              data-flipped={flipped || undefined}
              aria-pressed={flipped}
              aria-label="My ID card. Turn it over."
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              onFocus={() => show("me")}
              onClick={() => {
                if (drag.current.moved < 8) setFlipped((f) => !f);
              }}
              onKeyDown={(e: KeyboardEvent) => {
                if (e.key === "Enter" || e.key === " ") drag.current.moved = 0;
              }}
            >
              <span className="id-hold">
                <span className="id-clip" />
                <span className="id-in">
                  <span className="id-face id-front">
                    <span className="id-top">
                      <Mark />
                    </span>
                    <span className="id-photo" ref={photo}>
                      <picture>
                        <source type="image/avif" srcSet="/images/me2-450.avif 450w, /images/me2-1408.avif 1408w" sizes="20rem" />
                        <img src="/images/me2-450.webp" alt="Hamdaan Dhaler" width={PHOTO.w} height={PHOTO.h} loading="lazy" decoding="async" />
                      </picture>
                    </span>
                    <span className="id-name">Hamdaan Dhaler</span>
                    <span className="id-role">Founder. Cape Town.</span>
                  </span>
                  <span className="id-face id-back" aria-hidden={!flipped}>
                    <span className="id-top">
                      <Mark />
                    </span>
                    <span className="id-big">You talk to the one who builds it.</span>
                    <span className="id-tools">
                      {TOOLS.map((t) => (
                        <svg key={t} width={20} height={20} aria-hidden="true">
                          <use href={`/brand/tools.svg#${t}`} />
                        </svg>
                      ))}
                    </span>
                    <span className="id-role">If found, message me.</span>
                  </span>
                </span>
              </span>
            </button>
          </div>
          <div className="me-copy" ref={words}>
            <h2 id="me-h">My job is to make you so successful that your competitors run out of business.</h2>
            <p>I design it and I build it. Give your competitors ten years to catch up. Pull the card, or tap it.</p>
          </div>
        </section>

        <div className="flight" ref={flight} aria-hidden="true" style={{ opacity: 0 } as CSSProperties}>
          {/* fetched by start(), once the opening is on screen */}
          <picture>
            <source type="image/avif" data-later="/images/me2-1408.avif" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={face} data-later="/images/me2-1408.webp" alt="" width={PHOTO.w} height={PHOTO.h} decoding="async" />
          </picture>
        </div>
      </div>
      <span id="me" className="hero-anchor" aria-hidden="true" />
    </header>
  );
}
