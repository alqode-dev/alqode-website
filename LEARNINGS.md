# LEARNINGS

Mistakes, failed tests and surprises, with the lesson. Grouped, so the one you need is easy to find.
This repository is public: no secrets, no private client detail.

## How to work (these cost the most)
- **Test where he opens it.** The footer crashed for Hamdaan and passed every test of mine. I tested on `localhost`, which
  browsers treat as secure; he opened `http://10.0.0.102:3100`, which is not, and the tilt sensor does not exist there.
  Run every tool on localhost, the network address and the live site.
- **A go covers what it names.** A broad `git rm` took files beyond the approved cuts and had to be restored. List
  deletions, ask, then delete exactly that list.
- **Do not believe a pass line.** A chained run printed "checked" after the build had failed. Check the server answers and
  count the rows.
- **A test can lie the other way.** Synthetic scroll gestures after manual touch events reported a scroll trap that did
  not exist. Repeat in a fresh page.
- **Read the evidence before repeating the copy.** The FAIDA card claimed lead-to-calendar booking; the real workflow
  fills bank forms.
- **Old docs lie.** v4's notes said no-JavaScript was safe and accessibility was 100. Both failed when tested.
- **Check what is public before pushing.** A note about a security matter nearly went into this public repo. Search the
  unpushed history first.
- **Phone impressions must come from a phone.** "Smooth" in round 2 was on the PC.
- **Ask which phone on day one.** He uses Chrome on an iPhone 12, which runs on Apple's engine; every test was in desktop Chrome.
- **The share image was judged by me at full size as a composition.** He judged it in a chat, at thumbnail size, next to
  other people's links. Judge it there.
- Voice notes arrive mangled (responsibilities = responsiveness, grep or gravity fit = gravity, Kryptonian = Capetonian).
  Read for meaning and say back what was understood.
- Bash heredocs containing apostrophes fail in this environment. Write files with the Write tool.
- Editing a file by script makes the Write and Edit tools refuse until it is read again.

## Proven and not proven (as of the close of session 7, 2026-12-04)
- **Proven on his phones:** v5 on the iPhone 12: particles, the zoom through the o ("smooth"), the hand of cards, the budget screen,
  the footer drop. v6.1 on both phones (his words): the 3D works and the new ending works, but the page is "not looking right"
  and "lagging" when he scrolls. The S22 Ultra found spiral lag the iPhone did not.
- **Proven only on this PC (and the Vercel preview and live site, by tools):** everything else in v6.1: the card pull, the spiral,
  the five objects (17 of 17 hands-on rows with raw touches and a mouse), the dive and loop on five screen sizes, 30 of 30 size
  rows, WebKit, keyboard, reduced motion, no JS, no WebGL, the spiral fix (slow frames 95 to 27 on an emulated S22).
- **Never measured:** frame rate on either real phone. `?fps=1` exists; he has never pasted it. Real-phone profiling (USB
  debugging on the S22) has never been set up.
- **Lesson:** tools prove that things work. Only his phones prove that they feel right. A green test sheet is not "smooth".

## Session 7, the big lessons (read these first)
1. **One world beats a collection of great sections.** Six sessions added strong pieces one at a time; the page became a
   collage. Decide the world, its materials and its camera path before any section.
2. **Performance is a design decision, made first.** A 90 000 particle opening, a CSS 3D spiral and a second WebGL scene were
   each fine alone and too much together on Android. Budget the frame before designing the picture.
3. **Measure on his phones before building, not after.** Every session asked for ?fps=1 and never got it. Find a way that does
   not depend on him copying numbers: USB debugging on the S22 gives real traces on this PC.
4. **Score on the jury's scale.** Private scores of 9 made a page that was not ready sound ready.
5. **Stills judged on a PC are not his view.** Judge at phone size, in motion, on a phone.
6. **Research the tools again, even when the notes name one.** The notes named a community Blender connector; Blender's own was
   better. The same goes for every library and technique.
7. **What went well, keep doing it:** research first (Awwwards winners), three kinds as Blender stills with the words laid on
   top at phone size, kill the weak ones, show one; prove with raw touches; measure weight live; write surprises at once;
   fix faults the tools find (ghost button, sideways phone, wide play area) before he sees them.

