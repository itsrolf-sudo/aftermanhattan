# After Manhattan | First-person interaction checks

This comparison uses the previous published game (v30) and the updated game. Both ran in separate processes through the same player, scene and renderer. The harness alternated which build drew first and waited for each frame to finish. Each route used six warmup frames followed by 20 timed frames. The simulated player ran at 60 Hz.

**The test system used ANGLE and Mesa llvmpipe software rendering.** The elapsed-time query measures the GL commands on that driver. Process CPU time includes the driver and can exceed wall time because multiple threads run at once. Neither test measures the frame rate of a physical device. The two viewport sizes are scaled performance probes.

## Paired profiles

### Landscape, 416 × 234, Balanced

| Full workload | v30 | Updated | Change |
|---|---:|---:|---:|
| Mean wall time (ms) | 214.024 | 189.102 | -11.6% |
| Median wall time (ms) | 210.372 | 177.472 | -15.6% |
| 95th percentile (ms) | 431.781 | 355.555 | -17.7% |
| GL elapsed (ms) | 210.033 | 185.840 | -11.5% |
| CPU across threads (ms) | 338.560 | 337.334 | -0.4% |
| Controller update (ms) | 0.547 | 0.409 | -25.4% |
| Hand pose (ms) | 0.207 | 0.254 | +22.8% |
| Draw calls | 240.425 | 237.463 | -1.2% |
| Triangles | 211,067.550 | 212,276.900 | +0.6% |
| Render passes | 7.763 | 7.713 | -0.6% |
| Peak process memory (MiB) | 2,469.133 | 2,445.133 | -1.0% |

| Route | v30 mean (ms) | Updated mean (ms) | v30 median (ms) | Updated median (ms) | Updated pose (ms) |
|---|---:|---:|---:|---:|---:|
| Ladder | 283.44 | 251.47 | 249.67 | 222.18 | 0.226 |
| Door | 180.57 | 168.69 | 156.07 | 152.81 | 0.238 |
| Switch | 68.89 | 80.39 | 63.91 | 67.79 | 0.308 |
| Swim | 323.19 | 255.86 | 237.49 | 206.04 | 0.242 |

### Portrait, 234 × 416, Performance

| Full workload | v30 | Updated | Change |
|---|---:|---:|---:|
| Mean wall time (ms) | 161.958 | 163.242 | +0.8% |
| Median wall time (ms) | 148.329 | 141.388 | -4.7% |
| 95th percentile (ms) | 302.008 | 365.153 | +20.9% |
| GL elapsed (ms) | 159.033 | 159.816 | +0.5% |
| CPU across threads (ms) | 276.949 | 276.703 | -0.1% |
| Controller update (ms) | 0.323 | 0.512 | +58.8% |
| Hand pose (ms) | 0.158 | 0.251 | +59.4% |
| Draw calls | 190.713 | 188.850 | -1.0% |
| Triangles | 150,677.725 | 154,351.825 | +2.4% |
| Render passes | 7.362 | 7.312 | -0.7% |
| Peak process memory (MiB) | 2,363.902 | 2,333.020 | -1.3% |

| Route | v30 mean (ms) | Updated mean (ms) | v30 median (ms) | Updated median (ms) | Updated pose (ms) |
|---|---:|---:|---:|---:|---:|
| Ladder | 198.29 | 208.91 | 178.92 | 184.15 | 0.199 |
| Door | 125.74 | 139.83 | 125.75 | 133.74 | 0.191 |
| Switch | 67.56 | 62.76 | 52.42 | 58.68 | 0.304 |
| Swim | 256.24 | 241.46 | 226.43 | 221.16 | 0.311 |

## Interpretation

In this run mean frame time fell 11.6% in landscape and rose 0.8% in portrait. Portrait p95 rose 20.9%. Four of the five slowest updated portrait frames had over 430 draws, compared with 189 on average. Posing the hands took 0.11–0.13 ms on those five frames. A longer run on physical phones would help distinguish graphics workload from timing variance.

The two samples are short. Shader warmup, world updates, visibility changes when a door opens, operating-system scheduling and reflection refreshes can affect tail times. The new swimming pose adds visible arms to a route with no arms in the baseline. The mean and the 95th percentile are both shown to make regressions visible. Neither a 16.67 ms budget nor parity on hardware can be certified from these measurements.

The rig reuses a shared bind mesh, two 512 × 512 skin maps and one material for the two hands. It skips finger updates during a locked grip. When hands project to fewer than 44 pixels across the palm, an alternate index buffer shares the original vertex attributes. Full detail returns at 57 pixels. Ladder and phone grips stay at full detail. No new full-screen pass is required.

## Verification

- Swept 80 grips and releases on the skinned surface. The largest measured compression on the cylindrical fixtures was 1.69 mm. The test also checks bind pose, weights, nail attachments and edge continuity.
- Checked 68 ladder traversals, both directions on 34 ladders, and the moving hardware on both faces of test doors. Controller timing ran at 20, 30, 60 and 144 Hz.
- Operated all 37 existing house targets from walkable floor positions. Checked the new dumpster, locker, drawer and canteen separately. Checked phone taps in screen coordinates with three pitch and yaw combinations.
- Inspected gameplay captures in daylight, at night in rain, and in a narrow portrait viewport. Exercised keyboard, touch and gamepad input in a DOM harness with native GLES. The broader scene stability sweep presented all 831 frames over 159 resizes on three quality tiers. It included 38 lightning frames.
- Reach limits are intentional. A prompt can appear before an object is within arm’s length. Contact is approximate when the player is far away, turns away or continues moving. The tests do not prove perfect contact for every continuous pose.

## Reproduce the profiles

Install the optional Node tools listed in README.md. Point PAIR_DIST at the previous version’s dist directory. Run from the updated checkout.

```sh
export MALLOC_ARENA_MAX=2 MALLOC_TRIM_THRESHOLD_=131072 LP_NUM_THREADS=2
export HANDS=1 TIMING=1 GPU_TIME=1 WARM=6 N=20 ACTIONS=ladder,door,switch,swim
export PAIR_DIST=/path/to/v30/dist
W=416 H=234 Q=1 OUT=desktop.json node --expose-gc tests/camera-pair.cjs
W=234 H=416 Q=0 OUT=phone.json node --expose-gc tests/camera-pair.cjs
DEST=/tmp/hands W=864 Q=1 node tests/hands.cjs
CLIPS=1 DEST=/tmp/film W=640 H=360 ACTIONS=ladder,door,lever,drawer,carry,soup,phone,swim,dive WEATHER=clear HOUR=2 node tests/hands.cjs
```
