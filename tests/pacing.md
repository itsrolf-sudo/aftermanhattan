# After Manhattan | Frame pacing and portrait memory in v33

The comparison uses [v32](https://github.com/itsrolf-sudo/aftermanhattan/commit/5db0f451eb0b081b635f8d41eded996a70d17805) and the same game inputs in both builds. **Sustaining 60 FPS requires a 16.67 ms frame budget.** The available computer ran ANGLE on Mesa llvmpipe, which renders on the CPU. This records changes in work and timing under software rendering. Real phones and desktop GPUs still need device measurements at native resolution.

## Changes

- The loader admits two large surface images at a time on touch screens and four on desktop. A slot becomes available after the GPU upload. Surface resolution, mip levels, anisotropy and channel formats are unchanged.
- Geometry builders transfer their private arrays when the runtime supports it. After upload the renderer releases static vertex data for permanent batches, including roofs and submerged areas. The game retains editable attributes, visibility indices and geometry needed to reload shops.
- The loader compiles the hand rig and interactive doors against the same linear color target used in the world. Compiling against the canvas previously selected a different set of shader programs. During interactions the game skips irrelevant finger contact solves and rejects objects outside the wrist reach before doing exact intersection tests.
- In portrait mode the renderer tests smaller groups of rigid triangles against the direct and mirrored views independently. Wider views retain the previous grouping after finer clipping increased desktop p95 by 7% in a trial. Rotating the device rebuilds the visible ranges, including those for rooms that become visible later. It preserves the full shadow caster set. Rusted iron and enamel now share a shader program. A uniform selects the finish, retaining the original surface treatment and maps. An earlier trial redistributed reflection draws and showed a desktop regression. The released code keeps the v32 reflection schedule.

## Loader memory and visual checks

| Packaged portrait startup | v32 | v33 |
|---|---:|---:|
| Images decoded | 66 | 66 |
| Images uploaded at loader completion | 62 | 62 |
| Peak decoded image data waiting for upload | 284.0 MiB | 98.5 MiB |
| Decoded image data still waiting at loader completion | 24.0 MiB | 24.0 MiB |

Peak decoded image data fell by 65.3%. The test counts four bytes per pixel between each image load event and its first upload. Driver storage, native decoder overhead and browser caches are outside this estimate. The separate process memory figures below already include the renderer and its test harness. Do not add the two estimates together.

The packaged game ran through all six viewpoints and returned to the dock. The test moved forward for 12 frames at each stop, checking all 84 frames for successful presentation. Peak process memory, including startup, went from 2,737.8 MiB in v32 to 2,182.9 MiB in v33 (-20.3%). Both peaks occurred during loading. Both runs used a 234 × 416 touch viewport with the native software renderer and a simulated browser. These are whole-process measurements for this test host.

All 53 pairs of 390 × 720 gameplay captures passed the image comparison. Of those, 42 were byte-identical JPEGs. The largest mean absolute channel difference was 0.112 on a 0–255 scale. At most 0.0068% of pixels in any pair differed by more than 24 in a channel. All 56 sampled hand draws reused precompiled programs. Desktop presentation passed 132 probes covering resolution changes, minimizing, visibility, pause and resume.

## Timing method

Each build rendered three circuits. Every action had six warmup frames followed by twenty timed frames, giving 240 samples per build per orientation. Each process ran alone to avoid contention between two copies of the software graphics driver. The portrait test ran v33 first and the desktop test ran v32 first. This avoids simultaneous memory pressure but leaves the measurements sensitive to changes in host speed. They used the same weather, settings and player travel on every matched frame. The simulation advanced by 1/60 s per tick, independent of wall time. Frame time includes player updates, submission and waiting for GL completion. Input events, loading, readbacks, audio and browser compositing were outside the timing window. The GL, CPU, player and hand timings overlap.

The [raw samples](pacing.json) follow the field order in `columns` and the route order in `settings.actions`. Percentiles use nearest rank. P99 is the third slowest of 240 samples. A maximum is a single observation and can vary with host scheduling, the shader cache and garbage collection. The process high-water mark includes native allocations and software rendering with predecoded assets. The renderer bypasses the packaged loader and predecodes the entire image library. In portrait, this separate run had higher peak process memory despite lower retained array storage. The packaged test above exercises the production upload queue.

## Portrait, Performance · 234 × 416

| Measure | v32 mean | v33 mean | Change | v32 p95 | v33 p95 | Change |
|---|---:|---:|---:|---:|---:|---:|
| Frame time (ms) | 112.94 | 110.66 | -2.0% | 209.54 | 185.26 | -11.6% |
| GL elapsed (ms) | 111.48 | 108.91 | -2.3% | 207.62 | 183.12 | -11.8% |
| CPU across threads (ms) | 197.03 | 190.87 | -3.1% | 387.85 | 321.90 | -17.0% |
| Player update (ms) | 0.163 | 0.274 | +67.8% | 0.346 | 0.400 | +15.6% |
| Hand pose (ms) | 0.130 | 0.132 | +2.2% | 0.329 | 0.229 | -30.6% |
| Draw calls | 173.87 | 173.62 | -0.1% | 310.00 | 310.00 | +0.0% |
| Triangles | 138,693.67 | 133,755.72 | -3.6% | 276,847.00 | 269,684.00 | -2.6% |
| Render passes | 7.53 | 7.53 | +0.0% | 9.00 | 9.00 | +0.0% |
| Ladder (ms) | 162.73 | 152.74 | -6.1% | 272.50 | 199.62 | -26.7% |
| Door (ms) | 98.24 | 98.95 | +0.7% | 129.73 | 120.27 | -7.3% |
| Switch (ms) | 42.41 | 43.12 | +1.7% | 53.50 | 53.40 | -0.2% |
| Swim (ms) | 148.37 | 147.84 | -0.4% | 197.86 | 189.99 | -4.0% |
| Circuit 1 (ms) | 139.50 | 112.57 | -19.3% | 272.50 | 178.80 | -34.4% |
| Circuit 2 (ms) | 100.75 | 112.25 | +11.4% | 161.96 | 189.25 | +16.8% |
| Circuit 3 (ms) | 98.57 | 107.16 | +8.7% | 150.76 | 181.74 | +20.5% |

The single longest frame took 343.9 ms in v32 and 290.2 ms in v33. Peak process memory measured 2,601.1 MiB in v32 and 2,755.1 MiB in v33. P99 went from 289.4 to 211.9 ms (-26.8%). After garbage collection the renderer retained 394.2 MiB of array buffers in v32 and 385.1 MiB in v33.

## Landscape, Balanced · 416 × 234

| Measure | v32 mean | v33 mean | Change | v32 p95 | v33 p95 | Change |
|---|---:|---:|---:|---:|---:|---:|
| Frame time (ms) | 145.39 | 123.39 | -15.1% | 260.22 | 204.55 | -21.4% |
| GL elapsed (ms) | 143.09 | 122.15 | -14.6% | 258.80 | 202.77 | -21.6% |
| CPU across threads (ms) | 248.73 | 212.21 | -14.7% | 443.81 | 349.16 | -21.3% |
| Player update (ms) | 0.293 | 0.154 | -47.4% | 0.494 | 0.321 | -35.1% |
| Hand pose (ms) | 0.348 | 0.107 | -69.4% | 0.414 | 0.178 | -56.9% |
| Draw calls | 219.22 | 219.22 | +0.0% | 396.00 | 396.00 | +0.0% |
| Triangles | 193,323.92 | 193,323.92 | +0.0% | 378,268.00 | 378,268.00 | +0.0% |
| Render passes | 7.97 | 7.97 | +0.0% | 10.00 | 10.00 | +0.0% |
| Ladder (ms) | 209.34 | 181.57 | -13.3% | 331.21 | 228.49 | -31.0% |
| Door (ms) | 122.05 | 104.17 | -14.6% | 171.28 | 135.64 | -20.8% |
| Switch (ms) | 61.62 | 47.44 | -23.0% | 130.04 | 58.29 | -55.2% |
| Swim (ms) | 188.55 | 160.37 | -14.9% | 254.76 | 204.84 | -19.6% |
| Circuit 1 (ms) | 150.85 | 121.19 | -19.7% | 254.76 | 189.72 | -25.5% |
| Circuit 2 (ms) | 145.66 | 112.82 | -22.5% | 260.22 | 175.51 | -32.6% |
| Circuit 3 (ms) | 139.67 | 136.16 | -2.5% | 254.34 | 228.49 | -10.2% |

The single longest frame took 387.7 ms in v32 and 363.9 ms in v33. Peak process memory measured 2,668.9 MiB in v32 and 2,730.4 MiB in v33. P99 went from 371.7 to 260.3 ms (-30.0%). After garbage collection the renderer retained 384.0 MiB of array buffers in v32 and 377.9 MiB in v33.

## Repeat the checks

The test host ran Node 24.22.3 with esbuild 0.25.2, @napi-rs/canvas 1.2.1, node-gles-webgl2 0.5.2 and jsdom 26.1.0. Run from the project root. Set `V32` to the absolute path of the old `dist` directory. Use the same test harness for each build.

```sh
export MALLOC_ARENA_MAX=2 MALLOC_TRIM_THRESHOLD_=131072 LP_NUM_THREADS=2
export HANDS=1 TIMING=1 GPU_TIME=1 WARM=6 N=20
export ACTIONS=ladder,door,switch,swim,ladder,door,switch,swim,ladder,door,switch,swim
W=234 H=416 Q=0 OUT=phone-after.json node --expose-gc tests/renderer.cjs
DIST="$V32" W=234 H=416 Q=0 OUT=phone-before.json node --expose-gc tests/renderer.cjs
DIST="$V32" W=416 H=234 Q=1 OUT=desktop-before.json node --expose-gc tests/renderer.cjs
W=416 H=234 Q=1 OUT=desktop-after.json node --expose-gc tests/renderer.cjs
unset HANDS TIMING GPU_TIME WARM N ACTIONS
node tests/residency.mjs
node tests/visibility.mjs
node tests/anatomy.mjs
node tests/reflection-queue.mjs
DIST="$V32" HANDS=1 W=390 H=720 Q=0 DEST=referenceHands node tests/renderer.cjs
HANDS=1 W=390 H=720 Q=0 DEST=finalHands node tests/renderer.cjs
node tests/hand-frame-match.cjs referenceHands finalHands
HANDS=1 WARM_RIG=1 ACTIONS=ladder,door,phone,lever,swim W=234 H=416 Q=0 node tests/renderer.cjs
MIRROR_TEST=1 W=234 H=416 Q=0 node tests/renderer.cjs
MIRROR_TEST=1 W=416 H=234 Q=1 node tests/renderer.cjs
SUN_TEST=1 W=234 H=416 Q=0 node tests/renderer.cjs
SUN_TEST=1 W=416 H=234 Q=1 node tests/renderer.cjs
node tools/offline.cjs /tmp/after-v33.html
node tests/presentation.cjs /tmp/after-v33.html
MAX_PENDING_MIB=128 PORTRAIT_BOOT=1 PORTRAIT_ROUTE=1 node tests/presentation.cjs /tmp/after-v33.html
```

To repeat the baseline loader measurement, run its own `tools/offline.cjs` from the v32 checkout with `/tmp/after-v32.html` as the argument. Use v33's `tests/presentation.cjs` with `PORTRAIT_BOOT=1 PORTRAIT_ROUTE=1` on the resulting file.
