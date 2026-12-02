# LEARNINGS

Mistakes, failed tests and surprises, with the lesson. Newest first. This repository is public: never record secrets or private client details here.

## 2026-12-02, round 3
- The footer crashed for Hamdaan and not for me: DeviceOrientationEvent does not exist on an insecure address (http on the network), and every test ran on localhost, which counts as secure. Lesson: test on the same address he opens. Look optional browser features up on window.

## 2026-12-02, round 2
- fract(seed * k) for several randoms from one seed lines up into visible bands. Use a hash per value.
- Clearing a simulation texture with the page's tinted clear colour gave every particle a starting speed. Clear to zero.
- A window drawn in screen space through a small hole shows the middle of the picture (a nose). Centre it on the hole and scale it with the hole.
- Synthetic scroll gestures after manual touch events in the same session report no scroll. Test swipes in a fresh page before believing a trap.
- Focus inside an overflow:hidden box scrolls the box. Use overflow: clip.

## 2026-12-02, Phase C and D
- A picture with srcset reports a density-corrected size, so uploading it to WebGL overflowed and the window went black. Draw it to a canvas at a known size first.
- Chrome faces looked flat because averaged edge normals leaked into them. Force flat faces to exactly flat and let only the bevel curve.
- scroll-padding for the top bar stopped #work 64px short, so the portal never finished on desktop. A negative scroll-margin on the anchor fixes it.
- Setting a CSS variable on <html> every frame recalculates styles for the whole page. Set styles on the element instead.
- Starting the 3D right after hydration cost 910 ms of blocking time in Lighthouse. Waiting for load and idle, and yielding between steps, brought it to about 160 to 280 ms.
- A chained test run printed a pass line after the build had failed. Check that the server answers and count the rows before believing a pass.
- A headless run on a desktop graphics card shows 60 frames a second at any CPU slowdown. It says nothing about a phone.
- Ran one broad git rm that removed old v4 files and dead helpers along with code being replaced. Only the named cuts were approved. Restored all of them from git at once. Lesson: a go covers what it names. Deletions get listed and asked for, never folded into a rewrite.
- The FAIDA card claimed lead-to-calendar booking. The actual workflow screenshot shows bank forms being filled from a case record. Lesson: read the evidence before repeating the copy.

## 2026-12-02, Phase A inspection of the live v4 site
- WebGL off: the whole page dies with "Application error". An uncaught WebGL error unmounts React. Lesson: the canvas needs a support check and an error boundary.
- JavaScript off: the loader covers the page forever, and `.reveal` content is opacity 0. Old docs claimed no-JS was safe. It was never tested. Lesson: test the claim, not the intention.
- Layout shift (CLS) measured 1.0 on a phone. Cause: the hero is `ssr:false`, so `<main>` sits at y=0 and is then pushed down 420vh. Lesson: reserve the hero in server HTML.
- The custom cursor component always renders its two circles, so they sit on the logo on every touch device. Lesson: gate rendering, not only the listener.
- 844x390: hero headline overlaps the wordmark. 2560: hero is small and the gallery is cut mid-card.
- First Tab press lands on an invisible hero button (opacity 0 but focusable).
- `utm_source` on wa.me links records nothing. WhatsApp drops it.
- Lab: the recorded LCP was the loader's counter, not content, so a good LCP number was hiding a 7.3s wait (4x CPU, 1.6Mbps).
- Project screenshots no longer match the live client sites. Recapture before relying on them.
- Headless Chrome with `channel:"chrome"` and `--use-angle=d3d11` uses the real GPU on this PC, so WebGL screenshots are trustworthy. It still says nothing about a phone GPU.
- PageSpeed Insights API without a key: daily quota was used up. Lighthouse runs from a temporary folder with npx.
- Portal geometry: the "o" opening is roughly 260x300 of a 4292-unit mark after bevel. Opening fills a 390x844 screen at about 0.66 world units, desktop at about 0.36. Near plane is 0.1, so it works without tricks.
