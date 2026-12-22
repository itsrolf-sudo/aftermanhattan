# After Manhattan · First-person hands and arms · v43

## What to try

- Open the bodega door and walk through. The hand closes on the pull, follows the swing and lets go before the door can pull the arm past its reach. The hand leaves the frame as you walk. Try the round knob, the workshop drawer and the hinged dumpster cover for different grips.
- Climb the ladder beside the bodega. The hand carrying your weight stays on the bar as the other thumb opens, the fingers clear the metal and the shoulder advances. Watch the change of grip at the side rail. The route, climb speed and camera controls are unchanged.
- At Orchard House, use the water tap, cup, spoon and canteen. Open the phone while carrying the bottle. The hand switches grips when you stow the bottle, and the free finger can tap the screen.
- Swim forward, change direction, tread water, dive, resurface and climb onto the dock. The elbow leads recovery. The wrist turns for entry and the fingers trail the water. The palms feed the existing wake, bubbles and audio systems. Try the same actions with gloves using **G**.

## Art and runtime

The skin uses the existing lighting pipeline, two geometry detail levels and three rebaked WebP maps. A new wrist profile, staggered knuckles, reshaped finger webs and thumb roll carry the change of pose through the palm. Bent wrists compress the inside of the joint. Load changes the tendon relief and skin color. Contact darkening follows the hardware radius. A knob uses a spherical contact region. The wet finish varies highlight width and beading with moisture. A thin-tissue lighting approximation keeps the cost in the existing material.

The vertex shader shares the bone blend between position and normal. Most vertices need two slots. Where the palm and finger roots have a third influence, the shader preserves it. The grip pose can stay cached as the forearm and sleeve move. Both hands share the material and carry individual pressure and effort values. The three compressed maps grew by 8,076 bytes combined with no change to their dimensions. Regenerating them with the two tools produced byte-identical files.

## Verification

All 56 JavaScript regression scripts passed across the development runs. After adjusting the release of the hinged cover, the affected controller, reach, motion, context and hardware checks ran again. The desktop and portrait offline builds use the same file. Two independent builds matched byte for byte.

| Check | Result |
| --- | --- |
| Empty hands | 2,688 exploration frames. Zero eligible arm draws, rig transform updates or hand clearance probes |
| Skin and nails | 16,848 face orientation checks over four grips, 2,640 nail samples at both detail levels and 4,096 matrix comparisons |
| Phone | At most 0.46 mm case clearance at the sampled contact points across three pitches with and without gloves. Screen taps within 1 mm at five angles |
| Fittings | 300 moving door contacts. Nine hardware scenarios at 24, 60 and 144 Hz, including both directions on the cabinet, drawer and lid. Maximum sampled fingertip error on the round knob was 1.10 mm |
| Climbing | 68 traversals. 3,780 planted hand checks and 372 diagonal transfer samples. Maximum estimated soft-pad compression against the test cylinders was 3.52 mm on rungs and 2.47 mm on rails |
| Swimming | 11,466 palm samples. Peak flexion 20.46° and lateral deviation 16.68°. The movement replay at 20, 60 and 144 Hz reached 21° of wrist bend, down from 35° |
| Standalone | 132 desktop frame probes through eight display changes and 84 portrait route probes. Both startup checks uploaded 68 textures and finished with no decoded uploads pending |

In a 60 Hz bodega door replay, the highest measured wrist speed went from 23.15 m/s to 5.48 m/s. The hand releases in world coordinates and retracts independently when the door swings out of reach.

A review of the opening dumpster found that the elbow could rise across the camera. The interaction now measures how far the cover has lifted and releases it on the upswing. The elbow stayed below the center of the view during the retested lift at each update rate. A regression check measures the end of the sleeve in camera space.

These are sampled poses, geometry and rendered views. The tolerances allow small amounts of fingertip compression. The hand controller limits extension at the far end of the existing interaction prompts, so very oblique or distant grabs can still fall short of exact contact. Move within arm’s reach for the closest alignment.

