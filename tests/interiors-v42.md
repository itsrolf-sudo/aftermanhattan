# After Manhattan · Interior and storefront pass, v42

## What changed

- East Broadway and the east bank deli have new fruit labels, orders in the case, packaging relief and less uniform floor wear. Mercer Coffee has revised equipment, a fluted oak counter and menu edits. The pizza, vintage and laundry windows show the last slices, a waistcoat being fitted, detergent, tokens and a towel. The closed storefronts retain their original boundaries.
- At 127 Orchard, inspect the named mailboxes, stocked pantry and cookware, bridge print, quilt, sofa seams and uneven wear across individual boards. The apartment lighting was rebuilt against the furnished rooms. Distant apartment windows use revised frames and curtains.
- In Orchard House, the kitchen, watch station, sleeping areas and greenhouse have new work records, furnishings and supplies. The rooftop changes include tensioned fabric, patched tent panels, stamped batteries, solar cells, cables, cooking supplies and water fittings. The wind response runs on the existing moving meshes.
- The offline solver casts 160 directions per occupied interior cell and follows one diffuse bounce. It packs daylight response into the existing lighting volume alongside sky, openness and fixture light. The game combines this response with weather and time of day. The sunlight and warm fixtures remain independent. Local shadows use four depth comparisons over the prior filter footprint. The changes do not add shadow targets or render passes.
- The floor shaders distinguish porous concrete, cracked glaze and worn wood. The contact, fixture reach, floor shadow, apartment and nine six-face reflection bakes use the updated geometry. Motes share the existing particle batch and sample light by position. Canal reflections fade with window access and distance.

## Geometry and verification

Compared with the published v41 tree at `f79348042d3eae1ff83afaa8f91c3de47530f52f`. Counts below are for the district construction test including the waterfront props. The byte count covers static geometry buffers. The texel count covers painted canvases. File textures and driver allocations are separate.

| Resource | v41 | v42 |
| --- | ---: | ---: |
| Geometry count | 522 | 522 |
| Static triangles | 1,630,674 | 1,627,242 |
| Static bytes | 75,002,393 | 74,667,720 |
| Painted texels | 51,158,528 | 51,158,528 |
| Single-file game, bytes | 39,396,944 | 39,630,524 |

The inset bake can remove faces enclosed within capped columns, necks and pipes as well as solid boxes. It checks the inscribed volume, distance eligibility, water clip and section boundaries. All 52 module tests passed. The structural test checked 5,549,976 samples over 192 frames with zero lost samples. The paired layout test matched the seed, walls, floors, ramps, ladders, doors, pilings, lights and shelter data. The refuge traversal operated 37 targets, crossed both bridges and walked four floors in both directions.

The visual audit used 56 paired 1024 × 576 Balanced views, including all 16 frontages, the upper reading room, commercial spaces, apartment rooms and roof camps. The separate comparison gallery includes 32 views. These are direct game renders. The final pass softened the distance cutoff of the shelter floor detail, clamped its darkest scuffs and moved a cloud lookup inside the direct light branch. The gallery and broad stability sweep were captured before those last shader edits. The lighting and standalone boot checks include those edits. The final shader also factors the shadow filter arithmetic and specifies the cloud map level explicitly. Both layouts exercised that revision in the paired runs below.


## Light and presentation checks

- A fixed-eye test moved the player origin by up to five metres across 11 views, then turned the camera away and back. The largest mean RGB change was 0.0563 on a 0–255 scale. The exposure check took 81 samples at each entrance, 10 cm apart. The largest change in mean brightness was 2.73 at East Broadway and 2.25 at Orchard House. No new standard lighting programs appeared after warmup in the 334 checks. Emergency lighting and stove controls passed.
- The stability sweep covered eight weather modes, three quality settings, 159 resizes, rapid turns, lightning and room transitions. It recorded 957 complete presentations and 8,625 passes. No sampled frame was blank. Invalid camera and incomplete resolve tests retained the prior frame.
- Two builds produced identical standalone files. Desktop passed 132 presentation probes. Portrait passed 84 while visiting all six viewpoints and returning to the dock. Both loaded and uploaded all 68 file surfaces. Waiting decoded pixels peaked at 18 MiB, with zero bytes pending at handoff.
- The district check decodes the new light volume and compares the window and rear of seven street-level bays and each of the four shelter floors. The scene still uses the existing lighting and material texture units.

## Optimization and frame times

The first landscape run overlapped other checks and measured 192.90 ms in v41 and 229.07 ms in the draft (+18.7%). A separate run measured 115.85 and 132.16 ms (+14.1%). The initial portrait run measured 127.52 and 126.50 ms (−0.8%). These results prompted another change. The local shadow filter now uses constant sampling offsets and shares a slope calculation across all four comparisons. The cloud shadow lookup uses the explicit level of its one-level target. The kernel test compares 9,344 footprints including edges and corners with the independent clamped calculation.

The first six-view run after that shader change measured 131.40 vs 179.46 ms in landscape (+36.6%) and 95.70 vs 102.04 ms in portrait (+6.6%). Landscape peak RSS was 1,779 vs 2,261 MiB. This machine had already seen the v41 shaders. The observed first-run cost is relevant to loading and cannot be separated cleanly from the driver cache or host contention.

The tables below show the longer repeat on the same driver.

Each build ran in its own process. The harness alternated the first submission every frame and waited for completed GL work. Eight warmup frames per view preceded 30 timed frames as the player walked forward, turned and reversed. Each orientation includes 180 timed samples per build. The same starts, weather, controls and time steps were used for both versions. Measurements exclude asset loading, warmup and pixel readback.

