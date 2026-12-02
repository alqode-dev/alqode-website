"use client";

import { useEffect, useRef, useState } from "react";
import { PROJECTS } from "@/lib/work";
import { ViewLink } from "@/components/site/view-nav";
import { Plate } from "@/components/ui/plate";

const rest = PROJECTS.slice(1);

/** The other three projects, as a rail you swipe, scroll or step through. */
export function WorkRail() {
  const rail = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);

  const cards = () => Array.from(rail.current?.querySelectorAll<HTMLElement>("article") ?? []);
  const step = (d: 1 | -1) => {
    const list = cards();
    const i = Math.min(list.length - 1, Math.max(0, at + d));
    const pad = parseFloat(getComputedStyle(rail.current!).paddingLeft);
    rail.current?.scrollTo({
      left: list[i].offsetLeft - pad,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    let raf = 0;
    const read = () => {
      raf = 0;
      const list = cards();
      const max = el.scrollWidth - el.clientWidth;
      if (el.scrollLeft >= max - 4) return setAt(list.length - 1);
      const pad = parseFloat(getComputedStyle(el).paddingLeft);
      let best = 0;
      list.forEach((c, i) => {
        if (Math.abs(c.offsetLeft - pad - el.scrollLeft) < Math.abs(list[best].offsetLeft - pad - el.scrollLeft)) best = i;
      });
      setAt(best);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    el.addEventListener("scroll", on, { passive: true });
    return () => {
      el.removeEventListener("scroll", on);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section className="section" aria-labelledby="more-work">
      <div className="wrap rail-head">
        <h2 id="more-work">Three more.</h2>
        <div className="rail-ctl">
          <span>
            {at + 1} of {rest.length}
          </span>
          <button type="button" className="round" aria-label="Previous project" disabled={at === 0} onClick={() => step(-1)}>
            <Chevron d="M15 5l-7 7 7 7" />
          </button>
          <button type="button" className="round" aria-label="Next project" disabled={at === rest.length - 1} onClick={() => step(1)}>
            <Chevron d="M9 5l7 7-7 7" />
          </button>
        </div>
      </div>
      <div className="rail" ref={rail}>
        {rest.map((p) => (
          <article className="card" key={p.slug} id={`work-${p.slug}`}>
            <Plate project={p} sizes="(min-width: 768px) 50vw, 55vw" />
            <h3>{p.name}</h3>
            <p>{p.line}</p>
            <ViewLink className="card-link" href={`/work/${p.slug}`} grow=".plate" label={`How I built it: ${p.name}`}>
              How I built it
            </ViewLink>
          </article>
        ))}
      </div>
    </section>
  );
}

function Chevron({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
