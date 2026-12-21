# After Manhattan · Lower East Side street update

## How to read the results

The previous release was version 25 at `9442986a357d896b5c81621a378090b75b08f851`. Both builds ran in separate processes on the same cloud machine. The renderer was ANGLE on Mesa llvmpipe with two software rendering threads per process. Each pair alternated which build drew first. Camera movement used 60 Hz simulation steps. Each measured frame waited for its graphics work to finish.

The update averaged fewer milliseconds across the four routes in both layouts. Individual routes varied. Average draw calls, submitted triangles and peak process memory increased. On this software renderer, both builds exceeded the 16.67 ms budget for 60 FPS. The managed Sites preview relay timed out. These tests leave physical desktop and phone frame rates, browser compositing, thermal limits and hardware GPU memory unverified.

These are short comparative tests. A single run cannot establish a sustained speedup. Timing excludes loading, the first 12 frames at each viewpoint, screen readback, UI events and audio. The two layouts use the same pixel count, different aspect ratios and different graphics presets. The comparison keeps the graphics preset, camera path and weather identical within each pair.

## Landscape · 480 × 270 · Balanced

Each build contributed 136 timed frames. Each adapted to the same moving weather. The peak number of texture samplers in a program was 14.

| Measurement | Version 25 | Street update | Change |
| --- | ---: | ---: | ---: |
| Mean frame, ms | 187.2 | 178.2 | -4.8% |
| 95th percentile, ms | 312.1 | 308.5 | -1.1% |
| Longest frame, ms | 573.9 | 481.5 | -16.1% |
| GL timer, ms | 184.6 | 175.5 | -4.9% |
| Draw calls per frame | 195.6 | 197.3 | +0.9% |
| Triangles per frame | 215,777.8 | 228,840.2 | +6.1% |
| Passes per frame | 7.3 | 7.3 | +0.0% |
| Controls, ms | 0.463 | 0.486 | +5.0% |
| Peak process memory, MiB | 1,997.7 | 2,253.6 | +12.8% |
| Retained array buffers, MiB | 284.1 | 286.6 | +0.9% |
| Reported textures | 152 | 143 | -5.9% |
| Compiled programs | 81 | 84 | +3.7% |

The left value in each pair is version 25.

| Route | Mean ms | 95th percentile ms | Draw calls | Triangles |
| --- | ---: | ---: | ---: | ---: |
| Dock | 202.3 → 208.9 | 290.7 → 308.5 | 315.9 → 319.4 | 310,262 → 337,750 |
| Shelter | 169.9 → 151.4 | 214.5 → 255.8 | 122.1 → 124.1 | 131,384 → 132,058 |
| Roof | 239.5 → 224.6 | 330.1 → 327.6 | 287.5 → 286.6 | 373,047 → 396,951 |
| Bodega | 137.3 → 127.9 | 223.1 → 263.3 | 56.9 → 59.0 | 48,418 → 48,602 |

## Portrait · 270 × 480 · Performance

Each build contributed 120 timed frames. Each adapted to the same moving weather. The peak number of texture samplers in a program was 14.

| Measurement | Version 25 | Street update | Change |
| --- | ---: | ---: | ---: |
| Mean frame, ms | 148.2 | 136.6 | -7.8% |
| 95th percentile, ms | 310.9 | 259.0 | -16.7% |
| Longest frame, ms | 535.2 | 363.9 | -32.0% |
| GL timer, ms | 146.0 | 134.8 | -7.7% |
| Draw calls per frame | 162.7 | 165.0 | +1.5% |
| Triangles per frame | 149,563.7 | 160,061.6 | +7.0% |
| Passes per frame | 7.0 | 7.0 | +0.0% |
| Controls, ms | 0.346 | 0.305 | -11.8% |
| Peak process memory, MiB | 1,920.2 | 2,058.2 | +7.2% |
| Retained array buffers, MiB | 284.7 | 288.4 | +1.3% |
| Reported textures | 147 | 138 | -6.1% |
| Compiled programs | 77 | 80 | +3.9% |

The left value in each pair is version 25.

| Route | Mean ms | 95th percentile ms | Draw calls | Triangles |
| --- | ---: | ---: | ---: | ---: |
| Dock | 207.1 → 200.7 | 429.5 → 358.0 | 231.6 → 239.0 | 216,777 → 236,174 |
| Shelter | 102.3 → 109.9 | 135.5 → 143.9 | 94.0 → 96.2 | 65,966 → 66,433 |
| Roof | 206.8 → 175.1 | 366.0 → 256.5 | 274.2 → 273.3 | 284,655 → 306,647 |
| Bodega | 76.5 → 60.8 | 85.1 → 77.3 | 50.7 → 51.7 | 30,856 → 30,992 |

