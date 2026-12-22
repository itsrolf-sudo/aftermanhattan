# After Manhattan · First-person interaction study · v40

## What changes on screen

With empty hands, look down and walk, sprint, jump or crouch. The controller leaves the view clear through the entire pitch range. Press **G** to equip gloves. The next interaction shows the new finish. An intentional carry, a phone in use, or an ongoing action still occupies the appropriate hand.

Try **E** at the bodega door. Climb the nearby ladder, watch the transfer from the last rung to the side rail, then descend. In Orchard House (**5**), open the low workshop drawer and try the filtered water tap. Pick up the canteen, raise the phone with **P** and tap through the pages. Go for a swim, dive near a submerged vehicle, then pull yourself up onto the dock.

The existing prompt distances, camera controls, graphics presets and routes stay in place. Stand within arm's reach of a fitting for the closest match. At the outer edge of a prompt, play takes precedence and the arm stops at its extension limit. Grip targets use the game's contact surfaces. Tests sample representative poses, so very oblique views and rapid direction changes can still reveal small contact gaps.

## Animation and lighting

- The hand rig returns early during ordinary travel. Hidden hands skip finger posing, arm IK, pose propagation, contact probes and draw submission. The controller remembers rain and moisture so the next visible hand has the right finish.
- Both hands use the existing 23-bone rigs and two geometry detail levels. The mesh retains more volume over flexed knuckles, keeps nail plates rigid and varies the tendons and veins across the back of the hand. Sleeve folds respond to the elbow bend. A single material reuses three compressed maps for both finishes. Its response to contact pressure, moisture, creasing and light through thin tissue approximates soft skin in the existing lighting pass.
- Hand placement uses moving hardware and individual grip radii. A planted grasp reuses the finger rotations. During a tap-to-cup transfer, the rig blends 15 local rotations before updating the joint transforms once. Small camera movements follow resistance, contact and release through the existing dampers.
- The swimmer uses a shared stroke phase for the wrist, elbow, body roll and camera. Palm crossings feed the existing wakes, spray, bubbles and sound mixer. Submerged hands check the player's submerged obstacles. The last pull carries into the first dock grip. The field phone and canteen recover after interrupted page taps, including water entry, ladder use and vaults.

## Verification

All 52 JavaScript regression scripts passed on the final game build. The standalone bundle reproduced byte for byte.

- The exploration test ran 2,688 frames at 20, 60 and 144 Hz across portrait and landscape, including looking down, toggling gloves, changing weather and stowing the phone. No frame enabled the rig, updated its child transforms, changed a bone matrix or requested hand clearance tests. A separate live render test intercepted mesh submission and rejected any rig draw during ordinary movement.
- Tests covered 300 moving door contacts, 68 ladder traversals, 160 cylinder grips, 12 food and drink grips, 4,096 matrix comparisons and 2,640 nail samples. Peak sampled pad compression was 1.55 mm on cylinders and 1.59 mm on cup and utensil approximations. Nail and knuckle tests covered both detail levels and 17 pose blends.
- The drawer stayed within the 2 mm tolerance with camera motion on and off at 24, 60 and 144 Hz. Fingertips came within 1 mm of the phone screen over five pitches with bare and gloved hands. The tests checked 63 offscreen arm entries and 18 swim entry views.
- Underwater clearance tests sampled the arms and sleeves at seven hull distances from 27 cm to 1 m. At 20, 60 and 144 Hz, sampled palm speed peaked at 3.15 m/s and the largest measured wrist bend was 35°. A 78-second audio test exercised the mixer from the dock to the roof, bodega and canal. It reported 315 clips, zero errors and at most 29 of 35 simultaneous voices.
- The portrait storm test changed between bare hands and gloves on successive draws. All 140 observed hand draws used precompiled shaders. The run passed 213 graphics checks including framebuffer samples. The standalone game passed 132 desktop and 84 portrait presentation probes. In both, all 68 decoded images reached the GPU, with at most 18 MiB waiting for upload and zero pending at the end of loading.
- The accompanying 960 × 540 clip contains 473 game frames sampled every other simulation tick. It passed 946 graphics checks and all 511 observed hand draws used precompiled programs. Stereo sound was rendered separately by replaying the same action schedule through the game's audio engine. The 30 FPS clip shows simulation speed. See the measurements below for rendering performance.

