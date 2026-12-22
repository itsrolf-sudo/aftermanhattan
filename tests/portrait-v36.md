# After Manhattan · Portrait performance, version 36

## What changed

A repeat of the version 34 and 35 portrait walk reproduced the reported slowdown. Mean frame time rose from 85.60 to 89.81 ms, or 4.93%. The largest relative costs appeared in the furnished interiors. The public build of version 35 is the baseline for the new comparisons below.

- The direct lighting grid now uses one-metre cells. The separate grid for glints in rain and puddles keeps its original spacing. An offline tool expands each direction in the existing lamp shadow map through the entire bilinear filter footprint, with allowances for soft shadow edges, sampler precision, quantization and cable motion. It rules out 30,644 of 75,269 candidate cell and lamp pairs. The busiest direct cell now tests 11 lights at most, down from 18. Counting one lookup for every cubic metre of the grid, candidate evaluations fall from 108,960 to 44,625 (59.0%). This measures the light lists at equal spatial density. The cameras sample those cells unevenly.
- Identical ordered lists reuse one address. Each lamp retains the same position, radiance, attenuation, occlusion and circuit settings. The 146 direct lights and 373 glints stay present regardless of the camera. Any edited source list bypasses the mask until the next bake. A geometry change requires the depth and reach bakes together.
- The shader finishes the indirect and wet-surface terms before looping over local lights. Empty cells bypass the material calculation for local lighting. This keeps fewer temporary values live across the loop. Changing the summation order and the light sheet height can change the last bit of a filtered colour.
- The existing title still links the interaction and indoor lighting programs. A cold software-driver trace found three expensive first draws on a shelter reflection. Extra startup draws for room materials and doors made the overall route slower in testing, so the game keeps its original startup draw sequence. Driver-specific first draws can still stall.
- The district, hands, animals, room details and lighting share one image queue. It admits two requests on touch and four elsewhere. Finished large print sheets upload between world construction steps. The CPU drops owned pixel buffers after the upload, preserving the full GPU textures, mip chains and filter settings.
- No change to camera movement, controls, animation, geometry, reflections, texture resolution, shadow budgets, the graphics presets or their pixel limits. The denser lookup is a tradeoff. Its packed data occupies 1,564,344 bytes versus 963,632 bytes in version 35, an increase of about 0.57 MiB. It uses the same texture sampler and needs no extra gameplay pass.

## Frame timing

The paired harness alternates the renderers and reverses their order every frame. Each measurement includes an explicit graphics completion wait. The test advances player movement at a fixed 60 Hz independent of how fast the frame renders. It excludes startup, audio, network transfer and browser compositing.

The Cloud host uses ANGLE and Mesa llvmpipe with three software rendering threads. CPU time sums the threads, including software graphics. These measurements compare work on this machine. A portrait viewport simulates the camera and render settings of a phone. It cannot measure a phone's GPU, browser overhead, thermals or battery use. The 60 FPS budget is 16.67 ms.

The long portrait walk uses 234 × 416 on Low. Each of five locations gets 32 settling frames and 48 measured movement frames, including the return leg. The desktop comparison uses 416 × 234 on Balanced, with 10 settling frames and 24 measured movement frames per location. Paired comparisons use the same renderer, weather, controls and camera paths.

| Test and build | Mean ms | Median ms | P95 ms | Max ms | CPU ms | Frames ≤16.67 ms |
|---|---:|---:|---:|---:|---:|---:|
| Original regression 234 × 416 v34 | 85.60 | 71.19 | 155.46 | 271.49 | 173.65 | 0 |
| Original regression 234 × 416 v35 | 89.81 | 80.72 | 159.59 | 304.98 | 194.03 | 0 |
| Portrait 234 × 416 v35 | 103.53 | 92.22 | 186.06 | 506.71 | 217.70 | 0 |
| Portrait 234 × 416 v36 | 106.56 | 87.80 | 217.84 | 430.39 | 218.40 | 0 |
| Portrait repeat 234 × 416 v35 | 112.40 | 82.93 | 258.51 | 477.65 | 227.78 | 0 |
| Portrait repeat 234 × 416 v36 | 105.81 | 79.46 | 207.38 | 628.28 | 219.62 | 0 |
| Desktop 416 × 234 v35 | 150.12 | 109.04 | 300.43 | 537.79 | 302.66 | 0 |
| Desktop 416 × 234 v36 | 136.30 | 105.49 | 273.15 | 534.72 | 296.79 | 0 |
| Before lighting 234 × 416 v34 | 106.03 | 90.24 | 210.89 | 391.14 | 204.16 | 0 |
| Before lighting 234 × 416 v36 | 111.45 | 97.22 | 204.35 | 534.75 | 226.46 | 0 |