## What this session taught about the work itself
- **His reactions are short; read them as format signals.** "A bit average" (cards) meant change the object, not the paint.
- **He values attitude over content.** Cut words; let the page show craft. Short, confident lines beat explanations.
- **He will propose a fake to fill a gap** (client quotes). Decline plainly, offer the true version in his own voice.
- **A first build of a new kind is rarely the one.** The spiral's first version read as tiles; looking at it at phone size before
  showing him saved a round.
- **The best moves made the page one story** (my name, me, my work, your name, play, my name). Look for the loop in any page.
- **Do research earlier.** This session searched the web for Vercel limits, iOS scrolling and the sales skill, but built the 3D from
  memory. Next time look at current work at the level before inventing, then invent something else.

## WebGL and the hero
- Chrome is black or grey when flat faces reflect one spot. Bend normals slightly (`uDome`) and light with a wall of
  soft-edged bars. Force flat faces exactly flat in the bake, let only the bevel curve.
- Bloom burns emerald to mint. Additive green burns to cyan: keep blue low and dim the dust as it gathers.
- **The quality cut is too quick and never recovers (measured 2026-12-02, this PC, live site).** A steady 30 frames a second,
  which is watchable, drops the canvas from 585 to 390 pixels wide within about a second and a half, then strips particles.
  One slow frame in four does the first step after about 4 seconds. Separately, phones are capped at 1.5 pixels per point,
  so an iPhone 12 (3 per point, 1170 wide) gets a 585 wide picture at best.
- Of the opening's scroll at 390x664, 33 of 51 stops show no readable words, and the first project sits 4.0 screens down.
- A picture with `srcset` reports a density-corrected size and overflows a WebGL texture. Draw it to a canvas first.
- A window drawn in screen space through a small hole shows the middle of the picture (a nose). Centre it on the hole and
  scale it with the hole.
- `fract(seed * k)` for several randoms lines up into bands. Use a hash per value.
- Dividing by a frame time of zero (a frozen scene) put NaN into the particles and baked a gold still. Clamp the time.
- Light from additive particles depends on how small the word is drawn. Scale the gain by the square of its width.
- Clear a simulation texture to zero, not to the page's background colour, or everything starts moving.
- Zoom in log space or it feels like it accelerates into a wall.
- Uncaught WebGL errors unmount the whole React page. Probe first, catch, and fall back to the still version.
- Setting a CSS variable on `<html>` every frame recalculates the whole page. Set styles on the element.
- Starting 3D right after hydration cost 910 ms of blocking time. Wait for load and idle, yield between steps.
- Headless Chrome with `channel: "chrome"` and `--use-angle=d3d11` uses this PC's real graphics card. 60 frames there says
  nothing about a phone.

## Layout and browser behaviour
- `ssr: false` on the hero caused a layout jump of 1.0. Put the space and the words in server HTML.
- `scroll-padding` for the top bar stops anchors short. Give hero anchors a negative `scroll-margin`.
- Focus inside an `overflow: hidden` box scrolls the box. Use `overflow: clip`.
- A scroll-snap rail without `scroll-padding` starts pre-scrolled and cuts the first card.
- `touch-action: pan-y` on a draggable keeps vertical scrolling alive.
- Use `lvh` for pinned stages and `svh` for what must be visible; `dvh` resizes the canvas as the bar collapses.
- **"I can't pull the card" was designed in.** The card has `touch-action: pan-y` and a strap that cannot stretch. A finger going
  down, up or diagonally gets two movement events, then the browser cancels and scrolls the page (4 of 6 directions tested).
  The old test only swung it sideways, so it passed. Test every direction a hand would try.
- **An invisible layer can eat a finger.** The hero photo stayed on top of the card at opacity 0 with `pointer-events: none`.
  Chrome then treated touches there as page scrolls and the card never got them. Use `visibility: hidden`.
- **Playwright locators hide touch faults.** Any locator call adds a blocking touch listener to the page, so a pull that fails
  for people passes in the test. Use evaluate and raw CDP touches when testing gestures (`pull.mjs`, `foot.mjs`).
- Freezing a layout before lifting pieces out of it: use exact heights. A rounded `offsetHeight` moved the page by a pixel.
- A throw measured up to the moment of release reads zero on a slow frame. Measure to the last movement, then fade by idle time.
- Custom cursors rendered everywhere appear on phones. Gate the rendering, not only the listener.
- Optional sensors and APIs: look them up on `window`. A bare name throws where it does not exist.

