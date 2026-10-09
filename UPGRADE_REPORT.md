# Upgrade report

## Files

- Modified: `index.html`.
- Created: 15 unchanged PNG originals in `assets/originals/` and 15 fingerprinted
  lossless WebP runtime assets in `assets/`.
- Created: `assets/sources.json`, `assets/manifest.json`.
- Created: `tools/optimize_assets.py`.
- Created: `tests/game.test.cjs`, `tests/http.test.py`,
  `tests/original-function-hashes.json`.
- Created: `README.md`, `UPGRADE_REPORT.md`.

No commit, push or deployment was performed. No artwork was recreated.

## Image optimization

All 15 original URLs returned HTTP 200 and their bytes were saved unchanged.
Runtime PNGs were converted to lossless WebP with exact transparent-pixel RGB
preservation. All 15 were decoded and compared against originals: identical
width, height and every RGBA byte. This exact comparison is stronger than a
visual similarity check. Source resolution was deliberately retained to avoid
resampling text and to support enlarged/high-density Genially displays; the
optimization reduces transfer size, not decoded image memory. Full-resolution
assets are rendered proportionally at the original interface sizes.

| Asset | Dimensions before/after | Original PNG bytes | Lossless WebP bytes |
|---|---:|---:|---:|
| check | 640×640 | 580,553 | 236,338 |
| fish | 640×453 | 374,570 | 203,242 |
| frame | 640×320 | 408,053 | 214,612 |
| puzzle-01 | 640×391 | 372,089 | 199,878 |
| puzzle-02 | 640×391 | 371,455 | 200,138 |
| puzzle-03 | 640×391 | 371,982 | 200,570 |
| puzzle-04 | 640×391 | 371,490 | 199,336 |
| puzzle-05 | 640×391 | 372,285 | 199,712 |
| puzzle-06 | 640×391 | 371,865 | 200,122 |
| puzzle-07 | 640×391 | 371,046 | 199,814 |
| puzzle-08 | 640×391 | 371,178 | 199,948 |
| puzzle-09 | 640×391 | 371,799 | 200,938 |
| puzzle-10 | 640×391 | 370,657 | 200,324 |
| puzzle-11 | 640×391 | 371,396 | 201,002 |
| puzzle-12 | 640×391 | 370,243 | 199,678 |
| **Total** | | **5,820,661** | **3,055,652** |

Reduction: **47.50%**. Originals remain in the published
project for provenance but are not requested by the game.

## Implementation

- Replaced every external runtime image URL with a relative local fingerprinted
  path. The project has no image-host dependency.
- Added independent idle/loading/ready/error state, cached promises, explicit
  decoding, a 15-second timeout and user-triggered retry with a cache-bypass
  query for failed requests. Ready assets are reused.
- A selected puzzle waits for its own image and shared fish/frame/CHECK artwork,
  never all 12 puzzles. Loading and error/Retry feedback use the existing modal.
  Answers are disabled until decoding completes. Shared fish-artwork failure
  opens recovery feedback so an invisible fish is not needed to reach Retry.
- Puzzle alt text is always “Word puzzle”, never its answer.
- Added a transparent 1280×720 stage, centered and uniformly scaled by the
  smaller viewport ratio. Original layout pixel coordinates are preserved at
  native size; fish, modal and fireworks use stage coordinates. Fish image
  object-fit now preserves its source proportions inside the original 180×120
  box. Modal dimming and all original backgrounds/colors remain.
- Only correct/wrong envelope outputs pass through an answer-only GainNode
  with gain 0.5. Their original frequencies, waveforms, start/stop times,
  note intervals and 0.08→0.01 envelopes are unchanged. Click, bubble and
  victory connect directly to the destination as before.
- Added submission guards and disabled input while a result is pending.
  Wrong-answer input unlocks after the existing 500 ms feedback; success
  closes after 800 ms; third failure reveals the answer for 2500 ms.
  Puzzle-scoped timers are cancelled on close and callbacks validate a
  generation token. Late loading responses cannot replace a newer puzzle.
  Held Enter events are ignored. No scoring or attempt rules were changed.
- Preserved all 12 words, fixed fish-to-puzzle mapping, count, answer
  normalization, removal on success OR third failure, 500 ms final delay,
  victory text/melody/pulse and 25-particle fireworks every 400 ms.
