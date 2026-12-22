# After Manhattan · First-person interactions · Version 37

## What to try

1. Stand close to the bodega door and press **E**. Watch the hand catch the pull, release the moving door and withdraw. Try a lever or knob in an apartment.
2. Climb from the dock to the fire escape. Look toward a planted hand, then watch it transfer to the upper rail. Press **G** to compare bare hands and gloves.
3. Go to Orchard House with **5**. Use **Taste the soup** at the dining table. At the filtered water tap, watch the cold lever, the jet, the cup and its return. Turning the filter off on the roof still stops the water. The separate teal canteen keeps its pickup and set-down controls.
4. Enter the canal. Pause, swim, turn, dive, ascend and pull onto the dock. Look down as you walk away. The hand material retains moisture and dries in shelter.

On touch and gamepad, use the same interaction prompt and the existing equipment settings.

## Implementation

The shared skinned hand now has 23 bones including five knuckle helpers. They fit the existing 12 × 12 bone texture. Each hand uses 4,692 triangles up close and 2,556 at the compact level. A shared material uses three existing texture reads. Updated WebP maps add 19,298 bytes to the download. The normal map alpha carries droplet relief.

Finger joints close at different rates and use the radius of the surface. A planted grip can reuse the finger pose while updating the wrist and forearm. Resting hands respond to actual walking speed and step phase. Moving doors retain their starting grip orientation. Low pickups, spoon and cup motions include shoulder reach. The cup and cold lever use scene geometry with a single simulation clock for their timing, including cancellation.

Hand pressure modifies the skin finish. Nails have separate plate coordinates, and gloves use independent cloth and leather colours. Transmission and subsurface colour are real-time approximations. The canal renderer supplies its existing depth, caustics and refraction. Surface crossings from the solved palms add local wakes, spray and entrained air to bounded pools. The main render pass count stays unchanged.

## Contact and movement checks

- The grip tests sampled bare and gloved pads on rungs, rails and hardware. Peak compression on cylindrical grips was 1.55 mm. On the tapered cup and oval spoon approximations, peak compression was 1.59 mm. These are sampled surface estimates.
- The door suite checked 300 contacts against both sides of the hardware. The traversal suite checked 68 ladder routes, including reverse travel and water access. Phone screen contact passed in both finishes at three camera pitches.
- At 24, 60 and 144 Hz the cup stayed within the 2 mm grip tolerance throughout the lift. The tests checked jet shutoff, interruption, pump-off behaviour, spoon placement, the mouth approach and the empty return. The last stroke carries into the first dry reach. Peak wrist speeds on the dock exit were 5.03, 5.02 and 5.19 m/s respectively. The path test samples skinned vertices against the dock face and allows up to 4 mm of soft contact.
- At 20, 60 and 144 Hz the swimming tests checked measured palm contacts, wrist bend, inter-hand separation, limb length, turning, reverse motion and depth transitions. Peak palm speed was 3.26 m/s and the largest sampled wrist bend was 35°.

## Paired rendering measurements

The baseline was the published version 36 source, commit `67a2a77eb22a800c8b1d6506b8c71898c34f7fa1`. Two independent game processes alternated draw order every frame. The simulation advanced at 60 Hz. Each of 40 scenarios had five warmup draws and ten measured draws per build per layout. Each measurement waited for rendering to complete. No images were saved inside the timed section.

| Layout and build | Mean frame ms | Median ms | P95 ms | Peak ms | Mean hand pose ms | Mean draws | Peak process MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 416 × 234 Balanced · v36 | 133.69 | 103.27 | 309.08 | 793.45 | 0.211 | 166.07 | 2493.4 |
| 416 × 234 Balanced · v37 | 128.05 | 104.58 | 278.46 | 497.15 | 0.242 | 167.00 | 2866.7 |
| 234 × 416 Low · v36 | 111.02 | 91.05 | 241.52 | 673.80 | 0.184 | 130.90 | 2594.9 |
| 234 × 416 Low · v37 | 106.37 | 87.70 | 223.57 | 537.81 | 0.261 | 131.36 | 2832.8 |