- **A phone's innerHeight changes as its toolbar folds.** A stored height made the loop stop 80 px short and it would never have
  come round on an iPhone. Read it every frame.
- **Do not rely on backface-visibility or on 3D depth sorting.** WebKit here showed the card's back and stacked the spiral wrongly. Swap
  the sides with `visibility` at the half turn, and give every card a `z-index` from its depth.
- A picture shrunk by WebGL without mipmaps looks pixelated until it is large. That was the face in the "o".
- Scaling an element up from a small layer blurs it. Lay it out at its largest and scale the others down.
- iOS ignores scroll writes during momentum (WebKit bug 187449). Wait for the scroll to rest.

## Performance, measuring
- Lighthouse's simulated LCP on a fast local server is pessimistic. Also run `--throttling-method=devtools`.
- v4's good LCP number was the loader's counter. Check WHICH element is the LCP.
- PageSpeed Insights without a key has a shared daily quota, often used up. Lighthouse runs from a temp folder with npx.
- The chrome-devtools server's browser profile may be locked by another session. Playwright scripts in `.qc` do not need it.

- **Local weight is not live weight.** The analytics script 404s on localhost, so a local 261 KB was really 270 KB live, and I
  reported "lighter than 267" to him before checking. Compare live with live.
- A red check on a moving pile was the test pressing the very edge of a button. Prove the cause with many runs before and after.

## Sharing
- A green picture disappears inside a green WhatsApp bubble. Judge colour in the chat, not on the desk.
- WhatsApp caches the preview by address. A new image needs a new file name, and a `?v=` on the link to test.
- `utm_source` on wa.me links records nothing.
- The canonical host must be the host that answers 200 (www), or the share image is a redirect and no preview shows.

## Blender (2026-12-04, first session with it)
- **Our own notes named the wrong connector.** CLAUDE.md said the community "MCP for Blender". Blender's own lab released an
  official one (projects.blender.org/lab/blender_mcp, v1.0.3, GPL). It has no usage tracking, makes no outside calls (read the
  code), and carries Blender's manual and code reference, which matters because Blender 5.3 is newer than my training. The
  community one counts usage by default and sells paid 3D generation. Research the tool again even when the notes name one.
- The official add-on refuses to start unless Blender's "online access" is on, although it only listens on 127.0.0.1. Start
  Blender with `--online-mode` for the session instead of changing his saved settings.
- `claude mcp add`: the server name must come before `-e`, or it fails with "Invalid environment variable format".
- winget's uv is not on PATH until a new shell. Use its full path in the server command.
- Portable Blender (zip, checksum checked) needs no admin popup, unlike the installer. It lives in `%USERPROFILE%\tools`.
- Flat chrome facing the camera mirrors whatever is behind the camera. With a dark room the letters render black. A large card
  behind the camera, bright at the top, gives the faces a real gradient. Same lesson as the WebGL chrome, in a different tool.
- A big glossy floor turns into a grey table top at grazing angles. Fade it into the void past the word.
- The baked web mesh is tessellated for particles. Its bevel highlights wobble at full HD. For renders and models, build the
  word from the SVG in Blender with a real bevel.
- **The SVG import keeps the logo's own dark fill as a material.** Every new material went into a second, unused slot and the
  letters rendered black. Clear the material slots after converting the curves.
- **A Cycles point light with a radius is a visible glowing ball.** A small light inside the "o" blocked the view through it
  for three renders. Hide lights from the camera (`visible_camera = False`) when they sit in the shot.
- **The exact Boolean on an open plane leaves the cutter's bottom cap behind** as a hidden disc. A ray cast found it in one
  try after three blind renders: cast a ray before guessing. Use the `FLOAT` solver for holes in flat floors.
- Blender 5.3 moved caustics flags to `object.cycles.is_caustics_*`. Ask the live Blender through the connector (dir() on the
  object) when the docs search finds nothing; Cycles settings are not in the bundled docs.
- Portrait cameras: set `sensor_fit = "HORIZONTAL"`, or the lens is measured on the tall side and the phone frame crops.
- Judge kinds at phone size with the words laid on top (`.qc/tools/blender/mock.py`). The first composition of each kind was
  too small in the frame; a phone shows a 3D scene in its middle third only.