## Paired rendering measurements

The comparison uses the deployed v39 game source at `da7ef4ba6808e217b70271a95196614436d82cb7` and the v40 game source with the same test driver. Each version ran in a separate process, alternating which one drew first. Each layout used 44 scenarios with three warmup draws and seven timed draws per scenario per build, or 1,232 timed frames overall. Both versions used the same bounded image queue and interaction warmup. No footage was encoded in the timing loop.

| Layout and build | Mean frame ms | Median ms | P95 ms | Peak ms | Mean draws | Peak process MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 416 × 234 Balanced · v39 | 167.23 | 123.06 | 398.06 | 1445.09 | 164.88 | 1864.5 |
| 416 × 234 Balanced · v40 | 171.37 | 125.07 | 433.98 | 836.62 | 164.30 | 1878.9 |
| 234 × 416 Performance · v39 | 165.80 | 137.09 | 361.58 | 1138.40 | 132.08 | 1787.6 |
| 234 × 416 Performance · v40 | 156.16 | 127.84 | 367.16 | 608.91 | 131.49 | 1832.9 |

Mean full-frame time rose 2.5% in landscape and fell 5.8% in portrait. P95 rose 9.0% and 1.5%, respectively. The single slowest frame in each layout took less time than before. No measured full frame met the 16.67 ms budget on this software renderer.

The largest changes did not consistently follow hand work. For example, the landscape phone segment averaged 118 ms longer per frame despite a 0.021 ms reduction in average pose time and the same draw and triangle counts. The vault averaged 182 ms less despite an increase in pose time. Even the landscape sleep segment, with identical final pixels, took 49 ms longer on average. Each segment contains only seven timed draws. The end-to-end comparison cannot reliably isolate the effect of the hand changes.

### Exploration

The first six scenarios cover looking down while stationary, walking, sprinting, jumping and crouching, plus a downward camera turn starting near eye level. The timer still includes entering the pose function and checking whether it can exit early.

| Layout and build | Mean pose ms | Median pose ms | Pose P95 ms | Scene draws | Scene triangles | Scene passes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 416 × 234 Balanced · v39 | 0.2602 | 0.2041 | 0.6341 | 143.05 | 116,874 | 7.62 |
| 416 × 234 Balanced · v40 | 0.0155 | 0.0055 | 0.0293 | 138.05 | 107,008 | 7.62 |
| 234 × 416 Performance · v39 | 0.2647 | 0.1889 | 0.7102 | 109.00 | 80,822 | 7.60 |
| 234 × 416 Performance · v40 | 0.0472 | 0.0069 | 0.2993 | 104.00 | 70,956 | 7.60 |

### Interactions

The remaining 38 scenarios include climbs, moving hardware, shelter tasks, meals, carrying, the phone, swimming, diving, resurfacing and vaulting. Pose time measures the JavaScript pose function. Scene counts include the entire environment and auxiliary views. Camera offsets can change the visible scene slightly.

| Layout and build | Mean pose ms | Median pose ms | Pose P95 ms | Scene draws | Scene triangles | Scene passes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 416 × 234 Balanced · v39 | 0.2412 | 0.1402 | 0.7081 | 168.33 | 129,259 | 7.38 |
| 416 × 234 Balanced · v40 | 0.2853 | 0.1410 | 0.6831 | 168.44 | 129,345 | 7.38 |
| 234 × 416 Performance · v39 | 0.2636 | 0.1526 | 0.6956 | 135.72 | 85,666 | 7.33 |
| 234 × 416 Performance · v40 | 0.2956 | 0.1630 | 0.9345 | 135.83 | 85,820 | 7.33 |

During the five steep downward views, the new version eliminated six submissions and 11,840 triangles per frame in each layout. The sixth scenario starts near eye level and the timed portion ends before the previous build showed hands. In aggregate the six scenarios averaged five fewer draw calls and 9,867 fewer triangles. In the interaction sequences, average pose times in the renderer increased by 0.044 ms in landscape and 0.032 ms in portrait. Both layouts averaged 0.11 more scene draws in the interaction sequences. The number of scene passes stayed the same.

