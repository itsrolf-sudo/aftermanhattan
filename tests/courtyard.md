# After Manhattan · District lighting and detail

## Results

Across the six routes, mean frame time fell 1.4% in landscape and 4.6% in portrait. The 95th percentile rose 1.2% and 10.8% respectively. Draw calls and pass counts held steady. Submitted triangles fell by about 1% on both presets. Peak process memory fell 10.2% in landscape and rose 0.9% in portrait. The tests do not demonstrate uniformly faster rendering.

The arrival dock showed the largest portrait slowdown in the short sweep. In a separate 64-frame repeat the mean improved by 4.0% and the 95th percentile improved by 6.3%. The longer dock walk covered more distance, and timings varied between runs. Both results are retained below.

## Comparison

The reference build was version 29, Sites commit `f66e8f87c232b515a7b13f630b1cfd36c85c2683`. Each run used the same six walks, poses and graphics settings in both builds. The two processes alternated submission order and waited for GL to finish each frame. Each route had 9 warmup frames and 20 timed frames. An additional portrait run isolated the dock with 15 warmup frames and 64 timed frames per build. The simulation advanced in 1/60 second steps with dynamic weather. Timings exclude startup, initial compilation, browser composition, audio and image readback.

ANGLE used Mesa llvmpipe with two software workers per process. This host has no hardware GPU counters. Process CPU includes worker time. The GL timer measures software execution. Portrait uses the Performance preset. Desktop uses Balanced. Both tests used small viewports. These are relative cost checks, not device FPS measurements. Neither run reached a 16.7 ms frame budget on the software renderer. Short samples, particularly the tails, are sensitive to scheduling. Check sustained performance on physical devices at native display size.

## Desktop · 480 × 270 · Balanced

Each build contributed 120 timed frames. Each adapted to the same moving weather. The peak number of texture samplers in a program was 15.

| Measurement | Version 29 | District update | Change |
| --- | ---: | ---: | ---: |
| Mean frame, ms | 161.2 | 158.9 | -1.4% |
| 95th percentile, ms | 271.6 | 274.9 | +1.2% |
| Longest frame, ms | 358.7 | 381.7 | +6.4% |
| GL timer, ms | 159.2 | 157.0 | -1.4% |
| Process CPU, ms | 304.9 | 295.8 | -3.0% |
| Draw calls per frame | 189.2 | 189.2 | +0.0% |
| Triangles per frame | 203,103.5 | 201,258.0 | -0.9% |
| Passes per frame | 7.1 | 7.1 | +0.0% |
| Controls, ms | 0.239 | 0.284 | +18.7% |
| Peak process memory, MiB | 2,535.4 | 2,275.7 | -10.2% |
| Retained array buffers, MiB | 350.2 | 367.1 | +4.8% |
| Reported textures | 169 | 170 | +0.6% |
| Compiled programs | 111 | 112 | +0.9% |

The left value in each pair is version 29.

| Route | Mean ms | 95th percentile ms | Draw calls | Triangles |
| --- | ---: | ---: | ---: | ---: |
| Dock | 201.3 → 208.3 | 282.8 → 289.5 | 332.4 → 332.4 | 351,292 → 347,932 |
| Roof | 220.5 → 223.9 | 314.0 → 279.6 | 293.6 → 293.6 | 404,948 → 397,229 |
| Bodega | 102.4 → 99.2 | 127.4 → 121.6 | 63.6 → 63.6 | 52,538 → 52,562 |
| Cafe | 111.4 → 101.5 | 130.6 → 115.8 | 62.6 → 62.6 | 51,525 → 51,525 |
| Shelter | 132.7 → 122.2 | 194.2 → 185.6 | 121.5 → 121.5 | 126,831 → 126,813 |
| Dive | 198.4 → 198.6 | 270.4 → 237.7 | 261.8 → 261.8 | 231,487 → 231,487 |

## Portrait · 270 × 480 · Performance

Each build contributed 120 timed frames. Each adapted to the same moving weather. The peak number of texture samplers in a program was 15.

| Measurement | Version 29 | District update | Change |
| --- | ---: | ---: | ---: |
| Mean frame, ms | 133.6 | 127.5 | -4.6% |
| 95th percentile, ms | 241.5 | 267.6 | +10.8% |
| Longest frame, ms | 564.4 | 322.8 | -42.8% |
| GL timer, ms | 132.0 | 125.7 | -4.8% |
| Process CPU, ms | 234.4 | 223.2 | -4.8% |
| Draw calls per frame | 160.1 | 160.1 | +0.0% |
| Triangles per frame | 145,836.6 | 144,388.2 | -1.0% |
| Passes per frame | 6.9 | 6.9 | +0.0% |
| Controls, ms | 0.240 | 0.236 | -1.5% |
| Peak process memory, MiB | 2,311.8 | 2,333.3 | +0.9% |
| Retained array buffers, MiB | 349.8 | 368.7 | +5.4% |
| Reported textures | 165 | 166 | +0.6% |
| Compiled programs | 107 | 108 | +0.9% |

The left value in each pair is version 29.

