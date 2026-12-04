# CLAUDE.md, alqode.com

Rules and current state. Read this first, all of it, then `DECISIONS.md` (what and why, and the REJECTED list) and
`LEARNINGS.md` (every mistake and its lesson). These three files are the memory of the project.

Last updated 2026-12-04, close of the v6 session. **This repository is public: no secrets, no private client detail.**

## 1. Where things stand

- **Live: v6.1** on https://www.alqode.com since 2026-12-04 (`main`, pushed straight live at his request: "we just push live
  now", no more preview links). v6.1 = particles, chrome, through the o, card, spiral, "Yours is next" and the dive through the
  o. The spiral was made smooth on Android the same day (his S22 Ultra found the lag). Work happens on `main` now.
- **Rollback:** v6.1 before the spiral fix is 3592593, v5.1 is 3c46bea, v5 is 3c062c2, v4 is c7f2e92, or the previous deployment in Vercel. About a minute.
- Old playbooks are in git: `git show 4c0ad08:CLAUDE.md` (v4), and this file's history.
- **Blender 5.3 is installed and connected (2026-12-04, session 7).** Official Blender Lab connector, proven end to end; first
  Cycles render of the real wordmark is `.qc/raw/blender/proof-wordmark-cycles.png` (28 s on the RTX 3050). Section 9.

## 2. Open work, in order

1. ~~Connect Blender~~ (connected and proven 2026-12-04). Claude Code needs one restart (`/exit`, `claude --continue`) for the
   Blender tools to appear natively; until then `.qc/tools/blender/mcp_check.py` drives the connector directly.
2. **NOW: his phones on the live site.** He checks the spiral on the S22 Ultra again and pastes `alqode.com/?fps=1` numbers from
   both phones. Still missing: real-phone frame rates for the opening, the spiral and the dive.
3. (done 2026-12-04) **He looks at v6** on his iPhone. Best path: push `v6-loop` as a branch (not `main`) so Vercel builds a private preview
   address he can open anywhere. Pushing a branch is still a push: ask, naming the branch. Then collect ALL his edits.
3. **Raise the 3D craft with Blender** where it shows most: share image and case images rendered in Cycles; a modelled chrome
   wordmark, ID card, clip and lanyard exported as GLB for three.js; real materials. Keep three.js for anything that moves
   with a finger. Every model must stay light on a phone (budget it, measure it).
4. **Real-phone numbers.** `alqode.com/?fps=1` (or the preview address): scroll once, press Copy, he pastes it. Tune from that.
5. **Weight.** v5.1 live is 270 KB / 297 after the footer tap; the limit he set is 267 / 294; v6 reads 259 / 289 on localhost,
   which is about 9 KB less than live (analytics). Weigh v6 live and get under the limit.
6. **Length.** v6 is 9.2 phone screens (v5.1: 6.6). He hates long scrolls but asked for the loop and the spiral. Watch his reaction.
7. **Unused files** `sections/hand.tsx` and `sections/configurator.tsx` are no longer imported. Deleting needs his yes.
8. **Content** he will not supply: no client quotes, no results, no price. He prefers attitude and craft over content (2026-12-03).

## 3. The goal and the bar

A business owner opens the link from WhatsApp on a phone. In 5 seconds they know what he does, in 30 they believe he is
good, and messaging him feels obvious. It shows his character and craft; it is not a catalogue. He wants people to think
"this person can create". Level: Awwwards Site of the Day (Design 40, Usability 30, Creativity 20, Content 10; a Site of the
Day on 2 Dec 2026 scored 7.61). My own scores for v6 on this PC: design 9.1, usability 8.6, creativity 9.4, content 7. He
believes the ceiling is held back by tools (no Blender, little research reach). Raise it with real 3D craft, not decoration.

## 4. Hard rules

- Ask before: spending money, accounts, contacting anyone, deleting anything, upgrading the framework.
  A yes covers only what it names. Free tools: he said on 2026-12-03 that downloading what is needed is fine; still say
  what was added and why. Read anything outside before installing it, and turn off its telemetry.