## Rendered gameplay

The comparison viewer contains 20 paired moments from the two builds at 1024 × 576, Balanced. It uses the same inputs, simulated time and weather. Its controls and all 40 embedded JPEGs were checked. The full landscape capture covered 30 actions, 333 graphics checks and 284 observed hand draws using precompiled programs.

The storm stress run alternated gloves and bare hands in portrait at 234 × 416, Performance. All 156 observed hand draws reused warmed programs. All 204 graphics checks passed, including framebuffer samples.

The 17.3 second clip uses 519 rendered frames at 960 × 540 and stereo audio replayed from the same sequence. It samples every other tick of the 60 Hz simulation. The complete clip run passed 1,038 graphics checks with 560 warmed hand draws. A final recapture of the first 155 frames, covering the empty view, door, ladder and drawer, passed another 310 graphics checks. The video is an offline capture and its playback speed is independent of the host’s rendering speed.

## Isolated hand animation cost

The controller follows 44 scripted actions for three warmups and ten measured repetitions per build and layout. Timing includes hand posing and the rig’s world-matrix propagation. It excludes scene rendering and bone processing on the GPU. Each build contributed 28,460 interaction samples and 3,600 empty-view samples per layout. A separate process ran each combination. Desktop used landscape, while the narrow layout used the portrait camera.

| Layout | Version | Mean ms | Median ms | 95th ms | 99th ms | Worst ms | Over 16.67 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Landscape | v42 | 0.0104 | 0.0068 | 0.0183 | 0.0772 | 5.834 | 0 |
| Landscape | v43 | 0.0114 | 0.0072 | 0.0212 | 0.0997 | 6.146 | 0 |
| Portrait | v42 | 0.0105 | 0.0069 | 0.0187 | 0.0778 | 2.791 | 0 |
| Portrait | v43 | 0.0127 | 0.0073 | 0.0216 | 0.0881 | 24.326 | 1 |

An initial run overlapped validation of the comparison viewer. The table shows the dedicated repeat after that work finished. In the repeat, the v43 hand update took about 0.003 ms more at the 95th percentile in both layouts. One of the 56,920 v43 interaction samples exceeded 16.67 ms during a swimming turn in portrait. The first v43 run had no such sample. Both runs are recorded in the data file.

For an additional 8,540 portrait turning samples per build, v42 peaked at 1.71 ms with 0 samples over budget and v43 peaked at 15.38 ms with 0 samples over budget.

## Full-scene render timings

The paired test alternates which version draws first. Two separate processes replay the same 44 controller sequences, three warmup renders and seven measured frames per action. The samples include the whole scene, lighting, water, queued uploads and waiting for rendering to finish. They exclude offline audio, image readback and browser composition.

Both configurations ran through ANGLE and Mesa llvmpipe on the same cloud CPU. The sizes model two camera layouts and graphics presets. These are software timings. Physical desktop GPUs, phone GPUs, device thermals and 60 FPS on supported hardware remain unverified.

| Layout and version | Mean ms | Median ms | 95th ms | Worst ms | Mean draws | Process peak MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 416 × 234 Balanced · v42 | 173.67 | 139.77 | 407.15 | 882.18 | 164.45 | 1806.0 |
| 416 × 234 Balanced · v43 | 168.25 | 132.96 | 364.99 | 963.58 | 164.41 | 1809.3 |
| 234 × 416 Performance · v42 | 163.37 | 117.45 | 410.80 | 1220.87 | 131.64 | 1716.9 |
| 234 × 416 Performance · v43 | 156.48 | 118.10 | 358.59 | 1340.68 | 131.70 | 1726.7 |

**Landscape** · The mean frame time changed by -3.1%, the 95th percentile by -10.4% and peak process memory by +3.3 MiB. The two runs averaged 7.41 and 7.41 passes per frame, respectively.