| Route | Mean ms | 95th percentile ms | Draw calls | Triangles |
| --- | ---: | ---: | ---: | ---: |
| Dock | 186.5 → 204.4 | 261.0 → 313.6 | 263.7 → 263.7 | 255,401 → 253,211 |
| Roof | 170.2 → 157.4 | 253.5 → 225.7 | 287.0 → 287.0 | 323,724 → 317,227 |
| Bodega | 75.7 → 71.8 | 92.0 → 94.6 | 55.8 → 55.8 | 33,899 → 33,923 |
| Cafe | 75.0 → 72.9 | 97.7 → 86.3 | 60.0 → 60.0 | 36,753 → 36,753 |
| Shelter | 93.4 → 93.9 | 126.0 → 109.0 | 96.1 → 96.1 | 63,094 → 63,066 |
| Dive | 200.9 → 164.7 | 264.3 → 204.9 | 197.8 → 197.8 | 162,149 → 162,149 |

## Portrait dock repeat · 270 × 480 · Performance

Each build contributed 64 timed frames. Each adapted to the same moving weather. The peak number of texture samplers in a program was 15.

| Measurement | Version 29 | District update | Change |
| --- | ---: | ---: | ---: |
| Mean frame, ms | 195.5 | 187.7 | -4.0% |
| 95th percentile, ms | 301.7 | 282.6 | -6.3% |
| Longest frame, ms | 553.3 | 418.2 | -24.4% |
| GL timer, ms | 193.2 | 184.5 | -4.5% |
| Process CPU, ms | 339.9 | 324.0 | -4.7% |
| Draw calls per frame | 229.7 | 229.7 | +0.0% |
| Triangles per frame | 226,285.0 | 224,090.1 | -1.0% |
| Passes per frame | 7.2 | 7.2 | +0.0% |
| Controls, ms | 0.240 | 0.350 | +45.7% |
| Peak process memory, MiB | 2,142.8 | 2,141.1 | -0.1% |
| Retained array buffers, MiB | 367.5 | 385.3 | +4.9% |
| Reported textures | 144 | 145 | +0.7% |
| Compiled programs | 91 | 92 | +1.1% |

The left value in each pair is version 29.

| Route | Mean ms | 95th percentile ms | Draw calls | Triangles |
| --- | ---: | ---: | ---: | ---: |
| Dock | 195.5 → 187.7 | 301.7 → 282.6 | 229.7 → 229.7 | 226,285 → 224,090 |

## What changed

- The loaded district went from 1,631,620 to 1,622,912 triangles in the static audit. Its 549 geometries used 75,753,794 bytes of attributes and indices, down from 76,184,973. Per-frame submissions in the tables also include extra views and dynamic effects.
- The distribution grew from 27,950,381 bytes to 30,008,816 bytes before HTTP compression. The additional download can affect first load on a slow connection.
- Static contact shading covers 1,969,565 vertices in 255 mesh batches. The renderer unpacks it at scene creation into the existing vertex colours. The packed source adds about 1.26 MiB before HTTP compression. No extra vertex attribute, shadow camera or screen pass is needed.
- Eight floor areas share one new 512 × 1024 lookup, about 2 MiB as RGBA8 without mipmaps. The retail print sheet moved from runtime painting to a downloaded 2048² WebP at the same dimensions. The decoder in the test harness uses array buffers for these images. Process memory includes the driver and decoders and does not measure dedicated VRAM.
- The lighting solver, storefront art, grocery packaging and textiles run offline. The game keeps four dynamic point lights, live weather, moving shadows and the water reflection. Low-contrast pixels skip the four diagonal samples in the antialiasing pass. Nearby point lights discard out-of-range and back-facing fragments before the full shading calculation.

## Verification

- 35 test programs passed, including the targeted rerun of the new contact shading test. The test accounts for slight WebP colour spill in the two unused channels of the pier tile. The district layout and random seed matched the reference for walls, floors, ramps, ladders, doors, pilings, lights and audio shelters.
- The architectural audit compared 192 frames against an uncropped structural reference, then repeated with ironwork plates included. All 332 eye and mirror passes in each sweep reported zero lost depth samples.
- The rendering stress test checked 831 displayed frames and 7,471 passes for GL errors, blank frames and render order. Tests included three quality levels, eight weather settings, all six starting points, rapid turns, indoor power changes, resizes and interrupted presentation.
- The standalone game passed desktop and touch input simulations with a DOM adapter and native GLES. Checks included startup, default graphics settings, movement, audio, weather, controller navigation and the recovery screen after simulated context loss.
- 34 matched Balanced views at 1024 × 576 cover shops, apartments, rooftops, Orchard House and the canal. Across those captures, total draw calls held at 5,084 and submitted triangles dropped from 5,148,825 to 5,078,602. The standalone comparison viewer passed navigation, slider and decoding checks for all 68 images.

## Reproduction

Use Node 24 and the optional dependencies in the README. The paired runs and stress totals are in `tests/courtyard-profile.json`.

```sh
export PAIR_DIST=/path/to/version29/dist
export MALLOC_ARENA_MAX=2 MALLOC_TRIM_THRESHOLD_=131072 LP_NUM_THREADS=2
export WARM=9 N=20 VIEWS=012345 GPU_TIME=1
W=480 H=270 Q=1 OUT=desktop.json node --expose-gc tests/camera-pair.cjs
W=270 H=480 Q=0 OUT=phone.json node --expose-gc tests/camera-pair.cjs
WARM=15 N=64 VIEWS=0 W=270 H=480 Q=0 OUT=pier.json node --expose-gc tests/camera-pair.cjs
unset VIEWS GPU_TIME WARM N
W=224 STABILITY=1 ROOMS=1 node tests/renderer.cjs
HARDWARE=1 node tests/structure.mjs
export PROPS=1 LP_NUM_THREADS=1
for file in tests/*.mjs
do
  node "$file" || exit 1
done
```
