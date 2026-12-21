# After Manhattan · Apartment rendering report

## What was measured

Version 26 at `6016d38d65dc119be9ece733c8b83164a16fd181` and the apartment update ran through the same four paths inside 127 Orchard. Each route covered a short forward walk and gentle turn. They started by the front window, in the lounge, beside the dining area and inside the bedroom. Each build ran in its own process. The test alternated which process submitted first and waited for GL to finish every frame. Each view had 12 warmup frames. Loading, shader warmup, audio, browser compositing and image readback are outside the timing window. Weather remained dynamic.

The machine used ANGLE on Mesa llvmpipe, with two software rendering threads per process. The clock advanced in 60 Hz simulation steps. These are relative software-renderer timings. Neither build met a 16.7 ms frame budget here. A portrait viewport exercises the phone graphics preset. Actual frame rate, battery use, frame pacing and GPU memory on desktop and mobile hardware remain unverified. Short runs are sensitive to scheduler and driver activity. The GL timer includes software execution.

Mean frame time changed by -17.8% in landscape and -16.2% in portrait. The new finish maps and upholstery increase the memory and geometry required for a fully visible room. Individual route timings and draw counts are listed below.

## Landscape · 480 × 270 · Balanced

Each build contributed 136 timed frames. Each adapted to the same moving weather. The peak number of texture samplers in a program was 14.

| Measurement | Version 26 | Apartment update | Change |
| --- | ---: | ---: | ---: |
| Mean frame, ms | 103.8 | 85.3 | -17.8% |
| 95th percentile, ms | 211.8 | 167.7 | -20.8% |
| Longest frame, ms | 436.9 | 312.4 | -28.5% |
| GL timer, ms | 101.8 | 83.7 | -17.8% |
| Draw calls per frame | 101.6 | 101.7 | +0.1% |
| Triangles per frame | 73,332.8 | 67,931.9 | -7.4% |
| Passes per frame | 7.3 | 7.2 | -2.0% |
| Controls, ms | 0.265 | 0.263 | -0.8% |
| Peak process memory, MiB | 2,040.8 | 2,051.6 | +0.5% |
| Retained array buffers, MiB | 311.7 | 345.8 | +10.9% |
| Reported textures | 125 | 132 | +5.6% |
| Compiled programs | 69 | 79 | +14.5% |

The left value in each pair is version 26.

| Route | Mean ms | 95th percentile ms | Draw calls | Triangles |
| --- | ---: | ---: | ---: | ---: |
| Window | 80.5 → 71.0 | 109.9 → 113.1 | 67.7 → 74.4 | 40,217 → 51,072 |
| Lounge | 176.0 → 144.8 | 408.9 → 184.4 | 196.1 → 198.8 | 148,274 → 153,470 |
| Kitchen | 91.7 → 68.4 | 132.8 → 92.4 | 85.6 → 74.2 | 70,994 → 30,700 |
| Bedroom | 67.0 → 57.1 | 93.7 → 79.3 | 56.8 → 59.5 | 33,846 → 36,486 |

## Portrait · 270 × 480 · Performance

Each build contributed 120 timed frames. Each adapted to the same moving weather. The peak number of texture samplers in a program was 14.

| Measurement | Version 26 | Apartment update | Change |
| --- | ---: | ---: | ---: |
| Mean frame, ms | 72.6 | 60.9 | -16.2% |
| 95th percentile, ms | 113.4 | 88.4 | -22.1% |
| Longest frame, ms | 211.1 | 135.6 | -35.8% |
| GL timer, ms | 70.6 | 58.9 | -16.6% |
| Draw calls per frame | 73.2 | 64.3 | -12.1% |
| Triangles per frame | 38,365.5 | 32,632.6 | -14.9% |
| Passes per frame | 6.8 | 6.7 | -1.6% |
| Controls, ms | 0.270 | 0.283 | +4.7% |
| Peak process memory, MiB | 1,849.0 | 1,879.4 | +1.6% |
| Retained array buffers, MiB | 311.7 | 369.1 | +18.4% |
| Reported textures | 118 | 109 | -7.6% |
| Compiled programs | 63 | 60 | -4.8% |