## What the new detail costs

The static district went from 1,484,704 to 1,560,988 triangles in its source geometry. Distinct geometry buffers rose from 525 to 528. The added vertex and index data total 3.13 MiB. The in-memory map census grew by 4,861,952 texels. The separate moving litter atlas adds 1,048,576 texels. At four bytes per pixel with full mip chains these extra maps would occupy approximately 30 MiB. The exact allocation depends on the graphics driver. Painted atlas storage, file-backed textures and render targets have different lifetimes.

Peak process memory includes native canvas allocations, decoded assets, shader compilation, the software GPU and the test harness. Retained array buffers are measured after garbage collection. The larger process peak is a real cost in this test. The measurements do not isolate which native allocations account for all of it.

The 77 loose objects share a single indexed draw per visible camera and one instanced contact pass on the main camera. The object poses occupy a 3 × 77 floating-point texture. The water simulation, mirror, spray and displacement passes are shared with the canal. The new sound bank contains 27 regions in 90,044 compressed bytes and uses about 1.63 MiB of decoded audio at 48 kHz.

| Graphics | Near simulation | Activity limit | Drawn litter triangles in the 80-object stress case | Hard cap |
| --- | ---: | ---: | ---: | ---: |
| Performance | 11 m | 25 m | 4,308 | 4,500 |
| Balanced | 15 m | 32 m | 6,016 | 6,050 |
| High | 18 m | 39 m | 7,200 | 7,600 |

Moving objects use 60 Hz steps nearby and 30 Hz farther away. Airborne objects retain the faster step inside the active area. Resting objects check for gusts less often. Beyond the activity limit, state is retained. The pool has eight water impacts and up to 72 spray droplets. Collisions use simplified footprints and the actual plank seams. There is no general rigid-body stack solver.

## Verification

- 687 presented frames, 6,176 passes and 159 drawing-buffer resizes across three graphics presets and eight weather modes. The test sampled 38 frames with lightning and detected no blank or flat frames or WebGL errors. An invalid camera and an incomplete post-processing pass both preserved the previous frame.
- 19,200 physics updates across eight positions. The mean was 0.022 ms per update in the isolated simulation test. The maximum observed displacement was 0.157 m in one 60 Hz step. All eight materials entered the canal. Separate tests checked absorption, sinking, buoyancy, pause, distance sleep and 30–120 Hz input cadence.
- No municipal light sources, emissive maps, halos or powered animation hooks were registered. Lens highlights respond to the sky. The separate survival lights remain available.
- Positional audio tests checked direction, attenuation, wall occlusion, cue budgets and a can rolling into water. The can's splash cue and its water entry shared the same simulation tick. The walkthrough decoded 315 clips without errors and peaked at 29 of 35 voices.
- The original walls, floor heights, ramps, ladders, door dimensions, pilings, lights, shelters and random seed matched the baseline. The comparison excludes the new tagged obstacles. Route tests covered both banks, all 16 water ladders, 12 rear ladders, the shops, shelter stairs, both roof crossings and the bodega exit to the canal. The rat route field was rebuilt and checked against 274 paths.
- The offline HTML ran in a simulated DOM with native software GLES at 390 × 720 and 960 × 600. Both reached 100% loading and passed input, pause, resume, controller, audio decoding and graphics-context recovery screen checks.

## Reproduction

See the dependency list in the project README. Set `PAIR_DIST` to a separate checkout of version 25's `dist` directory. The accompanying `tests/streets-profile.json` contains the per-frame results.

```sh
export PAIR_DIST=/path/to/version25/dist
export MALLOC_ARENA_MAX=2 MALLOC_TRIM_THRESHOLD_=131072 LP_NUM_THREADS=2
export WARM=12 VIEWS=0412 INTERIORS=1 GPU_TIME=1
W=480 H=270 Q=1 N=34 OUT=landscape.json node --expose-gc tests/camera-pair.cjs
W=270 H=480 Q=0 N=30 OUT=portrait.json node --expose-gc tests/camera-pair.cjs
unset VIEWS INTERIORS GPU_TIME WARM
W=264 STABILITY=1 ROOMS=1 node tests/renderer.cjs
node tests/district.mjs
node tests/litter.mjs
node tests/litter-art.mjs
node tests/litter-audio.mjs
node tests/routes.mjs
node tests/refuge.mjs
node tests/dive.mjs
node tests/rat-routes.mjs
node tests/audio.mjs
```
