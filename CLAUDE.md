# CLAUDE.md, alqode.com

Rules and current state. Read this first, all of it, then `DECISIONS.md` (what and why, and the REJECTED list) and
`LEARNINGS.md` (every mistake and its lesson). These three files are the memory of the project.

Last updated 2026-12-02, end of the v5 build session. **This repository is public: no secrets, no private client detail.**

## 1. Where things stand

- **v5 is live on https://www.alqode.com** since 2026-12-02. `main` is at 3c062c2. Local branch `v5-portfolio` is ahead
  by docs commits only.
- **Rollback:** v4 is c7f2e92, or pick the previous deployment in Vercel. About a minute.
- **The next job is in section 2.** Hamdaan will give a list of responsiveness edits from his phone first.
- The old v4 playbook (the previous 50 KB version of this file) is in git: `git show 4c0ad08:CLAUDE.md`. Everything
  still useful from it is carried into these three files.

## 2. Open work, in order

1. **Wait for Hamdaan's phone edits.** He tested the live site on his phone and has many, mostly responsiveness. Collect
   all of them before building. **His phone is an iPhone 12** (390x844, about 390x664 visible in Safari). He describes
   problems in words and does not send screenshots: reproduce them yourself.
2. **The WhatsApp share image. He called it disgusting.** First find out which picture he saw: WhatsApp caches by
   address, so it may have been the old v4 image (fallback font, green text). Check what the live tag serves, then ask
   him in words: his face, or green writing? Or have him send `https://www.alqode.com/?v=3`. Either way, replace the current one
   (`public/share/home.jpg`, a flat collage of braces, ID card and headline): treat that KIND as rejected. Make three
   genuinely different kinds from real renders of the real scene, not HTML collages. Judge each at 300px wide, in a
   square crop, in a WhatsApp chat and a WhatsApp Status, before showing the best two. Publish under a new file name
   so no cache can serve the old one. Case images need the same standard.
3. **Footer gravity, the real thing.** He wants to grab a piece, throw it across the whole screen, and have it fall back
   down. Today the pieces live inside the footer's own box (walls at its edges, `overflow: hidden`), so a throw stops at
   the footer. Needed: pieces move to a fixed layer over the whole screen, walls at the screen's edges, real throw speed
   taken from the last tenth of a second, weight and bounce you can feel, big easy grab areas, page scroll still works
   from empty space, links still open on a tap, "Put it back" always reachable, safe on rotate and resize.
4. **Real-phone numbers.** Nothing has been measured on a phone. Build a hidden `?fps=1` read-out (frames a second,
   resolution, particle count, slowest frame) so he can read it out, then tune from evidence.
5. **iPhone and Safari have never been tested, and his phone is an iPhone 12.** Main suspect for his edits. Playwright's
   WebKit is not installed (ask first, it is free). Suspects already known: Low Power Mode caps pages at 30 frames a
   second and `scene.ts` reads any frame over 24 ms as a struggling phone and cuts quality; tilt needs a permission tap on
   iOS so it is off there; View Transitions need a recent Safari; svh, lvh and the bottom bar behave differently.
6. **Content is the weakest area.** Missing: real client words with permission, any measured result, the true starting
   price and the slider's steps, an honest reply time. Never invent them.
7. **Cape Town first.** He wants Cape Town clients. Titles, descriptions and copy barely say what a Cape Town owner
   would search for.
8. **Then he starts posting** the link on WhatsApp Status. Finish with a posting check: link previews on a real phone,
   every case link, WhatsApp buttons, analytics.

## 3. The goal and the bar

A business owner opens the link from WhatsApp on a mid-range Android phone. Within 5 seconds they know what he does,
within 30 they believe he is good at it, and messaging him feels like the obvious next step. The site shows his
character and craft; it is not a catalogue. Short page. Level: Awwwards (Design 40, Usability 30, Creativity 20,
Content 10; a Site of the Day on 2 Dec 2026 scored 7.61). Own score at close: 8.5, 8, 9, 6.5, so 8.3.

## 4. Hard rules

- Ask before: spending money, accounts, contacting anyone, pushing, deploying, deleting anything, installing tools,
  upgrading the framework. A yes covers only what it names.
- Pushing to `main` publishes the site. Ask with the exact target every time.
- No claim goes on the page unless Hamdaan confirmed it or a visitor can check it.
- Voice is "I". Plain South African English. Prices in rands. Brand is {alqode} or Alqode.
- Never in visible copy: em dashes, the word "studio", the two-letter abbreviation for artificial intelligence,
  invented metrics, fake live status.
- Never copy a reference. He gives a vibe for the level; invent the thing.
- His photo: no generated or altered face without his yes.
- Leftover images in `public/images` and unused npm packages stay (his choice, 2026-12-02). Some leftover images hold
  private client detail: never use them in new work.
- `.mcp.json` holds a key. Never print or commit it.

## 5. The page, top to bottom

