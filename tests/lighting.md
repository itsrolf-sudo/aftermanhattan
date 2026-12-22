# After Manhattan lighting checks

## What changed

In version 34, up to four powered lights followed the player. When a new light won a slot, one could fade out in a room that was still in view. A turn or pause could also reset the fade and the exposure history. Tiny emitting meshes followed the same visibility cutoffs as fasteners. Wet highlights and rain used separate short lists.

In version 35, the light at a surface depends on the surface position and the physical state of the fixture. The same lookup works from the canal, the room, the mirror and the station camera. Outdoor highlights and spray share a second list. A cutoff at a cell boundary would be visible, so every touched cell stores the same world position, colour and switch for each source. Coverage includes rounding and cable motion.

- All 146 direct sources have a 96 × 96 directional depth tile. The offline tracer used 1,197,646 triangles. A single filtered depth lookup checks the distance to the first static obstruction. No local shadow pass or extra full-screen pass runs at play time. The sun still uses the existing budgeted shadow scheduler.
- The indirect field includes 145 fixtures plus the bulb strings. The cooker indicator contributes only when active. The shelter breaker, fire, table flames, emergency lighting and flexible cables retain their separate controls. Moving the camera never changes a light's circuit.
- The apartment retains its face and vertex light sheet. Wet surfaces keep their base finish at distance. Close puddle detail, surface highlights and contact shadows fade by radial distance. Pauses leave the eye adaptation history in place.
- The title prepares the lighting programs, apartment sheet and shared lamp resources. Other cold surface maps can upload one at a time, with priority given to windows ahead of the projected path and a pause during heavy shadow updates. The 24 batches of light-emitting geometry keep their frustum, floor and aperture tests independently of furniture distance.
- Static depth omits dynamic actors, movable doors, glass and alpha cards. These surfaces can still receive light. Small occluders and very grazing angles remain approximations. Animated sun shadows, local contact shading, probe reflections and the canal mirror use different resolutions.
- On a narrow screen, visibility is checked in runs of 16 triangles against the opening, masonry and floor. Selection updates after 16 cm of camera translation or a small turn, whichever comes first. The shadow camera retains the full caster interval.

## Isolating the fault

With clear weather at night, hold the eye, clock, lens and exposure still. Move the player's feet independently in two directions by up to five metres and back. Read the full linear sequence of presented frames at 320 × 180. The area below is the largest fraction of pixels whose summed absolute RGB difference exceeds 30 levels out of 765. Each row also includes a 180° turn and return, measured separately.

| View | Previous area | Updated area | Updated return, mean absolute green difference out of 255 |
|---|---:|---:|---:|
| Shop window | 2.302% | 0% | 0 |
| Bodega | 35.727% | 0% | 0 |
| Mercer Coffee | 23.898% | 0% | 0 |
| Orchard House | 11.589% | 0.007% | 0.010 |
| Workshop | 22.257% | 0.002% | 0.003 |
| Rooftop | 23.446% | 0% | 0 |

The fixture regression test independently walks the cells in both lists. It checks coverage, encoding, circuit isolation, wire movement, clearance on four stair landings, the open atrium, an exterior wall and a clear sightline through the shop window. The busiest direct-light cell has 18 candidates before distance, surface-normal and obstruction rejection. The district layout, random seed, 1,630,014 static triangles and 76,116,252 static geometry bytes match version 34.

## Timing and memory

The paired runner alternates the previous and updated checkouts, reversing the order each frame. The two shorter runs use the title warmup followed by ten settling frames and 24 timed frames per location. The five walking routes, weather inputs and 60 Hz simulation step match. Times include the blocking GPU finish in the test harness. The Cloud machine renders through ANGLE and Mesa llvmpipe on the CPU. It has no hardware graphics device. These small render targets compare work on this host. They cannot establish 60 FPS or driver stability on a physical phone or desktop.

| Run | Average frame, ms | 95th percentile, ms | Longest frame, ms | Mean draws | Peak process RSS, MiB |
|---|---:|---:|---:|---:|---:|
| Landscape 416 × 234, Balanced, v34 | 105.77 | 201.45 | 309.14 | 178.05 | 2,620 |
| Landscape 416 × 234, Balanced, v35 | 105.85 | 181.83 | 335.78 | 174.88 | 2,853 |
| Portrait 234 × 416, Low, v34 | 105.36 | 202.18 | 537.79 | 151.77 | 2,309 |
| Portrait 234 × 416, Low, v35 | 102.11 | 188.89 | 415.88 | 148.94 | 2,412 |

Average frame time increased 0.07% in landscape and fell 3.09% in portrait. The 95th percentile improved on both short runs. The maximum rose in landscape. The portrait maximum fell overall, although the dock and bodega had slower outliers. Both builds completed 176 GL checks per run.

