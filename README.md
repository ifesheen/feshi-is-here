# Feshi is here: futuristic portfolio

A separate immersive portfolio (2026-11-26). The existing site in `../project/` is
untouched. The motion and pacing take cues from studiomirage.io, but all code,
shaders, artwork and sound here are original.

Run: `python3 -B start.py`, then open http://127.0.0.1:4180/. No build or install is needed.
Three.js r160 is loaded locally from `vendor/`. Fonts come from Google Fonts, with fallbacks.

## Flow
Loader counter → sound gate ("Click to enable sound" / "Enter in silence") → hero
→ scroll-driven flight through a neon light tunnel → manifesto → six project panels
(hover = bulge + RGB split, click = camera dives into the panel, then the case study opens)
→ capabilities → exit portal + contact CTA.

Tunnel interactions (added 2026-11-26): the tunnel is serpentine and the camera banks
into its turns. The wall bulges and lights up toward the cursor. Crystal shards get pushed
away by the cursor. A click on empty space sends a shockwave pulse. Holding the mouse,
holding a touch or holding Space charges and then engages warp: hyperspace speed, a FOV
punch, a riser sound and auto-flight. Releasing drops you out with a shockwave. Hex gates
sit between chapters and flash, chime and show a HUD title as you pass through them.
Skill text rings orbit the tunnel. Each zone has its own palette (works = cyan/magenta,
capabilities = violet/mint). `?debug=1` exposes `window.__fih`.

Routes: `#/works` (index with a cursor-following preview), `#/work/<slug>`, `#/about`, `#/contact`.
Esc returns home. `?motion=off` or the footer toggle shows the Calm view (no WebGL), as does
OS reduced motion.

## Files
- `data.js`: identity (copied from ../project/profile.json), projects (PLACEHOLDERS) and services.
- `art.js`: generated placeholder artwork. Replace it with real images when projects arrive.
- `scene.js`: tunnel, rings, speed streaks, panels, portal and the camera dive.
- `audio.js`: synthesized ambient pad, velocity wind, hover/tick/whoosh/chime.
- `app.js`: loader, smooth scroll, chapters, HUD, cursor, labels, routing and pages.
- `style.css` / `index.html`: layout and HUD.

Sound pauses while the tab is hidden (visibilitychange / pagehide) and resumes only if it was on (2026-11-27).

## Opening push (2026-11-27)
Before the loader counter, Feshi pushes a black wall off screen with both hands, revealing "FESHI IS HERE"
(motion inspired by the opening of huyml.co; artwork and code are original). Then the scene fades into the
usual loader + sound gate.
- `push.js` builds a cut-out puppet at runtime from `img/feshi-push.png` (profile cut from
  `img/feshi-turnaround.webp`): head, body, two arms (raised to push), two legs (stepping), each turning
  around its own joint. The back arm and leg are shaded darker.
- Motion (v2, natural): she is ~30% of the screen height. Planted feet stay fixed while the hip travels
  (leg angles come from foot positions), the swing foot lifts and lands under the hip, and hip height
  follows the supporting leg. Slow first steps, a pause to catch breath (head drops, more sweat), quicker
  steps, a final shove; the wall gives way, she stumbles, drops her arms and brings her feet together while
  the scene fades into the site. Lean, head and arms are springs (follow-through). Fixed-step simulation.
- Tap/click, Enter or Esc skips it; Calm mode and reduced motion skip it entirely.
- `?debug=1` exposes `window.__push.seek(seconds)` to freeze any frame.

## Simpler intro (2026-11-28)
- The push scene is pure white with "FESHI IS HERE" on one line. The old loader page (counter + "Click to
  enable sound" gate) is gone: once the scene is ready and the push ends, the site opens straight on the
  intro. Sound stays off until the header Sound toggle turns it on.
- Intro: "FESHI IS HERE" on one line; a clear button "Scroll or click to enter the tunnel" (phones: "Swipe or
  tap to enter"); a click on empty space on the intro also flies into the tunnel. Hold still warps.
- Logo and favicon: a 4-point sparkle star (gradient cyan → violet, gentle twinkle) instead of the circles.
- Tunnel: the octahedron "cubes" are now flat stars, many small and a few large (4-point sparkles, 8-point
  bursts, 5-point stars) that face the camera, turn, wobble and twinkle; the cursor still pushes them.
- HUD texts removed (top-left system/clock, bottom-left depth/velocity); the footer says "Product designer"
  on the left, with the Motion toggle on the right.

## Black + pink chrome (2026-11-28)
- Palette: black base, hot pink accent (`--cyan` now holds pink, `--violet` silver), silver lines and stars,
  white light at the exit. Tunnel zones go silver/pink → pinker → white at the portal.
- The wall texture where the cursor light falls is now glitter: tiny star-dust that glints (old tiles gone).
- The exit portal is a lit sparkler: a white-hot core with flickering spark rays, plus 3D sparks that fly out
  towards you and arc down under gravity.

## Mycelium in chapter 01 (2026-11-28)
The "End-to-end" mycelium from the main site now grows across the screen during chapter 01 (Signal): veins grow from a glowing core with travelling pulses, brighter near the pointer. It rides on the camera (scene.js, `buildMycelium` / `updateMycelium`).

Nickname for this site: **Sparkle Tunnel** (folder `feshi-future/`, port 4180).

## Reversed push + star gates (2026-11-28)
- Feshi now pushes a WHITE wall; the black world opens behind her (name in white → pink). A thin silver rim and pink glow keep her readable on black.
- The hexagon gates between chapters are now 4-point sparkle stars (neon tubes + a filled star membrane), matching the logo.

## Works + spore end (2026-11-28)
- Header "Works" opens the works gallery copy at http://127.0.0.1:4177/feshi-is-here/ (feshi-works/, Orb view first).
- The tunnel ends in a dense cluster of glowing spores with pink veins and beads of light running along them (the sparkler rays are softer behind it).

Mycelium layer in chapter 01 turned off for now (`MYC_ON = false` in scene.js).

## 2026-11-29 — opening with Feshi's own video
- `push-video.js` + `img/feshi-push.mp4` (Feshi's clip, audio track removed): the grey room is keyed out live in
  WebGL so the white wall she pushes reveals the black world and "FESHI IS HERE"; a last shove sends the wall off
  screen with a pink flash, then the intro. Falls back to the puppet `push.js` when video/WebGL can't run.
- `start.py` now serves byte ranges (Safari needs them for video).
- Fixed: Calm mode (`?motion=off`) crashed on start (`pushDone` used before it was declared).
