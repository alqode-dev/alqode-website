"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { NAME_HINT, mailUrl } from "@/lib/site";
import { WaIcon, WaLink } from "@/components/ui/wa-link";

/**
 * Contact. The page has spelled my name; now it spells yours. The particles
 * from the opening form whatever is typed here, letter by letter, and the
 * WhatsApp message writes itself underneath.
 *
 * The drawing is done by the hero stage, which sits behind this section (see
 * hero.tsx). Without it the name is simply shown as large type.
 */
const WANTS = [
  { label: "A website", text: "a website" },
  { label: "An online store", text: "an online store" },
  { label: "Less admin", text: "less admin" },
  { label: "Something new", text: "something nobody has built yet" },
];
const LIMIT = 26;

const list = (a: string[]) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);

export function Talk() {
  const [name, setName] = useState("");
  const [want, setWant] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const said = name.trim();

  useEffect(() => {
    const t = setTimeout(() => window.dispatchEvent(new CustomEvent("dust-name", { detail: said })), 70);
    return () => clearTimeout(t);
  }, [said]);

  const asked = WANTS.filter((w) => want.includes(w.label)).map((w) => w.text);
  const message = [`Hi Hamdaan${said ? `, this is ${said}` : ""}.`, asked.length ? `I want ${list(asked)}.` : ""].filter(Boolean).join(" ");

  const toggle = (l: string) => setWant((a) => (a.includes(l) ? a.filter((x) => x !== l) : [...a, l]));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    input.current?.blur();
  };

  return (
    <section className="talk" id="talk" aria-labelledby="talk-h">
      <div className="talk-pin wrap">
        <h2 id="talk-h">Now let&apos;s do yours.</h2>
        <div className="talk-dust" aria-hidden="true">
          <p className="talk-name" data-empty={!said || undefined}>
            <span className="mark-b">{"{"}</span>
            {said || NAME_HINT}
            <span className="mark-b">{"}"}</span>
          </p>
        </div>
        <form className="talk-form" onSubmit={submit}>
          <label className="sr-only" htmlFor={id}>
            Your business name
          </label>
          <input
            ref={input}
            id={id}
            className="talk-input"
            type="text"
            value={name}
            maxLength={LIMIT}
            placeholder="Type your business name"
            autoComplete="organization"
            autoCapitalize="words"
            spellCheck={false}
            enterKeyHint="done"
            onChange={(e) => setName(e.target.value)}
          />
          <div className="talk-wants" role="group" aria-label="What do you want?">
            {WANTS.map((w) => (
              <button key={w.label} type="button" aria-pressed={want.includes(w.label)} onClick={() => toggle(w.label)}>
                {w.label}
              </button>
            ))}
          </div>
          <div className="talk-go" onClickCapture={() => window.dispatchEvent(new Event("dust-burst"))}>
            <WaLink className="btn btn-go" text={message}>
              <WaIcon />
              Send it on WhatsApp
            </WaLink>
          </div>
          <p className="talk-foot">
            <span>I reply the same day.</span>
            <a className="link" href={mailUrl("A project for Alqode", message)}>
              Email instead
            </a>
          </p>
        </form>
      </div>
    </section>
  );
}
