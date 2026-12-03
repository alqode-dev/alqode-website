"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { MSG, SITE, mailUrl } from "@/lib/site";
import { WaIcon, WaLink } from "@/components/ui/wa-link";
import type { Api } from "./gravity";

/**
 * The footer. Tap anywhere that is not a link and every piece comes loose: it
 * lifts, drops and piles up at the bottom of the screen. Grab a piece and throw
 * it: it flies across the whole screen, out of the top if you throw hard
 * enough, and gravity brings it back.
 *
 * While loose, the pieces sit on the screen itself (position: fixed), not in
 * the footer's box. They stay the same elements, so a tap still opens a link.
 * The physics (gravity.ts) is only downloaded when someone does this.
 */
export function Footer() {
  const root = useRef<HTMLElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  const busy = useRef(false);
  const [loose, setLoose] = useState(false);

  const gone = useRef(false);
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      api.current?.stop(false);
    };
  }, []);

  const letGo = async (px?: number, py?: number) => {
    if (busy.current) return;
    if (api.current) return api.current.blast(px ?? innerWidth / 2, py ?? innerHeight);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    busy.current = true;
    const toy = await import("./gravity").catch(() => null);
    busy.current = false;
    if (!toy || !root.current || !end.current) return;
    api.current = toy.gravity({
      el: root.current,
      bar: end.current,
      px,
      py,
      setLoose: (on) => {
        if (!gone.current) flushSync(() => setLoose(on));
      },
      stopped: () => {
        api.current = null;
      },
    });
  };

  return (
    <footer
      className="foot"
      id="contact"
      ref={root}
      data-loose={loose || undefined}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a,button,[data-loose] [data-bit]")) return;
        void letGo(e.clientX, e.clientY);
      }}
    >
      <p className="foot-say">
        {"Tell me what is costing you time or money.".split(" ").map((w, i) => (
          <span key={i} data-bit="word">
            {w}
          </span>
        ))}
      </p>
      <div className="foot-mid">
        <p className="foot-mark" role="img" aria-label="Alqode">
          {"{alqode}".split("").map((c, i, a) => (
            <span key={i} data-bit="glyph" className={i === 0 || i === a.length - 1 ? "mark-b" : undefined} aria-hidden="true">
              {c}
            </span>
          ))}
        </p>
        <nav className="foot-links" aria-label="Contact and profiles">
          <WaLink className="btn btn-go" text={MSG.footer} bit="pill">
            <WaIcon />
            WhatsApp
          </WaLink>
          <a className="btn btn-quiet" data-bit="pill" href={mailUrl("A project for Alqode")}>
            Email
          </a>
          <a className="btn btn-quiet" data-bit="pill" href={SITE.instagram} target="_blank" rel="noopener noreferrer">
            Instagram
          </a>
          <a className="btn btn-quiet" data-bit="pill" href={SITE.github} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
        </nav>
      </div>
      <div className="foot-end" ref={end}>
        <span>Cape Town. © 2026 Alqode</span>
        <button type="button" className="link" onClick={() => (loose ? api.current?.stop(true) : void letGo())}>
          {loose ? "Put it back" : "Let go of gravity"}
        </button>
      </div>
    </footer>
  );
}
