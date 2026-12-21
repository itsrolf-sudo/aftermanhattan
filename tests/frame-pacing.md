# After Manhattan | Frame pacing in v32

The tests below compare matched game frames. The original 20.9% increase came from two short software-rendered runs of v30 and v31. These new tests compare v32 with each earlier version in separate pairs. Compare values within each table. Host speed varied between runs.

**60 FPS requires a frame every 16.67 ms.** This computer exposes only ANGLE over Mesa llvmpipe, a CPU renderer. These measurements show changes in workload and elapsed time on that driver. They cannot establish the frame rate of a desktop GPU or a phone.

## What changed

Four of the five longest v31 portrait frames in the original profile captured the water reflection. Each of those frames submitted more than 430 draws. Hand poses took 0.11–0.13 ms on the five slowest frames. An instrumented replay isolated the individual passes. The ladder reflection took about 98–106 ms compared with 106–125 ms for the primary view. Those diagnostic timings included separate synchronization after every pass and are excluded from the tables.

- The renderer prepares opaque portions of a large reflection up to three ticks before the original deadline. It uses a single projection for the entire image and publishes colour, depth and reprojection parameters together. Glass, wildlife and other moving parts finish on the due frame. A short projection of the player’s travel anticipates when parallax will shorten the reuse interval. Rapid changes abort the pending work. Small images with few objects, oversized targets and unavailable spare attachments use the ordinary full refresh.
- During a door swing the renderer saves the static background in a small shadow tile. A GPU copy restores the exact depth and colour before moving casters redraw. Publishing a new sun map invalidates the tile.
- Both sides of the flood surface keep their original vertices, triangle order, displacements and shading. A frustum test omits offscreen strips and columns. The district's fixed transform parents also avoid redundant matrix propagation.
- Shop counters, exterior walks and facades share the existing opaque depth draw over a longer stretch of the climb. Wrecks and curbs fill depth before the pavement under them. The renderer can reject hidden fragments without changing which geometry appears.
- The tradeoff is an extra colour and depth buffer during staged updates, capped at 1.2 million pixels. With half-float colour and 32-bit depth this costs at most 13.8 MiB before driver overhead. In the 288 × 512 portrait mirror it costs 1.69 MiB. The shadow tile uses at most 0.93 MiB. Process memory is measured separately and includes the software renderer.
- Hand geometry, animation, camera, controller, water shaders, shadow resolution and quality presets are unchanged from v31. Prediction applies only to the reflection. It never delays an input or a main camera draw.

## Reading the measurements

Each pair used two game instances, alternating their order on consecutive frames. One circuit climbed a ladder, opened the bodega door, operated a shelter switch and swam in the canal. Each action included six warmup and twenty timed frames. Three circuits gave 240 measured frames per build for each comparison. The p95 value is the 228th frame after sorting those 240 durations from shortest to longest. Each action row pools sixty frames. Negative changes indicate less time or less work.

The simulation advances at 60 Hz independent of rendering speed. Wall time includes the controller, scene submission and waiting for GL completion. GL elapsed comes from the driver's timer query. Process CPU sums the time on all threads. None of the benchmark fences or readbacks run in the published game. Timings exclude loading, browser compositing, device input, audio and image readback. The two viewports preserve the original profile dimensions. These are scaled tests, not native screen resolutions.

## Portrait, Performance · 234 × 416

