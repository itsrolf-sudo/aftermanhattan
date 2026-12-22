# After Manhattan · v41 performance report

## What changed

- The renderer uses the existing 16-triangle bounds in landscape. It checks the main camera and the canal reflection before dropping a batch of faces. A face group that either view needs stays in its original draw interval. This preserves draw order on overlapping surfaces. The full shadow caster range remains available.
- Camera turns combine adjacent ranges from the same source and copy whole triangles into the existing index buffer. The viewing distance, field of view, refresh intervals and LOD thresholds are unchanged.
- The loader now uploads finished small artwork with its construction stage. It releases the temporary drawing surface and its private pixel buffer before gameplay. Graffiti, shutter steel and the rooftop weave stay available for the later drawing operations that need them. The final texture dimensions, mipmaps and filter settings are unchanged. Some small images reach the GPU earlier, including ones the camera might never encounter.
- Small untinted fittings use neutral vertex colours to share lighting programs with tinted meshes. The apartment materials also reuse a lighting program where the baked receiver already replaces the shop mirror path. Both hand finishes, the skeletal rig, IK, interaction timing, collisions, controls, lighting, weather, water and post-processing settings are unchanged.

## Paired measurements

The baseline is the deployed v40 source at `05c648d2d5e7e1aa9e1a06917d3eac39e982de5f`. The comparison uses the same 44 actions as the earlier v40 study, including exploration, ladder transfers, doors, shelter mechanisms, meals, the field phone, swimming, dives and dock exits. Both revisions ran in separate processes on the same host and alternated which one drew first on every frame. Each action had three warmup frames and seven timed frames per build. The two layouts total 1,232 timed frames. Each row below represents 308.

| Layout and build | Mean ms | Median ms | P95 ms | Max ms | Peak process MiB | Frames ≤ 16.67 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 416 × 234 Balanced · v40 | 154.70 | 123.46 | 342.50 | 725.40 | 1897.5 | 0 |
| 416 × 234 Balanced · v41 | 139.54 | 122.63 | 277.31 | 626.89 | 1828.0 | 0 |
| 234 × 416 Performance · v40 | 120.88 | 95.33 | 250.22 | 659.87 | 1823.6 | 0 |
| 234 × 416 Performance · v41 | 105.02 | 83.15 | 217.59 | 480.07 | 1760.6 | 0 |

Landscape mean frame time fell 9.8% and P95 fell 19.0%. Peak process memory fell 3.7% (69.5 MiB).

Portrait mean frame time fell 13.1% and P95 fell 13.0%. Peak process memory fell 3.5% (63.0 MiB).

Landscape ended at 1657.9 MiB of resident process memory in v40 and 1778.5 MiB in v41. The JavaScript heap in use plus array buffers measured 136.7 and 136.9 MiB, respectively.

Portrait ended at 1690.6 MiB of resident process memory in v40 and 1582.9 MiB in v41. The JavaScript heap in use plus array buffers measured 136.9 and 136.4 MiB, respectively.

Average time improved in 27 of 44 landscape actions and 39 of 44 portrait actions. The median change across the action averages was −6.8% and −10.7%, respectively. Individual actions can still stall. In landscape the controller averaged 0.39 ms versus 0.31 ms previously. In portrait it averaged 0.26 ms versus 0.31 ms. No controller code changed.

The landscape route submitted 3.9% fewer triangles. Portrait submitted the same triangles as v40. Both layouts linked four fewer programs and ended with one additional GPU texture from the earlier artwork uploads. The runs retained the same geometry counts, with 899 in landscape and 880 in portrait. The peak fragment sampler count remained 16. Timing differences include run-to-run variation, particularly in portrait where the amount of submitted geometry stayed constant.

These are software rendering results on ANGLE and Mesa llvmpipe with three graphics threads. The simulation advances at 60 Hz. Timed wall time starts with the controller and ends at graphics completion. It excludes audio, browser compositing, initial loading, warmup and framebuffer readback. Peak process memory includes startup, native canvases, texture decoding, JavaScript and the software driver. A real device splits these allocations differently. Changes in host scheduling and driver caches can move the results between runs, particularly the slowest frame. The earlier 2.5% difference was measured against v39 in a separate run.

The fixed test resolutions reproduce the landscape and portrait workloads. They do not represent physical phones or desktop GPUs. Sustained 60 FPS remains a hardware validation target. Use the in-game frame meter with **F** while repeating the route on the target device.

