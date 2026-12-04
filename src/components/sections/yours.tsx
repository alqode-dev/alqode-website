"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { MSG, SITE, mailUrl } from "@/lib/site";
import { bySlug } from "@/lib/work";
import { WaIcon, WaLink } from "@/components/ui/wa-link";
import type { YoursScene } from "@/components/yours/scene";

/**
 * The end of the page. Five things I made lie around the empty "o": the empty
 * one is yours. Flick them, knock them, tap one to see whose it is.
 *
 * Scroll on and the camera dives into the o. Its opening is a hole in this
 * picture, and behind it the opening of the page is already waiting, so the
 * page comes round to its start (see turn() in hero.tsx).
 *
 * Words, button and links are plain HTML. Before the 3D is ready, and without
 * it, a Cycles render of the same scene stands in.
 */
const WHOSE: Record<string, string> = {
  boba: "bochi-croffle",
  ring: "tiffanys-jewellers",
  trophy: "trophy-sa",
  bell: "masjid-notify",
  stamp: "faida",
};

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function Yours() {
  const sec = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  const [label, setLabel] = useState<{ slug: string; name: string; x: number; y: number } | null>(null);
  const tag = useRef<HTMLParagraphElement>(null);

  // keep the label on the screen, however near the edge the object was thrown
  useLayoutEffect(() => {
    const t = tag.current;
    const b = pin.current;
    if (!t || !b || !label) return;
    const half = t.offsetWidth / 2 + 12;
    t.style.left = `${Math.min(b.clientWidth - half, Math.max(half, label.x))}px`;
    t.style.top = `${Math.max(t.offsetHeight + 24, label.y)}px`;
  }, [label]);

  useEffect(() => {
    const root = document.documentElement;
    const el = sec.current!;
    const box = pin.current!;
    const cv = canvas.current!;
    const loop = document.getElementById("loop");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let scene: YoursScene | null = null;
    let dead = false;
    let loading = false;
    let dropped = false;
    let raf = 0;

    // where the word of the opening sits on the screen: the o will land on it
    const markAt = () => {
      const m = document.querySelector(".hero-mark")?.getBoundingClientRect();
      return m && m.width ? { x: m.left + m.width / 2, y: m.top + m.height / 2 } : { x: innerWidth / 2, y: innerHeight * 0.42 };
    };
    // the same measure of the loop as hero.tsx uses, so both move as one
    const progress = () => {
      if (!loop || root.classList.contains("still")) return 0;
      const top = loop.getBoundingClientRect().top + scrollY;
      const max = root.scrollHeight - innerHeight;
      return clamp((scrollY + innerHeight - top) / Math.max(1, max + innerHeight - top));
    };

    const update = () => {
      raf = 0;
      const e = progress();
      const out = smooth(0, 0.16, e);
      for (const n of [words.current, end.current]) {
        if (!n) continue;
        n.style.opacity = String(1 - out);
        n.style.transform = out ? `translate3d(0,${(-out * 28).toFixed(1)}px,0)` : "";
        n.style.visibility = out > 0.98 ? "hidden" : "";
      }
      if (!scene) return;
      scene.dive(e);
      const r = box.getBoundingClientRect();
      // the objects fall in once, as the section arrives; back above, they are put back
      if (!dropped && r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5) {
        dropped = true;
        scene.drop();
      } else if (dropped && r.top > innerHeight * 1.2) {
        dropped = false;
        scene.reset();
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
      setLabel(null);
    };

    const onTap = (name: string | null, x: number, y: number) => {
      const p = name ? bySlug(WHOSE[name]) : undefined;
      const b = box.getBoundingClientRect();
      setLabel(p ? { slug: p.slug, name: p.name, x: x - b.left, y: y - b.top } : null);
    };

    const load = async () => {
      if (loading || dead || root.classList.contains("still")) return;
      loading = true;
      try {
        const probe = document.createElement("canvas").getContext("webgl2");
        if (!probe) return;
        probe.getExtension("WEBGL_lose_context")?.loseContext();
        const { createYours } = await import("@/components/yours/scene");
        if (dead) return;
        const r = cv.getBoundingClientRect();
        const made = await createYours({
          canvas: cv,
          width: r.width,
          height: r.height,
          mark: markAt(),
          phone: Math.min(innerWidth, innerHeight) < 700,
          onTap,
        });
        if (dead) return made.dispose();
        scene = made;
        (window as { yoursStats?: () => unknown }).yoursStats = () => scene?.stats();
        // already in view: no falling in, the scene simply takes over from the picture
        const b = box.getBoundingClientRect();
        if (b.top < innerHeight && b.bottom > 0) dropped = true;
        setLive(true);
        update();
      } catch {
        scene = null;
      }
    };

    // wake up well before it is needed: the spiral is enough of a warning
    const io = new IntersectionObserver((es) => es.some((x) => x.isIntersecting) && void load(), { rootMargin: "250% 0px 250% 0px" });
    io.observe(el);
    const ro = new ResizeObserver(() => {
      const r = cv.getBoundingClientRect();
      scene?.resize(r.width, r.height, markAt());
      update();
    });
    ro.observe(cv);
    const onLost = (e: Event) => {
      e.preventDefault();
      scene?.dispose();
      scene = null;
      setLive(false);
    };
    cv.addEventListener("webglcontextlost", onLost);
    addEventListener("scroll", onScroll, { passive: true });
    update();
    return () => {
      dead = true;
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
      removeEventListener("scroll", onScroll);
      cv.removeEventListener("webglcontextlost", onLost);
      scene?.dispose();
    };
  }, []);

  return (
    <section className="yours" id="contact" ref={sec} aria-labelledby="yours-h" data-live={live || undefined}>
      <div className="yours-pin" ref={pin}>
        <picture className="yours-still">
          <source media="(min-aspect-ratio: 23/20)" type="image/avif" srcSet="/yours/still-wide.avif" />
          <source media="(min-aspect-ratio: 23/20)" type="image/webp" srcSet="/yours/still-wide.webp" />
          <source type="image/avif" srcSet="/yours/still-portrait.avif" />
          <img
            src="/yours/still-portrait.webp"
            alt="A boba cup, a diamond ring, a gold trophy, a bell and a rubber stamp around an empty emerald glass o"
            width={780}
            height={1688}
            loading="lazy"
            decoding="async"
          />
        </picture>
        <canvas className="yours-canvas" ref={canvas} aria-hidden="true" />
        <div className="yours-words wrap" ref={words}>
          <h2 id="yours-h">Now let&apos;s do yours.</h2>
          <p className="yours-line">Five of mine. The empty one is yours.</p>
        </div>
        {label && (
          <p className="yours-label" ref={tag} style={{ left: label.x, top: label.y }}>
            <Link href={`/work/${label.slug}`}>
              {label.name} <span aria-hidden="true">→</span>
            </Link>
          </p>
        )}
        <div className="yours-end wrap" ref={end}>
          <WaLink className="btn btn-go yours-go" text={MSG.yours}>
            <WaIcon />
            Message me on WhatsApp
          </WaLink>
          <p className="yours-foot">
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
      </div>
      {/* a moment to play before the dive starts (and before the opening behind wakes up) */}
      <div className="yours-rest" aria-hidden="true" />
      {/* where the end turns back into the beginning: see turn() in hero.tsx */}
      <div className="loop" id="loop" aria-hidden="true" />
    </section>
  );
}
