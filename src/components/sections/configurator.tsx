"use client";

import { useId, useState, type CSSProperties } from "react";
import { mailUrl, rand } from "@/lib/site";
import { WaIcon, WaLink } from "@/components/ui/wa-link";

/**
 * Drag a budget, see what it suggests, and watch the message write itself.
 * The figures are a guide, and the page says so.
 */
const MAX = 30000;
const STEP = 500;
const LIMIT = 280;

const TIERS = [
  { min: 0, title: "Start with the problem.", desc: "Not sure what it should cost? Tell me what wastes your time, and I will tell you what I would build.", want: "" },
  { min: 1500, title: "A page that earns its place.", desc: "One sharp page, made for you, that says what you do and gets people to message you.", want: "a landing page" },
  { min: 4000, title: "A brand and a website to carry it.", desc: "A look and a website of several pages, made together so they fit.", want: "a brand and a website" },
  { min: 7000, title: "A store that sells while you sleep.", desc: "Products, prices, payment and orders in one place.", want: "an online store" },
  { min: 12000, title: "Work that does itself.", desc: "Enquiries answered, bookings made and forms filled in, without you retyping anything.", want: "automation" },
  { min: 20000, title: "Brand, site, store, automation.", desc: "The whole thing, built as one system instead of four suppliers.", want: "the full system" },
];

const PLACEHOLDER = "For example: customers phone all day to book, and I miss half the calls.";

export function Configurator() {
  const [value, setValue] = useState(4000);
  const [need, setNeed] = useState("");
  const id = useId();
  const tier = [...TIERS].reverse().find((t) => value >= t.min) ?? TIERS[0];

  const said = need.trim();
  const message = [
    "Hi Hamdaan,",
    value > 0 ? `My budget is around ${rand(value)}${value >= MAX ? " or more" : ""}${tier.want ? `, for ${tier.want}` : ""}.` : "I am not sure about budget yet.",
    said ? `What should run itself: ${said}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const figure = value === 0 ? "R0" : rand(value);

  return (
    <section className="section wrap conf" id="budget" aria-labelledby="conf-h">
      <h2 id="conf-h">Tell me what should run itself.</h2>
      <div className="conf-grid">
        <div>
          <output className="conf-fig" htmlFor={`${id}-r`}>
            {figure}
            {value >= MAX && <em>+</em>}
          </output>
          <input
            id={`${id}-r`}
            className="range"
            type="range"
            min={0}
            max={MAX}
            step={STEP}
            value={value}
            aria-label="Your budget"
            aria-valuetext={`${value === 0 ? "No budget yet" : `${value} rand`}. ${tier.title}`}
            style={{ "--v": (value / MAX) * 100 } as CSSProperties}
            onChange={(e) => setValue(Number(e.target.value))}
          />
          <div className="range-ends" aria-hidden="true">
            <span>R0</span>
            <span>{rand(MAX)}+</span>
          </div>
          <div className="tier">
            <h3>{tier.title}</h3>
            <p>{tier.desc}</p>
          </div>
          <p className="note">A rough guide, not a quote. We agree the price before I start.</p>
        </div>

        <div className="msg">
          <label htmlFor={`${id}-t`}>What should run itself?</label>
          <div>
            <textarea
              id={`${id}-t`}
              className="field"
              rows={3}
              maxLength={LIMIT}
              placeholder={PLACEHOLDER}
              value={need}
              aria-describedby={`${id}-c`}
              onChange={(e) => setNeed(e.target.value)}
            />
            <p className="field-foot" id={`${id}-c`}>
              <span>Optional. You can finish it in WhatsApp.</span>
              <span data-full={need.length >= LIMIT || undefined}>
                {need.length} of {LIMIT}
              </span>
            </p>
          </div>
          <p className="bubble" aria-label="Your message so far">
            {message}
          </p>
          <WaLink className="btn btn-go" text={message}>
            <WaIcon />
            Send this on WhatsApp
          </WaLink>
          <a className="link" href={mailUrl("A project for Alqode", message)}>
            Send it by email instead
          </a>
        </div>
      </div>
    </section>
  );
}
