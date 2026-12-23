# After Manhattan v47 · Frame timing and memory

Across three paired landscape runs, the slowest frame dropped 34.6% and P95 fell 21.3%. The portrait run had a lower maximum and used 60.2 MiB less peak process memory. Landscape peak process memory rose 27.8 MiB, and portrait P99 was higher. The renderer ran in software and missed the 16.67 ms frame budget on both builds.

## What changed

- A depth-only draw now reuses identical positions within each visibility cell. It preserves triangle order, the original coordinates and ownership by individual meals and beds. The position buffer went from 582,372 to 215,284 vertices, saving 4,405,056 bytes on the GPU. A CPU lookup retains about 1.11 MiB of local indices. The builder uses growable typed buffers instead of a temporary list of 1,747,116 JavaScript numbers.
- From rooftop viewpoints the depth draw now covers nearby structural faces before expensive materials are shaded. It uses the current color pass selection and drops any group of faces whose fine visibility checks rejected part of it. This adds a small amount of depth-only work to reduce overdraw, without another render target. The resolution, render presets, lighting programs and material maps are unchanged.
- Visibility construction uses typed storage for dense surfaces and a temporary list of links into the builder. Runtime selection checks individual face orientations and skips masonry checks when a run cannot be behind either wall. Small shop meshes use the same window test as larger ones.
- When the estimated time until a reflection refresh shrinks by more than 1.4 frame intervals in one tick, the first preparation draw now takes 70% of the estimated static work with two ticks left, or 47% with three. The previous split took 50% or 41%. The projection, target size, refresh deadline, draw order and publication check stay unchanged. Dynamic objects, glass and moving lights still finish on the due frame.
- Both rain views share one seed buffer. At heights over 10.01 m the renderer skips the 1,296 impact instances the shader already discarded. Airborne drops retain their original variation and blend order.
- Single-span pickups no longer allocate a whole-mesh mask. Multiple spans get a bounded mask. Uploads cover the changed index prefix and any outstanding updates. Picking up a portion invalidates the shadow cache even if neither the sun nor camera moves.
- Sound banks still download concurrently. Two slots limit overlapping MP3 reads, decoding and resampling. The stream fallback shares that budget. Disposal cancels queued decode work.

## Survival and image checks

In a stress test, all 1,710 portions were removed individually from the fully populated, unculled district. Each simulated GPU update had to match the complete CPU index array. Total requested index uploads fell from 305,648,394 to 148,270,998 bytes (51.5%). The largest pickup fell from 833,430 to 587,304 bytes (29.5%). Live visibility selection, pending repacks and multi-item save restoration can change these totals.

All 66 module tests passed across the suite and targeted reruns. The geometry audit covered 192 poses and 332 passes with zero missing samples out of 5,549,977. The hand tests covered 750 poses and 496 continuous wrist contacts. The gameplay checks covered all 20 portion types, exhaustion, water use, sleeping, wake-up, inventory restoration, reflections and cached depth. The packaged game passed 132 desktop presentation checks and 84 portrait travel checks, including a nighttime save with low reserves and two previously consumed items. All 70 images uploaded before gameplay and the decoded queue peaked at 18 MiB.

For visual comparison, the original and candidate rendered 108 landscape and 252 portrait frames, including warmups. 100 landscape frames and 233 portrait frames matched v46 byte for byte. The differences were confined to 17 pixel samples across eight landscape rooftop frames and 52 across 19 portrait rooftop frames. The largest channel difference was one level out of 255. All 24 pairs of end-of-stop image hashes matched. The paired runs passed 1,208 GL checks. At the pizza shop in portrait, culling hidden fittings saved three reflection submissions across 36 frames. The image still matched in every frame at that stop. The timed runs used separate processes without per-frame capture.

The original build and the candidate both had two obsolete shading entries. Neither was read during district construction. Removing those records saved 3,787 source bytes and left all 262 active records unchanged. The light-bake check then matched 1,908,259 vertices. The timed, captured and packaged builds include this cleanup.

