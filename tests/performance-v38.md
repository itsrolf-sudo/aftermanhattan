# After Manhattan · Version 38 performance report

## What changed

The game keeps the same hand shape, 23 joints, animation timings, grip targets, weather, resolution presets, light grid, reflections and shadow quality.

- The district stores 145,922 face ranges as offsets into shared index arrays. The camera, reflection, shadow and depth passes read the same ranges. Fewer temporary objects survive construction. Large mesh builders grow in smaller steps and promote their indices from 16 bits only when necessary.
- Camera turns reuse four lists of draw ranges. The mirror reflects six camera planes once per visibility update. The bounds tests use the original distances, margins and floating-point precision.
- Fingers use a shorter matrix calculation for joints that only bend around one axis. The thumb keeps full rotation. Secondary cameras reuse the last hand transforms until the next pose or a forced parent update. The shared joint indices need one byte each, saving 9,692 bytes per copy. The weights remain full precision.
- The last canvas pass displays an already complete, opaque frame without depth testing. The game requests a canvas without an unused depth attachment. The world, mirror and shadow passes still have their own depth buffers. The full-screen passes skip redundant clears and restore renderer state on every exit.
- The loader limits both the number of requests and the decoded RGBA bytes in flight. Desktop retains up to four slots and touch devices up to two. With the largest atlases queued together, a count-only policy could admit 66 MiB on desktop or 34 MiB on touch. The new budget admits up to 18 MiB on either. On slower connections a large image may delay the next request. The limit excludes browser and driver caches and resident textures.

## Where the reported increase came from

The v37 timing tool decoded all 68 images concurrently, painted them into native canvases and kept the equivalent of 290.5 MiB of uncompressed image data alongside GPU textures. It took a new full-size copy for row reversal. The game already had a bounded loader. These two paths gave different memory readings.

In the original desktop test the processes already differed by 373.1 MiB at startup, before drawing a frame. The reported peak difference was 373.4 MiB. In portrait the differences were 237.1 and 237.9 MiB. Repeating a shorter 40-action diagnostic with the old loader reversed the desktop result. Version 36 peaked at 3,134.7 MiB and v37 at 2,496.7 MiB. With the game queue on both revisions the peaks were 2,017.3 and 2,026.5 MiB. This points to variable native loading allocations. It does not establish a leak in the hand rig.

Paired hand tests now use each game's own queue by default when both builds support it. The native adapter still converts browser-style images for GLES. It reverses rows in place, retires scratch canvases and verifies that all requested textures reached the GPU. Set `GAME_QUEUE=0` for the older synchronous loading model. That compatibility path now decodes one image at a time.

## Final paired tests

The reference is the published v37 source, `3cb102e1084a4b650a7a0f6433418545407d0489`. Two processes on the same host alternate draw order, reversing who goes first every frame. Both run the same 40 actions, weather, fixed 60 Hz simulation and five settling frames followed by ten timed frames per action. Each draw includes a GPU completion wait. Frame comparisons happen after the timed section.

| Layout and build | Peak process MiB | Retained MiB | Mean ms | Median ms | P95 ms | Max ms | Mean hand pose ms | Frames ≤16.67 ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Desktop v37 | 1959.7 | 154.5 | 131.74 | 111.04 | 252.54 | 572.53 | 0.214 | 0 / 400 |
| Desktop v38 | 1937.7 | 136.1 | 133.62 | 115.24 | 256.40 | 550.63 | 0.215 | 0 / 400 |
| Portrait v37 | 1863.3 | 155.0 | 108.69 | 87.90 | 211.90 | 604.91 | 0.257 | 0 / 400 |
| Portrait v38 | 1852.6 | 136.1 | 108.31 | 90.45 | 205.35 | 560.65 | 0.352 | 0 / 400 |

**60 FPS requires 16.67 ms per frame.** This Cloud host runs ANGLE over Mesa llvmpipe with three software graphics threads. Desktop used Balanced at 416 × 234 and portrait used Low at 234 × 416. The two sizes exercise the desktop and portrait camera paths at reduced test resolutions. They do not represent the speed or memory of a hardware-accelerated desktop or phone. Timing excludes audio, networking, browser composition and the loading phase. Process memory includes the test runtime and software driver. Retained memory here is the sum of used JS heap and ArrayBuffer storage after collection. The counters exclude native graphics allocations. No physical-device or thermal test was available.

The paired process high-water marks fell by 22.0 MiB on desktop and 10.7 MiB in portrait. The clearer change is the amount the game kept after the routes. Heap plus arrays fell by about 12% in both layouts. The worst full frames were 3.8% shorter on desktop and 7.3% shorter in portrait. Desktop mean and P95 frame times rose by 1.4% and 1.5%. Portrait mean and P95 fell by 0.4% and 3.1%. These runs do not demonstrate a general frame-rate gain. No complete software-rendered frame met the 60 FPS budget.

The median hand update took 0.140 → 0.132 ms on desktop and 0.122 → 0.120 ms in portrait. Both portrait builds recorded one hand update over 16.67 ms. Version 37 peaked at 20.47 ms. Version 38 peaked at 60.34 ms on a dive. The wall timer surrounds the pose function and includes pauses while the process waits to run. It excludes bone texture uploads and rendering. The original sample did not record thread CPU time, so the cause of that specific pause remains unresolved.

