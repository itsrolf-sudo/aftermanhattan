# After Manhattan · Survival checks

## Gameplay

The district contains 1,710 portions across 20 types. The test finds a collision-free, supported position and aims the controller at each of 1,709 direct targets. It checks the serving beneath another item after clearing the one on top. The remaining bowl uses the shelter spoon interaction. This checks local reach and selection. It does not prove a continuous walking route from the dock to each individual item.

- `node tests/survival.mjs` consumes one of each type, checks pickup and both nutrition events, attempts repeated actions, rebuilds the entire district, matches every save ID and checks removal in detailed, reduced and reflected geometry. A fixed-camera test checks that the cached depth draw releases picked-up items and compressed bedding, then restores the bedding on waking. It also exercises 30, 60 and 120 Hz simulation steps, exertion, weather, low reserves and unavailable storage.
- `node tests/refuge.mjs` operates all 43 shelter targets from clear floor positions. There are six double bunks, two single beds and one clinic cot. The test checks bedding, eyelids, solar time, reserve changes and getting up. The controller retains the original supported standing point throughout a sleep sequence.
- `node tests/dining.mjs` checks 750 poses and 496 wrist contacts across both aspect ratios, changing label and liquid data, spoon and lid timing, empty package placement and the hand visibility window. `node tests/grip-paths.mjs` exercises the water pump, depleted cistern, cup and spoon at 24, 60 and 144 Hz. These are numerical checks of the rig. They cannot certify pixel-perfect hand contact at every angle.
- `node tests/survival-audio.mjs` checks the 21 new recorded cues, timing at three simulation cadences, hunger, sleep, attenuation and muffling. The new bank occupies 103,724 bytes on disk and 1,972,752 decoded bytes at 48 kHz. The full offline sound test decoded 336 regions with zero errors.
- The packaged build passed 132 desktop presentation checks and 84 portrait travel checks. A second portrait run loaded a nighttime save with low energy, critical hydration and two missing items. All 84 checks passed again, including verification of the saved items on page exit. Both layouts uploaded all 70 decoded textures before play. Peak outstanding decoded image data was 18 MiB.

## Rendering comparison

The six stops are the pizza window, rooftop garden, bodega, café, shelter and workshop. Each v45 and v46 pair uses separate native GLES processes on the same CPU software renderer. Runs alternate frame order and wait for graphics completion. Each location has six warmup frames and twelve timed frames per build in landscape or 36 in portrait. These timings cover traversal and the world renderer. They exclude browser composition, audio, startup and the cost of moving the hands through a meal.

| Layout | Build | Mean ms | P95 ms | Worst ms | Calls per frame | Peak process MiB |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Landscape 416 × 234, Balanced | v45 | 166.92 | 307.38 | 404.47 | 118.25 | 1,760.4 |
| Landscape 416 × 234, Balanced | v46 | 163.80 | 301.29 | 460.87 | 118.25 | 1,792.7 |
| Portrait 234 × 416, Performance | v45 | 155.25 | 390.48 | 698.37 | 103.16 | 1,700.3 |
| Portrait 234 × 416, Performance | v46 | 154.29 | 340.03 | 554.50 | 103.14 | 1,715.1 |

Movement, per-frame render pass counts, shader program counts and texture counts matched. All 748 GL checks passed. The three additional resident geometries are held provisions. The world keeps the original batched draw structure. The discarded package pool can draw up to four nearby objects after use. Peak memory includes the renderer and test process. It does not measure device VRAM.

Landscape changed by -1.9% for mean frame time, -2.0% for P95, +13.9% for the slowest frame and +1.8% for peak resident memory. Portrait changed by -0.6% for mean frame time, -12.9% for P95, -20.6% for the slowest frame and +0.9% for peak resident memory.

An earlier implementation excluded all provisions and bedding from the depth pass. Its portrait P95 increased by 18.6% in a short run and 16.5% in a longer one. The final build keeps the original surfaces as occluders until pickup or compression. The worst frames varied considerably even at the same rooftop stop with identical draw and pass counts. The figures above describe one paired run and cannot isolate a causal speedup or guarantee performance on other devices.

## Reproduction

Use the dependencies described in the README. Set `PREVIOUS` to a v45 checkout. The packaged runs use an emulated browser DOM and native GLES. Use a hardware-accelerated browser on the target device to check the 16.67 ms frame budget. The software renderer cannot establish sustained 60 FPS.

```sh
node tools/offline.cjs /tmp/after.html
node tests/presentation.cjs /tmp/after.html
PORTRAIT_BOOT=1 PORTRAIT_ROUTE=1 SAVED_BOOT=1 node tests/presentation.cjs /tmp/after.html

export PAIR_DIST="$PREVIOUS/dist" GAME_QUEUE=1 WARM_LIGHTS=1 GPU_TIME=1 LP_NUM_THREADS=3
export WARM=6 N=12 PIXELS=0 EXACT=0 VIEWS=012345 INTERIORS=1 DISTRICT_SWEEP=1 ROUND_TRIP=1 FOOD_ROUTE=1
W=416 H=234 Q=1 OUT=/tmp/land.json node --expose-gc tests/camera-pair.cjs
W=234 H=416 Q=0 OUT=/tmp/port.json node --expose-gc tests/camera-pair.cjs
N=36 W=234 H=416 Q=0 OUT=/tmp/long.json node --expose-gc tests/camera-pair.cjs
```