The left value in each pair is version 26.

| Route | Mean ms | 95th percentile ms | Draw calls | Triangles |
| --- | ---: | ---: | ---: | ---: |
| Window | 76.0 → 64.2 | 177.1 → 98.3 | 50.8 → 56.2 | 24,533 → 33,885 |
| Lounge | 85.7 → 64.5 | 148.0 → 96.1 | 113.9 → 76.3 | 84,722 → 50,120 |
| Kitchen | 75.9 → 67.2 | 89.4 → 88.4 | 74.8 → 71.8 | 24,525 → 24,458 |
| Bedroom | 52.9 → 47.6 | 101.8 → 61.2 | 53.3 → 53.1 | 19,682 → 22,068 |

## Rendering cost and visibility

The district now has 1,576,682 source triangles across 537 distinct geometries, compared with 1,560,988 across 528. Static geometry increased by 749,921 bytes to 76,319,537 bytes. The new book sheet adds 786,432 painted texels. File textures are counted separately. The six plaster and wood maps, one lightmap and larger reflection atlas add 3.10 MiB of compressed assets. The application retains a single GPU copy of the rug. It releases uploaded source pixels for static maps. The existing low preset drops distant interior geometry gradually.

Process memory includes native canvas storage, both CPU and software-driver assets, compilation and the test harness. Retained array buffers are measured after a garbage collection. These numbers vary with which materials reach the camera and when the driver releases resources.

The first timing pass showed a regression. Large, opaque room surfaces now establish depth before shading covered pixels. The renderer tests whole groups against permanent partitions and projects street geometry through visible windows. A hidden mirror and a submerged eye have independent visibility conditions. One intermediate implementation incorrectly coupled those two conditions. The timings above exclude that build.

An earlier paired landscape run shared the machine with the stability test. Mean frame time in that run was 121.6 ms before and 96.3 ms after. The landscape results above use a separate run with the stability test finished. The final pixels for each route matched across both runs of the same build.

## Verification

- The graphics test presented 759 frames, ran 6,759 passes, handled 159 resizes and sampled lightning in 38 frames. Every accepted frame passed the brightness and contrast checks. Invalid camera and incomplete postprocessing samples left the last good image intact. This covers three quality tiers, all weather presets and 16 extra room cameras including four in the apartment.
- Matched camera captures cover 28 views and lighting conditions. Visual inspection caught a flipped lightmap during development. The release test checks the atlas origin, addressing and geometry fingerprint. It also verifies visible furniture after a jump from below the surface, 4,961 occluded cell checks, 12,000 rays through the glazing and the transition to the distant building shell.
- The layout comparison found identical wall, door, floor, ramp, ladder, piling, light and audio shelter records plus the original random sequence. Navigation checks included the residential hallway, stairs and bedroom. The existing 32 suites passed during development. The visibility, apartment and route checks were repeated during final integration.
- Standalone HTML was exercised with a simulated DOM and native GLES at desktop and touch dimensions. Both configurations checked the loader, player controls, graphics settings, weather changes, sound, pausing, movement, controller focus and graphics context recovery screen. A hosted browser preview and physical hardware tests were unavailable.

## Reproduction

Use the optional dependencies in the README. The accompanying `tests/flats-profile.json` contains per-frame results.

```sh
export PAIR_DIST=/path/to/version26/dist
export MALLOC_ARENA_MAX=2 MALLOC_TRIM_THRESHOLD_=131072 LP_NUM_THREADS=2
export WARM=12 VIEWS=0123 APARTMENTS=1 GPU_TIME=1
W=480 H=270 Q=1 N=34 OUT=landscape.json node --expose-gc tests/camera-pair.cjs
W=270 H=480 Q=0 N=30 OUT=portrait.json node --expose-gc tests/camera-pair.cjs
unset VIEWS APARTMENTS GPU_TIME WARM
W=264 STABILITY=1 ROOMS=1 node tests/renderer.cjs
node tests/flats.mjs
node tests/visibility.mjs
node tests/district.mjs
node tests/routes.mjs
```