The separate dive profile used a portrait camera, real player controller and both palm contacts. It skipped the city and renderer. After 20 warm-up dives, each version executed 200 dives of 60 poses at a simulated 60 Hz. In isolation the v37 → v38 mean was 0.014 → 0.012 ms, P95 was 0.022 → 0.016 ms and maximum was 0.676 → 2.279 ms. Of 12,000 updates per build, 0 in v37 and 0 in v38 exceeded 16.67 ms. With parallel validation jobs running, 5 in v37 and 2 in v38 exceeded the budget. The longest wall interval for v38 under load was 25.72 ms, while coarse thread CPU accounting recorded at most 4.19 ms of execution within any of those slow updates. Host contention can affect these results.

An earlier run with the rendering changes alone, before the new byte limit, measured 1,962.5 → 1,999.0 MiB peak on desktop and 1,899.9 → 1,834.6 MiB in portrait. Retained heap plus arrays fell by 18.4 and 18.1 MiB, respectively. Compare each pair within a run. Native process peaks fluctuate between launches.

## Standalone game

| Layout and build | Checks | Process peak MiB | Peak decoded MiB | Images uploaded | Queue at end |
|---|---:|---:|---:|---:|---:|
| Desktop v37 | 132 | 1997.6 | 18.0 | 68 | 0 bytes |
| Desktop v38 | 132 | 2029.3 | 18.0 | 68 | 0 bytes |
| Portrait v37 | 84 | 1924.1 | 18.0 | 68 | 0 bytes |
| Portrait v38 | 84 | 1896.9 | 18.0 | 68 | 0 bytes |

The standalone test runs the offline build's actual loading manager, input events and animation loop in a simulated DOM with native GLES. It checks resizing, pause, visibility, glove toggling and traversal. Its render sizes and startup process differ from the timed test.

The first standalone desktop comparison showed a 31.8 MiB increase in peak process memory, while portrait decreased by 27.2 MiB. Repeating desktop in reverse launch order gave 1992.1 MiB for v37 and 1922.3 MiB for v38. Process peaks vary enough that the paired test’s small savings cannot be guaranteed on every launch. The smaller retained heap and explicit staging budget are more reliable indicators of the change.

## Motion and rendering checks

- All 80 action-end framebuffers were pixel-identical to v37. All 800 measured frames matched draw, triangle and render-pass counts. These are checks at the test sizes and sampled times.
- All 47 original and updated test programs in the main validation run passed. The follow-up dive profile adds a 48th program. The checks include 4,096 hand poses, 300 moving-door contacts, 68 ladder traversals, cup and spoon contact, phone, swimming, gloves, collision, input and visibility. The packed finger transforms matched full hierarchy propagation exactly.
- Both packaged orientations uploaded 68 of 68 textures. Decoded data waiting on upload returned to zero. The queue tests also exercised failed loads, URL remapping and out-of-order completions.
- The stability test presented 471 complete frames across three quality tiers, eight weather modes and six viewpoints. It checked 159 resizes, rapid camera movement, surface crossings and recovery from rejected frames. No blank frames were detected. A separate structural test checked 5,549,968 architectural depth samples across 192 frames with zero failed or lost checks.
- During the storm interaction run, 143 hand draws reused precompiled programs across bare skin and gloves.

In an isolated district build, the collected JS heap dropped from 61.4 to 42.2 MiB. This excludes textures and the GPU. The separate camera-turn test forces visibility recomputation every frame over six locations in both orientations, with periodic shadow refreshes. Two repetitions of 60 steps per location yielded matching geometry checksums on all 24 paths. In the second repetition, mean visibility selection cost went from 10.24 to 8.01 ms in portrait and 8.35 to 7.35 ms in landscape. These are CPU selection measurements, not full frames. They are sensitive to host load.

[Per-action measurements and resource counters](performance-v38.json)

## Reproduction

Use Node 24 with the native renderer dependencies listed in the project README. Set `prior` to the v37 dist directory. `EXACT=1` checks every sampled draw, triangle and pass count plus the uncompressed final framebuffer of each action.

```sh
export PAIR_DIST="$prior" LP_NUM_THREADS=3 MALLOC_ARENA_MAX=2 MALLOC_TRIM_THRESHOLD_=131072
export ACTIONS="ladder,down,rail,water,rear,east,door,close,lever,knob,pull,crouch,lid,drawer,cabinet,switch,station,pump,cooker,medic,fire,journal,soup,filter,drink,linen,carry,sit,sleep,phone,swim,tread,turn,reverse,dive,rise,mantle,vault,rest,walk"
export HANDS=1 TIMING=1 GPU_TIME=1 WARM_LIGHTS=1 WARM=5 N=10 EXACT=1
W=416 H=234 Q=1 OUT=desktop.json node --expose-gc tests/camera-pair.cjs
W=234 H=416 Q=0 OUT=portrait.json node --expose-gc tests/camera-pair.cjs
unset ACTIONS HANDS TIMING GPU_TIME WARM_LIGHTS WARM N EXACT
DIST="$prior" node tests/dive-pose.mjs
node tests/dive-pose.mjs
node tests/pose-palette.mjs
node tests/residency.mjs
DIST="$prior" node --expose-gc tests/view-route.mjs
node --expose-gc tests/view-route.mjs
node tools/offline.cjs standalone.html
PORTRAIT_BOOT=1 PORTRAIT_ROUTE=1 node tests/presentation.cjs standalone.html
node tests/presentation.cjs standalone.html
GAME_QUEUE=1 STABILITY=1 W=224 H=126 LP_NUM_THREADS=2 node tests/renderer.cjs
GAME_QUEUE=1 WARM_RIG=1 GLOVES=stress WEATHER=storm W=384 H=216 Q=1 ACTIONS=ladder,door,lever,drawer,carry,soup,drink,phone,swim,dive,rise,mantle node tests/hands.cjs
```
