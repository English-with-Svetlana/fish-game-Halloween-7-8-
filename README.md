# Fish Word Game — Halloween

A transparent HTML game for a 16:9 Genially iframe. Native stage: 1280×720.
All runtime artwork uses relative, fingerprinted local assets. No build step,
external image host, service worker or package installation is needed to play.

## Local verification

From this directory:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open `http://127.0.0.1:8765/`. Stop the server with Ctrl+C.
Use browser responsive tools at 1920×1080, 1280×720, 960×540 and 640×360.
Check fish bounds, modal, puzzle, input, CHECK, final text and fireworks.
A transparent page may appear white in a standalone browser tab; verify actual
transparency by embedding it over a colored parent, then in the Genially slide.
The game itself never supplies a page background. Non-16:9 viewports have
transparent unused areas rather than distorted artwork or cropped content.

Use CHECK and Enter, rapid repeated presses, correct/incorrect/blank answers,
and three failures. Confirm the fish disappears on success or after three
failures and that completing all 12 tasks starts the original victory sequence.
Listen to bubble, click and victory sounds, and the quieter answer sounds.

For loading tests, enable network throttling and disable browser cache. Click a
fish before its image arrives: the modal should show Loading and reject answers.
Block a puzzle request using browser request blocking: expect Image unavailable
and Retry. Unblock it and click Retry. Also test blocked frame/CHECK requests and
blocked shared fish artwork; the latter must offer Retry without consuming a fish.
Inspect the console for errors. Real browser checks were not executed in this
session because no connected browser was available.

## Automated checks

```sh
node tests/game.test.cjs
python3 tests/http.test.py
```

The first command executes the real game script with DOM, image, Web Audio and
clock test doubles. It checks logic and coordinates, not browser layout or audio
hardware. The second starts and closes a temporary loopback server and verifies
all runtime files at both root and project-hosting paths.

## Lossless assets and future updates

`assets/originals/` retains all 15 downloaded PNGs unchanged. `assets/sources.json`
records their URLs and SHA-256 checksums. `assets/manifest.json` records optimized
sizes and paths. Runtime WebP files preserve every decoded RGBA pixel, including
RGB under fully transparent pixels. Full resolution is retained to avoid text
resampling and support scaled/high-density displays. No lossy compression or
artwork reconstruction is used.

To rebuild the assets in an isolated Python environment:

```sh
python3 -m venv /tmp/fish-asset-tools
/tmp/fish-asset-tools/bin/pip install Pillow
/tmp/fish-asset-tools/bin/python tools/optimize_assets.py
```

The script verifies original checksums and pixel identity, creates filenames
containing a hash of the compressed bytes, updates the manifest, and replaces
old manifest paths in index.html. For an authorized future artwork change,
update the original and its recorded checksum first. Keep old fingerprinted
assets during a release transition so cached HTML can still resolve them.
The manifest is build/report metadata; the game does not fetch it at runtime.

A future GitHub Pages release must include index.html and the entire assets/
directory. Keep the repository name and Pages location unchanged to preserve:

https://english-with-svetlana.github.io/fish-game-Halloween-7-8-/

A future publication is a separate action; this upgrade was not deployed.
Fingerprinting prevents reusing an old asset under a changed asset filename.
It cannot force an already-open iframe or a cached HTML page to update.
The previous live measurement showed HTML Cache-Control: max-age=600; Pages
publication and browser/CDN caches can delay updates. Reload after publication
and verify the new asset filenames in browser network tools. Do not change the
URL embedded in Genially. No immediate cache invalidation is guaranteed.

See UPGRADE_REPORT.md for the implementation and verification results.
