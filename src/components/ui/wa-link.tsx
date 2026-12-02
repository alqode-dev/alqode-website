"use client";

import { waUrl } from "@/lib/site";

/** Opens WhatsApp with the message written, and tells the page it did. */
export function WaLink({
  text,
  children,
  className,
  label,
  bit,
}: {
  text: string;
  children: React.ReactNode;
  className?: string;
  label?: string;
  bit?: string; // a piece of the footer that can fall
}) {
  return (
    <a
      className={className}
      href={waUrl(text)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      data-bit={bit}
      onClick={() => window.dispatchEvent(new CustomEvent("wa-open", { detail: text }))}
    >
      {children}
    </a>
  );
}

export function WaIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.4-2.9c-.2-.4.2-.4.6-1.2.1-.1 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3c-.2.3-.9.9-.9 2.1s.9 2.5 1 2.6a9.6 9.6 0 0 0 3.7 3.3c1.8.7 2.1.5 2.5.5s1.5-.6 1.7-1.2.2-1.1.1-1.2l-.1-.1Z" />
    </svg>
  );
}
