# CLAUDE.md, alqode.com

Rules and current state. Read this first, all of it, then `DECISIONS.md` (what and why, and the REJECTED list) and
`LEARNINGS.md` (every mistake and its lesson). These three files are the memory of the project.

Last updated 2026-12-11, session 10 (v8 live; sketch F "hold the o" filmed, waiting for his go). **This repository is public: no secrets, no private client detail.**

## 1. Where things stand

- **Session 10: the engine is decided and sketch F is filmed (nothing built, nothing live).** Field engine (one shader that
  marches a ray into the 2D shape pushed out into a slab with a rounded edge) beat the guide's mesh engine on an emulated S22:
  6 KB against 179 KB, 60 fps through the morph against 40 (the mesh rebuilds every frame of a morph), no start freeze.
  Sketch F: one verb, HOLD (the o's own edge is the progress ring; hum, ticks, click, a note per craft), satin brushed face
  and polished edge, studio that follows the tilt, glints-only glow and grain, five crafts each with its own move (bag drops,
  braces spring, shackle snaps, ball bounces), holding the empty o flies the camera through it into the work. Film: OneDrive
  "alqode sketches", `hold-the-o.mp4` (15.4 s, 1080 x 1920, with sound). Code `.qc/sketch/f/`, tools `film-f.mjs`,
  `engine-bench.mjs`, `engine-look.mjs`. Full story in DECISIONS, session 10.
- **Live: v8, "the loose o"** (80d2dff, 2026-12-05). Home: dust forms {alqode} in chrome; the o falls out onto "I design it.
  I build it." and can be thrown; every swipe or tap spins the o to the next thing he does (websites, online stores, design,
  software, automations, integrations, security, animation), each shown by the o doing it; the last spin lands empty: "Now
  let's do yours." `/work`: every o is a door, one world per client in its colour, zooming through the o in each name.
- **How it came about:** he watched three filmed sketches, chose the loose o and redirected it ("spin into things that I do",
  work as its own section). His go: "let's get started with this one". Full story in DECISIONS, session 9.
- **Proven on this PC, local and live:** emulated S22 (4x slower processor): throw, crafts, yours and the work zooms at 60 fps;
  the only freeze is the 3D starting (one task of about 150 ms). Live JavaScript: home 114 KB at load, 262 total; work 114
  and 274 (limits 267 and 294). No sideways overflow at 360x640, 390x844, 844x390, 1440x900; no errors; works without WebGL
  (crafts drawn flat in rings), without JavaScript (words, still logo, rings) and with reduced motion; the keyboard walks
  every step. **Not yet on his phones.**
- **Rollback points:** v6.1 e7727f6 (the commit before v8), v5.1 3c46bea, or a previous Vercel deployment.
- **He pushes live directly now** ("we just push live now"): finished, tested work goes to `main` without a preview. Say
  what went live. Deleting, spending, accounts and contacting anyone still need his yes.
- **This PC runs short of memory** (0.5 to 1 GB free of 16: many Claude windows, Antigravity, about 120 Node processes).
  Claude Code stops background servers when memory runs low; run servers inside one command and stop them after.
- Blender 5.3 is installed and connected (section 9). Old playbooks are in git: `git show 4c0ad08:CLAUDE.md` (v4).

## 2. Open work, in order

0. **Sketch F "hold the o" (2026-12-11), waiting for his go after he watches `hold-the-o.mp4` on his phone.** If go: rebuild
   the home on the field engine (`.qc/sketch/f/f.js` is the start: one canvas, no three.js, no word file), all eight crafts
   (gear, links and nib shapes exist), the open into /work as one move, the dust kept. Before building: the hint flicker at
   the open, a reduced-motion and no-WebGL version, the step-down (glow off, lower pixel ratio) under 40 fps, iOS sound
   respecting the silent switch, and a mute toggle. Then the phones decide.

