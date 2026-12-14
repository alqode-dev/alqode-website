# DECISIONS

What was decided, when, and why. Newest first. This repository is public: no secrets, no private client detail.

## REJECTED, do not pitch these again

| Thing | Why it failed |
|---|---|
| Share image as a flat collage (braces, ID card, headline on black) | "Disgusting". See CLAUDE.md section 2 before replacing it, he may have seen the cached v4 image |
| Share image v4 (fallback font, green text, "Free mockup in 24h") | off brand, false promise |
| Liquid, melting chrome opening | replaced by particles at his request |
| Wide particle scatter around the word | "a bit too much" |
| Project rail or anything that reads as a slideshow | "not just a slideshow" |
| Projects as the thing seen through the "o" | he wants his face first, projects once |
| A phone number printed in the footer | he wants the word WhatsApp |
| Falling footer pieces trapped inside the footer box | he wants to throw them across the whole screen |
| Long pages, pointless scrolling | repeated since v2 |
| The budget slider as the contact section | "the only thing that breaks this website" |
| Particles spelling the visitor's name as the contact section (v6) | "looks like the same concept we did in the starting". Second strike on the contact section: change the KIND, not the paint |
| Words that say his work breaks | "our stuff never breaks, it only improves" |
| The flat hand of cards | "a bit average", replaced by the spiral |
| Capabilities as any roster: list, bento grid, selector, stack, layer slab (v4, five attempts) | the format, not the styling |
| Testimonials as quote cards, floating bubbles, telemetry console, drag slider, live-site hero, big pull quotes (v4, thirteen attempts) | the quote as hero is dead. No real quotes exist anyway |
| Solar system or orbit of tools (v4) | copied from a reference |
| MODULE.X :: ONLINE labels, spine line, custom cursor, tech chips, logo walls, boot loader | noise |
| Instrument Serif headlines, dot grids, scanlines | generated-page tells |
| Pre-rendered video scrubbed by scroll | reads as cheap to him. Real time only |
| The whole page as a pinball table (v7, live for a few hours on 2026-12-04) | "We went 10 steps back. Bad concept, not my style." A game or a metaphor world (pinball, ball-run machine) reads as a gimmick, not character. Do not pitch machines, games or themed worlds again |
| Zooming into his face, in any version (through the o into my face) | "It just kind of looks cringe. Imagine just zooming in someone's face." The zoom through the o stays; it must never land on his face. **Reversed by him on 2026-12-11:** he asked for the zoom onto his face and the card back (v6). Do not remove it |
| The spiral of projects (v6, live again 11 to 14 Dec 2026) | "I don't like the spiral at all... it's lagging when I'm doing the spiral." Replaced by the stack |
| The o becoming each thing he does (v8 live, sketch E, sketch F "hold the o", 2026-12-05 to 12-11) | "This is not working out... we're just getting worse." Three rounds of one kind (spin, morph, hold) in chrome icons. Do not pitch the o-as-icons kind again |

## HIS TASTE, the test for every idea (written session 9, 2026-12-04, from every reaction since v2)
1. **Touch it.** Real-time things with weight that answer a finger and can be thrown. Never video, never a slideshow.
2. **The brand is the hero.** {alqode} in chrome, born from dust; the o is a door you fly through, never onto his face.
3. **Colour hits hard on black.** Each client brings its own colour; the page is not colourful for its own sake.
4. **Few words, cocky.** Short lines with Cape Town confidence ("Give your competitors ten years to catch up").
5. **One smooth move, short, loops.** No sections with their own looks, no lists, no themed world, no game, nothing templated.

The portfolios people retell (opened as phones, session 9) share the same shape: one personal mark (Lando Norris's
signature), one owned colour, one thing to touch (Lusion's box of shapes, Parpeix's bee), a voice, and 1 to 4 screens.

## 2026-12-14: his phone verdict on v6 with the scale, and the stack, "What I do" and the logos
- His words, on his phone: "The starting of the phone one is nice... The anti-gravity is also nice. Okay, that's responsive...
  when you just keep scrolling, it goes back to that. That's nice... the spiral just F's it up completely because it's
  lagging." He asked for: cards that stack, one project per scroll ("it shouldn't go to the next link, rather it should go
  to the next project"), the decoding word "in nice different colours in the dark" (v4), and the line of tool logos with
  After Effects, Photoshop, Blender and the motion and sound tools added. "The design on the phone and the design on the PC
  can be completely different." "I'm starting to apply for different people... please make it 100%."
