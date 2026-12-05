"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { MSG } from "@/lib/site";
import { Mark } from "@/components/ui/mark";
import { WaIcon, WaLink } from "@/components/ui/wa-link";

/**
 * One slim bar: work, contact, message. Bottom on phones (thumb reach), top on
 * larger screens. It steps aside on the first screen and at the end, where
 * the same actions are already on the page.
 */
export function Bar() {
  const path = usePathname();
  const home = path === "/";
  const [show, setShow] = useState(false);
  const [here, setHere] = useState<"work" | null>(null);

  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const past = !home || scrollY > innerHeight * 0.32;
      // the last section has the same actions, larger, and the loop follows it
      const end = document.getElementById("contact")?.getBoundingClientRect();
      const atEnd = end ? end.top < innerHeight * 0.55 : false;
      setShow(past && !atEnd);
      if (home) {
        const mid = innerHeight * 0.5;
        const work = document.getElementById("work")?.getBoundingClientRect();
        setHere(work && work.top < mid && work.bottom > mid ? "work" : null);
      }
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    read();
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on);
    return () => {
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
        <Link href="/work" aria-current={path.startsWith("/work") || here === "work" || undefined}>
          Work
        </Link>
        <a href={home ? "#contact" : "/#contact"}>Contact</a>
        <WaLink className="bar-go" text={MSG.bar}>
          <WaIcon />
          Message me
        </WaLink>
      </div>
    </nav>
  );
}
