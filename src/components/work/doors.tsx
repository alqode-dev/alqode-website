"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { MSG } from "@/lib/site";
import { PROJECTS } from "@/lib/work";
import { WaIcon, WaLink } from "@/components/ui/wa-link";
import type { World } from "./doors-scene";

// where each client's door is: the o in its name, or (no o in the name) the o of a word in its line
const DOOR: Record<string, { name: string[]; door: World["door"]; img?: string }> = {
  "bochi-croffle": { name: ["Bochi", "Croffle"], door: { line: 0, at: 1 }, img: "/work/bochi-home-840.webp" },
  "trophy-sa": { name: ["Trophy", "SA"], door: { line: 0, at: 2 }, img: "/work/trophy-home-phone-840.webp" },
  "masjid-notify": { name: ["Masjid", "Notify"], door: { line: 1, at: 1 }, img: "/work/masjid-times-phone-840.webp" },
  "tiffanys-jewellers": { name: ["Tiffany's", "Jewellers"], door: { word: "store" }, img: "/work/tiffany-home-phone-840.webp" },
  faida: { name: ["FAIDA"], door: { word: "forms" }, img: "/table/faida-screen.webp" },
};
const ORDER = ["bochi-croffle", "trophy-sa", "masjid-notify", "tiffanys-jewellers", "faida"];

/**
 * /work: every o is a door. Each client is one screen in its colour; scrolling zooms through the o in its name into
 * the next client; the last door is yours. The words and screens are real HTML underneath (and all there is without
 * WebGL or JavaScript); the canvas draws the worlds and the chrome doors on top of the same layout.
 */
export function Doors() {
  const root = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const list = ORDER.map((s) => ({ p: PROJECTS.find((q) => q.slug === s)!, d: DOOR[s] }));

  useEffect(() => {
    const el = root.current!;
    const html = document.documentElement;
    html.classList.add("oh-snap");
    let dead = false;
    let doors: { wake: () => void; dispose: () => void; stats: unknown } | null = null;
    const step = () => (el.querySelectorAll<HTMLElement>(".wd-step")[1]?.offsetTop || innerHeight);
    const onScroll = () => doors?.wake();
    addEventListener("scroll", onScroll, { passive: true });
    const boot = async () => {
      try {
        const probe = document.createElement("canvas").getContext("webgl2");
        if (!probe) return;
        probe.getExtension("WEBGL_lose_context")?.loseContext();
        await document.fonts?.ready;
        const { createDoors } = await import("./doors-scene");
        if (dead) return;
        const worlds: World[] = [
          ...list.map(({ p, d }) => ({ name: d.name, line: p.line, ground: p.ground, ink: p.groundInk, img: d.img, door: d.door })),
          { name: ["Now let's", "do yours."], line: "I reply the same day.", ground: "#060708", ink: "#eceef2", door: { line: 1, at: 4 } },
        ];
        const made = await createDoors({ canvas: cv.current!, worlds, font: getComputedStyle(document.body).fontFamily, read: () => ({ p: scrollY / step() }) });
        if (dead) return made.dispose();
        doors = made;
        el.classList.add("wd-live");
        (window as { heroStats?: () => unknown }).heroStats = () => made.stats;
      } catch {
        el.classList.remove("wd-live");
      }
    };
    const t = window.setTimeout(() => void boot(), 60);
    return () => {
      dead = true;
      clearTimeout(t);
      html.classList.remove("oh-snap");
      removeEventListener("scroll", onScroll);
      doors?.dispose();
    };
    // the list is fixed for the life of the page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="wd" ref={root}>
      <canvas className="oh-canvas" ref={cv} aria-hidden="true" />
      <h1 className="sr">My work</h1>
      {list.map(({ p, d }) => (
        <section className="wd-step" key={p.slug} style={{ background: p.ground, color: p.groundInk }} aria-labelledby={`wd-${p.slug}`}>
          <div className="wd-flat">
            <h2 className="wd-name" id={`wd-${p.slug}`}>
              {d.name.map((s, i) => (
                <span key={i}>{s}</span>
              ))}
            </h2>
            <p className="wd-line">{p.line}</p>
            {/* our own pre-sized pictures; the image optimiser would bill per picture */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {d.img && <img className="wd-shot" src={d.img} alt={p.shots[0]?.alt ?? `${p.name} on a phone`} loading="lazy" decoding="async" />}
          </div>
          <Link className="wd-go" href={`/work/${p.slug}`} style={{ color: p.groundInk, borderColor: p.groundInk }}>
            How I built it
          </Link>
        </section>
      ))}
      <section className="wd-step wd-yours" aria-labelledby="wd-yours">
        <div className="wd-flat">
          <h2 className="wd-name" id="wd-yours">
            <span>Now let&rsquo;s</span>
            <span>do yours.</span>
          </h2>
          <p className="wd-line">I reply the same day.</p>
        </div>
        <div className="wd-end">
          <WaLink className="oh-cta" text={MSG.yours}>
            <WaIcon />
            Message me on WhatsApp
          </WaLink>
          <Link className="oh-more" href="/">
            Back to the o
          </Link>
        </div>
      </section>
    </div>
  );
}