- Pushing to `main` publishes the site. Since 2026-12-04 he wants finished, tested work pushed straight live (no preview, no
  question first); say what went live. Deleting, spending, accounts and contacting anyone still need his yes.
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
| 5 | Spiral | five projects and their screens on a corkscrew; scroll or drag turns it, the room takes the colour, distance is fog | `sections/spiral.tsx` |
| 6 | Yours is next | "Now let's do yours." Five Blender objects, one per project (boba, ring, trophy, bell, stamp), around the empty emerald glass "o". Flick or throw them (phone), knock or throw them (mouse), tap one for its project and case link, tap the floor and they hop. One WhatsApp button, one slim footer line | `sections/yours.tsx`, `yours/scene.ts` |
| 7 | Loop | scroll on: the camera dives into the o. Its opening is a real hole in the canvas; behind it the opening of the page gathers itself, so the end is the start to the pixel and `turn()` jumps to the top | `yours/scene.ts` `dive()`, `turn()` in `hero/hero.tsx` |
| + | Bar | Work, Contact, Message me. Steps aside at the opening and the last section | `site/bar.tsx` |
| + | Cases | `/work/[slug]`, card grows into the page (View Transitions) | `app/work/[slug]`, `site/view-nav.tsx` |
| ? | Read-out | `/?fps=1`, hidden, separate download | `site/fps.tsx`, `site/fps-panel.tsx` |

Projects in order: Bochi Croffle (his own cafe, first), Tiffany's Jewellers, Trophy SA, Masjid Notify, FAIDA. All text about them is in `src/lib/work.ts`; contact details and messages in `src/lib/site.ts`.

### Hero timeline (v = screens of scroll, 0 to 2.55; `LENGTH` in hero.tsx must match `.hero` height in globals.css)
copy out .05 to .23, condenses .10 to .54, beat text in .19 to .32 and out .66 to .82, braces .42 to .64, portal .70 to 1.54,
face hand-over 1.515 to 1.575, badge pulls back 1.62 to 2.12, words 2.08 to 2.32. `?p=0..1` freezes it (p = v / 2.55).

### How the hard parts work
- **One fixed stage:** `.hero-stage` is fixed to the screen and the page slides over it. `data-zone` says who is using it: hero,
  loop or off. Sections that must hide it need a background and `z-index: 1`. The last section is transparent on purpose.
- **The last section (yours/scene.ts):** its own small WebGL canvas, sticky, as tall as the stage (lvh). Objects carry a material
  number per corner; the shader reads that material's lit sphere from `public/yours/light.webp` (rendered in Blender), so
  they look like Cycles for almost nothing. Floor reflections are the same meshes mirrored. Own physics, about 120 lines:
  slide, knock, hop, rock like weighted toys; the play area is the floor that is on screen (a trapezoid). Draws only while
  something moves. Fingers: decided on the first 5 px, a swipe up scrolls, any other pull on an object takes it.
- **The hole:** a disc in the o writes transparent pixels (NoBlending), so the hero stage behind shows through. The dive camera
  rises over the o, then descends in log space; the view offset moves the o onto the opening's word (`.hero-mark`). When the
  hole covers all four screen corners, the canvas hides itself. A 22svh pause (`.yours-rest`) comes before the dive.
- **Blender pipeline:** `blender -b --factory-startup --python scripts/blender/yours_export.py -- mesh|light` writes
  `public/yours/objects.bin.gz` (planar, delta-coded, 29 KB) and the light sheet tiles; `yours_still.py` renders the stills,
  converted with Pillow to `public/yours/still-*.{avif,webp}`. `props.py` models the five objects in code; `studio.py` is the
  shared studio. The page and the stills share one camera (`CAM` in yours_export.py; phones zoom 1.14).
- **Loop:** the end of the page is the opening to the pixel, so `scrollTo(0)` cannot be seen. Phones ignore a jump while gliding, so
  it waits for rest. Lenis answers the `loop-top` event.
- **Spiral:** 30 places, 8 to a turn, worked out modulo its length. Extra cards are only added when someone comes near.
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

### Numbers (this PC only, never a phone)
- **v5.1 live:** Lighthouse home 83 to 93 (noisy), accessibility 100, best practices 100, SEO 100, main content 2.2 to 2.3s, case
  pages 99 to 100. JavaScript 270 KB, 297 after the footer tap.