The machine used ANGLE and Mesa llvmpipe with three software graphics threads. Both runs averaged about 4% lower frame times and lower P95s. Individual routes varied, and the landscape median and average pose costs went up. No measured full frame met the 16.67 ms budget on this software renderer. The test excludes browser composition, network loading and audio. It does not establish hardware FPS, long-session stability or thermal behaviour.

The timing harness preloads the entire image set in CPU arrays. Its peak process memory includes decoding, the test runtime, driver and shader cache. That peak rose in both runs. The updated build used three extra geometries, the same 118 linked programs and the same texture counts as the baseline in each layout. Per-route data is in [hands-v37.json](hands-v37.json).

The landscape timing run preceded the last low-counter reach adjustment. Both timing runs preceded final changes to the wet dock transfer, spoon fill visibility and downward arm entry. Treat the timings as comparisons during development. The final contact and playback checks cover those adjustments. Moving the cup and cold lever also invalidated two static occlusion keys. The rebuilt data matched all 255 mesh groups (1,969,480 vertices). Lamp visibility and light transport were regenerated after timing.

## Packaged game and playback

The final standalone build passed 132 desktop and 84 portrait presentation probes. Both uploaded all 68 images and peaked at 18 MiB waiting for texture upload, as in version 36. The queue was empty at the end of loading. Process peak through these shorter probes was 1,988.9 MiB on desktop and 1,931.2 MiB in portrait. The earlier version 36 runs measured 1,994.8 and 1,896.3 MiB respectively. These are separate runs on a shared host.

The silent gameplay clip contains 321 rendered game frames sampled every second 60 Hz simulation tick. Its 30 FPS playback illustrates the motion at simulation speed. The capture passed 642 graphics checks including framebuffer sampling. All 438 hand draws used precompiled programs.

## Limits

The existing prompt distances extend past physical arm length. Approach and face a control for the most accurate contact. The solver limits extension and preserves interaction eligibility. Small decorative geometry can exceed its collider. The new grips apply to existing activities. Food, drink and other incidental props in the scenery have no new pickup actions. Body motion and water effects are procedural. The test suite cannot establish photographic realism, perfect contact from every angle or a performance guarantee on other GPUs.

## Reproducing the tests

Use the Node 24 dependencies in the project README. Set `prior` to the version 36 dist directory. The two layouts use the same input sequences, seeded weather, frame completion waits and activation times.

```sh
for suite in anatomy hand-shape handles handling grip-paths motion swim-hands
do
  node "tests/$suite.mjs"
done

export PAIR_DIST="$prior" LP_NUM_THREADS=3 WARM_LIGHTS=1 HANDS=1 TIMING=1 GPU_TIME=1
export WARM=5 N=10 MALLOC_ARENA_MAX=2 MALLOC_TRIM_THRESHOLD_=131072
export ACTIONS="ladder,down,rail,water,rear,east,door,close,lever,knob,pull,crouch,lid,drawer,cabinet,switch,station,pump,cooker,medic,fire,journal,soup,filter,drink,linen,carry,sit,sleep,phone,swim,tread,turn,reverse,dive,rise,mantle,vault,rest,walk"
W=416 H=234 Q=1 OUT=landscape.json node --expose-gc tests/camera-pair.cjs
W=234 H=416 Q=0 OUT=portrait.json node --expose-gc tests/camera-pair.cjs

unset HANDS TIMING WARM_LIGHTS ACTIONS
W=768 Q=1 WARM_RIG=1 CLIPS=1 DEST=frames ACTIONS=ladder,door,soup,drink,swim,dive,mantle node tests/hands.cjs
node tools/offline.cjs standalone.html
PORTRAIT_BOOT=1 PORTRAIT_ROUTE=1 node tests/presentation.cjs standalone.html
node tests/presentation.cjs standalone.html
```