| # | Section | What it does | Files |
|---|---|---|---|
| 1 | Opening | 90 000 particles spell {alqode}; a finger or mouse scatters them, springs bring them back. Headline "Websites that do the work.", one line, two buttons | `hero/hero.tsx`, `hero/scene.ts` |
| 2 | Solid | scroll packs the dust into chrome, braces light emerald, "Every layer. Built to earn." | same |
| 3 | Portal | camera flies through the "o", his face framed in the ring grows to fill the screen | same |
| 4 | ID card | the photo shrinks onto a card on a lanyard; swing it sideways, tap to flip | `hero/lanyard.ts` |
| 5 | Pick a card | five projects as a hand of cards; slide, the room floods with that colour, tap opens the case | `sections/hand.tsx` |
| 6 | Budget | slider plus one text box write the WhatsApp message live | `sections/configurator.tsx` |
| 7 | Footer | tap it and everything loses gravity | `site/footer.tsx` |
| + | Bar | Work, Budget, Message me. Bottom on phones, top from 768px | `site/bar.tsx` |
| + | Cases | `/work/[slug]`, card grows into the page (View Transitions) | `app/work/[slug]`, `site/view-nav.tsx` |

Projects in hand order: Tiffany's Jewellers, Trophy SA, Bochi Croffle (his own cafe, opens in front), Masjid Notify,
FAIDA. All text about them is in `src/lib/work.ts`; contact details and messages in `src/lib/site.ts`.

### Hero timeline (p = scroll progress, 0 to 1 over 300lvh of scroll)
copy fades .03 to .10, condenses .05 to .25, braces .22 to .32, beat text .20 to .40, portal .36 to .64, face hand-over
.635 to .655, shrink to card .69 to .85, words .84 to .93. `?p=0..1` freezes it for screenshots.

### How the hard parts work
- **Particles:** one 300x300 half-float texture holds offset and speed per particle; one pass updates it. `REST` says
  where each one lives, `FRONT` says where metal has formed. Mesh and dust share `FRONT`, so nothing pops. Tune the look
  with `uShare` (how many sit on the word), `uSpread`, `uGain`, and the idle hand near "ghost".
- **Portal:** a disc in the "o" draws the photo in screen space, so at the end it lines up exactly with the HTML photo.
- **Geometry:** `node scripts/bake-wordmark.mjs 170` writes `public/hero/wordmark.bin.gz`.
- **Stills:** `public/hero/mark-*.{avif,webp}` are screenshots of p=0. Re-bake after any change to the opening.
- **Modes:** reduced motion, no WebGL and no JavaScript show the same content as plain stacked screens (`.still`).
- **Loading:** words first, 3D starts after load and idle or on first touch. Scene drops resolution, then particles, if
  frames are slow.

## 6. Stack and commands

Next.js 14.2 (App Router), React 18, TypeScript, Tailwind only for its reset, one stylesheet `src/app/globals.css`
(tokens first), plain three.js 0.171, Lenis for mouse wheel only, matter-js 0.20 loaded on the footer tap. One typeface,
Space Grotesk. Ground #060708, ink #eceef2, emerald #10b981, ember #ff9742 (rare), paper #eceef2.

```
npm run dev                                  # dev server
npx tsc --noEmit && npm run lint             # must be clean
npm run build && npx next start -H 0.0.0.0 -p 3100   # what to test
```
**OneDrive corrupts `.next`** (EINVAL or EBUSY): stop only this project's server, `rm -rf .next`, rebuild.
Hosting: Vercel, push to `main` deploys. Canonical host is `https://www.alqode.com` and must match Vercel's primary
domain, or the share image redirects and breaks. Repo owner is a personal GitHub account.

## 7. Test tools, use them

`.qc/` (local only, not in git) holds every test script, 34 MB of raw captures and renders, and the v4 "before"
captures. Read `.qc/README.md`. Run against localhost, the network address AND the live site
(`URL=https://www.alqode.com/ node ...`). Look at screenshots with your own eyes before calling anything working.

### Numbers at close (live site, this PC)
Lighthouse 94 / 100 / 100 / 100. Main content 2.0s on a throttled phone (v4: 6.4s). Layout jump 0. JavaScript 267 KB
compressed, 294 after the footer tap (v4: 522). Slowest tap 112 ms at 4x slowdown. Case pages 2.4 to 2.9s in
Lighthouse's strictest estimate. 7.2 phone screens long.

## 8. How to work with Hamdaan

Founder, not an engineer. He directs by voice notes, so read for meaning: transcripts mangle words. He reviews with
fresh eyes and wants you to invent the fix and add your own improvements on top. Decide and recommend one path. Short
plain messages, answer first, what works, how it was proved, what is weak. Never "done" or "perfect".
- **Two-strike rule:** a taste section rejected twice means the KIND is wrong. Change the object, not the paint.
- **Divergent first:** make two or three different kinds privately, kill the weak ones, show the best one or two.
- **Be the first reviewer.** He is the second.
- Strong still composition before motion. One dominant thing per screen. No decoration to rescue a weak idea.
- What he likes: things you can touch and play with, real physics, colour, short pages, short plain descriptions,
  his character. What he dislikes: slideshows, rosters, lists, long scrolling, anything that looks templated or like a
  collage.

## 9. Skills

Read the one a step needs, not all. frontend-design (direction), impeccable (critique, adapt, polish), taste-skill
(pre-flight list at its end), emil-design-eng (timing), humanizer and stop-slop (words). `RESOURCES.md` is an old
inventory (June 2026); the 21st.dev server in `.mcp.json` was not authenticated in December.