For a longer portrait test, the camera settled for 22 frames before the ten-frame walking start. Extending the forward walk ran into a rooftop obstacle, so both builds followed the same 24-step approach and 24-step return with collisions enabled. Each covered 5.72 metres during measurement. Each completed 406 GL checks.

| Longer portrait run | Average frame, ms | 95th percentile, ms | Longest frame, ms | Mean draws | Peak process RSS, MiB |
|---|---:|---:|---:|---:|---:|
| Version 34 | 84.13 | 171.62 | 376.17 | 129.93 | 2,734 |
| Version 35 | 88.30 | 177.83 | 404.89 | 127.32 | 2,629 |

Across 240 timed frames per build, the longer run took 4.96% more time per frame on average. Fewer draw calls and fewer submitted triangles did not offset the extra lighting work in this run. All runs used the same number of render passes as their baseline. No timing result establishes hardware parity. All averages exceeded the 16.67 ms frame budget on this host. The [lighting profile](lighting-profile.json) records settings, per-location timings, individual frame times, GL checks and resource counts.

The revised indirect map and new depth map together add 424,274 bytes to the download. The direct lighting tables add about 2.29 MiB of texture data across the padded RGBA8 sheet and single-channel R8 depth map. Maximum active samplers increased from 15 to 16, the WebGL 2 minimum supported per fragment shader. This leaves no spare sampler on minimum-spec devices for the busiest variant. Prepared programs increased from 105 to 113 in landscape and 103 to 111 in portrait. Process peak RSS includes the interpreter, software renderer, decoder and shader compiler. It rose in the short runs and fell in the longer one.

## Traversal and presentation

- In the portrait doorway test, the camera advanced 10 cm per sample on two eight-metre paths, including the swing of the Orchard House entrance. The largest change in whole-frame mean brightness was 3.99 out of 255 at the bodega and 1.51 at Orchard House. No new standard lighting program appeared in the 163 samples or the 79 fixed-camera checks.
- The night inspection included the canal, shop windows, apartment, rooftop, occupied floors, stairwell, greenhouse, circuit outage, fire extinguishing and power restoration. It checked 26 frames with no new standard lighting program after warmup.
- The stress test presented 831 frames across three quality levels, all eight weather modes, 159 resizes, water crossings, fast turns and 38 lightning samples. All 7,475 pass checks completed. No blank or flat image was detected. The maximum mean brightness change in the repeated resize sequence was 0.83 out of 255. Invalid camera input and an incomplete postprocessing pass each left the previous image intact.
- The standalone game passed 132 desktop presentation checks with eight resolution changes and 84 portrait route checks. The portrait loader reached 104.95 MiB of decoded images awaiting upload under its 128 MiB test limit.
- All 42 .mjs tests passed. The structural test checked 5,549,968 structural depth samples across 192 frames without a missing element. The apartment test verifies that the visibility cache is reused just below 16 cm of travel and refreshed immediately beyond it. It also checks grazing rays through a window and 5,565 partition rejections.
- An extended structural sweep compared the visible surfaces with the full architecture in 920 views across 1,788 passes. This included repeated views after 15.9 cm of travel on the same heading, just inside the cache interval. All 19,736,994 depth samples passed.
- To isolate the final culling change, I compared 80 dock frames at 234 × 416 with the new lighting enabled in both builds. At most one pixel per frame exceeded the 30-level RGB threshold. The final frame differed by one level in one channel of one pixel.

## Reproducing the checks

Use the renderer dependencies in the README. Replace the previous build path with the local version 34 distribution. For the old fixed-camera results, prefix the sweep command with `DIST=/path/to/v34/dist BASELINE=1`.

```sh
node tests/fixtures.mjs
node tests/flats.mjs
SIZE=136 SWEEP=1 node tests/structure.mjs
PAIR_DIST=/path/to/v34/dist PROPS=1 node tests/district.mjs
W=320 LIGHTING=1 SWEEP=1 WEATHER=clear HOUR=4 node tests/renderer.cjs
W=234 H=416 Q=0 LIGHTING=1 APPROACH=1 WEATHER=clear HOUR=4 node tests/renderer.cjs
W=800 LIGHTING=1 WEATHER=clear HOUR=4 DEST=/tmp/lighting node tests/renderer.cjs
W=224 Q=1 ROOMS=1 STABILITY=1 node tests/renderer.cjs
export PAIR_DIST=/path/to/v34/dist WARM_LIGHTS=1 INTERIORS=1 GPU_TIME=1 VIEWS=01234 LP_NUM_THREADS=3
W=416 H=234 Q=1 WARM=10 N=24 OUT=landscape.json node --expose-gc tests/camera-pair.cjs
W=234 H=416 Q=0 WARM=10 N=24 OUT=portrait.json node --expose-gc tests/camera-pair.cjs
W=234 H=416 Q=0 WARM=32 N=48 ROUND_TRIP=1 OUT=return.json node --expose-gc tests/camera-pair.cjs
```