- **The spiral is REJECTED** (it lagged in his hand, and he does not like it at all).
- **The stack:** five cards, plain CSS sticky (works without JavaScript); each lands 0.7 rem below the last so the deck
  shows; covered cards shrink and dim (one transform and one opacity per frame, only for what changed). Tap a card for
  its case page. One card of scroll is at least one screen.
- **The lock:** phones use the browser's own snapping with a stop at every card it may not pass, on only while a finger
  moves the page inside the stack; a slow deliberate drag is sent on to the next card. PC: one wheel flick or trackpad
  glide moves one card (Lenis does the move). Outside the stack the page scrolls as before.
- **"What I do"** sits between his card and the work: "One person. Every layer." (his earlier approved line) over one giant
  word that decodes through websites, design, ui/ux, motion (pink, as he remembered), animation, stores, software,
  automations and cybersecurity, each in its own colour; no animation library (v4 used GSAP). Under it "What I build
  with" and two lines of logos drifting opposite ways.
- **The logos (29):** v4's 25 (Next.js, React, TypeScript, Tailwind, Node.js, Python, Supabase, Airtable, n8n, Stripe,
  PayFast, WooCommerce, Shopify, WordPress, Vercel, GitHub, Meta, WhatsApp, Slack, Notion, Google, Figma, Framer, GSAP,
  JSON) plus Blender, three.js (both used to build this site), After Effects and Photoshop (his words). No sound tool added:
  none is confirmed. "Logo walls" sat in REJECTED as v4 noise; he asked for the line back, his call.

## 2026-12-11, session 10: his verdict on sketch F, and back to v6 with the rand scale (live, 8e155ac)
- His words: "Okay, no. Let's get on the whiteboard again. This is not working out... go back to where the particles were...
  zoom into my face and then the card will come up... a selection of cards... my businesses... a measurement scale... for
  how much rands... that anti-gravity thing... and then my brand goes back to particles... we're just getting worse."
  Also: "Delete all the MP4s, we don't really need them."
- No single push had all of it: v5.1 had the scale, v6 had the loop. Built from v6 (his own later edits: cleaner face, no
  "breaks" wording, the spiral he asked for, mouse in the footer, the loop) with v5.1's scale in place of v6's contact
  section (rejected) and v5.1's bar (Work, Budget). The spiral carries its Android fix. /work redirects to /#work.
- Deleted at his word: six sketch MP4s (sketches D, E, F in `.qc/raw/film/`, two in OneDrive "alqode sketches"). Kept: his
  own Tiffany's video guide on the Desktop (not a sketch), the frame folders (not MP4s).
- Note for later, not a reason to argue: he once called the scale "the only thing that breaks this website" (v6 rejection,
  as a contact section). Today he asked for it back. His page, his call.

