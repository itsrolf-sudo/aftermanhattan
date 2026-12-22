# After Manhattan · Interiors and rooftops · v39

The comparison uses the published v38 distribution. The software renderer exercises the production shaders, movement, queue, camera, time of day and weather. It cannot establish 60 FPS on a particular phone or desktop GPU.

## What to look for

| Location | Detail |
| --- | --- |
| Orchard House | Marked supply cases, tailored cushions, a draped throw, bedside belongings, a kitchen rota, utensils, patched walls and stained supports. The original power and fire controls still work. |
| Roofs and greenhouse | Weathered cloth, anchored lines, quilts, the soup kitchen, cookware, growing supplies and a ledger. Wind moves the suspended spans between fixed endpoints. |
| Bodega and east-bank deli | Cabinet lights, condensation, bottle necks, gaskets, shelf stops, repaired locks, loose change and a pencil on the clerk's sheet. The damp tile reflects nearby fixtures. |
| Mercer Coffee | The grinder, espresso gauges, cup profiles, saucers and glass food case share a reflection of the café. |
| Store windows | Slice prices and takeaway boxes at Orchard Pizza. A dress form, tagged garments and fitting curtain at Second Hand. Machine drums, worn gaskets, detergent and a damaged dryer at Spin Cycle. These shops retain their closed entrances. |
| 127 Orchard | The aperture light follows the apartment's baked daylight visibility. The oak finish varies along the route to the kitchen and at the patched sill. |

The lighting uses offline indirect illumination with dynamic direct light, weather, dust, moving water returns and a shared reflection atlas. Two additional six-face captures cover the eastern counters. Each is projected onto room bounds. Moving objects and changes to props can differ from those static reflections. The live canal reflection remains independent.

## Geometry, loading and visibility

| Metric | v38 | v39 |
| --- | ---: | ---: |
| Unique district geometries | 522 | 522 |
| District triangles | 1,632,172 | 1,630,674 |
| District static buffers in bytes | 76,182,437 | 75,002,393 |
| Canvas texture pixels | 51,158,528 | 51,158,528 |
| Room reflection WebP in bytes | 237,214 | 332,860 |
| Draw calls over 22 matched captures | 1,927 | 1,927 |
| Submitted triangles over those captures | 1,175,532 | 1,199,289 |
| Standalone HTML in bytes | 39,198,108 | 39,391,090 |

The captures used Balanced at 960 × 540. Scene submissions vary by view. The two espresso views in particular draw more triangles. File textures are outside the district buffer and canvas figures. Expanding the reflection atlas from 1152 × 1344 to 1152 × 1728 adds about 2.25 MiB for a full RGBA8 mip chain before driver overhead. Static buffer savings offset part of this cost. There are no extra room capture passes during gameplay.

The offline inset test omits 48,652 enclosed triangles. Comparing reflected depth to the complete district caught an early error where a box crossing the water plane was counted as opaque after clipping. The final mask excludes that class of support. The compaction check compares each retained triangle's three positions and original primitive range. A separate camera test compared 5,549,974 structural depth samples over 192 views and 332 passes with zero misses.

## Lighting and play checks

- All 48 module tests passed, including individual reruns. The apartment test caught 52 new receiver vertices from the shared bottle profile. Its 1,757,314 lighting samples and the nine room captures were regenerated. The parallel run raised an OfflineAudioContext suspend error during the pigeon audio test. That test passed on its own with game audio unchanged.
- The v38 layout comparison matched walls, floors, ramps, ladders, doors, dock posts, lights, acoustic shelters and generator state. All 37 shelter targets, four storeys, both bridge routes and the greenhouse passed.
- The 144 lighting checks across 11 fixed views moved the simulated player independently from the eye and included turnarounds. The largest measured mean RGB change was 0.0543 on the 0–255 scale. The 163 approach checks included the bodega and shelter door. Mean luminance changed by at most 3.20 and 1.91 levels per 10 cm step, respectively. Neither run used a new standard lighting program after warmup.
- The stability run presented 957 frames over three graphics settings, all eight weather modes, water crossings and 27 extra locations in three lighting states. It tested 159 resizes, rejected a bad camera and an incomplete target, and detected no blank frames. These checks cover the sampled routes and the software renderer.
- The standalone game uploaded 68 of 68 images and drained both loaders. The maximum decoded waiting queue was 18 MiB on each. Desktop made 132 presentation checks, with 8 resolution changes. The portrait test made 84 checks across all six starts and a return to the dock. Queue size is separate from whole-process or device memory.

## Paired timing

Both builds walk and turn in the same order. The renderer alternates which process submits first, waits for completed GL work and excludes warmup frames. The first two sets use 6 warmup and 18 measured frames per route. The return runs use 14 warmup and 42 measured frames per route, including reversing direction. Each mean and p95 below uses milliseconds per frame. Positive changes indicate slower rendering. In the short sets, the p95 for an individual route is the single slowest frame. Both sets can be sensitive to scheduling noise. Desktop uses the Balanced setting and portrait uses Performance at a matching pixel count. Both use the same software renderer.

