"use client";

import { useEffect, useRef, type CSSProperties } from "react";

/**
 * What I do, and what I build with. One giant word decodes from one craft into the
 * next, each in its own colour (back from v4, rebuilt without an animation library:
 * one text node, written only while it changes, only while it is on screen). Under it
 * two lines of real logos drift sideways (CSS only, paused off screen).
 * Without JavaScript or with reduced motion the word rests on "websites".
 */
const WORDS: { w: string; c: string }[] = [
  { w: "websites", c: "#5b9df9" },
  { w: "design", c: "#b48ef7" },
  { w: "ui/ux", c: "#f0abfc" },
  { w: "motion", c: "#ec5a8d" },
  { w: "animation", c: "#ff9742" },
  { w: "stores", c: "#10b981" },
  { w: "software", c: "#2dd4bf" },
  { w: "automations", c: "#facc15" },
  { w: "cybersecurity", c: "#a3e635" },
];
const GLYPHS = "01<>/_=+*#%";
const HOLD = 2300; // ms a word rests
const DECODE = 720; // ms the letters take to settle

type Tool = { id: string; name: string; c: string } | { tile: string; name: string; bg: string; c: string };
const ROW_A: Tool[] = [
  { id: "nextjs", name: "Next.js", c: "#ffffff" },
  { id: "react", name: "React", c: "#61DAFB" },
  { id: "typescript", name: "TypeScript", c: "#3178C6" },
  { id: "tailwind", name: "Tailwind", c: "#06B6D4" },
  { id: "three", name: "three.js", c: "#ffffff" },
  { id: "gsap", name: "GSAP", c: "#88CE02" },
  { id: "blender", name: "Blender", c: "#E87D0D" },
  { tile: "Ae", name: "After Effects", bg: "#00005B", c: "#9999FF" },
  { tile: "Ps", name: "Photoshop", bg: "#001E36", c: "#31A8FF" },
  { id: "figma", name: "Figma", c: "#F24E1E" },
  { id: "framer", name: "Framer", c: "#ffffff" },
  { id: "node", name: "Node.js", c: "#339933" },
  { id: "python", name: "Python", c: "#3776AB" },
  { id: "json", name: "JSON", c: "#F7DF1E" },
];
const ROW_B: Tool[] = [
  { id: "supabase", name: "Supabase", c: "#3ECF8E" },
  { id: "airtable", name: "Airtable", c: "#18BFFF" },
  { id: "n8n", name: "n8n", c: "#EA4B71" },
  { id: "notion", name: "Notion", c: "#ffffff" },
  { id: "slack", name: "Slack", c: "#E01E5A" },
  { id: "whatsapp", name: "WhatsApp", c: "#25D366" },
  { id: "meta", name: "Meta", c: "#0866FF" },
  { id: "google", name: "Google", c: "#4285F4" },
  { id: "shopify", name: "Shopify", c: "#95BF47" },
  { id: "woocommerce", name: "WooCommerce", c: "#96588A" },
  { id: "wordpress", name: "WordPress", c: "#21759B" },
  { id: "stripe", name: "Stripe", c: "#635BFF" },
  { id: "payfast", name: "PayFast", c: "#00A2D5" },
  { id: "vercel", name: "Vercel", c: "#ffffff" },
  { id: "github", name: "GitHub", c: "#ffffff" },
];

function Chip({ t }: { t: Tool }) {
  return (
    <li className="mq-chip">
      {"tile" in t ? (
        <span className="mq-tile" style={{ background: t.bg, color: t.c }} aria-hidden="true">
          {t.tile}
        </span>
      ) : (
        <svg className="mq-logo" viewBox="0 0 24 24" style={{ color: t.c }} aria-hidden="true">
          <use href={`/brand/stack.svg#${t.id}`} />
        </svg>
      )}
      {t.name}
    </li>
  );
}