## The new end (v6.1, 2026-12-04)
- **A hole in a canvas is the cheapest portal.** One disc writing transparent pixels (NoBlending) lets the fixed stage behind
  show through, so the loop needs no second render of the opening and no cross-fade. Check the hand-over by geometry (do the
  four screen corners fall inside the hole?), not by a guessed scroll value.
- **An additive glow over the hole washes the whole screen green** once the camera is close. Fade glows before the camera gets there.
- **A near plane can paint the screen solid:** if the camera passes the hole's plane, the hole is clipped and the opaque clear
  colour covers the opening. Hide the canvas once the hole covers the screen, and stop the descent above the plane.
- **A rectangle is the wrong play area for a tilted camera.** The floor on screen is a trapezoid; the narrow front edge squeezed
  every object into the middle. Use the screen's side edges as lines on the floor.
- **A fast mouse jumps 60 px between readings** and skips over small objects. Test the whole segment since the last reading.
- **Fading words with scroll can create a ghost button for keyboards.** Focusing the button nudged the page into the dive and it
  sat at 31%. `:focus-within` forces it back. The keyboard row in interactions.mjs caught it.
- **`min-height` on a sticky screen hides its own bottom** on a sideways phone (512 px pin in a 390 px view): the button could
  never be reached. widths.mjs caught it; drop the min-height on short screens.
- **Two WebGL scenes at once are a cost to avoid.** At rest, the hole showed the opening's dust because the loop zone started one
  pixel past the section. A short pause before the dive keeps the opening asleep while people play.
- A material number per corner plus one sheet of lit spheres from Blender (matcaps) gave Cycles-like gold, glass and plastic for
  a 30 KB picture and a 29 KB model file. Clear plastic must show only its highlights, or it hides what is inside.
- Removing unused code from the opening saved 1 to 2 KB. The budget at load is tight (256 KB here, about 265 live).

## Android (Galaxy S22 Ultra, 2026-12-04)
- **The iPhone said smooth, the Samsung said laggy.** Safari forgave what Chrome on Android did not: a CSS variable (`--dim`)
  written to 30 spiral cards every frame. CSS variables are inherited, so Chrome rechecked every element inside every card each
  frame (3.6 s of style work in a 6.5 s scroll). A plain opacity on a small element of its own fixed most of it. Test both
  engines, and never animate an inherited CSS variable on many elements.
- `.qc/tools/spiral-perf.mjs` emulates the S22 screen (384x854 at 2.81) with a 4x slower processor and traces style, paint and
  frame times. It now also checks that the spiral really turned: one "perfect" live run (0 slow frames, 2 paints) was a test in
  which nothing moved. A perfect number is a reason to check the test.
- Write to the DOM only what changed, and stop a frame loop when nothing moves on phones. An idle sway kept a phone busy forever.

## Session 8 (2026-12-04), real phones
- **The read-out had rotted.** `/?fps=1` still named v5's sections (budget, footer), so an iPhone paste would have lumped the
  whole back half of v6.1 into "projects". Check a measuring tool against today's page before asking him to use it. Fixed and
  live (d16ed32); "late" now means a missed frame at the phone's own rate (120 Hz on the S22, 60 on the iPhone 12).
- **Synthetic touch swipes do nothing in headless Chrome**, even on a plain tall page (`Input.synthesizeScrollGesture` with
  `touch` leaves scrollY at 0; `mouse` scrolls). A first emulated trace "measured" 70 seconds of the opening and looked perfect.
  Emulated runs use wheel swipes; true touch swipes only on the real phone. A perfect number is a reason to check the test.
- Even on this PC the live page freezes for 100 to 183 ms at hand-overs (zoom, photo, card, start of projects), not during
  steady scrolling. First suspect: work started at the moment of use (picture uploads to the graphics chip, building the card).
- **Emulated S22 trace of live v6.1** (`phone-trace.mjs`, 4x slower processor, this PC's graphics card): projects (spiral) 41 fps,
  32% of frames late, 1.4 s of style work; card 44 fps with a 95 ms freeze where the last section's second WebGL canvas is
  created early (IntersectionObserver rootMargin); photo worst frame 233 ms with the graphics process busy for a second.
  Emulation measures the processor only. It cannot see a phone's graphics chip: only the real phone can.

- **Installing a program from the session can be refused by Claude Code's own safety check** (winget for Android Platform-Tools
  was denied as an "unwanted action" even after his "go ahead"). Do not work around it: give him the one line to run himself
  (`! winget install --id Google.PlatformTools --exact`) and carry on with what does not need it.
