"use client";

import { useEffect, useRef, useState } from "react";
import { SITE, mailUrl } from "@/lib/site";

/** What you see when you come back from WhatsApp, or if it never opened. */
export function AfterWa() {
  const [text, setText] = useState<string | null>(null);
  const [copied, setCopied] = useState<"" | "yes" | "no">("");
  const timer = useRef(0);

  useEffect(() => {
    const on = (e: Event) => {
      setCopied("");
      const detail = (e as CustomEvent<string>).detail;
      // wait a beat so it is not the last thing you see before WhatsApp opens
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setText(detail), 700);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setText(null);
    };
    addEventListener("wa-open", on);
    addEventListener("keydown", esc);
    return () => {
      clearTimeout(timer.current);
      removeEventListener("wa-open", on);
      removeEventListener("keydown", esc);
    };
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${text}`);
      setCopied("yes");
    } catch {
      setCopied("no");
    }
  };

  return (
    <div role="status" aria-live="polite">
      {text !== null && (
        <div className="after on-paper">
          <p>
            <strong>Your message is waiting in WhatsApp.</strong>
          </p>
          <p>Press send there and it comes straight to me. Nothing opened? Use one of these.</p>
          <div className="after-row">
            <button type="button" onClick={copy}>
              {copied === "yes" ? "Copied" : copied === "no" ? `Could not copy. Message ${SITE.phone}` : "Copy the message"}
            </button>
            <a href={mailUrl("A project for Alqode", text)}>Email it</a>
            <button type="button" onClick={() => setText(null)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