### Version 35 to 36 by location

Each layout combines all measured frames from its version 35 and 36 comparisons. Values are mean frame time in milliseconds. A negative change is faster.

| Route | Portrait | Desktop Balanced |
|---|---:|---:|
| Dock | 180.22 → 178.93 (-0.72%) | 244.70 → 253.06 (+3.41%) |
| Roof | 148.03 → 149.31 (+0.86%) | 229.46 → 175.22 (-23.63%) |
| Bodega | 66.76 → 63.53 (-4.83%) | 93.05 → 75.26 (-19.11%) |
| Café | 57.60 → 55.62 (-3.44%) | 79.26 → 75.09 (-5.25%) |
| Shelter | 87.22 → 83.55 (-4.21%) | 104.15 → 102.87 (-1.23%) |
| All | 107.97 → 106.19 (-1.65%) | 150.12 → 136.30 (-9.21%) |

Across the two long portrait comparisons with version 35, the update reduced mean frame time by 1.65% (107.97 to 106.19 ms) and median frame time by 6.29% (88.21 to 82.67 ms). The first run averaged 2.92% slower and the second averaged 5.86% faster. In the pooled sample the 95th percentile rose by 2.00% (213.58 to 217.84 ms) and the largest outlier was on the dock, 628.28 ms versus the previous build’s maximum of 506.71 ms. Each version supplied 480 measured frames. All five routes used the same number of draws, passes and triangles in all matched frames.

On desktop Balanced, the average fell by 9.21% and the 95th percentile fell by 9.08% across 120 frames per build. The rooftop and bodega account for most of this improvement. The dock still had slower outliers. Peak process memory in the desktop timing harness grew despite the reduction in staging memory in the packaged loader.

A separate direct comparison with version 34, before the lighting upgrade, still showed a 5.11% mean slowdown, from 106.03 to 111.45 ms. Its 95th percentile improved 3.10%, while its largest outlier grew from 391.14 to 534.75 ms. The dock was the largest contributor, averaging 145.6 ms before and 184.1 ms now. The original regression remains unresolved. Results from separate pairs cannot be added or subtracted to infer a speedup because the baseline changes between launches.

The host did not sustain 60 FPS in any of the timed runs. Frame times on the software renderer include scheduling stalls and vary between launches. These are comparisons on a single CPU-rendered machine. Confirm frame delivery on physical GPUs with the in-game meter, including repeated trips between the canal and shelter and a cold browser session.


## Peak memory

In the standalone game, the same simulated touch startup and 84 presentation probes loaded 68 images. The maximum decoded image payload waiting for upload dropped from 104.95 to 18.00 MiB (-82.8%). The previous build had 24 MiB still waiting when the title was ready. The update had none. The test enforces a 32 MiB limit and requires every decoded image to have uploaded before play.

Peak resident memory during that standalone run was 2,230.4 → 1,896.3 MiB (-15.0%). This includes the software graphics driver and test runtime. Actual device memory will vary. The separate timing harness preloads every image into CPU arrays to remove network and decode timing from the comparison. Its process peaks are included for transparency. It cannot test the new browser upload queue.

| Paired test | Previous peak MiB | Updated peak MiB |
|---|---:|---:|
| Portrait | 2,552.7 | 2,452.7 |
| Portrait repeat | 2,862.7 | 2,484.6 |
| Desktop | 2,439.6 | 2,907.7 |
| Before lighting | 2,802.8 | 2,599.3 |