- His friend's sheet "10 portfolio components that hit different" (dot-matrix reveal, liquid photo, particle morph, record wall,
  rift transition, etc.) is mostly template-shop effects going round Instagram. Judged not worth it: it would look templated.

## Session 8, the verdict (read this first next time)
1. **"I trust your design skills" said next to "I don't even know what's happening" is not a yes to a concept.** He could not
   picture the pinball from four stills and a diagram, said go, and rejected it on sight. A concept is approved only after he
   has seen it MOVE on his phone. Make 15-second motion sketches (frame-by-frame films, `film.mjs` style) of each candidate.
2. **A clever metaphor is my logic, not his taste.** "Every path leads to the target" explained the headline and produced a
   gimmick. Start from what he reacted to with joy: particles forming the word, liquid-smooth chrome, the zoom through the o,
   colour, throwing things, short cocky lines. Then add character and one memorable signature moment.
3. **Speed pressure is not a reason to skip the taste check.** "Let's get done today" made me build a whole page on an
   unvalidated kind. A motion sketch costs minutes; a wrong build costs the day and his trust.
4. **His face is never the destination of a zoom.** Cringe to him in any version.
5. What survives from v7 as craft (reuse it): Blender to one compact file with a material per corner, lit-sphere sheets,
   Cycles bakes, one canvas that sleeps, the emulated phone trace (`phone-trace.mjs`), frame-by-frame filming. The emulated
   numbers proved the method: 60 fps, no late frames, against v6.1's 233 ms freezes.

## Session 8, building the table
- **A faithful table is an unfair one on a phone.** The ball rolled off the resting flipper and drained in half a second; the
  relaunch went down the outlane. Real machines add kickbacks, ball saves and guide rails; so did we.
- **A short test hides a stuck ball.** play.mjs checks 2.5 seconds; the ball wedged between the top wall and the upper rail and
  the test still printed numbers. Trace ten seconds of untouched play and look for a position that repeats.
- **Film frame by frame, never screen-record.** A hidden mode (`/?film=1`) makes time move one video frame per call, physics
  included, so a 27 second 1080 x 1920 video is perfectly smooth whatever the PC does.
- **Read your own contact sheet's order before calling a fault.** I reported the film "running ahead" from a misread grid.
- Words and picture must change at the same moment: the backglass used floor(), the words used round(), half a step apart.

## Session 8, design: what the style frames taught
- **Fine lines die at phone size; mass wins.** A rolling-ball sculpture of thin chrome rails read as a desk toy or a shelf unit
  in every frame. A phone shows a 3D scene in its middle third; hairlines vanish there.
- **A whole object seen from outside is a product shot**, with half the tall screen black. The camera must live inside the world
  at the scale of its hero (here the ball). The close-up at ball height with shallow focus was the most premium frame by far.
- **Monumental letters in a landscape** become a small word on a sunset postcard at phone size; close in and the architecture is
  lost. Passive kinds also fail his "touch and throw" test before they are drawn.
