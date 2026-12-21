# After Manhattan · Lower East Side prop measurements

## Findings

The four landscape walks took 8.7% longer per frame on average. The portrait walks took 3.7% less time. The 95th percentile rose in both runs. Peak process memory increased by about 5% in both runs. The tests do not establish performance parity or 60 FPS on a phone or desktop GPU.

## Test method

The baseline was version 27, commit `1fb3ebbc339269b289ac515b210a67b4717036cf`. Each build walked towards the Essex dumpster, the bike rack, the Supply cart and the freight pallet, in that order. The two game processes alternated submission priority and waited for GL to finish each frame. Each route had 12 warmup frames. The simulation advanced at 60 Hz with dynamic weather. Loading, initial shader compilation, audio, browser compositing and image readback were outside the timings. The final cargo perch adjustment and the change to the shadow detail threshold were made after this run.

ANGLE used Mesa llvmpipe with two software rendering workers per process. Process CPU includes renderer worker time, so it can exceed elapsed time. The GL timer measures software execution. The host did not offer hardware GPU utilization or VRAM counters. The portrait viewport exercises the mobile preset. Neither configuration ran within 16.7 ms on this machine. Short samples are sensitive to system activity. A physical GPU trace is needed for final frame pacing and thermal measurements.

## Landscape · 480 × 270 · Balanced

Each build contributed 136 timed frames. Each adapted to the same moving weather. The peak number of texture samplers in a program was 14.

| Measurement | Version 27 | Prop update | Change |
| --- | ---: | ---: | ---: |
| Mean frame, ms | 205.0 | 222.8 | +8.7% |
| 95th percentile, ms | 339.7 | 415.2 | +22.2% |
| Longest frame, ms | 469.0 | 535.9 | +14.3% |
| GL timer, ms | 202.8 | 220.4 | +8.7% |
| Process CPU, ms | 350.1 | 357.5 | +2.1% |
| Draw calls per frame | 271.8 | 279.6 | +2.9% |
| Triangles per frame | 185,334.6 | 198,172.9 | +6.9% |
| Passes per frame | 7.6 | 7.6 | +0.0% |
| Controls, ms | 0.383 | 0.326 | -14.8% |
| Peak process memory, MiB | 2,167.7 | 2,289.8 | +5.6% |
| Retained array buffers, MiB | 333.3 | 350.0 | +5.0% |
| Reported textures | 151 | 163 | +7.9% |
| Compiled programs | 96 | 103 | +7.3% |

The left value in each pair is version 27.

| Route | Mean ms | 95th percentile ms | Draw calls | Triangles |
| --- | ---: | ---: | ---: | ---: |
| Essex | 249.7 → 248.3 | 461.0 → 415.2 | 331.9 → 341.2 | 246,346 → 263,616 |
| Bicycle | 203.6 → 243.6 | 284.3 → 429.8 | 293.9 → 303.0 | 203,494 → 220,721 |
| Supply | 203.2 → 234.4 | 293.8 → 364.1 | 293.5 → 301.6 | 177,811 → 190,285 |
| Pallet | 163.4 → 164.7 | 248.5 → 264.4 | 168.0 → 172.7 | 113,687 → 118,069 |

## Portrait · 270 × 480 · Performance

Each build contributed 120 timed frames. Each adapted to the same moving weather. The peak number of texture samplers in a program was 14.

| Measurement | Version 27 | Prop update | Change |
| --- | ---: | ---: | ---: |
| Mean frame, ms | 166.7 | 160.5 | -3.7% |
| 95th percentile, ms | 242.9 | 257.9 | +6.1% |
| Longest frame, ms | 286.1 | 318.3 | +11.3% |
| GL timer, ms | 164.8 | 158.5 | -3.8% |
| Process CPU, ms | 286.1 | 266.9 | -6.7% |
| Draw calls per frame | 212.5 | 219.4 | +3.2% |
| Triangles per frame | 141,984.6 | 151,796.5 | +6.9% |
| Passes per frame | 7.2 | 7.2 | +0.0% |
| Controls, ms | 0.254 | 0.300 | +18.2% |
| Peak process memory, MiB | 2,156.6 | 2,260.0 | +4.8% |
| Retained array buffers, MiB | 335.6 | 367.7 | +9.6% |
| Reported textures | 147 | 159 | +8.2% |
| Compiled programs | 95 | 102 | +7.4% |