- Movement probabilities, speed limits, frame-based updates and direction
  changes are unchanged. Resizing scales stage coordinates instead of
  recalculating gameplay bounds from the viewport.
- Removed misleading HTTP-cache meta tags. Used content-hashed filenames,
  reproducible manifest/path updates, and no service worker. The existing
  GitHub Pages/Genially URL remains the intended release URL. Existing
  cached HTML and open iframes cannot be forced to update immediately.

## Tests actually executed

1. Downloaded all original images and validated PNG signatures.
2. Decoded all 15 optimized files and compared all RGBA bytes and dimensions
   with originals; all identical. Verified original SHA-256 and runtime
   filename hashes, sizes and index.html references.
3. Executed the actual inline game script in Node with controlled DOM/image/
   audio/timer test doubles. All 12 correct paths and all 12 three-failure
   paths passed, including uppercase/outer-space normalization, blank
   responses, Enter/CHECK, rapid duplicate submissions, held Enter,
   exact close/reveal/final delays, fish removal and victory/fireworks.
4. Simulated slow images, network errors, decoding errors and timeouts.
   Loading blocks submissions, unrelated ready puzzles remain available,
   Retry recovers puzzle/frame/CHECK/fish errors, and stale image callbacks
   and timers cannot change subsequent puzzles. All passed.
5. Checked executed scaling calculations at 1920×1080, 1280×720,
   960×540, 640×360, 800×600 and 360×640, plus resize. Stage, modal/CHECK
   coordinate extents and fish bounds fit. Transparent CSS, proportion
   preservation and original dimming assertions passed. These are
   coordinate/CSS checks, not browser-rendered screenshots.
6. Recorded Web Audio connection/automation calls in test doubles: correct
   and wrong route through exactly 0.5 gain; other effects bypass it.
   Compared function hashes with the original source after only permitted
   routing/stage substitutions: all five sounds, movement, fireworks and
   victory screen matched. This verifies signal routing, not acoustic
   measurement on a device.
7. Started a temporary loopback HTTP server and fetched HTML plus all 15
   runtime assets at root and GitHub Pages-style project paths. All 32
   requests returned 200 with exact file bytes and correct image/webp MIME.
8. Inline JavaScript parsed and ran through all above paths without uncaught
   exceptions in the automated environment. No connected browser was
   available, so no real browser console inspection was performed.

## Remaining limitations and manual checks

- Real-browser visual layout, actual iframe compositing/transparency, network
  throttling/request-blocking, audible effects and the final animated sequence
  must be verified locally and in Genially. No browser screenshots or actual
  Genially checks were executed.
- The native composition is based on 1280×720. Other 16:9 sizes scale all
  elements consistently; different aspect ratios leave transparent unused
  areas. Filling a non-16:9 rectangle without cropping or distortion is not
  possible while preserving a 16:9 composition.
- Full-resolution lossless artwork totals about 3.06 MB. Decoded
  memory is not reduced. Retaining resolution prioritizes exact artwork and
  sharp text over additional savings from resampling or lossy compression.
- Fish proportions are corrected with contain, so its painted silhouette may
  be slightly narrower than the formerly stretched image within the same box.
- Frame-rate-dependent movement and ongoing final fireworks were deliberately
  preserved. Small/mobile keyboards and browser audio policies need device
  checks. At 640×360 the uniformly scaled input font is 11 px; readability
  and mobile focus/zoom need manual review without changing the design.
- Current browsers support WebP and Image.decode; legacy browsers are not
  included in the automated compatibility checks.
- Deployment settings cannot be verified from this folder, which has no .git
  metadata or Pages workflow. Asset inclusion is verified locally. Actual
  publication remains a separate authorized step.
- Full resolution was retained rather than generating smaller display-size
  derivatives. If additional transfer savings are required, that would need
  separate rendered comparison of resized candidates at target sizes.

## Local verification

Follow README.md. Run `node tests/game.test.cjs` and
`python3 tests/http.test.py`. Serve using
`python3 -m http.server 8765 --bind 127.0.0.1`, then open
http://127.0.0.1:8765/ and perform the listed browser checks. The local server
is separate from deployment and can be stopped with Ctrl+C.