1. **His phones on v8.** iPhone 12: `alqode.com/?fps=1`, swipe to the end, Copy, paste (parts: opening, rise, crafts, yours,
   work). S22 Ultra: he runs `! winget install --id Google.PlatformTools --exact`, Developer options, USB debugging, plug in,
   then `adb forward tcp:9222 localabstract:chrome_devtools_remote` and `PHONE=1 SWIPE=0.75 node .qc/tools/phone-trace.mjs s22`.
   Write the performance budget (section 4) from those numbers. Nothing is "smooth" until his phones say so.
2. **His words on the crafts.** The lines are my drafts ("Logos with attitude.", "Written from scratch. Never a template.",
   "Shops that never close.", "Paperwork that does itself.", "Your tools, finally talking.", "Locked down from day one.",
   "Motion that stops the thumb."). He named coding, software, integrations, design, logos, animation and "cyber"; stores,
   automations and security come from his real work and his "cyber". Games (Croffle Tower) is ready to add if he wants.
3. **Weak points to fix:** the 3D start (about 150 ms on an emulated S22), the word file (140 KB), text soft mid-zoom on /work
   (worlds are canvas pictures), the o is small while thrown (36 px), the craft text passes over the o while swiping.
4. **Instagram:** a 9:16 film of v8, frame by frame (`.qc/tools/film-sketch.mjs` pattern; each craft can be its own clip).
5. **Share image and case images** in the v8 style (the preview is still v5's "Through the O").
6. **Unused files** (deleting needs his yes): v6.1 (`components/hero/`, `sections/spiral.tsx`, `sections/yours.tsx`,
   `components/yours/`, their CSS), older (`sections/talk.tsx`, `hand.tsx`, `configurator.tsx`, `site/footer.tsx`,
   `site/gravity.ts`), v7 (`components/table/`, `public/table/` except `faida-screen.webp`, which v8 uses). Frame folders in
   `.qc/raw/film/` (about 360 MB, local only).
7. **Content** he will not supply: no client quotes, no results, no price. Attitude and craft over content.

## 3. The goal and the bar

A business owner opens the link from WhatsApp on a phone. In 5 seconds they know what he does, in 30 they believe he is
good, and messaging him feels obvious. It shows his character and craft; it is not a catalogue. He wants people to think
"this person can create". Level: Awwwards Site of the Day (Design 40, Usability 30, Creativity 20, Content 10; a Site of the
Day on 2 Dec 2026 scored 7.61; from 15 Nov to 4 Dec 2026 winners scored 7.26 to 7.51). **Score on the jury's scale, never
on a private one:** the 9s given for v6 were on my own scale and misled him. My jury-scale guess for v6.1 was about 7.5; his
phones said otherwise (not right, laggy). Usability (30%) includes smoothness on a phone: a lagging page cannot win.

**What the winners share (researched 2026-12-04):** one world carried from the first screen to the last ("the medium as the
theme": VHS for Arc's Portfolio, a print shop with a press and a lanyard for Carter Ogunsola, analog textures for Garcy
Studio), designed page transitions, a designed 404. A lanyard badge is now a seen trope (Carter Ogunsola, SOTD 19 Nov 2026).

## 4. Hard rules

**Performance budget (new, 2026-12-04; tighten it with real-phone numbers):**
- One WebGL canvas for the whole page, one render loop, one scene graph. Never two WebGL scenes at once.
- 60 frames a second while scrolling on his Galaxy S22 Ultra (Android Chrome) and his iPhone 12 (Chrome on WebKit). Measured on
  the phones, not this PC. This PC's RTX 3050 says nothing about a phone.
- No CSS 3D with dozens of layers, no big blurred shadows on moving layers, never animate an inherited CSS variable on many
  elements. Write to the DOM only what changed. Stop every loop when nothing moves.
- Pixel ratio capped (2 at most, lower under load). Lighting baked in Blender wherever the light does not move.
- JavaScript: no more than 267 KB at load and 294 in total (measured live; local reads about 9 KB less).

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

## 5. v8, the live page (src/components/o, src/components/work)

- **Home** (`o/home.tsx`, `o/scene.ts`, `o/crafts.ts`): one fixed canvas behind steps of one screen each (html.oh-snap snaps
  to them). Scroll is counted in steps: 0 opening, 1 to 8 the crafts, 9 yours. The 3D word comes from `public/o/word.bin.gz`
  (baked by `.qc/tools/bake-o.mjs` from `.qc/sketch/bake.js`: int16 positions, int8 normals, the o at more detail and with its
  back, the other letters without). Light: my own studio built in code and turned into reflections (no light map file).
- **The o:** falls after the word forms if nobody has scrolled; 2D physics in document pixels with the text lines as floors
  (measured from the DOM); a handle (`.oh-grab`) follows it for throwing. Scroll lifts it into the window; each step turns it
  half a turn; the craft in its counter is a 512 px canvas painted only while it animates. The loop sleeps when nothing moves.
- **/work** (`work/doors.tsx`, `work/doors-scene.ts`): six worlds drawn once to canvases; each world's o sits where its
  letter o was (Bochi, Trophy, Notify; Tiffany's "store", FAIDA "forms"); the next world shows through it; one step zooms in.
- **Modes:** no WebGL: crafts painted flat in rings, /work as plain HTML. No JavaScript: words, the still logo (inline SVG),
  rings. Reduced motion: no dust, no fall, the o turns in whole steps.
- v7's description: `git show 7aa1534:CLAUDE.md` section 5 (v6.1) and `git show fddbdf2:CLAUDE.md` (v7).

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
- **He judges by feel, on his phones, in motion.** A page that passes every test on this PC can still be "not right" and
  "laggy" in his hand. Pictures on a PC monitor and contact sheets are not his view. Get his phones into the loop early.
- His phones: iPhone 12 (Chrome, Apple's engine) and Samsung Galaxy S22 Ultra (Android Chrome). Android found lag iOS hid.
- He gives the problem, not the fix, and wants it invented better than he imagined. He said "go" fast when the plan was clear
  and visual (stills with the words laid on top, at phone size).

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
  Site pipelines live in `scripts/blender/` (tracked): `studio.py` (render setup, studio light from a Poly Haven light map seen
  only in reflections, fading reflection floor, soft light bars, the wordmark from the SVG with real bevels), `props.py` (five
  objects modelled in code), `yours_export.py` (light geometry + lit-sphere material sheet for three.js), `yours_still.py`.
  Experiments live in `.qc/tools/blender/` (`kind_*.py`, `mock.py` lays the page's words over a 1170x2532 render).
- Free studio light maps (Poly Haven, CC0) are in `.qc/raw/hdri/` (studio_small_09, studio_small_08, brown_photostudio_02,
  photo_studio_loft_hall). gltf-transform was approved (free) but not needed yet: our own compact format was smaller.
- What Blender can do for the web that we have not used yet: bake lighting into textures (Cycles light at almost no phone
  cost), shape keys and baked rigid-body animation exported as data, real modelling (not code primitives) for hero objects.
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
7. End with: what works, how it was proved, what is weak, honest scores (jury scale), one clear question.
8. **Design the whole page as one world before any section.** Session 6 and 7 invented section by section; the result read
   as a collage. Write the world, the material language and the camera path first, then fit the story into it.
9. **Set the performance budget before the design, from real phone numbers.** Design to the budget, not the PC.
10. **Get his phones into the loop on day one** (USB debugging for the S22, ?fps=1 for the iPhone). Never call smoothness
    proven without them.
11. **Research reach:** look at the winners' live sites in the browser (scroll them, read their tech), not only their
    Awwwards pages. Research the craft (how the best do baked lighting, single-canvas scroll worlds, mobile budgets).
12. **Keep him in the chat, not in dialogs:** report in chat, ask in plain text with numbered options (the question box hid an
    update once).
