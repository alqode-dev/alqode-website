"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import type Lenis from "lenis";

/**
 * Lenis smooths the mouse wheel. Touch stays native, so the page always tracks
 * the finger. Off with reduced motion, and only loaded where there is a wheel.
 */
export function LenisProvider({ children }: { children: React.ReactNode }) {
  const path = usePathname();

  useEffect(() => {
    // the home snaps one screen at a time; smoothing the wheel would fight the snap
    if (path === "/") return;
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let lenis: Lenis | null = null;
    let raf = 0;
    let dead = false;
    import("lenis").then(({ default: L }) => {
      if (dead) return;
      lenis = new L({ lerp: 0.14, anchors: path === "/" });
      const tick = (t: number) => {
        lenis?.raf(t);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    // the page has come round to its start again (see turn() in hero.tsx)
    const onTop = (e: Event) => {
      if (!lenis) return;
      e.preventDefault();
      lenis.scrollTo(0, { immediate: true, force: true });
    };
    addEventListener("loop-top", onTop);
    return () => {
      dead = true;
      removeEventListener("loop-top", onTop);
      cancelAnimationFrame(raf);
      lenis?.destroy();
    };
  }, [path]);

  return <>{children}</>;
}
