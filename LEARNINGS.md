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

## Proven and not proven (as of 2026-12-04)
- **Proven on his iPhone 12 (Chrome):** v5 particles, zoom through the o ("smooth"), the hand of cards, the budget screen, the footer drop
  and "Put it back". He could flip the card but not pull it (fixed in v5.1; the cause was found on this PC, not on his phone).
- **Proven only on this PC:** everything in v5.1 and v6 beyond that: the card pull, the full-screen throw, the loop, the spiral, the
  contact section that spells a name, the mouse in the footer, the quality rule, the sharper zoom. WebKit on Windows passes them.
- **Never measured:** frame rate on any real phone (`?fps=1` exists for this), the keyboard and the particles together on iOS, how
  the loop's jump feels after a real glide, whether WhatsApp shows the new preview on his phone.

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

## Environment
- OneDrive corrupts `.next` (EINVAL, EBUSY). Stop only this project's server, remove `.next`, rebuild.
- A PowerShell filter that matches its own command line kills itself. Find the server by port instead.