The packaged desktop check used the original Balanced default, then exercised automatic scaling, resizing, pause, visibility changes and glove controls. Decoded image payload peaked at 100.95 → 18.00 MiB. Process peak through 132 probes was 2,321.9 → 1,994.8 MiB. These short startup and traversal tests do not measure long-session browser memory or dedicated video memory.

## Image and stability checks

- An independent capture used the same portrait path as the timing run. It compared all 400 frames, including warmup, to version 35. The largest per-frame mean absolute channel change was below 0.00026 on a scale of 0 to 255. At most one pixel in a frame differed by more than 30 summed RGB levels. All 80 rooftop and 80 café frames were identical. The comparison test limits the worst frame to 0.05 mean and ten pixels above that threshold.
- The light test covers 12,109,824 positions and filtered depth samples, the exact edge of a grid plane, movement of the suspended lights and a modified lamp list. The geometry sweep tested 19,736,994 depth samples across 920 views without losing a surface. All 42 module tests passed.
- The 163 entrance samples, 79 fixed-view checks and 26 higher-resolution night views showed no new standard lighting program after warmup. The largest change in frame-average brightness between adjacent entrance views was 3.99 levels at the bodega and 1.51 at the shelter on a 255-level scale.
- The offline build passed 132 desktop presentation probes across eight resolution changes in addition to the portrait checks.
- The stress run presented 831 images across all three presets, 159 resizes and 38 lightning samples. All 7,432 pass checks completed. The largest change in the resize sequence was 0.58 intensity levels. No black or flat frame was detected.

The [measurement file](portrait-v36.json) includes the setup, per-frame times, graphics checks and capture differences. See [renderer setup](../README.md) for dependencies.

## Reproduction

Set `prior` to the version 35 dist folder and `work` to a temporary directory. Use the version 35 presentation test for its portrait memory baseline because the updated test enforces the new queue limit. Run the updated desktop check on each standalone file to record both peaks. To reproduce the original slowdown, use the version 34 dist as PAIR_DIST and version 35 as DIST for one long run. To compare the final build to version 34, use version 34 as PAIR_DIST with DIST unset.

```sh
export LP_NUM_THREADS=3 MALLOC_ARENA_MAX=2 MALLOC_TRIM_THRESHOLD_=131072
export PAIR_DIST="$prior" WARM_LIGHTS=1 INTERIORS=1 VIEWS=01234
W=234 H=416 Q=0 WARM=32 N=48 ROUND_TRIP=1 GPU_TIME=1 OUT="$work/portrait.json" node --expose-gc tests/camera-pair.cjs
W=416 H=234 Q=1 WARM=10 N=24 GPU_TIME=1 OUT="$work/balanced.json" node --expose-gc tests/camera-pair.cjs

for version in 35 36
do
  folder="$prior"
  if [ "$version" = 36 ]; then folder="$PWD/dist"; fi
  DIST="$folder" W=234 H=416 Q=0 WARM=32 N=48 ROUND_TRIP=1 CAPTURE_ROUTE="$work/$version.rgba" OUT="$work/$version.json" node tests/renderer.cjs
done
node tests/compare-route.cjs "$work/35.rgba" "$work/36.rgba"
unset PAIR_DIST WARM_LIGHTS INTERIORS VIEWS

node tools/offline.cjs "$work/game.html"
PORTRAIT_ROUTE=1 PORTRAIT_BOOT=1 node tests/presentation.cjs "$work/game.html"
node tests/presentation.cjs "$work/game.html"
node tests/fixtures.mjs
node tests/residency.mjs
SWEEP=1 SIZE=136 node tests/structure.mjs
W=234 H=416 Q=0 LIGHTING=1 APPROACH=1 WEATHER=clear HOUR=4 node tests/renderer.cjs
W=320 H=180 Q=1 LIGHTING=1 SWEEP=1 WEATHER=clear HOUR=4 node tests/renderer.cjs
W=800 H=450 Q=1 LIGHTING=1 WEATHER=clear HOUR=4 DEST="$work/night" node tests/renderer.cjs
Q=0 W=224 ROOMS=1 STABILITY=1 node tests/renderer.cjs
```
