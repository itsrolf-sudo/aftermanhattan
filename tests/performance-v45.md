# After Manhattan · v45 performance check

## Comparison

Each run uses the same route, camera, weather and quality settings. Three independent processes took turns submitting frames, rotating through all six possible orders. Each build ran 18 measured frames after six warm-up frames at each of six locations. The GPU timer and wall clock are separate. Wall time includes movement, visibility, rendering and a graphics completion fence. It excludes setup, interprocess communication and image readback. The route uses a fixed 60 Hz simulation step.

These measurements use ANGLE and Mesa llvmpipe with three graphics threads. They reproduce the low-resolution v44 workload on a shared CPU. They cannot establish a sustained hardware frame rate. The budget at 60 FPS is 16.67 ms. The original v44 comparison measured 8.7% and 4.5% increases against v43 in a different run. Scheduling and driver caches can move these figures considerably, especially for the slowest frames.

### Landscape · Balanced · 416 × 234

| Build | Mean ms | Median ms | P95 ms | Max ms | Driver ms | Process peak MiB | Frames ≤ 16.67 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| v43 | 208.12 | 155.18 | 420.63 | 1,604.20 | 202.64 | 1,772.32 | 0 / 108 |
| v44 | 247.33 | 171.67 | 833.52 | 1,395.24 | 241.43 | 1,760.29 | 0 / 108 |
| v45 | 223.84 | 146.45 | 576.75 | 1,392.36 | 218.82 | 1,788.48 | 0 / 108 |

Mean frame time changed by **-9.5% versus v44** and **+7.6% versus v43**. The 95th percentile changed by -30.8% versus v44.

| Stop | v43 ms | v44 ms | v45 ms | Change vs v44 | v44 triangles | v45 triangles |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Orchard Pizza | 189.40 | 203.40 | 207.48 | +2.0% | 37,870 | 37,763 |
| Rooftop | 391.91 | 452.06 | 505.09 | +11.7% | 392,738 | 385,030 |
| Bodega | 196.05 | 209.31 | 169.61 | -19.0% | 48,061 | 36,318 |
| Mercer Coffee | 164.81 | 201.98 | 150.99 | -25.2% | 57,566 | 43,744 |
| Shelter | 202.67 | 226.57 | 201.63 | -11.0% | 98,810 | 93,218 |
| Workshop | 103.87 | 190.68 | 108.24 | -43.2% | 49,984 | 49,165 |
| Overall | 208.12 | 247.33 | 223.84 | -9.5% | 114,171 | 107,540 |

Triangles per frame changed by -5.8%. Draws went from 117.02 to 116.69 per frame. The render pass count stayed at 7.35 per frame. The linked program count was 110. The peak active sampler count was 16.

### Portrait · Performance · 234 × 416

| Build | Mean ms | Median ms | P95 ms | Max ms | Driver ms | Process peak MiB | Frames ≤ 16.67 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| v43 | 168.86 | 141.69 | 378.35 | 895.19 | 163.65 | 1,773.34 | 0 / 108 |
| v44 | 181.01 | 133.68 | 548.55 | 994.67 | 177.69 | 1,775.55 | 0 / 108 |
| v45 | 162.39 | 124.41 | 447.49 | 798.27 | 157.91 | 1,713.89 | 0 / 108 |

Mean frame time changed by **-10.3% versus v44** and **-3.8% versus v43**. The 95th percentile changed by -18.4% versus v44.

| Stop | v43 ms | v44 ms | v45 ms | Change vs v44 | v44 triangles | v45 triangles |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Orchard Pizza | 112.20 | 122.72 | 155.37 | +26.6% | 28,652 | 28,652 |
| Rooftop | 337.39 | 407.81 | 309.22 | -24.2% | 303,702 | 303,697 |
| Bodega | 121.42 | 116.51 | 104.48 | -10.3% | 29,853 | 21,838 |
| Mercer Coffee | 131.28 | 139.16 | 124.95 | -10.2% | 38,465 | 29,551 |
| Shelter | 159.31 | 166.86 | 151.77 | -9.0% | 53,866 | 53,196 |
| Workshop | 151.58 | 133.01 | 128.56 | -3.3% | 30,683 | 30,406 |
| Overall | 168.86 | 181.01 | 162.39 | -10.3% | 80,870 | 77,890 |

Triangles per frame changed by -3.7%. Draws went from 104.68 to 104.34 per frame. The render pass count stayed at 7.05 per frame. The linked program count was 108. The peak active sampler count was 16.

## Remaining costs

The landscape rooftop took 11.7% longer than v44 on this run despite 2.0% fewer submitted triangles. The pizza store took 2.0% longer in landscape and 26.6% longer in portrait. The portrait pizza view submitted the same number of triangles. Only 18 frames were timed per stop, so these differences need repeat testing on hardware. The overall landscape mean and the 95th percentile in both layouts still exceed v43. Peak process memory changed by +28.2 MiB in landscape and −61.7 MiB in portrait relative to v44.

## Camera turns