| Shape | Route | v38 mean | v39 mean | Change | v38 p95 | v39 p95 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Desktop | Roof | 297.73 | 329.51 | +10.7% | 641.99 | 899.36 |
| Desktop | Bodega | 198.00 | 165.30 | -16.5% | 666.93 | 715.98 |
| Desktop | Café | 92.17 | 82.95 | -10.0% | 235.58 | 110.06 |
| Desktop | Shelter | 215.81 | 235.50 | +9.1% | 355.55 | 440.25 |
| Desktop | All | 200.93 | 203.31 | +1.2% | 411.47 | 449.15 |
| Portrait | Roof | 266.08 | 259.60 | -2.4% | 486.16 | 588.87 |
| Portrait | Bodega | 106.77 | 117.97 | +10.5% | 220.11 | 218.59 |
| Portrait | Café | 153.83 | 194.16 | +26.2% | 526.51 | 580.50 |
| Portrait | Shelter | 145.10 | 132.79 | -8.5% | 368.25 | 194.24 |
| Portrait | All | 167.95 | 176.13 | +4.9% | 368.25 | 366.67 |
| Desktop return | Roof | 371.74 | 390.60 | +5.1% | 616.00 | 757.07 |
| Desktop return | Bodega | 130.93 | 131.08 | +0.1% | 254.96 | 231.77 |
| Desktop return | Café | 110.97 | 93.43 | -15.8% | 208.76 | 126.28 |
| Desktop return | Shelter | 161.05 | 150.83 | -6.3% | 346.34 | 233.04 |
| Desktop return | All | 193.67 | 191.48 | -1.1% | 556.05 | 425.34 |
| Portrait return | Roof | 212.98 | 199.99 | -6.1% | 381.92 | 320.69 |
| Portrait return | Bodega | 66.83 | 77.75 | +16.3% | 93.22 | 130.18 |
| Portrait return | Café | 63.66 | 61.10 | -4.0% | 99.93 | 82.42 |
| Portrait return | Shelter | 83.67 | 81.52 | -2.6% | 107.00 | 111.88 |
| Portrait return | All | 106.79 | 105.09 | -1.6% | 238.40 | 217.99 |

Mean frame time on the return runs improved 1.1% on desktop and 1.6% in portrait. The desktop roof was 5.1% slower and the portrait bodega was 16.3% slower. The 95th percentile over all four locations improved 23.5% on desktop and 8.6% in portrait. On the shorter routes, average frame time increased 1.2% on desktop and 4.9% in portrait. Treat the individual changes as observations for these specific runs. The data do not establish identical performance or a universal improvement.

Peak process memory varied by run. Short desktop measured 1860.7 MiB in v38 and 1884.2 MiB in v39. Short portrait measured 1799.8 MiB in v38 and 1811.6 MiB in v39. Desktop return measured 1884.1 MiB in v38 and 1876.3 MiB in v39. Portrait return measured 1824.5 MiB in v38 and 1860.2 MiB in v39.

See [measurements](interiors-v39.json) for per-view submissions, test settings, process high-water marks and lighting metrics. Process memory includes the test harness, native driver, software rendering and decoded surfaces.

## Reproduction

Use Node 24 and the renderer dependencies in the README. Set `PREV` to the absolute path of the v38 dist directory. Use the same CPU, GPU and cache settings on both sides of a comparison.

```sh
node tools/bake-insets.mjs --check
PAIR_DIST="$PREV" PROPS=1 node tests/district.mjs
node tests/structure.mjs
node tests/courtyard.mjs
node tests/flats.mjs
node tests/fixtures.mjs
export GAME_QUEUE=1 LP_NUM_THREADS=2
ENV_SHOTS=/tmp/rooms W=960 Q=1 node tests/renderer.cjs
LIGHTING=1 SWEEP=1 WEATHER=clear W=208 H=117 Q=1 node tests/renderer.cjs
LIGHTING=1 APPROACH=1 WEATHER=clear W=208 H=117 Q=1 node tests/renderer.cjs
STABILITY=1 ROOMS=1 W=192 H=108 node tests/renderer.cjs
node tools/offline.cjs /tmp/game.html
node tests/presentation.cjs /tmp/game.html
PORTRAIT_BOOT=1 PORTRAIT_ROUTE=1 node tests/presentation.cjs /tmp/game.html
export LP_NUM_THREADS=3 WARM_LIGHTS=1 INTERIORS=1 GPU_TIME=1 VIEWS=1234 N=18 WARM=6 PAIR_DIST="$PREV"
W=416 H=234 Q=1 OUT=/tmp/desktop.json node --expose-gc tests/camera-pair.cjs
W=234 H=416 Q=0 OUT=/tmp/portrait.json node --expose-gc tests/camera-pair.cjs
export ROUND_TRIP=1 N=42 WARM=14
W=416 H=234 Q=1 OUT=/tmp/return.json node --expose-gc tests/camera-pair.cjs
W=234 H=416 Q=0 OUT=/tmp/return-p.json node --expose-gc tests/camera-pair.cjs
```
