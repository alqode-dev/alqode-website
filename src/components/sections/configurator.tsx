"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { mailUrl, rand } from "@/lib/site";
import { WaIcon, WaLink } from "@/components/ui/wa-link";

/**
 * Drag a budget, write what hurts, and the WhatsApp message writes itself.
 * The message is the form: you type inside the bubble that will be sent.
 * The figures are a guide, and the page says so. Until the slider is touched
 * no price is shown at all.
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
  { min: 20000, title: "Brand, site, store, automation.", desc: "The whole thing as one system, from one person.", want: "the full system" },
];

const PLACEHOLDER = "Type here. For example: customers phone all day to book, and I miss half the calls.";

export function Configurator() {
  const [value, setValue] = useState(0);
  const [need, setNeed] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  const tier = [...TIERS].reverse().find((t) => value >= t.min) ?? TIERS[0];

  // the bubble grows with what you write
  useEffect(() => {
    const t = box.current;
    if (!t) return;
    const fit = () => {
      t.style.height = "auto";
      t.style.height = `${t.scrollHeight}px`;
    };
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, [need]);

  const said = need.trim();
  const budget =
    value > 0 ? `My budget is around ${rand(value)}${value >= MAX ? " or more" : ""}${tier.want ? `, for ${tier.want}` : ""}.` : "I am not sure about budget yet.";
  const message = ["Hi Hamdaan,", budget, said ? `What should run itself: ${said}` : ""].filter(Boolean).join("\n");
  const left = LIMIT - need.length;

  return (
    <section className="section wrap conf" id="budget" aria-labelledby="conf-h">
      <h2 id="conf-h">Tell me what should run itself.</h2>
      <div className="conf-grid">
        <div className="conf-a">
          <output className="conf-fig" htmlFor={`${id}-r`} data-none={value === 0 || undefined}>
            {value === 0 ? "Not sure yet" : rand(value)}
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
            aria-valuetext={`${value === 0 ? "Not sure yet" : `${value} rand`}. ${tier.title}`}
            style={{ "--v": (value / MAX) * 100 } as CSSProperties}
            onChange={(e) => setValue(Number(e.target.value))}
          />
          <div className="range-ends" aria-hidden="true">
            <span>Slide to your budget</span>
            <span>{rand(MAX)}+</span>
          </div>
          <div className="tier">
            <h3>{tier.title}</h3>
            <p>{tier.desc}</p>
          </div>
        </div>

        <div className="msg">
          <div className="bubble">
            <p>
              Hi Hamdaan,
              <br />
              {budget}
            </p>
            <label className="sr-only" htmlFor={`${id}-t`}>
              What should run itself?
            </label>
            <textarea
              ref={box}
              id={`${id}-t`}
              rows={3}
              maxLength={LIMIT}
              placeholder={PLACEHOLDER}
              value={need}
              aria-describedby={`${id}-c`}
              onChange={(e) => setNeed(e.target.value)}
            />
            <p className="bubble-count" id={`${id}-c`} data-show={left <= 60 || undefined}>
              {left === 0 ? "That is the limit. Finish it in WhatsApp." : `${left} left`}
            </p>
          </div>
          <WaLink className="btn btn-go" text={message}>
            <WaIcon />
            Send this on WhatsApp
          </WaLink>
          <p className="msg-foot">
            <span>I reply the same day.</span>
            <a className="link" href={mailUrl("A project for Alqode", message)}>
              Email it instead
            </a>
          </p>
          <p className="note">The figures are a rough guide. We agree the price before I start.</p>
        </div>
      </div>
    </section>
  );
}