## Work and visual checks

| Layout and build | Triangles/frame | Draws/frame | Passes/frame | Pose ms | Programs | GL checks |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Landscape · v40 | 126,299 | 164.3 | 7.41 | 0.322 | 118 | 484 |
| Landscape · v41 | 121,345 | 164.2 | 7.41 | 0.231 | 114 | 484 |
| Portrait · v40 | 83,793 | 131.5 | 7.37 | 0.201 | 118 | 484 |
| Portrait · v41 | 83,793 | 131.5 | 7.37 | 0.210 | 114 | 484 |

The paired runs used identical pass counts on each sampled frame. All 44 portrait and 42 of 44 landscape checkpoints matched the original full-frame RGBA hashes. An independent landscape replay reproduced the same hashes. The forward swim differed at 69 of 97,344 pixels, with a maximum channel difference of 4 on a 0–255 scale. Reverse swimming differed at 29 pixels with a maximum difference of 8. No other checkpoint differed. The replay examined the final frame of each action, so it cannot exclude transient changes on other frames.

- The wide camera sweep checked 595,329 projected vertices in the main and reflected views across four aspect ratios and all three graphics levels. It retained every tested vertex, preserved the original ordering and checked full shadow coverage. A separate structural comparison against the full opaque architecture checked 5,549,975 samples across 332 passes with no reported losses.
- In the storm replay, all 71 portrait captures matched the v40 captures byte for byte. All 140 observed hand draws used warmed programs while alternating between bare hands and gloves. The replay passed 213 graphics checks.
- Tests sampled 300 contacts on moving doors, 160 grip poses and 12 food and drink grips. They verified drawer travel, phone interaction, water entry and submerged clearance. In 2,688 dry exploration frames the rig stayed hidden and skipped transforms and clearance work.
- All 52 JavaScript regression scripts passed. The two independent standalone builds were byte-identical. The packaged game passed 132 desktop and 84 portrait presentation checks. Both uploaded all 68 images. The maximum decoded image queue was 18 MiB, with zero pending bytes on completion. In these separate, unpaired presentation tests, the full desktop and portrait processes peaked at 1,983.7 and 1,854.4 MiB. The presentation setup also runs the DOM and embeds the offline package.

Pose time covers the controller's hand pose function. Hierarchy propagation, GPU skinning and shading are included in the full frame. The [data file](performance-v41.json) includes per-action measurements, frame hashes and separate exploration and interaction summaries.

## Repeat the comparison

Use the Node and graphics dependencies described in the repository README. Set the previous build path to a clean v40 dist directory. The offline presentation tests use the actual packaged game loop in a simulated DOM with native GLES.

```sh
export PAIR_DIST=/path/to/v40/dist
export GAME_QUEUE=1 HANDS=1 TIMING=1 GPU_TIME=1 WARM_LIGHTS=1 WARM=3 N=7
export LP_NUM_THREADS=3 MALLOC_ARENA_MAX=2 MALLOC_TRIM_THRESHOLD_=131072
export ACTIONS="rest,walk,sprint,jump,duck,glance,ladder,down,rail,water,rear,east,door,close,lever,knob,pull,crouch,lid,drawer,cabinet,switch,station,pump,cooker,medic,fire,journal,soup,filter,drink,linen,carry,sit,sleep,phone,swim,tread,turn,reverse,dive,rise,mantle,vault"
W=416 H=234 Q=1 OUT=landscape.json node --expose-gc tests/camera-pair.cjs
W=234 H=416 Q=0 OUT=portrait.json node --expose-gc tests/camera-pair.cjs
node tests/visibility.mjs
node tests/residency.mjs
node tools/offline.cjs /tmp/After-Manhattan.html
node tests/presentation.cjs /tmp/After-Manhattan.html
PORTRAIT_BOOT=1 PORTRAIT_ROUTE=1 node tests/presentation.cjs /tmp/After-Manhattan.html
```

For a strict pixel equality check, add `PIXELS=1`. This mode rejects even one changed colour value. For separate inspection runs, set `DEST` to a new directory for each standalone `tests/renderer.cjs` invocation and set `DIST` to the appropriate build. With `TIMING=1 HANDS=1`, this writes bottom-up RGBA8 readbacks named after the actions. Avoid these writes when collecting performance measurements.