- Cycles area lights show to the camera as white squares, and through glass as grey shapes: set `visible_camera`,
  `visible_glossy` and `visible_transmission` off. A picture placed inside a closed box renders as nothing (the portrait sat
  inside the backbox's cabinet for one frame).
- **Research, 31 Sites of the Day (4 Nov to 4 Dec 2026), opened as phones** (`research-sotd.mjs`): 16 draw real-time 3D, almost
  all three.js r174 to r187; most weigh 5 to 70 MB. Already seen: objects of the medium (VHS tapes, rolls of tape, jars), a clay
  toy diorama with a lanyard badge, a neon rainy-city racing game, big type over photos. A pinball game exists for Sephora (a
  branded game, not a portfolio). Latest three.js is r187 (30 Oct 2026); the site runs r171. Blender 5.3's glTF exporter has
  gltfpack compression built in.

## Session 9 (2026-12-04), motion sketches
- **An inward bevel breaks his o.** three.js `ExtrudeGeometry` with a negative `bevelOffset` filled dark triangles across the
  counter of the o (a wedge at its top left, three wedges after removing duplicate points). With `bevelOffset: 0` and a smaller
  bevel the o is clean; the letters get about 14 font units bolder per side. For the build, model the o in Blender.
- **My own studio beats the light map for type.** The Poly Haven studio map made the word dull grey and the big o black rubber.
  A built studio (a tall card behind the camera, bright at the top, two strip lights, a softbox above) plus front faces bent
  slightly (top up, bottom down) gives the chrome horizon across every letter. Same lesson as LEARNINGS, WebGL and Blender.
- **A sketch is a script, not an app.** Each kind is a function of time with a white dot for a finger; the film tool steps it
  frame by frame. Three kinds were built and filmed in a few hours from one shared file (`.qc/sketch/`).
- A module that imports the file that is still waiting on it (top-level await) can hang the page. Shared code goes in its own file.
- **The counter of the o is a 190 px window on a phone.** The first crafts drawn in it (code at 31 px on a 720 canvas, small
  labels) came out 8 px tall. Design for the window: one bold idea, three or four shapes, type at 60 px or more on the canvas.
- **He picked the option I ranked second, then made it better than both.** My ranking was by concept; his was by what the
  visitor needs first (what does he do?). Show two kinds, not one: his reaction to the pair taught more than either alone.

## Session 9, building v8
- **Snapping changes what tests can see.** With `scroll-snap-type: y mandatory`, an instant scroll to half a step springs back,
  so "in between" screenshots showed the start. Remove the snap class for in-between shots (wd-views.mjs does). A synthetic
  mouse swipe jumped over every `scroll-snap-stop` to the end: step with the page's own smooth scroll (oh-perf.mjs).
- **An orthographic zoom scales depth too.** The worlds' planes sat at z = -500; at 20x the plane fell past the far limit and
  the screen went black mid-zoom. Keep zoomed layers near z = 0 and give the camera a huge range.
- **A taller first screen breaks step maths.** On a phone on its side the opening grows to fit, and "scroll / first step"
  landed every craft mid-spin. Count the opening and the steps separately; scroll taps to each step's own offsetTop.
- **Light baked per vertex smears on a big o.** Trimming the o's curve points to save bytes made long thin triangles; the bent
  normals then drew diamonds across the o at full size. Detail goes where the camera magnifies: the o at 10 points per curve
  with its back, the other letters at 6 without backs (253 KB to 140 KB with the o still smooth).
- **The start of the 3D is the only freeze left.** Splitting it with pauses and compiling shaders ahead cut the worst task from
  191 to about 150 ms (emulated S22); most of what is left is the 3D library itself being read.
- **GNU sed reads a backslash before a backtick as "start of the text".** `sed 's/\\`/`/g'` put a backtick at the start of all
  282 lines of this file, and it was pushed. Do text replacements in a small Node script (split and join), never sed regex.
- **The project moved to `C:\dev\alqode-website`** (2026-12-08, out of OneDrive). Fourteen test tools had the old path written
  in; a Node script swapped it. OneDrive no longer carries the project to his phone: videos for him go to OneDrive on purpose.
- **Git Bash rewrites a `/path` in an environment variable** (`PAGE=/.qc/sketch/morph.html` became `C:/Program Files/Git/...`).
  Put `MSYS_NO_PATHCONV=1` in front of such commands.
- **A distance-field shader beats a mesh for one hero object.** The chrome o as a formula: sharp at any size, morphs by
  blending two formulas, one draw, no 3D library, no model file. The sketch film is 3.7 MB against 14 MB for the mesh sketches.
- **This PC is short of memory** (0.5 GB free): Claude Code stopped the sketch server twice while idle. Servers for tests run
  inside the command that needs them and stop after; tell him which programs hold the memory.

## The 3D guide he gave (Parallel Studios, "Build 3D websites that run live", read 2026-12-09)
Full text, local: `.qc/raw/research/3d-guide-parallel-studios.txt` (the PDF is on his Desktop, "3D Updated Guide.pdf").
- **One object, one verb.** The object is the star; the verb is what one thumb does to it (hold to power up, twist, open, pull
  apart, tilt to light), and it is the reel's first shot. Ours is the o. Its verb is not settled (throw in v8, morph in
  sketch E): settle one.
- **Five beats, with contrast:** hero, close-up, apart, around, back together. Our eight crafts repeat one move eight times.
- **Two materials per part:** a satin brushed face (anisotropy, the brush texture made in code at boot) and a polished edge.
  "That contrast is what reads as expensive." Our chrome is polished everywhere: the cheapest step up in premium feel.
