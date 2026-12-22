# After Manhattan · Hands and gloves

Press **P** to raise the field phone, then **E** to turn a page. Press **G** to change gloves at any point. The pause panel provides the same control. Bare hands remain the default.

## Hand contact and lighting

- The two hands share a bind surface and two index buffers. A helper joint distributes wrist rotation. The elbow pole follows the reach, and the closest grips keep the detailed index buffer.
- Gloves use the same rig. The vertex shader expands the lining away from the grip surface. A shorter draw range skips the nail plates. Both finishes use one program and a baked 512 × 512 relief map. The sleeves reuse the district fabric material maps.
- Depth occlusion uses a smaller contact radius close to the camera. The shader approximates light diffusion through thin skin using scene irradiance and the sun direction. It shares the scene's lighting and wetness system.
- Startup links the interaction shaders and submits both detail levels, palettes and equipment to a one-pixel scissor on the existing linear target. The original visibility flags, scissor, render target, shadow update flag and auto-clear state are restored before play.

## Paired rendering measurements

These are **scaled software rendering tests** on ANGLE with Mesa llvmpipe, three rendering threads. They do not establish 60 FPS, thermal behavior or memory usage on a physical phone or desktop GPU. The frame budget at 60 Hz is 16.67 ms. All measured full-scene means exceed that budget on this host.

Each of two runs used separate processes for v33 and the update. The processes alternated submission order every frame. The second run reversed the process assignments. Each process exercised a ladder, a door, the phone, a shelter switch and a swim, with six warmup frames and 20 measured frames per action. The timings include the scene, post-processing and a blocking GL completion. Hand pose time is the CPU time in the pose function only. Both builds used bare hands, the only common equipment option. The first run preceded final glove contact, startup and clothing UV adjustments. The second used the final runtime.

The table pools 200 samples per version per orientation. Percentiles use nearest rank. Memory is the highest process RSS reported across runs, including the software driver, decoded images and native test harness.

| Profile | Version | Mean ms | p95 ms | Worst ms | Mean pose ms | Peak MiB |
|---|---|---:|---:|---:|---:|---:|
| Balanced 416 × 234 | v33 | 136.96 | 252.48 | 380.56 | 0.163 | 2,372 |
| Balanced 416 × 234 | v34 | 129.94 | 247.29 | 473.01 | 0.153 | 2,485 |
| Performance 234 × 416 | v33 | 105.84 | 182.53 | 370.36 | 0.168 | 2,286 |
| Performance 234 × 416 | v34 | 101.74 | 164.08 | 296.91 | 0.167 | 2,357 |

| Profile and run | v33 mean ms | v34 mean ms | v33 p95 ms | v34 p95 ms | v33 peak MiB | v34 peak MiB |
|---|---:|---:|---:|---:|---:|---:|
| Landscape 1 | 123.94 | 112.35 | 203.69 | 175.14 | 2,333 | 2,318 |
| Landscape 2 | 149.97 | 147.53 | 265.15 | 306.61 | 2,372 | 2,485 |
| Portrait 1 | 103.76 | 94.35 | 180.51 | 161.13 | 2,275 | 2,357 |
| Portrait 2 | 107.93 | 109.12 | 183.56 | 183.22 | 2,286 | 2,207 |

The pooled mean fell by 5.1% in landscape and 3.9% in portrait. Individual runs varied. In run two the landscape p95 grew by 41.46 ms and the portrait mean grew by 1.19 ms. The slowest updated landscape frame was a ladder frame with 380 draw calls. Its pose took 0.104 ms, with about 471 ms in the GL elapsed query. The measurement does not isolate which GL work caused that outlier. Peak process RSS rose in one run and fell in the other for each orientation. These results leave hardware worst-case timing and memory stability open.

Program count stayed at 97, with a peak of 15 active samplers. The final texture count fell from 169 to 168 in landscape and 166 to 165 in portrait. Mean render passes stayed at 7.90 and 7.51 respectively. Mean draw calls went from 236.19 to 236.21 and from 189.34 to 189.12. [Per-frame results](gloves-profile.json) include both runs in order, identified by version.

## Reproduction

Use the Node and native renderer dependencies described in the [project guide](../README.md). Point PAIR_DIST at the v33 dist directory and run from the project root.

```sh
export HANDS=1 TIMING=1 GPU_TIME=1 WARM=6 N=20 LP_NUM_THREADS=3
export ACTIONS=ladder,door,phone,switch,swim
W=416 H=234 Q=1 OUT=/tmp/landscape.json node --expose-gc tests/camera-pair.cjs
W=234 H=416 Q=0 OUT=/tmp/portrait.json node --expose-gc tests/camera-pair.cjs
# Repeat with DIST pointing to v33 and PAIR_DIST pointing to this build.
```

## Other checks

- The anatomy test sampled 160 bare and gloved grip poses. Maximum measured pad compression was 2.03 mm. The motion test crossed all 34 ladders in both directions. It also measured screen contact within 3 mm on the phone with both finishes at three pitches.
- The packaged desktop run made 132 presentation checks. The portrait route ran 84 probes. Screenshots covered the phone, hinged hardware, eating and drinking, carrying, climbing, water and ledge recovery in daylight and during a night storm.
- The 265-frame stress test changed gloves on every frame and passed 530 GL checks, including a framebuffer readback per frame. All 393 hand draws used precompiled programs, the original material and the same texture and bone palette handles. The test also checked the index range for each finish. A longer hardware soak would be needed to rule out slow leaks. Run this test separately from the timing test.

```sh
HANDS=1 TIMING=0 WARM_RIG=1 VERIFY=1 GLOVES=stress W=234 H=416 Q=0 ACTIONS=phone,ladder,swim node tests/renderer.cjs
```
