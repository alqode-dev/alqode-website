"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { SITE } from "@/lib/site";
import {
  AirtableIcon,
  FigmaIcon,
  GitHubIcon,
  MetaIcon,
  N8nIcon,
  NextjsIcon,
  NodeIcon,
  PythonIcon,
  ReactIcon,
  SupabaseIcon,
  TypeScriptIcon,
  VercelIcon,
  WhatsAppIcon,
  WordPressIcon,
} from "@/components/tech-icons";

/**
 * The control core: one person, wired to the tools. The current runs and the
 * tools change once when you arrive (under five seconds), then it holds still.
 * The button runs it again.
 */
const SPOTS = [
  { x: 13, y: 15, d: "M13 15 C 30 15, 20 38, 33 38" },
  { x: 10, y: 50, d: "M10 50 L 33 50" },
  { x: 13, y: 83, d: "M13 83 C 30 83, 20 62, 33 62" },
  { x: 87, y: 15, d: "M87 15 C 70 15, 80 38, 67 38" },
  { x: 90, y: 50, d: "M90 50 L 67 50" },
  { x: 87, y: 83, d: "M87 83 C 70 83, 80 62, 67 62" },
];

const TOOLS = [
  { name: "Next.js", Icon: NextjsIcon, c: "#ffffff" },
  { name: "Supabase", Icon: SupabaseIcon, c: "#3ECF8E" },
  { name: "n8n", Icon: N8nIcon, c: "#EA4B71" },
  { name: "React", Icon: ReactIcon, c: "#61DAFB" },
  { name: "WhatsApp", Icon: WhatsAppIcon, c: "#25D366" },
  { name: "Meta", Icon: MetaIcon, c: "#4c93ff" },
  { name: "WordPress", Icon: WordPressIcon, c: "#5fb4d9" },
  { name: "Python", Icon: PythonIcon, c: "#6aa5d8" },
  { name: "Airtable", Icon: AirtableIcon, c: "#18BFFF" },
  { name: "TypeScript", Icon: TypeScriptIcon, c: "#5b9bdf" },
  { name: "Figma", Icon: FigmaIcon, c: "#F24E1E" },
  { name: "Node.js", Icon: NodeIcon, c: "#5fb05a" },
  { name: "GitHub", Icon: GitHubIcon, c: "#ffffff" },
  { name: "Vercel", Icon: VercelIcon, c: "#ffffff" },
];

export function Core() {
  const root = useRef<HTMLDivElement>(null);
  const [slots, setSlots] = useState([0, 1, 2, 3, 4, 5]);
  const [on, setOn] = useState(false);
  const timer = useRef(0);

  const run = useCallback(() => {
    clearInterval(timer.current);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setOn(true);
    setOn(false);
    requestAnimationFrame(() => requestAnimationFrame(() => setOn(true)));
    let n = 0;
    timer.current = window.setInterval(() => {
      setSlots((prev) => {
        const next = [...prev];
        next[n % 6] = (Math.max(...prev) + 1) % TOOLS.length;
        if (prev.includes(next[n % 6])) next[n % 6] = TOOLS.findIndex((_, i) => !prev.includes(i));
        return next;
      });
      n += 1;
      if (n >= 6) clearInterval(timer.current);
    }, 620);
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          io.disconnect();
          run();
        }
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearInterval(timer.current);
    };
  }, [run]);

  return (
    <section className="section wrap on-paper" id="me" aria-labelledby="me-h">
      <div className="core-grid">
        <div className="core-say">
          <h2 id="me-h">My job is to make you so successful that your competitors run out of business.</h2>
          <p>
            One person designs it, builds it and fixes it: me. No account manager, no handovers. You message me, and I
            answer for the work.
          </p>
          <div className="core-name">
            <strong>{SITE.founder}</strong>
            <span>Founder of Alqode and co-owner of Bochi Croffle, Cape Town</span>
          </div>
        </div>
        <div className="core" ref={root} data-on={on || undefined}>
          <svg className="wires" viewBox="0 0 100 100" aria-hidden="true">
            {SPOTS.map((s, i) => (
              <g key={s.d} style={{ "--i": i } as CSSProperties}>
                <path d={s.d} />
                <path className="flowing" d={s.d} />
              </g>
            ))}
          </svg>
          {SPOTS.map((s, i) => {
            const t = TOOLS[slots[i]];
            return (
              <div className="core-chip" key={i} style={{ left: `${s.x}%`, top: `${s.y}%` }}>
                <i key={t.name} style={{ color: t.c }}>
                  <t.Icon size={22} />
                </i>
                {t.name}
              </div>
            );
          })}
          <div className="core-photo">
            <picture>
              <source type="image/avif" srcSet="/images/founder-480.avif" />
              <img src="/images/founder-480.webp" alt="Hamdaan Dhaler" width={480} height={600} loading="lazy" decoding="async" />
            </picture>
          </div>
        </div>
      </div>
    </section>
  );
}
