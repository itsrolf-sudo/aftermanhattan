# After Manhattan · Food and supplies · v44

## What to inspect

- **Orchard Pizza** has a whole pepperoni pie, two slices, sauce on the prep bench and a stocked service cooler. The cheese, crust and cupped toppings have separate profiles. The rail is now below the sightline. The store remains a window display on the original dock route.
- **East Broadway and the east bank deli** share 56 revised product designs. The folded foil, labels, rims, bottle shoulders and condensation catch the existing light. Look at the cross sections of the rolls, the sliced fillings, market crates and register stock.
- **Mercer Coffee** has laminated croissants, sesame rolls, chocolate batons, spiced coils, coffee beans and crema. The lower tray stays in the shade of the shelf above it.
- **Orchard House and the rooftop kitchens** share the cut vegetables and stew. Inspect the bread, cooking vessels, folded cartons, preserves, water pail and greenhouse tomatoes. The existing steam and tap respond to the original switches. The cup now has a moving water surface that follows its tilt, fills and settles. It updates 99 vertices in the cup draw while active.
- **127 Orchard** uses some of the same mugs and cardboard boxes. The change required a fresh apartment light map. The room checks cover the sleeping area, kitchen and lounge.

This pass changes the shared builders and the close-up items that use them. Existing surrounding furnishings, props and food interactions remain in the world. The food surfaces use a generated source plate, offline-derived normals and roughness, and a lightweight grazing-light approximation. These are real-time approximations. No new full-screen effect or per-item light runs during play.

## Scene and memory budgets

The reference is the published v43 source at `eb63f5c6cfb8c489e463d55fb099f80036d1f30a`. Both scenes use the same seed. Wall, floor, ramp, ladder, door, piling, light and shelter records matched exactly. The scene loader retains room and frustum culling, reduced geometry for distant detail, mipmaps and existing shared mesh caches. The new ingredients batch by material within each section.

| Resource | v43 | v44 |
| --- | ---: | ---: |
| District geometries | 522 | 530 |
| Static triangles | 1,627,242 | 1,634,363 |
| Static vertex and index bytes | 74,667,720 | 74,647,961 |
| Runtime painted texels | 51,158,528 | 51,158,528 |
| Offline game bytes | 39,648,496 | 40,231,855 |

The food atlas pair is **additional** to those mesh and paint figures. At 768² and 512², the pair occupies about 4.33 MiB including mipmaps if uploaded as RGBA8. The game ships compressed WebP files. The original artwork and bake tools stay out of the game. Retail label and relief maps retain their original dimensions. The two retail image files grew by 64,708 bytes combined.

## Checks

- All 61 Node test files passed over the course of the upgrade, including the new bakery, grocery, counter and meal checks. The retail test covers 281 unique sample meshes. The counter test checks 243 ingredient placements and 117 reduced index streams. The drink test covers 24, 60 and 144 Hz simulation.
- Rebuilt the hidden-face mask, lamp depth, reach, penumbra, irradiance, contact shading, apartment lighting and nine room reflection captures. Verified the mask against the contributing meshes. The structural test found zero lost samples in 5,549,977 checks across 192 frames.
- Inspection renders use the WebGL game with matched framing and weather. Close-ups use a tighter projection to check the materials. The interaction replay covered the filter cup, soup and canteen with 36 hand draws using precompiled programs. These checks sample representative viewpoints. They cannot certify every possible camera angle or lighting condition.
- The offline game built identically twice. During the pass the packaged desktop presentation test passed 132 probes across eight changes, and the portrait route passed 84. All 70 surfaces uploaded. Both boots reached 18 MiB of decoded image data awaiting upload and ended with none pending. The presentation harness uses a DOM simulator and a WebGL 2 context. The packaged boot runs preceded the final distance changes for food. We reran the affected geometry, visibility and camera checks after those changes.
- The comparison gallery contains 33 paired 1024 × 576 game captures. The control test cycled through all 66 JPEGs and verified the version buttons, split, next, previous and wraparound. The gallery includes close crops as well as ordinary views. The gallery uses the final storefront, food and kitchen renders. The held items and apartment detail use captures from before the last distance refinements. The four apartment checks were rendered after refreshing the apartment lighting. On 13 matched close-ups checked again after distance optimization, the mean absolute change in JPEG colour levels per image was at most 0.61 on a scale of 0 to 255.
- A dedicated test found 111 groups with both index streams. The groups hold 45,850 triangles in full detail and 21,432 at distance. It verifies that each reduced index still belongs to its own group after compaction and that close detail returns on approach. The new spoke and bottle reductions use the actual focal length in pixels. Each pan keeps its crust, sauce and cheese together through a change of detail. Toppings retain their own shorter visibility range. The near and far cutoffs differ to prevent toggling.
- The static mesh counts were checked after index compaction. The lighting bake and scene layout remain valid because distance selection only changes the runtime draw ranges.