A separate CPU test forced an update of the geometry visible to the camera on every frame. Each round covered 48 frames per location at the dock, roof, shop, café, shelter and apartment, with a shadow refresh every 12 frames. The table gives mean milliseconds for geometry selection alone. It excludes rendering, room selection, depth updates, simulation and audio. The two versions ran sequentially on the shared host. Each round includes the same number of samples.

| Layout | Build | Round 1 | Round 2 | Round 3 | All rounds |
| --- | --- | ---: | ---: | ---: | ---: |
| Desktop | v44 | 13.335 | 12.179 | 9.528 | 11.681 |
| Desktop | v45 | 7.926 | 7.621 | 8.353 | 7.967 |
| Portrait | v44 | 14.802 | 10.196 | 8.223 | 11.074 |
| Portrait | v45 | 11.778 | 6.473 | 6.083 | 8.111 |

To repeat this check, run `N=48 REPS=3 VERIFY=0 DIST=/path/to/dist node --expose-gc tests/view-route.mjs` once per build. A lower CPU cost during turns leaves more time for other work. The full frame also includes GPU rendering, which dominates the software tests above.

## Rendering changes

- Near curved props use the actual triangle winding. Each group of sloping faces can be skipped only if its entire bounding box is back-facing, including the travel allowance. The camera, the canal mirror and the sun keep separate visibility ranges. Two-sided, deforming and cutout materials keep their existing paths.
- A fine visibility check skips planes that already contain the larger group. Wide views test the same walls and gallery decks as portrait. A shadow-only group goes to the sun as a single contiguous range. The original ordering of distant façades and overlapping product labels is retained.
- Shop counters and solid shelf faces contribute to the existing depth draw. Its index buffer is shared and sized for the largest active region. The street, stores and shelter no longer rescan one another’s depth lists. When the camera selection is reused, the renderer can also reuse its rigid coverage indices.
- Rain simulation and wind continue indoors. The renderer skips the exterior spray draw when the room completely blocks the view. The textures, material shaders, lights, shadows, motion, food models, hand interactions and quality settings remain those of v44.

## Checks

- The final and v44 images matched exactly in 144 landscape and 144 portrait frames, including warm-up. This covers 28,035,072 pixel locations. The comparison used uncompressed RGBA readbacks in a separate run. The JSON contains both SHA-256 hashes for each orientation.
- The three-way timing run checked the final image, camera travel and render pass count at every stop between v44 and the release build. All 70 surface assets uploaded. The decoded upload queue reached 18 MiB and finished empty in both packaged boot tests.
- The automated suite passed 61 test scripts during the optimization. The structure test checked 5,549,977 samples over 192 frames with zero lost surfaces. The visibility test retained 595,329 projected vertices during wide turns. The additional curved-object test checked 163,437 front-facing and 359,424 double-sided triangle samples. The shadow check retained the entire mesh.
- All 111 groups that can change product detail returned to their full geometry on approach. The water test retained all 319,735 visible grid samples over 240 camera poses. The packaged WebGL presentation checks covered 132 desktop probes with eight view changes and 84 portrait probes. The device test completed its 432 recorded intervals in the simulated browser. Its simulated timing is excluded from the performance results.
- Rebuilding the offline game produced identical files. No art asset, shader, control, interaction or quality preset was replaced. This verification covers the tested routes. It does not guarantee identical frames for every possible gameplay state.

Peak memory here is process RSS including the software driver, decoded assets and native canvas storage. GPU memory was unavailable. Each timing comparison used one route. The companion JSON includes all frame samples and capture hashes.

## Reproduce

Use Node 24 and the graphics dependencies in the README. Supply clean copies of the original v43 and v44 dist folders. The source commits for the project are eb63f5c6cfb8c489e463d55fb099f80036d1f30a and 470132c8a55f64fbdd4f266a16b5b8d85fda39ca, respectively.

```sh
export REFERENCE_DIST=/path/to/v43/dist PAIR_DIST=/path/to/v44/dist
export LP_NUM_THREADS=3 GAME_QUEUE=1 WARM_LIGHTS=1 GPU_TIME=1 WARM=6 N=18 PIXELS=1
export VIEWS=012345 INTERIORS=1 DISTRICT_SWEEP=1 ROUND_TRIP=1 FOOD_ROUTE=1
W=416 H=234 Q=1 OUT=landscape.json node --expose-gc tests/camera-pair.cjs
W=234 H=416 Q=0 OUT=portrait.json node --expose-gc tests/camera-pair.cjs
node tools/offline.cjs After-Manhattan-Device-Test.html --device
```

For the separate image comparison, run tests/renderer.cjs with the same route and switch DIST between v44 and v45. Set CAPTURE_ROUTE to a different .rgba file on each run. Compare the files byte for byte. The timing runs do not capture these frames.

## Physical device test

Open the separate device test in a WebGL 2 browser. Keep the window, orientation and tab fixed. It measures 432 browser frame intervals across four repetitions at each of six stops, with six warmup frames excluded per repetition. It uses the real viewport and the normal pixel limits of Balanced on fine pointers or Performance on coarse pointers. Its timing is based on browser animation callbacks. Display refresh, browser scheduling and power limits affect these results. It omits audio and menu input. No data is sent anywhere.
