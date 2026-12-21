# After Manhattan
## Bodega and Orchard House

Across both runs, mean frame time decreased by 1.4% and draw calls fell by 4.5%. The slowest group of frames took longer. The combined 95th percentile rose by 8.0%, concentrated in the shelter. The peak resident memory reading rose by 10.4%. These tests establish a similar average cost with some variation in the slower frames. They do not verify a stable 60 FPS on physical graphics hardware.

The test compares the published version 23 at `ee9c18c9bdcfe7e32ce701124ed5fe93a67805b3` with this update. Both runs use the same two trajectories, player input, weather state, 60 Hz simulation step, Balanced graphics and 576 × 324 drawing buffer. The bodega route faces along the aisle. The shelter route looks across the commons. For each route, run A used 10 warmup and 32 measured frames. Run B used 16 warmup and 64 measured frames. Both runs alternated the order of the two builds each frame. The tables pool all 192 timed frames per build. An early diagnostic camera placed beside a blocked fixture was excluded and the test now rejects stationary walks.

### Combined timings

Average frame time for both areas was 200.81 ms previously and 204.17 ms now in run A, then 140.41 ms previously and 135.44 ms now in run B. Scheduling and shader caches affect short tests, particularly on a shared software renderer.

| Measurement | Version 23 | New interiors | Change |
| --- | ---: | ---: | ---: |
| Mean frame time, ms | 160.55 | 158.35 | -1.4% |
| 95th percentile, ms | 244.32 | 263.92 | +8.0% |
| CPU process time, ms | 289.89 | 283.25 | -2.3% |
| GL elapsed query, ms | 158.37 | 156.16 | -1.4% |
| Input and simulation, ms | 0.30 | 0.32 | +6.4% |
| Draws per frame | 91.71 | 87.60 | -4.5% |
| Triangles per frame | 85,465.12 | 85,698.33 | +0.3% |
| Passes per frame | 7.23 | 7.23 | +0.0% |
| Distance walked, m | 5.09 | 5.09 | +0.0% |

The driver was ANGLE (Mesa, llvmpipe (LLVM 19.1.7 256 bits), OpenGL ES 3.2 Mesa 25.0.7-2+deb13u1) with two rendering threads. These timings characterize software rendering, including a synchronization after each frame. GL queries time rendering on that driver. CPU process time includes the software rasterizer and can exceed elapsed time. The CPU and GL values overlap. The readings do not establish GPU performance, a 60 FPS result on physical hardware or equivalent timing on mobile browsers.

### Bodega

| Measurement | Version 23 | New interiors | Change |
| --- | ---: | ---: | ---: |
| Mean frame time, ms | 143.78 | 139.80 | -2.8% |
| 95th percentile, ms | 239.07 | 199.33 | -16.6% |
| CPU process time, ms | 261.48 | 253.94 | -2.9% |
| GL elapsed query, ms | 141.09 | 137.08 | -2.8% |
| Input and simulation, ms | 0.30 | 0.35 | +16.2% |
| Draws per frame | 54.71 | 55.71 | +1.8% |
| Triangles per frame | 45,713.06 | 49,686.98 | +8.7% |
| Passes per frame | 6.90 | 6.90 | +0.0% |
| Distance walked, m | 2.42 | 2.42 | +0.0% |

### Orchard House

| Measurement | Version 23 | New interiors | Change |
| --- | ---: | ---: | ---: |
| Mean frame time, ms | 177.31 | 176.89 | -0.2% |
| 95th percentile, ms | 252.43 | 281.05 | +11.3% |
| CPU process time, ms | 318.31 | 312.57 | -1.8% |
| GL elapsed query, ms | 175.65 | 175.23 | -0.2% |
| Input and simulation, ms | 0.31 | 0.30 | -3.3% |
| Draws per frame | 128.72 | 119.49 | -7.2% |
| Triangles per frame | 125,217.18 | 121,709.68 | -2.8% |
| Passes per frame | 7.56 | 7.56 | +0.0% |
| Distance walked, m | 2.67 | 2.67 | +0.0% |

### Resources

| Measurement | Version 23 | New interiors | Change |
| --- | ---: | ---: | ---: |
| Peak process RSS, MiB | 2,188.09 | 2,416.18 | +10.4% |
| Process array buffers at end, MiB | 492.58 | 502.09 | +1.9% |
| Textures in use | 125.00 | 128.00 | +2.4% |
| Geometries in use | 361.00 | 362.00 | +0.3% |
| Programs | 61.00 | 65.00 | +6.6% |
| Peak active samplers | 13.00 | 14.00 | +7.7% |
| Static geometry buffers, MiB | 68.03 | 68.94 | +1.3% |
| Distribution size, MiB | 19.50 | 21.60 | +10.8% |

Peak RSS is the larger high-water mark from the two runs. The other resource rows show the end of run B. Peak RSS includes the game, Node, assets, compilation, the WebGL adapter and software driver. It cannot isolate device VRAM. The new material sheets and room atlas trade additional download size for ready-to-use mipmapped textures. The light field, common geometry, occlusion data and the four direct light slots stay shared across views.

### Rendering checks

- The stability test presented 687 complete frames over 5,931 render passes. It included 159 resizes and 38 frames with intentional lightning. Minimum mean luminance was 18.50 on an 8-bit scale. No blank frames were detected. The largest average brightness change in the fixed-view resize sequence was 0.544 levels. Both injected failures retained the previous valid frame.
- The sweep covered six starting areas, eight weather modes and three graphics tiers. The extension also covered 12 interior cameras, two angles each, at daylight, in a night storm and in dawn fog with the fires and primary lights off.
- The structural test checked 5,548,280 projected samples across 192 frames and 332 passes with zero lost samples. The two builds have matching hashes for walls, floors, ramps, ladders, doors, pilings, lights, audio shelters and placement seed.
- All 28 supporting suites passed. One offline pigeon audio timing check required a separate rerun after a suspend error during concurrent rendering. Two simulated desktop and touch sessions completed startup, camera controls, scene changes, movement and context loss handling. A live browser session was unavailable because the managed preview relay timed out.

### Reproduce

Use the renderer dependencies in the README and an archived copy of the previous dist folder. The [timing data](interiors-profile.json) contains individual frame samples and resource counts.

```sh
INTERIORS=1 W=576 Q=1 N=32 WARM=10 LP_NUM_THREADS=2 GPU_TIME=1 VIEWS=24 PAIR_DIST=/path/to/version23/dist OUT=run-a.json node tests/camera-pair.cjs
INTERIORS=1 W=576 Q=1 N=64 WARM=16 LP_NUM_THREADS=2 GPU_TIME=1 VIEWS=24 PAIR_DIST=/path/to/version23/dist OUT=run-b.json node tests/camera-pair.cjs
LP_NUM_THREADS=2 W=240 STABILITY=1 ROOMS=1 node tests/renderer.cjs
PAIR_DIST=/path/to/version23/dist node tests/district.mjs
node tests/structure.mjs
node tests/visibility.mjs
node tests/refuge.mjs
node tests/indoor-audio.mjs
```