## Paired route measurements

The two versions use the same cameras, inputs, warm-up path, graphics preset and weather per layout. Wall time includes the controller, rendering and a forced GPU finish. The software renderer is Mesa llvmpipe through ANGLE. It runs both graphics and simulation on CPU cores. The timing excludes audio, the browser compositor and asset downloads. Each comparison uses 108 measured frames per version on a six-stop route, or 96 per version on the focused follow-up. The results are useful for relative cost and draw counts. Means include all samples. **Stable 60 FPS on hardware remains unverified.** The 16.67 ms frame budget does not follow from the fixed simulation rate. The peak process RSS includes software graphics allocations and the test runner.

On the six-stop runs, v44 used 65.6 MiB less peak process memory in landscape and 75.6 MiB less in portrait. Both registered one more shader program, fewer than one additional draw on average and no extra render pass. The smaller mesh buffers and the additional texture allocation are separate from the peak process measurements.

**Performance parity remains open.** Mean frame time rose 8.7% in landscape and 4.5% in portrait. Both 95th percentiles rose. The slowest portrait frame improved while the slowest landscape frame became longer. Individual stops were variable, particularly the bodega in portrait. The short portrait bodega sequence averaged 46.4% longer despite only one additional draw per frame. These timings include stalls in the software driver. They do not isolate the cause of a specific stall.

An intermediate build shared the bottle distance rule with the pizza trays. The final version keeps each crust joined to its cheese and sauce and selects the pan detail separately. At the pizza window on the short landscape route this reduced submitted triangles from 39,869 to 37,870 per frame, compared with 35,263 in v43. All tables below compare v43 with the final version. The last table uses a longer approach and retreat at two counters.

On that follow-up the pizza window averaged 4.9% less time per frame and the bodega 10.6% more. Combined, the median and 95th percentile improved, the mean rose 2.4% and process peak rose 10.1 MiB. The test machine and the short observation windows limit how accurately any of these differences predict hardware performance.

### Landscape · Balanced · 416 × 234

| Route | v43 ms | v44 ms | Change | Draws per frame | Triangles per frame |
| --- | ---: | ---: | ---: | ---: | ---: |
| Orchard Pizza | 111.51 | 126.89 | +13.8% | 89.1 → 91.1 | 35,263 → 37,870 |
| Rooftop | 401.09 | 433.15 | +8.0% | 292.3 → 293.3 | 392,426 → 392,738 |
| Bodega | 156.55 | 182.67 | +16.7% | 66.2 → 67.2 | 47,413 → 48,061 |
| Café | 117.00 | 114.71 | -2.0% | 62.3 → 63.3 | 59,284 → 57,566 |
| Shelter | 165.09 | 185.68 | +12.5% | 128.6 → 129.3 | 93,180 → 98,810 |
| Workshop | 151.35 | 155.06 | +2.5% | 58.1 → 58.1 | 50,003 → 49,984 |
| All | 183.77 | 199.69 | +8.7% | 116.1 → 117.0 | 112,928 → 114,171 |

| Measurement | v43 | v44 |
| --- | ---: | ---: |
| Median, ms | 141.26 | 148.77 |
| 95th percentile, ms | 429.97 | 494.34 |
| Slowest sample, ms | 826.22 | 865.35 |
| Driver elapsed, ms | 180.58 | 196.53 |
| Controller, ms | 0.39 | 0.42 |
| Passes per frame | 7.35 | 7.35 |
| Peak process RSS, MiB | 1822.11 | 1756.48 |
| Retained array buffers, MiB | 74.56 | 74.53 |