## 2026-12-11, session 10: the engine, and sketch F "hold the o" (REJECTED the same day)
- **Engine: the field (a shader), not the mesh (the guide's three.js way).** Same o, same studio code, same morph to a padlock,
  emulated S22 with a 4x slower processor: field 6 KB, 60 fps, no late frames, no start freeze; mesh 179 KB, 40 fps and 7%
  late frames in the morph (a mesh cannot blend shapes with different holes, so it rebuilds every frame), 644 ms start
  freeze. Marching a ray into the shape gives the field true depth, so "flat" is gone. The mesh's brushed face looked a
  little richer: tuning, not a reason. Not yet proven on a phone's graphics chip.
- **One verb: hold.** The guide's strongest one-thumb verb, and the gesture browsers require before sound and tilt. The o's
  own polished edge is the progress ring. The morph is what the hold makes; the throw is no longer the main verb (the dust
  birth stays). Scrolling still advances, for people who never hold.
- **Contrast between crafts:** each answers with its own move and sound (bag drops with thuds, braces spring and snap,
  shackle snaps shut with a clack, ball bounces). Each change plays the next note of a pentatonic scale: the crafts play a tune.
- **Finishes:** brushed satin face (circular machining) and polished edge on every slab; the ball polished with a soft
  reflection. The satin is calmer than sketch E's mirror o: the contrast now lives at the edge. My call; his eye decides.
- **The open:** holding the empty o ("Hold the o to see mine") flies the camera through the o into Bochi's world.
- Film: `hold-the-o.mp4` in OneDrive "alqode sketches" (15.4 s, 1080 x 1920, sound rendered offline by the same code).
- Killed privately: the first two finishes (satin too light, then spread too wide: flat grey plastic), the ball's sharp
  reflection (a jagged white blob), the full-coverage hold light (it turned the ball into a green blob).

## 2026-12-08, session 9: sketch E, "the o becomes everything" (his "1": make the morph sketch; no build go yet)
- Filmed: `.qc/raw/film/sketch-e-the-o-becomes.mp4` (17.6 s, 1080 x 1920, 3.7 MB); code `.qc/sketch/morph.js` + `morph.html`.
  A copy for his phone: OneDrive, folder "alqode sketches".
- One fragment shader, no 3D library: the chrome o is a distance field; each craft is another (phone, bag with the o as its
  handle, the braces { }, a gear, two links, a padlock with the o as its shackle, a pen nib, a ball that bounces); the morph
  is a blend of two fields with a squeeze, a turn and a small overshoot. The craft word huge in emerald behind the object
  (the object's shadow falls on it), the line small at the bottom. The empty o says "Yours"; a tap on Work grows the o until
  its counter is the screen, with Bochi's world inside.
- Risks I see: chrome icons are still icons (the morph is what makes them his); the object hides the middle of the word on
  purpose; the half-second between shapes looks like liquid metal, close to the rejected "melting chrome opening".

## 2026-12-05, session 9: his verdict on v8 live, and the path up (no go yet)
- His words: "I don't like how you did my websites. That looks bad. I was thinking of the O morphing into each... either way,
  they still look nice... This thing is missing big time... How do we get it to a 10?... simple but yet clean and creative
  and responsive."
- My diagnosis, by jury weight: (1) Design: two languages on one screen, a premium chrome o with flat clip-art drawings
  inside it. (2) Usability: 262 KB of 3D library and a 140 KB word file, one start-up freeze, all to draw one object.
  (3) Creativity: the spin is a carousel; the signature should be the o itself changing. (4) Polite type. (5) Work is a page
  load, not a designed move.
- The path I recommend (his own first instinct): **the o itself becomes each thing, in chrome** (a phone, a bag, braces, a
  gear, two linked rings, a padlock, a ball, back to the o), drawn by one small shader from distance fields: no 3D library,
  sharp at any size, morphs for free, no start-up freeze. The craft word huge behind the o; his line small. The o opens into
  the work (no page load). Motion sketch first, then build.

## 2026-12-05, session 9: his go, and v8 live (80d2dff)
- His words: "using the O... each time they try to scroll or tap, then it spins into the new thing that we do. We can add more
  things... Cyber also... we'll have another section for the work that I have done... a whole different section that you can
  come with creativity also. Now delete all the other MP4 videos that you created... let's get started with this one."
- Deleted at his word: four MP4s (pinball, sketches A, B, C). Kept: sketch D. Frame folders kept (not MP4s; his call).
- Crafts (8): websites, online stores, design, software, automations, integrations, security (his "cyber"), animation.
  Stores, automations and security come from his real work (Trophy SA, Tiffany's, FAIDA) and his own word. Games is ready
  but left out: eight swipes is already long. No invented price: the store drawing shows a bar, not a number.
- Opening line "I design it. I build it." (his own confirmed words). Lede lists what he does. The bar's Work goes to /work.
- Work: "every o is a door" (my creativity, as he asked). FAIDA and Tiffany's have no o in their names: their doors are the
  o of "forms" and "store" in their lines, so the line is true and the idea holds for all five.
- Each step is one screen and the page snaps to it (a swipe is a spin); the mouse wheel smoothing (Lenis) is off on the home.
- Build choices: the word baked to one file (no SVG parser on phones), studio light built in code, one canvas per page, real
  HTML words, flat and still fallbacks. v6.1 code kept, unused.

## 2026-12-04, session 9: his redirect after watching, and the new sketch D (no go yet)
- His words: "Loose O is smarter." But not spinning through clients: "make the loose O spin into different things... things
  that I do" (coding, software, integrations, design and logos, animation). Projects belong in their own view you select
  ("instead of home... view my projects... a whole different" experience). He liked the filmed sketches for Instagram.
- My calls on top: (1) each spin SHOWS the craft with the o doing it (a site builds itself, a mark is drawn with its handles,
  code types, tools wire up, the bouncing ball), never a label, because capabilities as a roster died five times in v4.
  (2) "Every o is a door" becomes the Work view: tap Work, dive through the o into the clients, door after door. (3) Home is
  chrome, black and emerald; colour arrives with the clients.
- New opening line from his own confirmed words: "I design it. I build it." Draft craft lines (his to change): "Websites that do
  the work." / "Logos with attitude." / "Written from scratch. Never a template." / "Your tools, finally talking." / "Motion
  that stops the thumb." Ends on the empty o: "Now let's do yours."
- Sketch: `.qc/raw/film/sketch-d-what-i-do.mp4` (20.6 s), code `.qc/sketch/kind-craft.js`. On his watch page with the Work view.

## 2026-12-04, session 9: three kinds made in motion, one recommended (no build until he has watched and said go)
- Three 16 to 18 second sketches at 1080 x 1920, made in the real engine (three.js, his SVG wordmark in chrome, my own studio
  light) and filmed frame by frame: `.qc/raw/film/sketch-*.mp4`. He watches them at this PC's network address, port 3300, `/.qc/sketch/watch.html` (address in `.qc/README.md`)
  (home Wi-Fi only, while `node .qc/tools/serve.mjs` runs on this PC). Code: `.qc/sketch/` (local, not in git).
- **C, "every o is a door" (recommended).** Dust forms {alqode}; scroll zooms through its o into Bochi's world (red, the real
  screen, the name in huge type); the o in "Bochi" is a chrome o that opens onto Trophy SA; "Trophy" onto Masjid Notify;
  "Notify" onto "Now let's do yours."; the o in "yours" back onto {alqode}. Why: it makes the zoom he loved the whole structure,
  every client brings its colour, the work is real and readable, the loop is native and endless, and it says his motto without
  words: each client opens the door to the next, the last door is yours. Touch: the dust at the start, a flick spins any o like a
  coin, tap a world to open its case. Risks: lighter on physics than he likes; FAIDA and Tiffany's have no o in their names (use
  an o in their line: "store", "to order"); text must stay sharp at a 16x zoom (the sketch's canvas text is soft mid-zoom).
- **A, "the loose o" (shown as the alternative).** The o falls out of the logo onto the headline; you throw it with real
  physics; it grows into a window and a flick spins it like a coin to the next client; the last spin lands empty, you dive
  through it and it clicks back into the word. Strongest character beat (a logo that misbehaves), but on a phone the o is 36 px,
  the big spinning o reads like a jewellery advert, and the work shows only as a round crop.
- **B, "the braces" (killed privately).** The braces grow, grab each client's screen and drop it when pulled; the last grab is
  `{ }` with a blinking cursor. The best still picture of the three, killed because it drops the zoom through the o he asked to
  keep, pulling a brace is fiddly with a thumb, and the falling screens look messy.

## 2026-12-04, session 8: his verdict on v7, and back to v6.1
- His words: "Okay, we went 10 steps back. Bad concept, not my style. And I like the zoom in with the O, but it mustn't show
  my face. It just kind of looks cringe... We need character, we need attitude, we need design, we need creativeness, we need
  to create a memory for someone. They'll think of this website all the time. This is just not it."
- v6.1 is back live (c811d74). The table's code and assets stay in the repo, unused (deleting needs his yes).
- Next: a new concept from his taste, shown to him in motion on his phone before any build (LEARNINGS, session 8 verdict).

## 2026-12-04, session 8: the pinball table (his "go": "I trust your design skills"; live 33482ff)
- **One world: the page is one pinball table.** Backglass at the top: {alqode} in chrome on dark glass (opening); it lights up
  with his real portrait behind the glass and the camera flies through the o (me). Playfield: five targets in the clients'
  colours with the five Blender objects as the table's toys; a hit lights the target and the screen under the backglass shows
  the client's real site (work). One unlit target above the flippers (yours, taps to WhatsApp). Flippers and the ball with real
  physics (play). The ball drains, the plunger fires it up the side lane, the camera rides up to the start (loop).
- Why: a table is designed so every path brings the ball to where the designer wants it, which is what a website that does the
  work is. New second line: "Every path leads to the target." The machine's own order (backglass, playfield, flippers, plunger)
  is the story's order. Keeps his face, the move through the o, colour, physics, a short page and the loop.
- Killed in style frames: the rolling-ball sculpture (seed 1 taken literally: hairline rails, a desk toy at phone size, little
  play) and the word as architecture (seed 2: a postcard at phone size, passive). Frames in `.qc/raw/blender/s8/`.
- Goes if he says go: the particle opening, the ID card, the spiral, the floor of objects (the objects become toys).
- Cost test: the Blender table exported as one model holds 60 fps with 12 draw calls on an emulated S22 (processor only).

## 2026-12-04, close of session 7: back to the drawing board
- His verdict on live v6.1, on his phones: "We gotta hit the drawing board again. It's not looking right. And also when I'm
  scrolling through my phone, it's lagging." He wants a better idea than this one, built in the next session. v6.1 stays live
  until it is replaced (v5.1 is a one-minute rollback if he asks).
- My diagnosis (to be checked on his phones first):
  - **Not right:** a collage of separate inventions (particle dust, chrome type, a real photo, a lanyard badge, flat colourful
    cards in CSS 3D, toy props, emerald glass). Each section was strong alone; together they are not one world. The live 3D
    props looked flatter than their Cycles stills, and literal (a trophy for Trophy SA) reads cute, not premium.
  - **Laggy:** four heavy systems on one page (a 90 000 particle simulation, 30 layered CSS 3D cards, a second WebGL scene,
    scroll-driven DOM), designed and judged on this PC's graphics card, never measured on his phones.
- What must survive into the next idea, because he loved it: things you touch and throw with real physics, colour, his face,
  the move through the "o" ("smooth", "very nice"), a short page, a loop back to the start, attitude over content.

### The next idea: seeds to beat (not decisions; the next session researches, makes style frames, and may beat both)
1. **The machine that does the work** (my recommendation). The whole site is one kinetic machine built in Blender, in one
   material language (brushed chrome, emerald glass, black lacquer, one warm Cape Town light), seen in one continuous camera
   ride. Scroll moves the camera along it; touch sets it going. The visitor's enquiry is a chrome ball.
   - Top: {alqode} is the machine's nameplate; the ball sits in the o. Flick it, or scroll, and it drops in.
   - Me: his ID card is the operator's key card at the control panel, his real photo on it. "You talk to the one who builds it."
   - Work: five stations, each doing its client's job, each with the real website on a small screen in the machine and lit in
     the client's colour. Bochi stacks croffles (his Croffle Tower game), Tiffany's engraves a name on a chain, Trophy SA lifts
     a trophy, Masjid Notify strikes a chime as a light comes on, FAIDA stamps and files a form.
   - Your turn: an empty station, lit, with a slot. "Yours goes here." Tap it for WhatsApp.
   - Loop: a lift carries the ball back up to the o; the page is at its start.
   - Why: it is the headline ("Websites that do the work") made physical, it is physics to touch, the colour comes from the
     clients, it is one world, the loop is native, and one machine in one canvas with baked light can hold 60 frames.
   - Risks: a toy look (needs real modelling and materials, not code primitives), length (keep the ride near 6 screens),
     station complexity (start from one still of the whole machine).
2. **Inside the word.** The {alqode} letters are a building, lit like architecture in Cape Town light (Table Mountain through a
   window). The camera enters through the o and moves through rooms in the letters: me, one room per project with the real
   screens on the walls, an empty lit room that is yours, and out through the o again to the front. Premium baked light.
   Risks: passive (needs touch moments), heavy textures on phones.

## 2026-12-04, session 7: live, and a standing instruction
- His words: "put it live. We don't need preview links anymore. We just push live now." From now on, push finished and tested
  work straight to `main` (alqode.com) without a preview; still say what went live. Deleting, spending and accounts still need a yes.
- His second phone is a Samsung Galaxy S22 Ultra (Android, Chrome). On it the projects section (spiral) is "quite laggy";
  everything else, including the new 3D end, is fine.

## 2026-12-04, session 7: the new end, built after his "go"
- Three kinds made as Blender stills; "Yours is next" won: five objects, one per project, around the empty emerald glass "o".
  Killed: "Make room" (falling chrome letters, empty glass braces: the logo again, and a falling-letters trope) and "The
  message" (a glass speech bubble: a stock icon). The bubble's idea of a message flying to my name became the dive.
- The loop is a dive through the empty o: you enter the site through the o and leave through the o.
- The contact section, the name typing and the falling-pieces footer are gone. The footer is one slim line under the button.
- Copy: "Now let's do yours." / "Five of mine. The empty one is yours." (a draft) / WhatsApp: "Hi Hamdaan, I have seen your work
  on alqode.com. Let's do mine: ".
- Real 3D from Blender, drawn with lit-sphere materials and my own small physics instead of a physics library: lighter, and
  the scene draws only while something moves. No physics or loader library was added.
- Unused files now: `sections/talk.tsx`, `site/footer.tsx`, `site/gravity.ts` (plus `hand.tsx`, `configurator.tsx`). Deleting
  them needs his yes.

## 2026-12-04, session 7: Blender
- He left the choice of tools to me ("whichever you think is best, take your time and research").
- Chosen: Blender's own lab connector over the community one. Made by Blender, no tracking, ships Blender's manual and code
  reference. The community one tracks usage by default and its extras are paid 3D generation we would not use.
- Blender as a portable folder, not the installer: no admin popup, removed by deleting one folder.
- Background scripts do the repeatable renders; the connector is for looking at a scene and adjusting it live.
- His yes (plain chat): push the branch `v6-loop` for a Vercel preview (not `main`), Poly Haven light maps, gltf-transform.
  Paid phone testing (BrowserStack) left out for now.
- His direction: Blender is not only for the brand. "We can create a lot of things with 3D." He trusts the design calls.
- His verdict on the v6 preview: opening, portal, card and spiral are fine. The contact section repeats the opening and must
  change; everything from there to the footer needs attention, as proper 3D. "We need to create a loop. The best loop."
  Responsiveness is left to me; "take your time". He did not paste the ?fps=1 numbers yet.

## 2026-12-03, v5.1 choices (built after his "go")
- Opening: smaller headline and wordmark, one button, "See the work" as a link. The zoom keeps its speed in screens.
- The badge is one object: photo, card and strap shrink together. No fading card.
- Card: elastic strap, pulled in any direction except up. Up belongs to the page.
- Footer: same drop he approved, now on the whole screen. A throw peaks about 1.5 screens up. Tilt code removed.
- Budget: starts at "Not sure yet", no price until the visitor moves it. Bubble and text box are one object.
- Share image: three kinds made. Through the o (recommended), pick a card, and letters in mid air (killed: loses its ends in a
  square and shows neither him nor his work). Orange wall, because green melts into WhatsApp. Case images: one card in focus,
  two real screens behind it, in the project's colour.
- Titles are for search ("Website design in Cape Town"), share titles are for people.

## 2026-12-04, close of session
- He has not seen v6. Next session starts by connecting Blender, then he reviews v6 on his phone.
- He believes the ceiling is the tools, not the ideas: give the next session Blender, research reach, and a branch preview.
- The repo stays public. Slider steps question is moot (the slider is gone in v6).

## 2026-12-03, v6, built on his second review of the live site
- He asked for: a cleaner face in the zoom, no words that say the work breaks, a new kind of contact section, a spiral for the
  cards, a loop back to the particles, and a footer the PC mouse plays with. He wants attitude and craft over content.
- Face: regenerating it was declined. The older, uncompressed copy of the same photo (1024 x 1280) was in our own git history.
- Line: "I design it and I build it. Give your competitors ten years to catch up." Attitude, not a measured claim. The line "My
  clients are still with me" came off with it.
- Contact: the budget slider is out. A visitor's own name built by the particles is the strongest thing the page can say, and it
  makes the page one story: my name, me, my work, your name, play, my name.
- Spiral: first version (seven to a turn, plain backs) read as scattered tiles and was rebuilt as a steep ribbon with depth fog.
- Footer with a mouse: knocked pieces stay on the screen, slow movement touches nothing so buttons still work.
- The loop goes forwards only. Backwards from the top would throw people into the footer by accident.

## 2026-12-03, v5.1 live
- Through a question with options he chose: live now, Through the O. Pushed 3c46bea to main, live in 42 seconds, tested there.

## 2026-12-03, his answers after seeing the report
- Waiting animation: wanted, so people enjoy a slow load. Built as a light passing through the dim word until the particles are
  ready, then the word switches on. It is not a loader: words and buttons are there at once and nothing waits for it.
- Client words: he asked nobody for a quote and suggested writing some. Quotes stay off. What he did confirm, in his own voice,
  is on the page: "My clients are still with me."
- Slider steps stay as a rough guide, his yes. The repo stays public, his choice. An untested iPhone is not a blocker for him.

## 2026-12-02, his phone edits (iPhone 12, Chrome, live v5)
- Approved on his phone: playing with the particles, particles forming the logo, the zoom through the o ("smooth"), the hand of
  cards ("working smooth"), the budget screen, the footer drop and "Put it back".
- Wants: smaller opening text and more breathing space; a card he can really pull (he could only flip it); more breathing
  space around the footer. He gave leave to add our own edits on top.
- Confirmed fact: he replies the same day. Nothing else on the facts list was answered, so it stays off the page.

## 2026-12-02, close of session
- Footer: no tilt and no gyro. Tap, everything drops, grab and throw across the screen.
- His phone: iPhone 12, Google Chrome, Low Power Mode off. No screenshots; he describes.
- He wants the next session to read these files, take all his phone edits first, add its own improvements, and finish so
  he can start posting. Nothing further was built after going live.

## 2026-12-02, live
- Hamdaan chose alqode.com over a private preview. Fast-forward push to main (3c062c2), live in about a minute and
  tested there. Rollback: c7f2e92.

## 2026-12-02, round 3
- Opening scatter reduced: about a quarter fewer loose particles, closer to the word and dimmer. The idle sweep is
  softer and rarer (every 13 seconds after 4 seconds of quiet).
- Keep the leftover images and packages. No other clients to add. Tiffany's page and the case texts were read and liked.

## 2026-12-02, round 2
- His review of round 1 was on the PC, not a phone: portal "very nice, smooth", cases nice, descriptions nice and
  simple, colours liked.
- Opening is 90 000 particles you can play with, which condense into chrome.
- The "o" opens onto his face, which pulls back into an ID card on a lanyard. Own physics. React Bits' lanyard was not
  used (restrictive licence, heavy).
- The photo is a light grade of his own picture, made on this PC. A generated portrait needs his yes first.
- Projects are a hand of cards on one screen. The rail, the word section and the control core are out; his tools sit on
  the back of the card.
- Footer: WhatsApp as a word, tap and everything falls. matter-js 0.20 (MIT, free), downloaded only on that tap.
- Tiffany's Jewellers added, built on Lightspeed.
- Deletion approved and carried out: unused v4 code and public/frames, frames-mobile, video, fonts. 283 files.

## 2026-12-02, Phase C choices that still stand
- Headline: Websites that do the work. "Every layer. Built to earn." is the second beat.
- No loader. Words and a still are in the server HTML; the 3D fades in over the still.
- No bloom or post-processing: it cost download and burnt the braces to mint. One soft wall of light instead.
- Plain three.js instead of React Three Fiber; geometry baked, not built on the phone.
- No GSAP or Framer Motion in v5. CSS and small scripts.
- FAIDA is described from the real workflow (bank forms filled from a case record). No claim to have built its website.
- Slider kept, marked as a rough guide. Free mockup, 24 hour and "live in days" promises are out.
- The bar stays: one tap instead of screens of scrolling.
- Each project has its own colour, from its brand.
- The card grows into its case page. No jelly scroll.

## 2026-12-02, what Hamdaan confirmed
- Bochi is his own cafe (he is the Hamdaan on its site): never shown as a client with a quote.
- Tiffany's was built by him on Lightspeed.
- Not confirmed, so off the page: client quotes and faces, "since" dates, "From R8,000", reply time, FAIDA's website.
- Still unconfirmed but on the page: the slider's price steps (marked as a guide), "co-owner", the tools on the card.

## 2026-12-02, the brief
- Business owner, mid-range Android, opened from WhatsApp. 5 seconds, 30 seconds, message.
- Voice "I". Prices in rands. No em dashes, no "studio", no two-letter abbreviation for artificial intelligence.
- Every claim must be confirmed. Never invent a quote, number, client or result.
