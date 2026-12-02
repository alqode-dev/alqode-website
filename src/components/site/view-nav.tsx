"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type MouseEvent, type ReactNode } from "react";

// The tapped picture grows into its page (View Transitions, where the browser
// has them). Everywhere else it is an ordinary link.
let settle: (() => void) | null = null;

type VTDocument = Document & {
  startViewTransition?: (cb: () => Promise<void>) => { finished: Promise<void> };
};

const key = "from-home";

/** Lets a running transition continue once the new page is on screen. */
export function ViewNavSettler() {
  const path = usePathname();
  useEffect(() => {
    settle?.();
    settle = null;
  }, [path]);
  return null;
}

export function ViewLink({
  href,
  grow,
  back,
  className,
  children,
  label,
  onFocus,
  guard,
}: {
  href: string;
  grow?: string; // selector of the element, inside the link's article, that grows
  back?: boolean;
  className?: string;
  children: ReactNode;
  label?: string;
  onFocus?: () => void;
  guard?: () => boolean; // false: this was not meant as a tap
}) {
  const router = useRouter();
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (guard && e.detail > 0 && !guard()) return e.preventDefault();
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    let fromHome = false;
    try {
      fromHome = Boolean(back) && sessionStorage.getItem(key) === "1";
      if (!back) sessionStorage.setItem(key, location.pathname === "/" ? "1" : "0");
    } catch {
      // storage blocked: plain navigation still works
    }
    const go = () => (fromHome ? router.back() : router.push(href));
    const doc = document as VTDocument;
    if (!doc.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (fromHome) {
        e.preventDefault();
        go();
      }
      return;
    }
    e.preventDefault();
    const el = grow ? e.currentTarget.closest("article")?.querySelector<HTMLElement>(grow) : null;
    el?.style.setProperty("view-transition-name", "plate");
    doc
      .startViewTransition(
        () =>
          new Promise<void>((res) => {
            settle = res;
            go();
            setTimeout(res, 1200); // never hold the page hostage
          })
      )
      .finished.finally(() => el?.style.removeProperty("view-transition-name"));
  };
  return (
    <Link href={href} className={className} aria-label={label} onClick={onClick} onFocus={onFocus}>
      {children}
    </Link>
  );
}
