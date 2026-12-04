"use client";

import { useEffect, useRef, useState } from "react";

type Stats = { dpr: number; particles: number; rung: number; rungs: number; locked: boolean; mean: number; width: number; height: number };
type Row = { n: number; sum: number; worst: number; slow: number };

const PARTS = ["opening", "forming", "zoom", "photo", "card", "projects", "yours", "dive"] as const;

/** Which part of the page is on screen now. */
function part(): (typeof PARTS)[number] {
  const hero = document.getElementById("top");
  const mid = innerHeight / 2;
  const box = (id: string) => document.getElementById(id)?.getBoundingClientRect();
  const d = box("loop");
  if (d && d.top < innerHeight) return "dive";
  const y = box("contact");
  if (y && y.top < mid) return "yours";
  const w = box("work");
  if (w && w.top < mid) return "projects";
  const v = hero ? -hero.getBoundingClientRect().top / innerHeight : 0;
  return v < 0.1 ? "opening" : v < 0.7 ? "forming" : v < 1.56 ? "zoom" : v < 2.1 ? "photo" : "card";
}

export function FpsPanel() {
  const [text, setText] = useState<string[]>([]);
  const [small, setSmall] = useState(false);
  const [copied, setCopied] = useState(false);
  const rows = useRef<Record<string, Row>>({});
  const full = useRef("");

  useEffect(() => {
    let raf = 0;
    let last = 0;
    let recent: number[] = [];
    let shown = 0;
    let worst = 0;
    let where = part();
    // the screen's own frame time (16.7 ms at 60 Hz, 8.3 at 120 Hz): the shortest steady gap seen
    let tick = 16.7;
    const t0 = performance.now();
    const loop = (now: number) => {
      const gap = last ? now - last : 0;
      last = now;
      if (gap > 0 && gap < 1000) {
        recent.push(gap);
        if (recent.length > 90) recent.shift();
        if (recent.length > 30) tick = Math.min(16.7, Math.max(6, [...recent].sort((a, b) => a - b)[5]));
        const r = (rows.current[where] ??= { n: 0, sum: 0, worst: 0, slow: 0 });
        r.n++;
        r.sum += gap;
        // late = at least one whole frame missed on this screen
        if (gap > tick * 1.5) r.slow++;
        // the first second and a half is loading, not the page
        if (now - t0 > 1500) {
          r.worst = Math.max(r.worst, gap);
          worst = Math.max(worst, gap);
        }
      }
      if (now - shown > 300) {
        shown = now;
        where = part();
        const avg = recent.reduce((a, b) => a + b, 0) / Math.max(1, recent.length);
        const s = (window as { heroStats?: () => Stats | undefined }).heroStats?.();
        const lines = [
          `${Math.round(1000 / avg)} fps now, screen ${Math.round(1000 / tick)} Hz`,
          `slowest frame ${Math.round(worst)} ms`,
          s ? `${s.width} x ${s.height}, sharpness ${s.dpr} of ${devicePixelRatio}` : "3D not started",
          s ? `${s.particles.toLocaleString("en-ZA")} particles, step ${s.rung + 1} of ${s.rungs}${s.locked ? ", rate capped by the phone" : ""}` : "",
          ...PARTS.filter((k) => rows.current[k]).map((k) => {
            const r = rows.current[k];
            return `${k} ${Math.round((1000 * r.n) / r.sum)} fps, worst ${Math.round(r.worst)} ms, late ${Math.round((100 * r.slow) / r.n)}%`;
          }),
        ].filter(Boolean);
        full.current = [`screen ${innerWidth} x ${innerHeight}`, ...lines, navigator.userAgent].join("\n");
        setText(lines);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(full.current);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="fps" role="status" aria-live="off">
      {(small ? text.slice(0, 1) : text).map((t, i) => (
        <p key={i}>{t}</p>
      ))}
      <div>
        <button type="button" onClick={() => setSmall(!small)}>
          {small ? "More" : "Less"}
        </button>
        {!small && (
          <button type="button" onClick={copy}>
            {copied ? "Copied" : "Copy"}
          </button>
        )}
      </div>
    </div>
  );
}
