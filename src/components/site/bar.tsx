"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { MSG } from "@/lib/site";
import { Mark } from "@/components/ui/mark";
import { WaIcon, WaLink } from "@/components/ui/wa-link";

/**
 * One slim bar: work, budget, message. Bottom on phones (thumb reach), top on
 * larger screens. It steps aside on the first screen and at the footer, where
 * the same actions are already on the page.
 */
export function Bar() {
  const path = usePathname();
  const home = path === "/";
  const [show, setShow] = useState(false);
  const [here, setHere] = useState<"work" | "budget" | null>(null);

  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const past = !home || document.documentElement.hasAttribute("data-past-first");
      const foot = document.getElementById("contact")?.getBoundingClientRect();
      const atFoot = foot ? foot.top < innerHeight * 0.55 : false;
      setShow(past && !atFoot);
      if (home) {
        const mid = innerHeight * 0.5;
        const budget = document.getElementById("budget")?.getBoundingClientRect();
        const me = document.getElementById("me")?.getBoundingClientRect();
        const work = document.getElementById("work")?.getBoundingClientRect();
        setHere(budget && budget.top < mid && budget.bottom > mid ? "budget" : work && me && work.top < mid && me.top > mid ? "work" : null);
      }
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    const mo = new MutationObserver(on);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-past-first"] });
    read();
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on);
    return () => {
      mo.disconnect();
      cancelAnimationFrame(raf);
      removeEventListener("scroll", on);
      removeEventListener("resize", on);
    };
  }, [home]);

  return (
    <nav className="bar" data-show={show || undefined} aria-label="Main">
      <div className="bar-in">
        <Link className="bar-home" href="/" aria-label="Alqode, home">
          <Mark />
        </Link>
        <a href={home ? "#work" : "/#work"} aria-current={here === "work" || undefined}>
          Work
        </a>
        <a href={home ? "#budget" : "/#budget"} aria-current={here === "budget" || undefined}>
          Budget
        </a>
        <WaLink className="bar-go" text={MSG.bar}>
          <WaIcon />
          Message me
        </WaLink>
      </div>
    </nav>
  );
}
