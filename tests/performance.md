# After Manhattan
## Traversal and environment profile

A matched test compared the previous published build (version 8, commit `d0d2ea676bb89c2e30d6af93328e44b6c46839b3`) with the updated game. The baseline used an archived copy before changes. These results describe software rendering in the Cloud workspace. **The 60 FPS target on graphics hardware remains unverified.**

### Moving camera test

ANGLE on Mesa llvmpipe 25.0.7, four rendering threads, Balanced, dynamic weather, 576 × 324. Each view used ten warmup frames followed by 30 timed frames. The simulation advanced at 60 steps per second and used the same input script and seeded weather. Acceleration and collision changes cause a small difference in distance traveled. Every frame includes renderer submission and a GL completion fence. Timing excludes audio, browser compositing, framebuffer readback, asset decoding and shader warmup.

| Across 90 measured frames | Version 8 | Updated |
| --- | ---: | ---: |
| Average wall time | 210.20 ms | 178.78 ms |
| Median wall time | 195.44 ms | 165.93 ms |
| 95th percentile | 307.30 ms | 264.89 ms |
| Slowest frame | 370.46 ms | 443.81 ms |
| CPU time across all process threads per frame | 630.02 ms | 494.50 ms |
| Mean player update | 0.158 ms | 0.147 ms |
| Draw calls per frame | 305.92 | 287.14 |
| Triangles per frame | 392,654 | 344,602 |
| Render passes per frame | 6.61 | 6.87 |
| Geometries seen by the renderer | 305 | 288 |
| Textures seen by the renderer | 130 | 120 |
| Shader programs | 56 | 56 |
| Peak process resident memory | 2,276 MiB | 2,183 MiB |
| Retained JS heap | 36.54 MiB | 38.73 MiB |
| Retained array buffers | 374.75 MiB | 367.82 MiB |
| Asset decoding | 1.34 s | 1.11 s |
| World construction and native texture adaptation | 10.19 s | 10.17 s |

| Route | Previous mean | Updated mean | Previous 95th | Updated 95th |
| --- | ---: | ---: | ---: | ---: |
| Dock | 205.19 ms | 190.34 ms | 295.88 ms | 292.36 ms |
| Rooftop | 229.24 ms | 176.54 ms | 310.96 ms | 256.69 ms |
| Bodega | 196.17 ms | 169.44 ms | 284.88 ms | 287.73 ms |

Cloud wall times fluctuate. In this run, the bodega 95th percentile rose 1% and its slowest frame took 443.81 ms despite submitting 219 calls. Splitting solar visibility into four strips and spacing out distant interior reflections reduced average frame cost but did not eliminate stalls. The extra render passes are small scissored solar updates. The JS heap grew by 2.2 MiB with the more detailed rig, collision data and visibility groups. CPU includes the software graphics driver and can exceed wall time. Process memory includes the native canvas adapter and the driver.

### Graphics command timing

A second pair of runs used the WebGL 2 disjoint timer query extension over all rendering passes, with 90 valid measurements in each run. The recorded graphics interval averaged 183.99 ms on version 8 and 163.76 ms on the updated build. Corresponding end-to-end frame means were 185.46 and 164.49 ms. The 95th percentiles were 255.79 and 251.90 ms, with maxima of 354.78 and 296.96 ms.

This timer measured the graphics command stream executed by llvmpipe. The host has no physical GPU for measurements of VRAM, device occupancy or sustained hardware frame rate. Use the frame meter with F for actual device timing. To repeat the additional comparison, export `GPU_TIME=1` before both commands below.

### Reproduction

Use the optional dependencies in the README. Set `DIST` to an extracted copy of the earlier dist folder. Run both commands from the current source directory, in isolation.

```sh
export LP_NUM_THREADS=4 W=576 WARM=10 N=30 Q=1
DIST=/path/to/version-8/dist OUT=before.json node --expose-gc tests/renderer.cjs
BASE=before.json OUT=after.json node --expose-gc tests/renderer.cjs
```

### Functional coverage

- The movement suite checks 20–144 Hz jumps, landing, crouch recovery, obstacle clearance, pull-ups from water, all 60 ladder directions, glove and boot transforms and rung-by-rung audio events.
- The route suite steers through the bodega, deli, both stockrooms, apartment and entry hall. It covers both fire escapes, all 16 swim ladders, 12 service ladders, both roof connections, the lookout, the three camp layouts, boardwalks, all three bridges, rear alleys and the pontoon.
- Weather and audio tests check indoor shelter, runoff, thunder delay, wet and dry contact sounds, obstruction, mute, fallback and disposal. The 78-second stereo test decoded 277 regions with zero errors, peaked at 30 of 35 voices and stayed below full scale.
- Native WebGL checks include 124 error checks and three nonblank readbacks. Desktop and touch runs using a DOM adapter exercised the single-file build, loading progress, settings, viewpoint changes, walking, resizing and a simulated context loss. The designated recovery screen appeared in both.
- In-engine captures were inspected at the ladder, streets, interiors and rooftops. These checks sample the environment and do not establish perfect clipping at every position or performance on a physical device.