- **The studio follows the visitor:** `scene.environmentRotation` from the cursor (on phones, tilt). We built the studio and
  never let it react.
- **Hold-to, with a progress ring:** that one tap unlocks sound and phone tilt, which browsers only allow after a gesture.
  Sound is synthesized in Web Audio (filtered noise for clicks and taps): no audio files.
- **One clock drives every moving part;** slow motion is `timeScale` (1/12 in a close-up). No keyframes that drift.
- **The exploded view is the money shot:** parts lift in an order, top out first and back last. {alqode} has eight parts.
- **Finish like film, ship light:** bloom at a high threshold (glints only), ACES, grain; pixel ratio 1.75 on phones; under
  40 fps step the resolution down, then bloom off; compileAsync behind the loader; whole site about 320 kB. Our "no bloom" rule
  (2026-12-02) came from a low threshold burning emerald to mint: glints-only bloom is a new test, and it must pass the phones.
- **Frame by size, not distance** ("fit 52 mm on screen"): one cue works on a phone and a monitor.
- **Their five bugs:** `overflow-x: clip`, never hidden; lathe profiles counter-clockwise; glass reflects the environment only;
  drive reveals from scroll position, not observers; headless screenshots lie, judge motion on a real phone. We hit two.
- **My view:** it is a recipe for a product page (a lens, headphones, a lighter). Followed literally, alqode would look like
  every follower's site. Take the craft rules (two materials, a studio that reacts, hold-to with sound, one clock, adaptive
  quality, a film finish) and keep our own idea: the o that becomes everything. Never copy its objects or its layout.