Both builds uploaded 68 images, linked 118 programs, used at most 16 samplers in a program and passed 484 graphics checks per layout. Both ended with 899 geometries and 183 textures in landscape, 880 geometries and 182 textures in portrait. Peak process memory rose by 14.4 MiB and 45.3 MiB, respectively. This test measures the process including the driver. It cannot attribute the increase to a particular resource or establish whether it persists on devices.

### Separate controller replay

To distinguish hand calculation from whole-scene rendering, a second run timed the pose function and rig transform propagation together. It drove the same 44 controller scenarios with the district, props and collision data, skipping graphics, the sound mixer and image loading. After three warmup rounds, ten measured rounds per layout per build included inactive portions of each action such as the arm settling out of frame. Each run used its own Node process. The order was v39 then v40 in landscape and reversed in portrait.

| Layout and build | Exploration frames with rig enabled | Median interaction ms | P95 ms | P99 ms | Longest ms | Over 16.67 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Landscape · v39 | 3330 / 3600 | 0.0065 | 0.0180 | 0.0766 | 7.479 | 0 / 28460 |
| Landscape · v40 | 0 / 3600 | 0.0067 | 0.0189 | 0.0803 | 4.290 | 0 / 28460 |
| Portrait · v39 | 3330 / 3600 | 0.0065 | 0.0179 | 0.0832 | 2.801 | 0 / 28460 |
| Portrait · v40 | 0 / 3600 | 0.0067 | 0.0189 | 0.0819 | 9.071 | 0 / 28460 |

The v40 replay never enabled the rig across 7,200 exploration frames. Across 56,920 interaction frames the pose and rig update stayed below 0.019 ms at the 95th percentile in each layout. That is about 0.001 ms more than in v39. The largest single portrait sample rose from 2.8 to 9.1 ms. No isolated sample exceeded a whole 60 Hz frame. This measures only one part of that budget.

### What these figures establish

The simulation advanced at 60 Hz on an ANGLE and Mesa llvmpipe software renderer with three graphics threads. Frame times include waiting for draw completion. They exclude networking, startup, audio, browser composition and image readback. The pose timer excludes subsequent scene traversal, skinning and GPU work. The peak process footprint includes the test runtime, decoded assets, software driver and shader cache. Seven samples per action can expose large outliers but cannot establish sustained frame pacing. A long test on physical desktop and mobile GPUs is still needed to verify 60 FPS, power use and thermal stability.

[Per-action measurements in JSON](hands-v40.json)

## Reproducing the comparison

Use the renderer dependencies described in the project README, the v40 checkout and the previous version's dist directory. Export `PAIR_DIST` with the absolute path of the previous dist directory. The corresponding v39 GitHub commit is `c9fadbad253361c30ea6775c1da892a39b11492d`. Run the commands from the project root, one layout at a time.

```sh
export GAME_QUEUE=1 HANDS=1 TIMING=1 GPU_TIME=1 WARM_LIGHTS=1 WARM=3 N=7
export LP_NUM_THREADS=3 MALLOC_ARENA_MAX=2 MALLOC_TRIM_THRESHOLD_=131072
export ACTIONS="rest,walk,sprint,jump,duck,glance,ladder,down,rail,water,rear,east,door,close,lever,knob,pull,crouch,lid,drawer,cabinet,switch,station,pump,cooker,medic,fire,journal,soup,filter,drink,linen,carry,sit,sleep,phone,swim,tread,turn,reverse,dive,rise,mantle,vault"
W=416 H=234 Q=1 OUT=/tmp/landscape.json node --expose-gc tests/camera-pair.cjs
W=234 H=416 Q=0 OUT=/tmp/portrait.json node --expose-gc tests/camera-pair.cjs
export ROUNDS=10
DIST="$PAIR_DIST" PORTRAIT=0 node tests/hand-cost.cjs
PORTRAIT=0 node tests/hand-cost.cjs
PORTRAIT=1 node tests/hand-cost.cjs
DIST="$PAIR_DIST" PORTRAIT=1 node tests/hand-cost.cjs
```