- **v6.1 localhost (the new end, 2026-12-04):** 30 of 30 size rows; 17 of 17 hands-on rows (`yours-touch.mjs`: throws, swipe-up
  scrolls, tap label and link, floor hop, WhatsApp text, mouse knock and throw); dive and loop at 390x844, 360x640, 768x1024,
  844x390, 1440x900 all end at scrollY 0 with no errors; WebKit live; keyboard, reduced motion, no JS, no WebGL pass.
  JavaScript 256 KB at load, 269 after reaching the last section. 8.35 phone screens (v6 9.2). Lighthouse home 80 (one run,
  noisy), cases 96 and 99, accessibility 100, SEO 100.
- **v6.1 on the Vercel preview (closest to live, analytics included):** 17 of 17 hands-on rows, dive and loop clean, JavaScript
  265 KB at load (limit 267: only 2 KB to spare) and 278 after the last section (limit 294).
- **v6 localhost:** 30 of 30 size rows clean; footer, mouse, card pull, spiral, contact, loop (wheel and swipes), keyboard,
  reduced motion, no JavaScript, no WebGL, network address and WebKit all pass. Lighthouse 82 to 91 (noisy), accessibility 100,
  SEO 100, best practices 96 (a local-only 404). Main content 2.7 to 2.8s simulated, 0.74 to 1.1s in the throttled test.
  JavaScript 259 KB, 289 after the footer tap (about 9 KB under what live will read).
- This PC's Lighthouse varies by 300 ms of blocking time between identical runs. Compare live and local in the same hour.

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

## 9. Skills and tools

Read the one a step needs, not all. frontend-design (direction), impeccable (critique, adapt, polish), taste-skill
(pre-flight list at its end), emil-design-eng (timing), humanizer and stop-slop (words). His sales thinking skill is
`coreyhaines31/marketingskills`, skill `marketing-psychology` (starred; read with `gh api`, not installed).

**Installed this session:** Playwright WebKit (`node .qc/tools/webkit.mjs`). It has no toolbar and no real fingers, draws the
variable font thin, and shows WebGL black in screenshots (the tool reads the canvas instead). It caught two real faults.

**Blender (installed 2026-12-04, he left the choice of tools to me):**
- Blender 5.3.0 portable, checksum checked: `%USERPROFILE%\tools\blender-5.3.0-windows-x64\blender.exe`. No admin install.
- uv 0.13.12 via winget: `%LOCALAPPDATA%\Microsoft\WinGet\Packages\astral-sh.uv_Microsoft.Winget.Source_8wekyb3d8bbwe\uv.exe`.
- Connector: the OFFICIAL Blender Lab one, not the community `ahujasid/mcp-for-blender` our old notes named (see LEARNINGS,
  Blender). Source at `%USERPROFILE%\tools\blender_mcp` (tag v1.0.3), add-on `mcp` 1.0.3 installed and enabled in Blender.
  Registered in Claude Code as `blender`, local scope (private, in `~/.claude.json`, never in this repo). No telemetry exists.
- **To use it:** open Blender with online access for that session only:
  `blender.exe --online-mode <file.blend>`. The add-on listens on 127.0.0.1:9876 one second after start. Tools: run Python,
  scene and object summaries, window and area screenshots, viewport render, background Blender for a file, docs search.
- **Background renders (the workhorse, repeatable):** `blender.exe -b --factory-startup --python <script.py> -- <args>`.
  Scripts live in `.qc/tools/blender/`; `proof.py` reads `public/hero/wordmark.bin.gz` and renders the chrome word.
  Scripts that make site assets should move to `scripts/blender/` (tracked) when they become real.
- Cycles uses OptiX on the RTX 3050 (6 GB). The HIP warning in the log is harmless (that is for AMD cards).

**Also available:** Higgsfield (paid credits, his yes first; no generated face), chrome-devtools and Playwright MCPs, context7
for current docs. The 21st.dev server in `.mcp.json` lost its key (December). `RESOURCES.md` is an old inventory (June 2026).

## 10. How to be better every session

1. Wake up properly: memory, these three files, `.qc/README.md`, then look at the live site with the tools before speaking.
2. Say back what he asked in one line. Show the whole system as a small diagram before building something new.
3. For taste work make two or three different kinds privately, kill the weak, show the best. Judge where he will see it.
4. Prove with tools on localhost, the network address, WebKit and live. Count rows, look at the pictures.
5. Be your own harshest reviewer: name what is weak before he does, and correct yourself the moment a number was wrong.
6. Write every surprise into LEARNINGS.md the moment it happens, not at the end. Keep this file's section 1 and 2 true.
7. End with: what works, how it was proved, what is weak, honest scores, one clear question.
