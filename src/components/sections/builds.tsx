"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { PROJECTS, type Shot as ShotT } from "@/lib/work";
import { Flow } from "@/components/ui/flow";
import { Shot } from "@/components/ui/shot";

const shot = (name: string): ShotT => {
  for (const p of PROJECTS) for (const s of p.shots) if (s.name === name) return s;
  throw new Error("missing shot " + name);
};

// every word is backed by a real screen
const WORDS: { word: string; say: string; ground: string; shot?: ShotT }[] = [
  { word: "website", say: "It says what you do and makes it easy to order, book or call.", ground: "#7d1b1e", shot: shot("bochi-order") },
  { word: "store", say: "Products, prices in rands and a basket that works on a phone.", ground: "#c9992e", shot: shot("trophy-shop-phone") },
  { word: "web app", say: "Something your people can open every day, with reminders that reach their phone.", ground: "#0f7a6c", shot: shot("masjid-times-phone") },
  { word: "game", say: "A reason to come back. This one gives away real croffles every week.", ground: "#7d1b1e", shot: shot("bochi-tower") },
  { word: "automation", say: "Paperwork that does itself. One button fills in a bank's forms.", ground: "#c7a8f2" },
];
const LAST = WORDS.length - 1;
const GLYPHS = "abcdefghijklmnopqrstuvwxyz{}";

/** One line that completes itself. Plays through once, then it is yours. */
export function Builds() {
  const root = useRef<HTMLElement>(null);
  const wordEl = useRef<HTMLSpanElement>(null);
  const [i, setI] = useState(LAST);
  const [playing, setPlaying] = useState(false);
  const played = useRef(false);
  const raf = useRef(0);

  const show = useCallback((next: number) => {
    setI(next);
    const el = wordEl.current;
    if (!el) return;
    const to = WORDS[next].word;
    cancelAnimationFrame(raf.current);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.textContent = to;
      return;
    }
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 420);
      const fixed = Math.floor(t * to.length);
      let s = to.slice(0, fixed);
      for (let k = fixed; k < to.length; k++) s += to[k] === " " ? " " : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      el.textContent = t < 1 ? s : to;
      if (t < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  // play once when it comes into view
  useEffect(() => {
    const el = root.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !played.current) {
          played.current = true;
          show(0);
          setPlaying(true);
        } else if (!e.isIntersecting) setPlaying(false);
      },
      { threshold: 0.45 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [show]);

  useEffect(() => {
    if (!playing) return;
    if (i === LAST) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(() => show(i + 1), 2200);
    return () => clearTimeout(id);
  }, [playing, i, show]);

  const toggle = () => {
    if (playing) return setPlaying(false);
    if (i === LAST) show(0);
    setPlaying(true);
  };

  return (
    <section className="section wrap" ref={root} aria-labelledby="builds-h">
      <h2 id="builds-h" className="sr-only">
        I build your website, store, web app, game or automation.
      </h2>
      <div className="builds">
        <div>
          <p className="builds-line" aria-hidden="true">
            I build your
            <span className="builds-word" ref={wordEl}>
              {WORDS[LAST].word}
            </span>
          </p>
          <p className="lead builds-say" aria-live={playing ? "off" : "polite"}>
            {WORDS[i].say}
          </p>
          <div className="builds-ctl">
            <button
              type="button"
              className="btn btn-quiet"
              onClick={() => {
                setPlaying(false);
                show((i + 1) % WORDS.length);
              }}
            >
              Show the next one
            </button>
            <button type="button" className="btn btn-quiet" onClick={toggle}>
              {playing ? "Pause" : "Play"}
            </button>
          </div>
        </div>
        <div className="builds-view" style={{ "--plate": WORDS[i].ground } as CSSProperties}>
          {WORDS.map((w, k) =>
            w.shot ? (
              <div key={w.word} data-on={k === i || undefined}>
                <Shot shot={w.shot} sizes="(min-width: 1024px) 22vw, 52vw" />
              </div>
            ) : (
              <div key={w.word} className="flow-hold" data-on={k === i || undefined}>
                <Flow />
              </div>
            )
          )}
        </div>
      </div>
    </section>
  );
}