| Measure | v31 mean | v32 mean | Change | v31 p95 | v32 p95 | Change |
|---|---:|---:|---:|---:|---:|---:|
| Frame time (ms) | 101.48 | 98.01 | -3.4% | 192.08 | 164.01 | -14.6% |
| GL elapsed (ms) | 100.10 | 96.68 | -3.4% | 191.12 | 162.95 | -14.7% |
| CPU across threads (ms) | 170.47 | 168.96 | -0.9% | 354.37 | 283.18 | -20.1% |
| Player update (ms) | 0.188 | 0.194 | +3.5% | 0.383 | 0.341 | -11.0% |
| Hand pose (ms) | 0.129 | 0.129 | -0.3% | 0.221 | 0.259 | +17.3% |
| Draw calls | 188.80 | 173.87 | -7.9% | 438.00 | 310.00 | -29.2% |
| Triangles | 154,349.26 | 138,693.67 | -10.1% | 383,797.00 | 276,847.00 | -27.9% |
| Render passes | 7.31 | 7.53 | +2.9% | 9.00 | 9.00 | +0.0% |
| Ladder (ms) | 135.45 | 129.86 | -4.1% | 198.11 | 169.66 | -14.4% |
| Door (ms) | 91.73 | 82.00 | -10.6% | 107.08 | 98.54 | -8.0% |
| Switch (ms) | 39.68 | 38.88 | -2.0% | 54.59 | 47.82 | -12.4% |
| Swim (ms) | 139.08 | 141.31 | +1.6% | 204.05 | 175.75 | -13.9% |
| Circuit 1 (ms) | 101.23 | 94.43 | -6.7% | 192.08 | 158.78 | -17.3% |
| Circuit 2 (ms) | 104.91 | 102.29 | -2.5% | 209.82 | 169.66 | -19.1% |
| Circuit 3 (ms) | 98.31 | 97.32 | -1.0% | 182.12 | 148.52 | -18.4% |

The single longest frame took 289.5 ms in v31 and 295.9 ms in v32. Peak process memory measured 2,314.2 MiB in v31 and 2,419.4 MiB in v32.

## Landscape, Balanced · 416 × 234

| Measure | v31 mean | v32 mean | Change | v31 p95 | v32 p95 | Change |
|---|---:|---:|---:|---:|---:|---:|
| Frame time (ms) | 140.38 | 128.39 | -8.5% | 289.39 | 212.35 | -26.6% |
| GL elapsed (ms) | 138.74 | 126.47 | -8.8% | 287.66 | 208.58 | -27.5% |
| CPU across threads (ms) | 223.99 | 221.09 | -1.3% | 442.73 | 358.44 | -19.0% |
| Player update (ms) | 0.276 | 0.221 | -19.9% | 0.473 | 0.400 | -15.4% |
| Hand pose (ms) | 0.141 | 0.155 | +10.3% | 0.290 | 0.286 | -1.3% |
| Draw calls | 237.51 | 219.22 | -7.7% | 576.00 | 396.00 | -31.2% |
| Triangles | 212,314.58 | 193,323.92 | -8.9% | 516,588.00 | 378,268.00 | -26.8% |
| Render passes | 7.71 | 7.97 | +3.4% | 10.00 | 10.00 | +0.0% |
| Ladder (ms) | 200.43 | 183.49 | -8.5% | 315.06 | 233.54 | -25.9% |
| Door (ms) | 118.31 | 115.93 | -2.0% | 164.92 | 164.87 | -0.0% |
| Switch (ms) | 52.75 | 51.66 | -2.1% | 72.60 | 71.35 | -1.7% |
| Swim (ms) | 190.01 | 162.46 | -14.5% | 316.00 | 194.97 | -38.3% |
| Circuit 1 (ms) | 136.33 | 132.48 | -2.8% | 271.78 | 219.40 | -19.3% |
| Circuit 2 (ms) | 140.25 | 127.71 | -8.9% | 279.01 | 210.00 | -24.7% |
| Circuit 3 (ms) | 144.56 | 124.97 | -13.5% | 289.39 | 194.03 | -32.9% |

The single longest frame took 395.6 ms in v31 and 452.6 ms in v32. Peak process memory measured 2,369.8 MiB in v31 and 2,371.2 MiB in v32.

## Portrait cross-check against the pre-upgrade game · 234 × 416