**Portrait** · The mean frame time changed by -4.2%, the 95th percentile by -12.7% and peak process memory by +9.8 MiB. The two runs averaged 7.37 and 7.37 passes per frame, respectively.

Process peak includes the software renderer and JavaScript heap. It does not measure device GPU memory. These short paired samples are sensitive to scheduling and shader compilation. The test uses the same input ticks for both versions, so moving limbs can change coverage or the number of visible frames.

## Resurfacing follow-up

The slowest landscape frame in both runs occurred while resurfacing. The v43 maximum was 9.2% longer. The pose itself took 0.58 ms on that frame. The matched pair of frames at that point each contained 312 calls, 263,725 triangles and seven passes. The timings alone do not establish what caused the outlier.

The following repeat isolates resurfacing with eight warmups and 28 consecutive measured samples per build. It starts from a fresh process, so prior scene and reflection history differ from the longer test.

| Version | Mean ms | Median ms | 95th ms | Worst ms | Mean draws |
| --- | ---: | ---: | ---: | ---: | ---: |
| v42 | 356.19 | 303.52 | 705.15 | 1209.05 | 309.54 |
| v43 | 335.16 | 298.86 | 584.65 | 699.42 | 310.00 |

## Diving follow-up

The slowest portrait frame was a dive on both versions. The maximum increased by 9.8%. The two slowest frames each drew 139,256 triangles in 213 calls. The hand pose took 0.15 ms in the slowest v43 frame. A fresh-process comparison using the same portrait layout, eight warmups and 28 consecutive dive frames gave the following results.

| Version | Mean ms | Median ms | 95th ms | Worst ms | Mean draws |
| --- | ---: | ---: | ---: | ---: | ---: |
| v42 | 180.32 | 146.01 | 453.03 | 507.25 | 214.07 |
| v43 | 171.24 | 155.94 | 239.96 | 450.50 | 214.86 |

## Reproducing the checks

The previous game tree is the v42 source at `578a64c5210bc4349e00f78c85633ef0cf5a2e18` (GitHub mirror `e04ba4a28378fc8a9352080c99a20fd076a0d4c8`). Use the current test drivers against both dist folders. The source archive includes the per-action results in `tests/hands-v43.json`.

```sh
node tests/anatomy-v43.mjs
node tests/hardware-v43.mjs
node tests/ladder-v43.mjs
node tests/swim-v43.mjs
node tests/context-hands.mjs
export ACTIONS="rest,walk,sprint,jump,duck,glance,ladder,down,rail,water,rear,east,door,close,lever,knob,pull,crouch,lid,drawer,cabinet,switch,station,pump,cooker,medic,fire,journal,soup,filter,drink,linen,carry,sit,sleep,phone,swim,tread,turn,reverse,dive,rise,mantle,vault"
ROUNDS=10 PORTRAIT=0 node --expose-gc tests/hand-cost.cjs
ROUNDS=10 PORTRAIT=1 node --expose-gc tests/hand-cost.cjs
export GAME_QUEUE=1 HANDS=1 TIMING=1 GPU_TIME=1 WARM_LIGHTS=1 CHECK_DRY=1
export PAIR_DIST=../v42/dist WARM=3 N=7 LP_NUM_THREADS=3
W=416 H=234 Q=1 OUT=landscape.json node --expose-gc tests/camera-pair.cjs
W=234 H=416 Q=0 OUT=portrait.json node --expose-gc tests/camera-pair.cjs
ACTIONS=rise WARM=8 N=28 W=416 H=234 Q=1 OUT=rise.json node --expose-gc tests/camera-pair.cjs
ACTIONS=dive WARM=8 N=28 W=234 H=416 Q=0 OUT=dive.json node --expose-gc tests/camera-pair.cjs
ROUNDS=140 PORTRAIT=1 ACTIONS=turn node --expose-gc tests/hand-cost.cjs
```

Set `DIST=../v42/dist` for the previous build in the two hand-cost commands. The renderer harness needs the native graphics dependencies listed in the source README.