These are timings from ANGLE on Mesa llvmpipe with three software raster threads at 416 × 234 Balanced and 234 × 416 Performance. They measure relative cost in this environment. No physical handset or desktop GPU was available for a hardware FPS check. Neither version reached 16.67 ms in these runs. At 30 samples per view the reported per-view p95 is the second largest sample, so the individual tails have substantial noise. Peak RSS includes the Node harness, driver and scene.

| Run | Mean ms | Median ms | p95 ms | Max ms | Draws/frame | Triangles/frame | Peak RSS MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Landscape v41 | 125.26 | 114.02 | 232.70 | 394.95 | 131.0 | 126,411 | 1,761.0 |
| Landscape v42 | 135.46 | 124.50 | 225.39 | 882.90 | 131.3 | 126,778 | 1,778.2 |
| Portrait v41 | 105.64 | 87.37 | 207.13 | 617.97 | 101.4 | 81,728 | 1,713.9 |
| Portrait v42 | 103.54 | 87.36 | 209.79 | 426.24 | 101.4 | 81,820 | 1,749.5 |

| Route | v41 mean | v42 mean | Change | v41 p95 | v42 p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Landscape · flat | 137.60 | 156.03 | +13.4% | 237.14 | 257.96 |
| Landscape · roof | 212.75 | 198.51 | -6.7% | 298.28 | 275.02 |
| Landscape · bodega | 69.26 | 84.91 | +22.6% | 90.44 | 107.16 |
| Landscape · cafe | 73.37 | 77.10 | +5.1% | 126.55 | 122.84 |
| Landscape · shelter | 131.74 | 163.87 | +24.4% | 183.09 | 216.38 |
| Landscape · workshop | 126.83 | 132.35 | +4.4% | 193.15 | 208.29 |
| Landscape · all | 125.26 | 135.46 | +8.1% | 232.70 | 225.39 |
| Portrait · flat | 52.87 | 54.58 | +3.2% | 83.30 | 76.01 |
| Portrait · roof | 213.04 | 190.99 | -10.4% | 460.04 | 286.84 |
| Portrait · bodega | 84.70 | 79.50 | -6.1% | 146.49 | 117.29 |
| Portrait · cafe | 73.46 | 82.99 | +13.0% | 114.65 | 144.43 |
| Portrait · shelter | 116.10 | 117.26 | +1.0% | 163.39 | 157.74 |
| Portrait · workshop | 93.64 | 95.94 | +2.5% | 170.02 | 168.80 |
| Portrait · all | 105.64 | 103.54 | -2.0% | 207.13 | 209.79 |

## Reading the results

Landscape mean frame time rose 8.1% and p95 fell 3.1%. The largest increases in mean time occurred in the shelter and bodega. Portrait mean fell 2.0%, with p95 up 1.3%. Process peaks rose roughly 17 MiB in landscape and 36 MiB in portrait. The reduction in static geometry did not eliminate the increase in overall process memory.

I repeated the same 180-sample landscape route once more to check whether the long frames persisted with the same shaders already in the driver cache. The final images for 6 of 6 views matched the preceding v42 landscape route byte for byte. Mean time was 111.31 ms in v41 and 127.65 ms in v42 (14.7% higher mean frame time). The corresponding p95 values were 224.51 and 289.17 ms, worst frames were 419.72 and 524.08 ms, and process peaks were 1803.25 and 1857.25 MiB. Taken together, the two equally sized landscape repeats measured 11.2% higher mean frame time in v42. The numbers reflect both the software renderer and the host. They do not demonstrate stable 60 FPS or performance parity on consumer devices.

I also tried packing each 2 × 2 shadow footprint into one four-channel texel. The final image hashes matched for 12 of 12 views across both orientations. Its initial comparison with v41 showed 28.1% higher mean landscape frame time and 6.0% higher mean portrait frame time. This would add 4.1 MiB of persistent shadow texture memory and require an extra conversion. The released game keeps the single-channel atlas with four depth lookups.


## Reproduction

Use the dependencies and platform instructions in the repository README. Set `PAIR_DIST` to an unchanged v41 distribution. Leave the machine idle during timing. The repository file `tests/interiors-v42.json` contains the route coordinates, settings, travel, elapsed queries and synchronous timings for both longer repeats. The second landscape repeat uses the same command.

```sh
export GAME_QUEUE=1 LP_NUM_THREADS=3
PROPS=1 node tests/district.mjs
DISTRICT_SWEEP=1 ENV_SHOTS=/tmp/full W=1024 H=576 Q=1 node --expose-gc tests/renderer.cjs
ROOM_DETAIL=1 ENV_SHOTS=/tmp/full W=1024 H=576 Q=1 node --expose-gc tests/renderer.cjs
LIGHTING=1 DISTRICT_SWEEP=1 WEATHER=clear W=224 Q=1 node tests/renderer.cjs
STABILITY=1 ROOMS=1 W=192 Q=1 node tests/renderer.cjs
export WARM_LIGHTS=1 GPU_TIME=1 WARM=8 N=30 VIEWS=012345 INTERIORS=1 DISTRICT_SWEEP=1 ROUND_TRIP=1
W=416 H=234 Q=1 OUT=/tmp/landscape.json node --expose-gc tests/camera-pair.cjs
W=234 H=416 Q=0 OUT=/tmp/portrait.json node --expose-gc tests/camera-pair.cjs
```