The left value in each pair is version 27.

| Route | Mean ms | 95th percentile ms | Draw calls | Triangles |
| --- | ---: | ---: | ---: | ---: |
| Essex | 180.2 → 185.8 | 242.9 → 262.8 | 257.0 → 266.8 | 194,278 → 208,237 |
| Bicycle | 170.6 → 164.9 | 233.8 → 218.4 | 252.9 → 260.6 | 159,623 → 172,950 |
| Supply | 180.2 → 164.7 | 271.9 → 283.8 | 232.7 → 238.2 | 137,719 → 146,667 |
| Pallet | 135.9 → 126.7 | 197.0 → 239.6 | 107.4 → 111.8 | 76,318 → 79,332 |

## Geometry and materials

- The fully populated static district grew from 1,576,682 to 1,631,620 triangles and from 537 to 549 geometries. Removing unused texture coordinates brought static vertex and index storage from 76,319,537 to 76,184,973 bytes. The district tests now track the additional prop geometry separately, with stricter buffer and canvas limits.
- The rounded components in the distance sweep reuse the same vertices at both levels. The 26 groups tested contained 17,912 triangles up close and 4,252 at distance. The switch has a hysteresis band, scaled by the active preset and cell radius. Large structural surfaces remain present at both distances. Small differences in outlines are still possible.
- Four sets of surface maps and one printed atlas add 1,679,300 encoded bytes. The estimated extra decoded texture storage with mipmaps is about 17.8 MiB. This assumes four bytes per colour, normal or metal map pixel, two for other roughness and occlusion pairs, a full mip chain, and retirement of a 1024 × 1024 canvas. Drivers can choose different storage. Runtime painted texels fell from 56,401,408 to 55,352,832. The light volume was replaced in place.
- The new geometry uses existing render passes. The shadow cache and the rigid depth pass reuse the simplified indices. Bottles, cans and loose sheets still use the sleeping motion system. Labels, packed papers, closed loads and the heavy objects are stationary.

## Verification

- Across the run and targeted reruns, 34 checks passed. The district seed, navigation surfaces, walls, ramps, ladders, doors, pilings, lights, shelters and prop collision and audio anchors matched the preceding release. Rays into the open half of the Essex container reached 1.184 m elevation, versus 2.000 m at the closed lid.
- A cargo perch was 16 mm above the new rim. After correction all 63 perches passed, with a maximum support error of 3.47 mm. The structural test compares against a fully populated scene at the active ring tessellation, so it tests culling independently of the change in wheel and bin silhouettes. The normal and ironwork runs both recorded zero structural depth losses across 332 camera passes each.
- The rendering stress run checked 831 displayed frames and 7470 rendering passes across the quality presets, weather modes, starting points, interior views and dock approaches. It found no blank samples. When the test deliberately broke a framebuffer and supplied an invalid camera sample, the renderer kept the previous visible frame. It included 159 resizes. This sampled test cannot exclude a transient artifact on other devices or camera paths.
- Standalone desktop and touch simulations used a DOM harness and native GLES. They exercised startup, movement, settings, audio, pause, controller focus and the graphics context recovery screen. These checks do not test the live host in a browser.

## Reproduction

Use the optional dependencies in the README. The accompanying `tests/props-profile.json` contains the paired measurements.

```sh
export PAIR_DIST=/path/to/version27/dist
export MALLOC_ARENA_MAX=2 MALLOC_TRIM_THRESHOLD_=131072 LP_NUM_THREADS=2
export WARM=12 VIEWS=0123 PROPS=1 GPU_TIME=1
W=480 H=270 Q=1 N=34 OUT=landscape.json node --expose-gc tests/camera-pair.cjs
W=270 H=480 Q=0 N=30 OUT=portrait.json node --expose-gc tests/camera-pair.cjs
unset VIEWS GPU_TIME WARM PROPS
W=264 STABILITY=1 ROOMS=1 node tests/renderer.cjs
PROPS=1 node tests/props.mjs
node tests/structure.mjs
HARDWARE=1 node tests/structure.mjs
node tests/roosts.mjs
node tests/visibility.mjs
PROPS=1 node tests/district.mjs
node tests/routes.mjs
```