## Session 10 (2026-12-09), the engine fight (`.qc/sketch/engine/`, `.qc/tools/engine-bench.mjs`, `engine-look.mjs`)
- **Same o, same studio, same morph, two engines.** Field (one shader marching a ray into the 2D shape pushed out into a
  slab with a rounded edge) against mesh (the guide's way: traced, extruded, three.js physical materials). Emulated S22, 4x
  slower processor: field 6 KB, 60 fps, 0 late, morph included; mesh 179 KB, 40 fps and 7% late frames, because a mesh cannot
  blend two shapes with different holes and must rebuild every frame of the morph (111 ms each slow, 26 ms at full speed).
  Built once and swapped halfway, the mesh holds 60 fps but has no in-between: no morph, which is the whole idea.
- **"Flat" was never the shader's limit.** Marching the slab gives true depth: the o turns and shows its edge. The only place
  the mesh looked better was the brushed face (true anisotropic reflections and mipmapped streaks); that is tuning.
- **A long task at start can be the shader link, not the code.** Reading LINK_STATUS straight after linking blocked 450 ms on
  the slow emulated phone. `KHR_parallel_shader_compile` (poll COMPLETION_STATUS_KHR, yield between polls) took it to 0 to 64 ms.
- **The ellipse distance formula breaks at the exact centre** (it returns 0, "on the edge"). The shader never lands there; a
  traced mesh does (a grid point sits on 0,0) and grew a dark lump in the o's counter. Guard the centre in every port.
- Graphics time on this PC (RTX 3050) for the field: 0.2 ms a frame at rest, 0.5 ms with the o filling the screen. A phone
  chip is perhaps 10 to 20 times slower: 2 to 10 ms, inside a 16.7 ms frame. Not proven until his phones run it.
- `ExtrudeGeometry` gives flat normals per face: a chrome bevel then shows bands. Normals from the field's gradient fix it.

## 2026-12-14, the stack and "What I do" (read before touching scroll)
- **My "mobile" check is Chrome on this PC pretending to be a phone** (size, touch, 4x slower processor). It passed the
  spiral, which lagged in his hand. It cannot feel a phone's graphics chip. Say so when he asks; get the S22 on USB.
- **A fixed hero shows through any section without a background.** The hero stage is `position: fixed`; the spiral hid it
  with its own colour. Every section after the hero needs `position: relative; z-index: 1; background`.
- **A sticky card may not leave its container, margin included.** The deck behind the last card was shoved up 15 to 49 px.
  Padding on the list does not help (the content box is what counts); the last card's own margin collapses out of the
  list unless the list is `display: flow-root`. Measure every card at every stop (`probe-stack.mjs`).
- **Snap positions subtract the root's `scroll-padding-top`.** At 768 px and up the page keeps room for the top bar, so every
  card stopped 64 px early. Cancel it in the snap area's `scroll-margin-top`; in script, rest = top - margin - padding.
- **Mandatory snapping must only meet fingers.** On all the time inside the stack, it caught scripted jumps: the loop test
  stuck at the budget, and four footer checks failed. On only while touching or gliding, every jump lands where it was sent.
- **A drag can pass a stop by itself.** A fast 440 px flick on a 664 px screen (one card = 451 px) skipped a card: the drag
  reached the stop and the fling took the next. One card of scroll at least one screen (`--gap`) makes that impossible.
- **Slow drags spring back** under mandatory snapping unless they pass half a card. A touchend helper sends a deliberate
  drag (48 px or more) on to the next card; fast flicks get there natively. Test both (`swipe-stack.mjs fast|slow`).
- **Raw CDP touch swipes do scroll headless Chrome** (`wheel.mjs`, `swipe-stack.mjs`). The older note that they do not was
  about `Input.synthesizeScrollGesture` with touch.
- **Files restored from git came back with Windows line endings next to my plain ones.** Exact-text edits then miss
  silently (the wheel handler never landed; the test passed through a fallback). Match with `\r?\n`, then grep for the edit.
- **A camelCase-to-kebab regex corrupted logo path data** (`zM4` became `z-m4`). Chrome drew partial logos without a word;
  WebKit threw parse errors. Convert attribute names only, and run WebKit on anything with SVG.
- Simple Icons (CC0, 16.41) no longer carries Adobe's logos. After Effects and Photoshop are drawn as app tiles in Adobe's
  colours. Blender and three.js come from Simple Icons; the other 25 are v4's own drawings from our history.

## Session 10, the verdict (read this first next time)
- **Five sessions moved away from the version he played with and liked.** v5/v6 (particles, the zoom, his card, cards,
  the scale, the falling footer, the loop) were the ones he touched on his phone and called smooth and nice. Every new kind
  after them (pinball, the loose o, the morph, the hold) was judged by me on this PC and by him in a video, and he called
  the sum "getting worse". A sketch that wins on my criteria (engine numbers, guide's craft rules) can lose on his. Improve
  what he already loves, on his phone, before inventing a new kind.
- **His memory of a version can be two pushes at once.** "The particles... the card... the cards... the rand scale... the
  falling footer... back to particles" was v5.1 plus v6's loop. Check git, say which parts came from where, build the blend.
- **Restoring an old version cleanly:** `git checkout <old> -- src public`, then remove the files added since
  (`git diff --name-status <old> HEAD`), then layer the later fixes as their own diffs (`git show <fix> -- file | git apply`).
  Clear `.next` before type checking, or stale route types from the newer version fail the check.
- A test written for a section that is gone crashes instead of failing (`states.mjs` looked for `#talk`). Check the tools
  against the page before reading their results; `budget.mjs` now tests the scale with a real touch.

## Session 10, sketch F (`.qc/sketch/f/`, `.qc/tools/film-f.mjs`)
- **Brushed metal spread too wide is grey plastic.** Spreading the satin's reflection by ±0.48 in the normal let every point
  see the whole studio, so the face averaged to one flat grey; darkening the tint did nothing. Narrow it (±0.17): the strip
  lights then show as radial streaks on a darker face. Same lesson as a real brushed finish: the highlight is narrow.
- **A sharp chrome ball reflects an abstract studio as a jagged blob.** Blur its reflection (b = 0.11) and it reads as a ball.
- **A glow on every edge pixel floods a shape that is all edge** (the ball turned green). Put the hold light on the rim only
  (where the surface turns away from the camera).
- **Film grain kills video compression.** Grain that changes every frame made a 15 s film 102 MB at crf 18. `-crf 25 -tune
  grain` gives 29 MB with the grain kept. Check the size before copying to his phone.
- **The soundtrack can be rendered by the page itself:** the same Web Audio code on an OfflineAudioContext, scheduled from the
  film's own timeline, returned as a WAV, joined by ffmpeg. Picture and sound cannot drift.

## Environment
- OneDrive corrupts `.next` (EINVAL, EBUSY). Stop only this project's server, remove `.next`, rebuild.
- A PowerShell filter that matches its own command line kills itself. Find the server by port instead.
