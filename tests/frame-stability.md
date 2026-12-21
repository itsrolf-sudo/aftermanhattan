# After Manhattan rendering stability

## What caused the flashes

In version 22 (`5965952`), the automatic graphics controller could call `renderer.setSize` **after** the final draw in the same animation callback. Assigning either drawing-buffer dimension resets the WebGL canvas. With an opaque canvas, the compositor could receive a black image. Window resize events also reset the buffer between frames.

I replayed 104 gameplay callbacks at 90 ms intervals to trigger automatic downshifts, followed by four window resizes. The test runs the full packaged game on a native WebGL driver with a DOM adapter. The native surface is fixed in size, so the adapter clears the display whenever the application writes a canvas dimension. It reads the pixels after each event and each callback.

| Test | Before | After |
| --- | ---: | ---: |
| Completely black callback results during automatic scaling | 2 | 0 |
| Empty drawing buffers between a resize event and the next draw | 4 | 0 |
| Automatic resolution changes in this replay | 2 | 2 |

The event samples measure exposure to a blank buffer. A browser may combine an event and its next draw into one display refresh.

## How the fix works

- Graphics changes, fullscreen, tab visibility and window events queue work for the render loop. The loop coalesces changes, honors paused views and waits for positive dimensions.
- Camera projection, reflection capture and offscreen targets all use the pending dimensions. Cloud shadows start with the current measurement. The sky pass restores the previous render target.
- The scene, aerial lighting, glare, exposure and film passes finish before the display dimensions change. The final opaque antialiasing pass writes the whole image once. It requires no separate screen clear, full-frame backup or extra render pass.
- The renderer checks framebuffer completeness on new allocations. A failed allocation is discarded and retried. A bad camera sample or incomplete frame leaves the prior image on display. Persistent errors and device loss use the recovery screen. A lost WebGL context invalidates GPU resources and requires a reload.
- Lighting, shadows, reflections, refraction, weather, underwater effects, adaptive scaling and the intentional fade when sleeping remain enabled.

## Validation

| Check | Result |
| --- | --- |
| Packaged desktop event loop | 124 probes and eight buffer size changes. No blank output or out-of-order presentation during gameplay, pause, minimization, tab restoration or graphics changes. |
| Renderer stress test | 471 displayed images across 4,019 render passes, 159 display size changes and 38 lightning frames. Every image had measurable contrast. |
| Environmental sweep | All 1,680 combinations of 14 camera positions, eight weather settings, five time modes and three graphics tiers passed at 224 × 126. All 3,397 GL error checks and three steady-camera probes passed. |
| Deliberate failures | An invalid camera sample and a detached color attachment each preserved every pixel of the previous image. The next valid frame presented at the requested dimensions. |
| Stationary scaling | Across 36 repeated resolution changes, the largest change in mean brightness was 0.72 or less on a 0–255 scale. |
| Movement | The 185-frame optics run exercised sprinting, jumping, immersion, rapid turning and moving through a bodega door. The 159-frame dive run covered both surface crossings and lens drainage. |
| Changing cloud detail | Horizon and zenith probes passed for 321 steps per graphics tier as the simulated update rate varied between 60, 30 and 16 Hz. The tests checked 24 cloud texture swaps and 135 projected shadow updates. |
| High at 1920 × 1080 | I inspected 14 rendered views including the waterfront, a fire escape, a café, the rooftop and the skyline. All showed complete images. |
| Controls and game regressions | Desktop and touch simulations passed startup, controls, audio, graphics, viewpoint, camera, gamepad and recovery checks. All 27 supporting gameplay, weather, visibility, wildlife and sound suites passed. |

## Matched rendering cost

I ran the same six moving camera routes on the old and fixed builds. Each build used Balanced at 576 × 324, dynamic weather, two software rendering threads and a fixed 60 Hz simulation step. The harness alternated submission order between builds. Each route had 10 warmup frames and 32 timed frames per build. Pixel readback and comparison were outside the timed interval.

**All six final RGBA images matched byte-for-byte.** Every one of the 192 paired frames used the same number of draw calls, triangles and render passes. Both runs ended with 524 geometries, 155 textures and 91 shader programs. Both passed 259 GL error checks.

| Metric | Version 22 | Fixed build |
| --- | ---: | ---: |
| Mean draw calls per frame | 213.29 | 213.29 |
| Mean triangles per frame | 221,889 | 221,889 |
| Mean render passes per frame | 7.24 | 7.24 |
| Mean software frame time | 294.67 ms | 252.39 ms |
| 95th percentile software frame time | 492.33 ms | 427.95 ms |

The test machine uses ANGLE and Mesa llvmpipe, which execute graphics work on the CPU. Host scheduling can affect these timings. The managed browser preview relay timed out, so a live browser compositor, physical GPU frame rates and device-specific behavior remain unverified. These measurements cannot establish 60 FPS on a player's device.

## Reproduction

From the source directory with the optional renderer packages and jsdom installed, use the following commands. Set `PAIR_DIST` to a separate checkout of version 22's `dist` directory.

```sh
node tools/offline.cjs /tmp/after.html
node tests/presentation.cjs /tmp/after.html
W=320 STABILITY=1 node tests/renderer.cjs
W=384 OPTICS=1 WEATHER=clear node tests/renderer.cjs
W=288 IMMERSION=1 node tests/renderer.cjs
W=224 STREETS=1 OUT=/tmp/atmosphere.json node tests/atmosphere.cjs
for q in 0 1 2
do
  Q=$q N=321 ADAPT=1 node tests/sky-motion.cjs
done
W=1920 Q=2 STRUCTURE_SHOTS=/tmp/after-shots node tests/renderer.cjs
LP_NUM_THREADS=2 GPU_TIME=1 W=576 Q=1 WARM=10 N=32 VIEWS=012345 PAIR_DIST="$PAIR_DIST" OUT=/tmp/paired.json node tests/camera-pair.cjs
```