A discarded prototype combined draws across the two banks of the street. It cut landscape draw calls by about 3% but produced a 1,007 ms rooftop frame and slower maxima across three runs. The release keeps the original building batches. A second candidate with early depth and the original reflection schedule reduced landscape P95 by 8.3% but reached 833.79 ms worst case versus 760.05 ms in its paired v46 runs. Tracing the rooftop revealed that an apparent two-tick lead sometimes disappeared in the very next frame. That left more than half the static work on the frame with dynamic objects. The final measurements below test the revised schedule against fresh v46 runs. All prototype results are excluded from the release timing table.

## Renderer measurements

The baseline is the v46 release at [c151336](https://github.com/itsrolf-sudo/aftermanhattan/commit/c15133698078025fae22f00b43fb40f6c8c6e468). The published v46 landscape result was 460.87 ms versus 404.47 ms in v45. Each came from a single software run. A fresh comparison tests both builds on the same host and records every maximum, including outliers.

| Route | Build | Frames | Mean ms | P95 ms | P99 ms | Worst ms | Peak RSS MiB |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Landscape · 416 × 234 · Balanced | v46 | 216 | 196.48 | 503.87 | 775.11 | 1382.58 | 1,776.6 |
| Landscape · 416 × 234 · Balanced | v47 | 216 | 177.19 | 396.64 | 624.21 | 903.95 | 1,804.4 |
| Portrait · 234 × 416 · Performance | v46 | 216 | 140.67 | 383.89 | 478.48 | 792.55 | 1,774.0 |
| Portrait · 234 × 416 · Performance | v47 | 216 | 139.79 | 369.69 | 627.76 | 682.63 | 1,713.8 |

Landscape combines all three runs. P95 and P99 refer to the nearest rank across all measured frames. Peak RSS is the largest process high-water mark across the runs. Each individual result appears below.

| Pair | Worst ms, v46 → v47 | Change | Peak RSS MiB, v46 → v47 | Change |
| --- | ---: | ---: | ---: | ---: |
| Landscape 1 | 1049.76 → 455.89 | -56.6% | 1,752.5 → 1,793.8 | +2.4% |
| Landscape 2 | 734.00 → 568.92 | -22.5% | 1,776.6 → 1,803.5 | +1.5% |
| Landscape 3 | 1382.58 → 903.95 | -34.6% | 1,751.3 → 1,804.4 | +3.0% |
| Portrait 1 | 792.55 → 682.63 | -13.9% | 1,774.0 → 1,713.8 | -3.4% |

All three landscape pairs had lower maximum and P95 times. The busiest landscape frame required 404 draws instead of 425. Peak triangle count changed by 0.06% (490,468 → 490,764), including depth-only work. The number of shader programs and textures stayed at 110 and 184 for landscape, 108 and 183 for portrait.

Absolute times vary considerably across software runs. This comparison cannot establish a specific speedup on physical GPUs or a return to the historical v45 time. The portrait P95 improved 3.7%, but P99, the third-slowest of 216 frames, rose 31.2%. The worst frame also grew at the café in both orientations and at the workshop in portrait. Landscape peak process memory rose 1.6% despite the reduction in depth storage. The landscape memory target remains open.

Each location below shows v46 → v47, in milliseconds.

| Stop | Landscape mean ms | Landscape worst ms | Portrait mean ms | Portrait worst ms |
| --- | ---: | ---: | ---: | ---: |
| Pizza shop | 105.66 → 98.60 | 271.67 → 161.10 | 108.35 → 117.82 | 393.22 → 343.49 |
| Rooftop | 391.13 → 349.27 | 1382.58 → 903.95 | 328.35 → 325.47 | 792.55 → 682.63 |
| Bodega | 157.26 → 142.47 | 506.48 → 382.53 | 118.56 → 95.83 | 311.83 → 183.56 |
| Café | 156.62 → 145.62 | 395.31 → 568.92 | 77.42 → 82.00 | 129.98 → 182.08 |
| Shelter | 203.25 → 198.42 | 631.80 → 477.57 | 123.57 → 129.08 | 311.74 → 250.12 |
| Workshop | 165.00 → 128.76 | 1049.76 → 263.35 | 87.79 → 88.55 | 137.31 → 276.07 |

## CPU and memory

The CPU-only test builds the district with canvas stubs and forces a new geometry selection at every frame. It pans through six locations at two aspect ratios, using 60 poses per location over three repetitions. The GL driver, reflection scheduler and texture decoding are outside this measurement.

| CPU measurement | v46 | v47 |
| --- | ---: | ---: |
| Peak process memory at depth setup | 390.1 MiB | 338.8 MiB |
| Peak process memory through traversal | 390.1 MiB | 345.6 MiB |
| Depth positions before upload | 6.66 MiB | 2.46 MiB |
| Average landscape selection time | 10.15 ms | 9.76 ms |
| Average portrait selection time | 8.99 ms | 7.29 ms |

Peak memory in the CPU-only process fell by 44.6 MiB (11.4%) through traversal. The depth setup samples include temporary allocations. The index lookup survives upload, so retained array buffers in the full renderer grew by about 1.1 MiB. This is a tradeoff against the smaller GPU position buffer and reduced construction scratch space. The CPU test uses the same visibility and depth code as the release.

## Sound startup

Three fresh loads per build of all nine offline banks at 48 kHz decoded the same 325 regions and 108,687,912 bytes of PCM. At most two decoders ran simultaneously in v47 versus six to seven in v46. The three v46 processes peaked at 189.3, 191.9 and 203.4 MiB, and v47 at 182.9, 199.3 and 193.0 MiB. Another v47 validation reached 202.9 MiB. The cap bounds concurrency. The observed range does not establish a consistent reduction in process memory. These isolated audio numbers and the CPU selection numbers cannot be added to the renderer measurements.

## Benchmark scope

Each renderer pair used separate ANGLE GLES processes on Mesa llvmpipe with three rendering threads. The test ran the builds in alternating order, waited for GPU completion and used the same 60 Hz simulation steps, travel and dynamic weather. Each of six stops included six warmup draws and 12 measured draws in landscape or 36 in portrait. The stops cover the pizza shop, rooftop, bodega, café, shelter and workshop. Startup, readback, audio, browser composition, menus and full hand playback are outside the timed interval. Peak resident memory includes JavaScript, native driver caches, decoded assets and the software renderer. It is sensitive to collection timing and cannot establish device VRAM usage.

The 60 FPS target requires 16.67 ms per frame. This host has no physical desktop or mobile GPU. The software route misses that budget on both builds. Real-device timing remains unverified. The separate device test records 432 browser frame intervals across the same six locations and reports average FPS, P95 and maximum. It uses the normal resolution caps, Balanced for a fine pointer and Performance for a coarse pointer.

## Reproduce

Use the dependencies in the README and set PREVIOUS to a v46 checkout. Repeat the landscape pair three times with different output paths. For full image comparisons, run tests/renderer.cjs separately with DIST pointing to each dist directory, GPU_TIME=0 and CAPTURE_ROUTE set to a new RGBA file. Never time a capture run.

```sh
node tests/audio-memory.mjs
node tests/acoustics.mjs
node tests/audio.mjs
node tests/frame-storage.mjs
node tests/survival.mjs
node tests/structure.mjs
N=60 REPS=3 VERIFY=0 node --expose-gc tests/view-route.mjs
node tools/offline.cjs /tmp/after.html
node tests/presentation.cjs /tmp/after.html
PORTRAIT_BOOT=1 PORTRAIT_ROUTE=1 SAVED_BOOT=1 node tests/presentation.cjs /tmp/after.html
node tools/offline.cjs /tmp/after-device.html --device

export PAIR_DIST="$PREVIOUS/dist" GAME_QUEUE=1 WARM_LIGHTS=1 GPU_TIME=1 LP_NUM_THREADS=3
export MALLOC_ARENA_MAX=2 MALLOC_TRIM_THRESHOLD_=131072
export WARM=6 PIXELS=0 EXACT=0 VIEWS=012345 INTERIORS=1 DISTRICT_SWEEP=1 ROUND_TRIP=1 FOOD_ROUTE=1
W=416 H=234 Q=1 N=12 OUT=/tmp/land.json node --expose-gc tests/camera-pair.cjs
W=234 H=416 Q=0 N=36 OUT=/tmp/port.json node --expose-gc tests/camera-pair.cjs
```
