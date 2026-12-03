# CLAUDE.md, alqode.com

Rules and current state. Read this first, all of it, then `DECISIONS.md` (what and why, and the REJECTED list) and
`LEARNINGS.md` (every mistake and its lesson). These three files are the memory of the project.

Last updated 2026-12-03, phone session. **This repository is public: no secrets, no private client detail.**

## 1. Where things stand

- **Live: v5**, on https://www.alqode.com since 2026-12-02, `main` at 3c062c2.
- **Built and tested locally, not live: v5.1** on branch `v5-portfolio`. Fast-forward of main. It needs his named yes.
- **Rollback:** v5 is 3c062c2, v4 is c7f2e92, or pick the previous deployment in Vercel. About a minute.
- The old v4 playbook is in git: `git show 4c0ad08:CLAUDE.md`.

## 2. Open work, in order

1. **His yes or no to putting v5.1 live**, and which share image (through the o, recommended, or pick a card). The second one
   is `.qc/raw/alqode-pick-a-card.jpg`; swap it in under a new file name if he prefers it.
2. **Real-phone numbers.** `alqode.com/?fps=1` on his iPhone 12: scroll once, press Copy, he pastes it. Tune from that. Never
   call it smooth from this PC.
3. **Apple's engine is still untested here.** Playwright's WebKit is not installed (ask first, free). His phone is the test.
4. **Content:** client words with permission, any measured result, a true starting price. Asked once, not answered, so off the
   page. Confirmed: he replies the same day. Never invent.
5. **Hosting plan:** unchecked which Vercel plan he is on. The repo stays public (his choice, 2026-12-03).
6. **After it is live:** run the tools on the live site, then the posting check (preview on his own phone with `?v=`, every case
   link, every WhatsApp button, a line for his Status).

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
| 4 | ID card | photo, card and strap pull back as one picture; pull it (elastic strap), tap to flip, swipe up scrolls | `hero/lanyard.ts` |
| 5 | Pick a card | five projects as a hand of cards; slide, the room floods with that colour, tap opens the case | `sections/hand.tsx` |
| 6 | Budget | slider starts unset; you type inside the WhatsApp bubble that will be sent | `sections/configurator.tsx` |
| 7 | Footer | tap it, pieces drop onto the screen (position: fixed), throw them anywhere, no tilt | `site/footer.tsx` |
| ? | Read-out | `/?fps=1`, hidden, separate download | `site/fps.tsx`, `site/fps-panel.tsx` |
| + | Bar | Work, Budget, Message me. Bottom on phones, top from 768px | `site/bar.tsx` |
| + | Cases | `/work/[slug]`, card grows into the page (View Transitions) | `app/work/[slug]`, `site/view-nav.tsx` |

Projects in hand order: Tiffany's Jewellers, Trophy SA, Bochi Croffle (his own cafe, opens in front), Masjid Notify,
FAIDA. All text about them is in `src/lib/work.ts`; contact details and messages in `src/lib/site.ts`.

### Hero timeline (v = screens of scroll, 0 to 2.55; `LENGTH` in hero.tsx must match `.hero` height in globals.css)
copy out .05 to .23, condenses .10 to .54, beat text in .19 to .32 and out .66 to .82, braces .42 to .64, portal .70 to 1.54,
face hand-over 1.515 to 1.575, badge pulls back 1.62 to 2.12, words 2.08 to 2.32. `?p=0..1` freezes it (p = v / 2.55).

### How the hard parts work
- **Particles:** one 300x300 half-float texture holds offset and speed per particle; one pass updates it. `REST` says
  where each one lives, `FRONT` says where metal has formed. Mesh and dust share `FRONT`, so nothing pops. Tune the look
  with `uShare` (how many sit on the word), `uSpread`, `uGain`, and the idle hand near "ghost".
- **Portal:** a disc in the "o" draws the photo in screen space, so at the end it lines up exactly with the HTML photo.
- **Geometry:** `node scripts/bake-wordmark.mjs 170` writes `public/hero/wordmark.bin.gz`.
- **Stills:** `public/hero/mark-*.{avif,webp}` are screenshots of p=0. Re-bake after any change to the opening.
- **Modes:** reduced motion, no WebGL and no JavaScript show the same content as plain stacked screens (`.still`).
- **Loading:** words first, 3D starts after load and idle or on first touch. Until then a light passes through the dim
  still (`.sheen`, transforms only); `data-live` switches it off. Film it with `node wait.mjs`.
- **Quality governor (scene.ts):** judges windows of 40 frames. Cuts sharpness, then particles, only when the mean is over
  22 ms twice running; climbs back when it recovers; undoes the cuts and locks if cutting changed nothing (a capped rate).
- **Card pull (hero.tsx):** native touch listeners, decided on the first 4 px. Up scrolls, everything else takes the card.
- **Share images:** `.qc/tools/share` renders the real letters and real cards in three.js with averaged frames (true depth of
  field). `render.mjs`, then `publish.py`. Judge with `chat.mjs`. New file name every time.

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

### Numbers, v5.1 local, this PC only (not a phone)
Accessibility 100, SEO 100, best practices 96 (a local 404 for the analytics script). JavaScript 261 KB, 288 after the footer
tap (v5: 267, 294). Throttled phone: main content 0.85s, blocking 280 ms (v5 live, same test: 294), slowest tap 40 ms, layout
jump 0. 6.6 phone screens (v5: 7.5). Local Lighthouse performance 86 to 93, pessimistic here; v5 live 96 to 97. Re-measure live.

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