| Measure | v30 mean | v32 mean | Change | v30 p95 | v32 p95 | Change |
|---|---:|---:|---:|---:|---:|---:|
| Frame time (ms) | 106.59 | 102.94 | -3.4% | 196.99 | 163.16 | -17.2% |
| GL elapsed (ms) | 104.59 | 101.39 | -3.1% | 189.99 | 161.56 | -15.0% |
| CPU across threads (ms) | 180.67 | 178.66 | -1.1% | 363.41 | 302.98 | -16.6% |
| Player update (ms) | 0.264 | 0.202 | -23.4% | 0.353 | 0.370 | +4.8% |
| Hand pose (ms) | 0.146 | 0.120 | -18.1% | 0.222 | 0.241 | +8.6% |
| Draw calls | 190.66 | 173.87 | -8.8% | 432.00 | 310.00 | -28.2% |
| Triangles | 150,675.16 | 138,693.67 | -8.0% | 372,273.00 | 276,847.00 | -25.6% |
| Render passes | 7.36 | 7.53 | +2.2% | 9.00 | 9.00 | +0.0% |
| Ladder (ms) | 131.60 | 141.62 | +7.6% | 188.26 | 202.58 | +7.6% |
| Door (ms) | 102.87 | 88.04 | -14.4% | 144.56 | 104.78 | -27.5% |
| Switch (ms) | 40.11 | 41.84 | +4.3% | 49.36 | 46.41 | -6.0% |
| Swim (ms) | 151.77 | 140.24 | -7.6% | 268.91 | 170.07 | -36.8% |
| Circuit 1 (ms) | 110.29 | 100.44 | -8.9% | 245.97 | 161.80 | -34.2% |
| Circuit 2 (ms) | 105.65 | 110.50 | +4.6% | 183.89 | 202.29 | +10.0% |
| Circuit 3 (ms) | 103.82 | 97.87 | -5.7% | 185.28 | 147.36 | -20.5% |

The single longest frame took 567.3 ms in v30 and 418.6 ms in v32. Peak process memory measured 2,193.0 MiB in v30 and 2,191.9 MiB in v32.

## Interpretation and visual checks

Across three paired circuits, portrait p95 fell 14.6% against v31. All four portrait actions improved at that percentile and the p95 draw count fell 29.2%. Swimming mean time still rose 1.6% and the single longest portrait frame rose 2.2%. Travel per frame matched v31 throughout both profiles.

Balanced landscape p95 fell 26.6% against v31. Its swimming p95 fell 38.3%, while door p95 was nearly flat. The slowest frame took 14.4% longer. Peak process memory, including the software driver, rose by 105.2 MiB in the portrait pair and 1.4 MiB in the landscape pair. The size of the extra GPU buffers is described separately above.

The direct pair with v30 puts the 20.9% regression into context. In the new matched run the overall portrait p95 was 17.2% below v30. Ladder p95 was still 7.6% higher than v30, and one circuit showed a 10.0% increase. These measurements are sensitive to host scheduling, driver warmup and the mix of actions. No result establishes a worst-case bound.

An earlier test exposed a driver problem. Our GLES adapter ignored the source offset of a partial index update. The CPU geometry checks passed even when the near water failed to draw in some swimming frames. The final implementation uploads the packed visible prefix from index zero. The tables use fresh runs with the full water surface. A regression test emulates the affected upload and a second test compares rendered hand and water frames with the prior release.