function Row({ tools, back }: { tools: Tool[]; back?: boolean }) {
  return (
    <div className="mq-line" data-back={back || undefined}>
      <ul className="mq-row">
        {tools.map((t) => (
          <Chip key={t.name} t={t} />
        ))}
      </ul>
      <ul className="mq-row" aria-hidden="true">
        {tools.map((t) => (
          <Chip key={t.name} t={t} />
        ))}
      </ul>
    </div>
  );
}

export function What() {
  const root = useRef<HTMLElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const sizes = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = root.current!;
    const w = word.current!;
    const n = count.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // how much each word must shrink to fit the width (measured once, again on resize)
    let fit: number[] = WORDS.map(() => 1);
    const measure = () => {
      const box = w.parentElement!.clientWidth;
      fit = Array.from(sizes.current!.children).map((s) => Math.min(1, box / Math.max(1, (s as HTMLElement).offsetWidth)));
    };
    measure();
    let at = 0;
    let on = false;
    let timer = 0;
    let raf = 0;
    const top = w.closest(".what-top") as HTMLElement; // only this small block reads the colour
    const paint = (i: number) => {
      top.style.setProperty("--tone", WORDS[i].c);
      w.style.transform = `scale(${fit[i].toFixed(3)})`;
      n.textContent = `${String(i + 1).padStart(2, "0")} / ${String(WORDS.length).padStart(2, "0")}`;
    };
    paint(0);
    const decode = (from: string, to: string, t0: number) => {
      const len = Math.max(from.length, to.length);
      let last = "";
      const step = (now: number) => {
        const k = Math.min(1, (now - t0) / DECODE);
        let s = "";
        for (let i = 0; i < len; i++) {
          // each letter settles a little after the one before it
          const settle = 0.25 + (0.7 * i) / len;
          if (k >= settle) s += to[i] ?? "";
          else if (k < settle - 0.6 && i < from.length) s += from[i];
          else if (i < to.length || k < 0.5) s += GLYPHS[(Math.random() * GLYPHS.length) | 0];
        }
        if (s !== last) w.textContent = last = s;
        if (k < 1) raf = requestAnimationFrame(step);
        else w.textContent = to;
      };
      raf = requestAnimationFrame(step);
    };
    const next = () => {
      const from = WORDS[at].w;
      at = (at + 1) % WORDS.length;
      paint(at);
      decode(from, WORDS[at].w, performance.now());
      timer = window.setTimeout(next, HOLD);
    };
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      el.toggleAttribute("data-off", !on);
      clearTimeout(timer);
      if (on && !still) timer = window.setTimeout(next, 900);
    });
    io.observe(el);
    const ro = new ResizeObserver(() => {
      measure();
      paint(at);
    });
    ro.observe(w.parentElement!);
    return () => {
      io.disconnect();
      ro.disconnect();
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section className="what" id="what" ref={root} aria-labelledby="what-h">
      <h2 id="what-h" className="sr-only">
        What I do: design, UI and UX, websites, motion, animation, online stores, software, automations and cybersecurity.
      </h2>
      <div className="what-top wrap" style={{ "--tone": WORDS[0].c } as CSSProperties}>
        <p className="what-say" aria-hidden="true">
          One person. Every layer.
        </p>
        <div className="what-slot" aria-hidden="true">
          <i className="what-glow" />
          <span className="what-word" ref={word}>
            {WORDS[0].w}
          </span>
        </div>
        <span className="what-count" ref={count} aria-hidden="true">
          01 / {String(WORDS.length).padStart(2, "0")}
        </span>
        <span className="what-measure" ref={sizes} aria-hidden="true">
          {WORDS.map((x) => (
            <span key={x.w}>{x.w}</span>
          ))}
        </span>
      </div>
      <div className="what-tools">
        <p className="what-label wrap">What I build with</p>
        <Row tools={ROW_A} />
        <Row tools={ROW_B} back />
      </div>
    </section>
  );
}
