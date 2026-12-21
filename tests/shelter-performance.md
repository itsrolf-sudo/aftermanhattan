# After Manhattan · Orchard House performance

The goal is a 16.67 ms frame budget at 60 FPS. Testing used ANGLE and Mesa llvmpipe, a software renderer. The runs measure changes to CPU and rendering work. Hardware FPS, mobile power consumption and thermal behaviour remain unverified. The Sites browser preview relay timed out.

## Shelter walk

Version 24 at commit `971c7316ddb00be0724ba29c344cb7a7e01f49ea` supplied the baseline. Each run followed the same walking path with a continuous turn inside the furnished shelter. Two independent rendering processes alternated first place each frame. Each ran a fixed 60 Hz simulation, with unrestricted rendering time and a GL completion fence per frame.

| View | Measurement | Version 24 | Update | Change |
| --- | --- | ---: | ---: | ---: |
| Landscape | Mean frame, ms | 212.3 | 166.7 | -21.5% |
| Landscape | 95th percentile, ms | 346.7 | 226.5 | -34.7% |
| Landscape | Slowest frame, ms | 583.8 | 268.7 | -54.0% |
| Landscape | GL timer, ms | 210.0 | 164.8 | -21.5% |
| Landscape | Mean draw calls | 121.6 | 122.3 | +0.6% |
| Landscape | Peak triangles | 613,124 | 201,589 | -67.1% |
| Landscape | Peak process memory, MiB | 1,961 | 1,684 | -14.1% |
| Landscape | Retained array buffers, MiB | 501.4 | 323.6 | -35.5% |
| Portrait | Mean frame, ms | 128.8 | 103.8 | -19.4% |
| Portrait | 95th percentile, ms | 201.1 | 152.0 | -24.4% |
| Portrait | Slowest frame, ms | 471.9 | 330.5 | -30.0% |
| Portrait | GL timer, ms | 126.7 | 102.0 | -19.5% |
| Portrait | Mean draw calls | 90.5 | 91.2 | +0.8% |
| Portrait | Peak triangles | 517,680 | 141,342 | -72.7% |
| Portrait | Peak process memory, MiB | 1,825 | 1,603 | -12.2% |
| Portrait | Retained array buffers, MiB | 501.4 | 327.3 | -34.7% |

Landscape used Balanced at 640 × 360 for 105 timed frames. Portrait used Performance at 288 × 512 for 146 timed frames. Both had 16 warmup frames and dynamic weather. Each route included a complete periodic sunlight refresh. The comparison held resolution and preset constant and bypassed Auto. The last rendered RGBA image had the same SHA-256 digest in both versions for each walk.

The process peak includes asset decoding, native canvases, driver caches, GL allocations and shaders. Array buffer sizes were taken after garbage collection. These numbers vary with host load and allocator behaviour. They do not measure device VRAM. Timing excludes startup, readback, audio, DOM input and display composition. Individual frame samples are in `tests/shelter-timing.json` in the source archive.

## Rendering changes

- Static shadow casters now use separate index ranges and the main meshes' existing position buffers. The light camera rejects off-volume geometry and faces that would fail backface culling. Seven batches prepare the next map while the previous complete image remains active. Doors, suspended wires and floating hardware are drawn at publication. A cut, abrupt solar change or new quality preset can still require a full update.
- A moving door refreshes the region covered by its swing. A concurrent background refresh repairs that region before publication. Both packed colour maps share one depth attachment. The spare colour map costs 9, 25 or 64 MiB on Performance, Balanced and High respectively.
- Inside Orchard House, one depth-only draw covers large visible opaque triangles from the real furniture and structure. This increases the average submitted triangle count slightly while helping the GPU skip obscured material shading. Transparent glass, fire, wind-driven fabrics, water and mirror views retain their own rendering paths.
- Seven non-metal material maps use two channels at their original resolution, saving about 16.7 MiB including mipmaps. High reuses one full-resolution refraction buffer in draw order for the canal and nearby glass. Each receives a fresh image. Large painted sheets are rasterized individually and flipped in place. After upload the renderer releases immutable texture pixels and permanent vertex copies. Dynamic cables, moving wildlife and evictable room geometry retain the data they need.
- Auto reacts to recurring deadline misses and excludes a single long stall per sample window. It waits for sustained headroom before trying higher resolution. Fixed graphics presets, interior detail thresholds, light count, shadow sizes and optical effects remain available.

## Checks

- The shadow comparison covered a swinging door, a concurrent scheduled refresh and walking across a light-map boundary. The affected door rectangle exactly matched a full redraw in both comparisons. The door update submitted at most 11,957 shadow triangles. Recentring peaked at 72,030. Across the entire overlapping 2560 × 2560 map, 1,920 pixels had small depth-packing differences and none differed by more than one step in the leading 16 bits.
- Seven fixed High-quality views at 896 × 504 matched the previous build in decoded capture pixels, including the lounge, stove, workshop, bedroom, shop aisle, cooler and dock.
- The rendering stress test presented 687 frames across all quality tiers, weather changes, water transitions, interior views and 159 display resizes. It also exercised an incomplete framebuffer and an invalid camera pose. No blank frame or GL error was detected.
- Gameplay and audio tests covered movement, wildlife, interaction routes, shelter systems, weather, underwater exploration, sound and controller behaviour. Offline desktop and touch simulations covered the loader, view switching, controls, pausing, graphics changes and context-loss handling.

## Reproduce

Use the Node tooling in the source README. Set `PAIR_DIST` to the old build's extracted `dist` directory. Run the paired tests separately on an otherwise idle host. The GL timer requires `EXT_disjoint_timer_query_webgl2`.

```sh
export MALLOC_ARENA_MAX=2 MALLOC_TRIM_THRESHOLD_=131072
export LP_NUM_THREADS=2 INTERIORS=1 GPU_TIME=1 VIEWS=4 WARM=16
W=640 Q=1 N=105 OUT=landscape.json node --expose-gc tests/camera-pair.cjs
W=288 H=512 Q=0 N=146 OUT=portrait.json node --expose-gc tests/camera-pair.cjs
unset INTERIORS GPU_TIME VIEWS WARM
W=264 STABILITY=1 ROOMS=1 node tests/renderer.cjs
LP_NUM_THREADS=1 SUN_TEST=1 Q=1 W=240 node tests/renderer.cjs
node tests/frame-budget.mjs
```