- A separate 390 × 720 Performance capture compared 53 corresponding gameplay images against v31. The renderer saved quality-97 JPEGs. Fifty-one files matched byte for byte, including all four swimming frames. Two phone images differed. In the less similar one the mean absolute RGB difference was about 0.057 on a 0–255 scale. No channel differed by more than 24. These are spot checks and cannot establish pixel identity throughout the game.
- In 240 camera poses, the water visibility test retained all 319,735 cells identified by the reference visibility test. The reflection scheduler completed 14 test captures including camera cuts, cancellation and fallback paths.
- The renderer compared staged mirrors against fresh full captures at their actual projections. The test checks both colour and encoded depth on an 8-bit scale. A few depth samples differed while the simulation advanced between passes. No comparison exceeded the depth mismatch threshold.
- Door shadow checks found zero differing packed pixels inside the moving door patch compared with a fresh map at both tested tiers. Updates that overlapped a district shadow refresh did have small differences outside the door patch.
- The immersion run passed 159 samples with two surface crossings. All 40 module tests passed, including hand anatomy, item handling, controller input, visibility, audio and wildlife. The pigeon audio test hit an OfflineAudioContext suspend error during the concurrent sweep and passed unchanged on an isolated retry.
- The packaged desktop test passed 132 presentation checks, including the Balanced default and explicit Auto selection. The scene stability sweep presented all 831 expected frames across three quality tiers and 7,475 passes, with 159 resizes and 38 lightning samples. No black output or incomplete presentation was detected.

## On-device checks

Open the game and press F on desktop or turn on Frame rate in the controls. Alongside FPS and average frame time, P95 shows the 95th percentile of up to 240 recent active frame intervals in milliseconds. The display updates about every 0.6 seconds and uses no GPU queries. Pause, viewport changes, hidden tabs, changing the preset and intervals of 750 ms or more reset the sample history. Enabling the meter starts a new history. The meter is off by default.

At 60 Hz, look for about 16.7 ms. In a single session, climb, open the shop, operate the shelter switch and swim. Watch P95 and the displayed drawing-buffer size as well as the average. Try both orientations on mobile and repeat after the device warms up. The on-device display includes browser scheduling and is different from the isolated rendering measurements above.

## Reproducing the tests

Use the Node 24 test dependencies listed in the repository README. Set V31 and V30 to the corresponding previous dist directories. Version 31 is commit 6b570aa in the GitHub repository. Version 30 is its parent.

```sh
export MALLOC_ARENA_MAX=2 MALLOC_TRIM_THRESHOLD_=131072 LP_NUM_THREADS=2
export HANDS=1 TIMING=1 GPU_TIME=1 WARM=6 N=20
export ACTIONS=ladder,door,switch,swim,ladder,door,switch,swim,ladder,door,switch,swim
PAIR_DIST="$V31" W=234 H=416 Q=0 OUT=phone.json node --expose-gc tests/camera-pair.cjs
PAIR_DIST="$V31" W=416 H=234 Q=1 OUT=desktop.json node --expose-gc tests/camera-pair.cjs
PAIR_DIST="$V30" W=234 H=416 Q=0 OUT=original.json node --expose-gc tests/camera-pair.cjs
unset HANDS TIMING GPU_TIME ACTIONS
node tests/flood-visibility.mjs
node tests/reflection-queue.mjs
DIST="$V31" HANDS=1 W=390 H=720 Q=0 DEST=referenceHands node tests/renderer.cjs
HANDS=1 W=390 H=720 Q=0 DEST=finalHands node tests/renderer.cjs
node tests/hand-frame-match.cjs referenceHands finalHands
node tools/offline.cjs /tmp/After-Manhattan.html
node tests/presentation.cjs /tmp/After-Manhattan.html
MIRROR_TEST=1 W=234 H=416 Q=0 node tests/renderer.cjs
MIRROR_TEST=1 W=416 H=234 Q=1 node tests/renderer.cjs
SUN_TEST=1 W=234 H=416 Q=0 node tests/renderer.cjs
SUN_TEST=1 W=416 H=234 Q=1 node tests/renderer.cjs
IMMERSION=1 W=244 Q=0 node tests/renderer.cjs
STABILITY=1 ROOMS=1 W=208 Q=1 node tests/renderer.cjs
```

The companion frame-pacing.json file contains the per-frame samples. Each array uses the field order in columns. Each run follows the action order in settings.actions with twenty timed rows per action. Small differences in update timings are subject to operating-system scheduling and JavaScript warmup.