### Portrait · Performance · 234 × 416

| Route | v43 ms | v44 ms | Change | Draws per frame | Triangles per frame |
| --- | ---: | ---: | ---: | ---: | ---: |
| Orchard Pizza | 136.71 | 147.06 | +7.6% | 76.6 → 78.8 | 25,445 → 28,652 |
| Rooftop | 301.64 | 291.66 | -3.3% | 283.8 → 283.8 | 303,672 → 303,702 |
| Bodega | 107.37 | 157.15 | +46.4% | 51.4 → 52.4 | 28,888 → 29,853 |
| Café | 128.00 | 146.65 | +14.6% | 59.1 → 60.1 | 39,645 → 38,465 |
| Shelter | 179.12 | 194.33 | +8.5% | 97.7 → 98.1 | 53,700 → 53,866 |
| Workshop | 161.19 | 123.08 | -23.6% | 54.9 → 54.9 | 30,648 → 30,683 |
| All | 169.01 | 176.66 | +4.5% | 103.9 → 104.7 | 80,333 → 80,870 |

| Measurement | v43 | v44 |
| --- | ---: | ---: |
| Median, ms | 132.24 | 157.61 |
| 95th percentile, ms | 346.99 | 370.97 |
| Slowest sample, ms | 833.25 | 554.21 |
| Driver elapsed, ms | 165.23 | 171.94 |
| Controller, ms | 0.44 | 0.85 |
| Passes per frame | 7.05 | 7.05 |
| Peak process RSS, MiB | 1777.02 | 1701.46 |
| Retained array buffers, MiB | 74.86 | 74.75 |

### Follow-up · Balanced · 48 frames per route

| Route | v43 ms | v44 ms | Change | Draws per frame | Triangles per frame |
| --- | ---: | ---: | ---: | ---: | ---: |
| Orchard Pizza | 139.15 | 132.30 | -4.9% | 89.5 → 91.5 | 34,939 → 38,432 |
| Bodega | 122.11 | 135.11 | +10.6% | 59.5 → 60.5 | 45,730 → 46,173 |
| All | 130.63 | 133.71 | +2.4% | 74.5 → 76.0 | 40,335 → 42,302 |

| Measurement | v43 | v44 |
| --- | ---: | ---: |
| Median, ms | 119.80 | 115.85 |
| 95th percentile, ms | 235.27 | 214.94 |
| Slowest sample, ms | 411.01 | 415.36 |
| Driver elapsed, ms | 127.14 | 129.75 |
| Controller, ms | 0.40 | 0.69 |
| Passes per frame | 7.44 | 7.44 |
| Peak process RSS, MiB | 1754.54 | 1764.63 |
| Retained array buffers, MiB | 87.46 | 87.54 |

## Reproduction

Use the dependencies in the project README with Node 24. Set `PAIR_DIST` to a copy of the v43 dist directory. The recorded run used a fixed 60 Hz simulation, 6 warm-up frames, 18 recorded frames per location, alternating processes and a return leg. Reproduce the timing run from the checkout root.

```sh
export LP_NUM_THREADS=3 GAME_QUEUE=1 WARM_LIGHTS=1 GPU_TIME=1 WARM=6 N=18
export VIEWS=012345 INTERIORS=1 DISTRICT_SWEEP=1 ROUND_TRIP=1 FOOD_ROUTE=1
W=416 H=234 Q=1 OUT=landscape.json node --expose-gc tests/camera-pair.cjs
W=234 H=416 Q=0 OUT=portrait.json node --expose-gc tests/camera-pair.cjs
W=416 H=234 Q=1 WARM=12 N=48 VIEWS=02 OUT=repeat.json node --expose-gc tests/camera-pair.cjs
```

The per-frame timings, settings and resource counts are in `tests/food-v44.json` in the source archive. For the close-up camera set run the command in the README. In a separate process run `GAME_QUEUE=1 WARM_RIG=1 ACTIONS=drink,soup,carry DEST=/tmp/held W=1024 Q=1 node --expose-gc tests/hands.cjs` to capture the first-person actions.
