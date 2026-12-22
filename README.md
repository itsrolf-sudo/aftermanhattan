# After Manhattan

A first-person walk through a fictional flooded Lower East Side. This is a compact WebGL 2 environment. The streets, buildings, shops and rooftops are in a single world. The reference images guided the scene design and are not embedded in the game.

## Playing

Use a current desktop browser with WebGL 2 and hardware acceleration. The separate `After-Manhattan.html` download includes the code, fonts, textures and audio and opens offline. To develop from this source archive, serve the dist directory through a static HTTP server with JavaScript module support. There is no build step. For example, run `python3 -m http.server 3000 --directory dist` and visit http://localhost:3000/.

The title opens over the Lower East Side. When loading is complete, choose Explore or press Enter to start from the dock. Select Controls or press H for the six viewpoints and settings. The number keys also work directly from the ready screen. Browsers that restrict autoplay wait for input before playing sound.

The opening camera moves slowly above the dock, then settles into the player’s view. The title and interface use live text and locally bundled fonts. The progress bar credits engine startup, 24 completed scene construction jobs, actual texture loads, controller initialization and the first rendered frame. On a fast load, the completed bar remains at 100% while the lettering finishes appearing.

The mouse controls the camera. Click and drag if your browser restricts pointer lock. Arrow keys also turn the camera.

Press H during play to pause and open the panel. The highlighted viewpoint and directions reflect your last chosen starting point. Tab and Shift + Tab move focus. Use the left and right arrows on a viewpoint or setting and Enter or Space to activate a focused control. The fullscreen icon appears beside Close when your browser supports it. Click Resume or press H to continue.

| Control | Action |
| --- | --- |
| WASD | Walk or swim |
| Shift | Run |
| C or Ctrl | Hold to crouch on land or dive while swimming |
| Space | Jump, mantle a low obstacle while moving toward it, pull up at an open dock edge, or hold to surface while swimming |
| E | Eat, drink, sleep, use a door or object, sit or stand, climb, descend or pull up |
| P | Raise or stow the field phone. Press E to turn the page |
| G | Put on or remove winter gloves |
| 1 / 2 / 3 / 4 / 5 / 6 | Start from the dock, rooftop lookout, bodega, Mercer Coffee, Orchard House or canal |
| R | Cycle through Dynamic, Rain, Storm, Clear, Scattered, Cloudy, Overcast and Fog |
| T | Switch between Cycle, Dawn, Day, Sunset and Night |
| H | Open controls, adjust motion, graphics, weather or time of day, toggle audio or enter fullscreen |
| F | Show frame rate, frame time, drawing resolution and active preset |
| Esc | Release the captured mouse and pause, or close an open panel |

Touch devices have a left movement stick, drag-to-look, a jump button and contextual interaction prompts. Tap the gear to open controls and settings. A desktop GPU is recommended.

A browser that exposes a standard gamepad also supports both sticks. Press a button to let the browser detect it, then release the controls. Press Start or A to play. Move with the left stick and look with the right. Hold L3 or the left trigger to run and B to crouch. Use A to jump and X to interact. Press Start to pause. The D-pad moves between rows and changes the selected setting. Press A to select or B to resume. Button names follow the Xbox layout. Some browsers require a click or keypress to enable sound.

The cyan marker indicates the object in reach. The prompt below it identifies the action. Amber text gives swimming guidance when no recovery point is within reach. The marker and prompt disappear automatically.

The interface is drawn with scaled SVG paths and CSS. The Performance preset reduces the panel effects, and the system reduced-motion preference disables transitions and freezes the opening view. The pause screen holds the last frame. There is no background blur or extra game render pass for the UI.

## Survival in v46

The three bars in the upper left show how much energy, food and water you have left. A full **Hunger** bar means you are well fed. Each bar turns amber at 27% and red at 12%. A brief flash shows what you restored. Time spent on the title, in the controls panel or away from the game does not drain your reserves.

- **Eat or drink** by looking at a serving within reach and pressing **E**, pressing **X** on a controller or tapping the prompt. Start at the bodega with **3**. Look for the cyan marker on the exact item. Work down a stack from the top. A portion leaves the world at pickup and each bite or sip restores part of its value. Hands lower automatically. The four most recent empty packages that could be set on clear ground can remain nearby. They cannot be consumed again.
- **Choose supplies** according to the trip. An apple gives 14 food and 9 water. A pizza slice gives 32 food and 2 water. Water restores 43 hydration. Coffee restores 16 hydration and 8 energy. The kitchen tap draws from a tank that starts with four servings, holds six and refills when it rains. Check the rooftop filter if the pump is off.
- **Sleep** at Orchard House with **5**. Follow the stairs by the kitchen to the clinic and bunks. Aim higher for the upper mattress. Your character sleeps for two to eight game hours depending on fatigue. Sleeping restores 12.5 energy per hour and costs 1.16 food and 1.38 water. The sky returns to Cycle as the hours pass.
- **Pace yourself.** Running, jumping, climbing and swimming increase demand. Rain costs energy outdoors and sunlight increases thirst. Sitting slows the drain. Below 30% in any reserve, sprint endurance, movement, breathing and balance gradually change. Exhaustion still lets you reach supplies, climb out of water and get back to bed.

The browser saves reserves, used portions, tank level and solar time locally for this site. Switching viewpoints keeps that progress. Closing the game midway through a meal spends the portion and retains only completed bites. A reload starts you at the dock. Separate browsers, devices and the standalone HTML have separate saves. When browser storage is unavailable, progress lasts for the current session.

The district uses a shared food table in `dist/survival.js`. Use `k.serving` to mark the visible geometry of a new portion, including its own labels and contact shadows. Keep fixed fixtures outside the callback. Link stacked products with `above`. Changing an item's type or placement can change its save ID. Run `node tests/survival.mjs`, `node tests/dining.mjs`, `node tests/refuge.mjs` and `node tests/survival-audio.mjs` to check saves, interaction reach, hand poses, sleep, weather and audio. See [survival checks](tests/survival-v46.md) for the test conditions.

## Rendering the food route in v45

The shop, shelter and street views reuse depth work for rigid surfaces. Curved fittings are checked against the main camera and canal reflection independently of the sun. The v44 models, recipes, textures, materials, distance thresholds and presets are unchanged. See the [v45 performance report](tests/performance-v45.md) for the comparison to v43 and v44.

Build a separate local test with `node tools/offline.cjs After-Manhattan-Device-Test.html --device`. Open the file in a hardware-accelerated browser, select **Run test**, and keep the window and orientation fixed. The test follows the six food stops four times per stop. It uses Balanced on devices with a fine primary pointer and Performance on coarse pointers, at the game's normal pixel limits. It reports browser frame intervals, including display refresh limits. Audio, menus and user input are outside this test. The ordinary build does not include it.

## Food and supplies in v44

Look through the Orchard Pizza window for the pepperoni pie and two slices, or compare the breakfast trays at Mercer Coffee with the orders in both deli cases. Visit the rooftop kitchen and Orchard House for the same ingredients in different stages of preparation. Use the filter tap and drink to see the water follow the enamel cup as it tips. Existing controls, doors and routes are unchanged.

The surfaces share one colour atlas and one matching packed map. The red and green channels describe the tangent slope and blue controls roughness. The renderer reconstructs the third normal component and uses the same daylight, lamp, contact and weather inputs as the rest of the district. Run `node tools/bake-food.cjs` to reproduce the WebP pair and `node tools/provisions.cjs` for the shelf graphics. The artwork master stays outside `dist`. Rebuild the lighting and visibility data below after any edits to the geometry. The apartment reuses some storage and kitchen meshes, so check its baked receivers too.

The [verification notes](tests/food-v44.md) cover scene budgets, graphics tests and the paired camera runs. Run `GAME_QUEUE=1 FOOD_DETAIL=1 DISTRICT_SWEEP=1 ENV_SHOTS=/tmp/counters W=1024 Q=1 node tests/renderer.cjs` for the inspection views. Use `FOOD_FOCUS=pie,rolls,supper,galley,crates` to select individual cameras.

## Hands and arm movement in v43

Try the bodega door, then climb the ladder beside it. Watch the free hand clear the bar before the next grip closes. At the top, one hand supports your weight while the other rotates onto the rail. Jump into the canal and switch from treading to swimming and diving. The stroke follows your pace and direction, and the skin holds a film of water when you surface.

At Orchard House, try the tap, spoon, canteen and workshop drawer. Each uses its own grip and wrist path. Open the phone while carrying the canteen to see the handoff. Walk, sprint, crouch or jump with empty hands for a clear view. **G** toggles gloves without changing the controls or the reach of an action.

The [v43 interaction report](tests/hands-v43.md) covers the contact checks, the limits of the rig and the measurements against v42.

## Rooms and storefronts in v42

At East Broadway, the counter now holds wrapped orders behind glass. Look for the rebuilt equipment at Mercer Coffee and a waistcoat being fitted in the vintage store window. The pizza shop, vintage store and laundry are still window displays. Their doors and collision volumes are unchanged. Follow the marks on the power equipment up through Orchard House to the greenhouse. Look closely at the wiring, repaired bedding and provisions in the camps. Inside 127 Orchard, the tenants left a stocked pantry, artwork and a patchwork quilt.

Window light is traced ahead of time through the actual openings and furniture, with one diffuse bounce. The response travels in the fourth channel of the existing district lighting texture. Weather and time of day modulate it at runtime. Local lights filter visibility across their depth samples, so a bright lamp on the other side of a wall stays occluded.

See the [v42 rendering checks](tests/interiors-v42.md) for the visual audit, frame times and memory measurements.

## Rendering and memory in v41

The main camera and canal reflection can skip offscreen geometry in landscape while keeping shared surfaces in the same order. Small fittings share existing lighting programs, and the loader releases temporary canvases for finished artwork earlier. The graphics settings and interaction controls are unchanged.

See the [v41 performance report](tests/performance-v41.md) for paired timings, peak memory, image checks and test limits. Press **F** during play to check performance on your device.

## First-person hands in v40

Look straight down while walking, running, crouching, or jumping. The view stays clear even at the steepest pitch. Equipping gloves changes the next visible hand pose. An item you deliberately carry stays in hand until you set it down or need that hand for something else.

Try the bodega door and the ladder beside it. At Orchard House, pick up the teal canteen, bring up the phone, then put the phone away. Try the kitchen tap, the soup bowl and the tool drawer upstairs. In the canal, turn, tread water, dive and pull up onto the dock. A palm entering the water drives a wake and a sound on the same side. Deep strokes make a quieter pull as the fingers load.

The [v40 interaction report](tests/hands-v40.md) covers reach limits, the dry camera checks, and paired desktop and portrait measurements.

## Interior and rooftop changes in v39

Select **2** for the roof, **3** for East Broadway, **4** for Mercer Coffee or **5** for Orchard House. Walk along the east dock to see the deli. Orchard Pizza, Second Hand and Spin Cycle are shop windows. Their signs, counter displays and equipment are visible from the boardwalk. Their doors remain closed.

- In Orchard House, compare the transfer on the chest to the notes by the bunks. Check the kitchen rota and the spare supplies on the workshop shelves. Try the power controls and look for daylight on the worn sofa and floor.
- On the roofs, look under the canopies at the patched fabric, ties, quilted rolls, kitchen equipment and water collection. Gusts move slack cables while the end mounts stay attached. The seating area by the greenhouse holds the growers’ ledger.
- At the two markets, compare the sealed, chilled shelves to the dry stock, then look down beside the till. At Mercer, look across the coffee grinder at the cups and the pastry cabinet. Reflections follow each shop's own walls.
- At 127 Orchard, follow the satin wear on the boards from the entrance to the kitchen. A weak moving return from the canal reaches the window recess.

The [v39 report](tests/interiors-v39.md) includes the measured costs and limits. To reproduce the 22 matched game views, run `GAME_QUEUE=1 ENV_SHOTS=/tmp/after W=960 Q=1 node tests/renderer.cjs`. Repeat with `DIST=/path/to/v38/dist` and another output folder for the previous release. The gallery uses the resulting JPEGs directly.

## Lighting and materials on the Lower East Side

At the dock, look up at the sash windows and awnings, then follow the left walkway to the bodega. The lettering, folds in the chip bags, drink labels and carton seams share a single print sheet. In Orchard House, compare the leather beside the stove with the canvas and paper at the workshop bench. Switch the main lights off to separate the window light from the pools of light under the fixtures.

Static contact shading is calculated offline against the street and room geometry. At load time the game checks the mesh positions and folds four bits per vertex into the existing linear vertex colours. The apartment keeps its separate lightmaps. A 512 × 1024 texture holds the finer shadows under furniture on four Orchard House levels, three shop floors and the arrival pier. The shader weights the sky and fixture channels separately as the weather, sun and power change. The pier only uses contact shading. The renderer needs no additional views for this lighting.

For paired frame timings, triangle counts, memory measurements and limitations, see the [district report](tests/courtyard.md).

## The carting route

Start at **Dock** (1). Follow the left walkway past the bodega. Look for the red **Supply** cart, then the bike rack and an open bin, then the green **Essex** dumpster. Crouch by the tied papers to read the flood edition of the East Side Press. The bundle is lashed down. The single loose sheets, bags, bottles and cans can move in gusts or fall into the canal. Try the same walk in rain. The walkways behind the buildings, the opposite bank and the refuge landing have other loads.

From the **Dive** view (6), swim towards the left curb and follow it under the dock. There is a second cart outside the bodega and a bicycle a little farther along. Signs, casters, ships’ ladders and fixtures are scenery. These props add no pickups or new controls.

The [prop report](tests/props.md) includes the measured cost of the new geometry, the camera locations and the limitations of the software renderer. The comparison is against version 27.

## The apartment at 127 Orchard

From the dock, take the left walkway past the bodega. Open the door at 127 Orchard with **E**. The Vegas’ apartment is off the hall by the mailboxes. On touch screens use the door prompt. The bedroom is behind the sofa. Try changing the time with **T** near the kitchen table to see the window light fade while the fixtures stay lit.

The October calendar, the refrigerator drawing, the Pier 36 tag and a clipped radio schedule tell parts of the same story. The bookcase doubles as a lending shelf. Look for the same woven stripe on the couch and bed, and seedlings near the window. Other residential windows show furnished recesses. The playable floor plan and the six starting views are unchanged.

## Pigeons

Press **2** and look down at the rooftop railing by the tomato plants. Stand still to watch a bird preen, blink or fluff its neck. Move closer to see the flock notice you and lift off in waves. From **1**, walk toward the edge of the dock. Follow the birds over the canal and look up at the cables between the buildings. Leave some room at the railing if you want birds to return.

The district has 61 rock pigeons and 80 places to perch. A few open spaces allow arrivals even when a group takes flight together. Each bird has its own timing, colouring, route and tolerance for an approaching player. A viewpoint change gives the birds time to look around before they react to movement. There is no new control or objective.

For sound, turn on ambient audio. Nearby coos and wing claps come from the birds themselves. The mixer reuses short sections of the district's field recordings and adds claw taps and feather rustle. The same acoustics that colour the shops and streets also filter these sounds indoors and underwater.

## Beneath the canal

Choose **Dive** or press **6** to tread water between the boardwalks. You can also use the timber launch, jump off an open edge or descend a water ladder. Swim forward as you descend to find the first yellow cab. Turn toward the sidewalk for a shopping cart and bicycle. Follow the painted lines past the bridge to the intersection and look for the submerged subway entrance on the left.

| Input | Descend | Ascend | Swim |
| --- | --- | --- | --- |
| Keyboard | Hold C or Ctrl | Hold Space | WASD and mouse |
| Standard gamepad | Hold B | Hold A | Both sticks |
| Touch | Hold ↓ | Hold ↑ | Left stick and drag to look |

Once underwater, aim up or down to steer a forward stroke. Releasing the controls lets you drift slowly upward. Swim out from under a platform before surfacing. Use E or the interaction prompt at a ladder or open dock edge. There is no oxygen timer. Camera movement and blur still follow the settings in Controls.

For the strongest shafts of sunlight choose Day and Clear or Scattered. At night a short-range dive light catches nearby lettering. The air above you grows muffled and the underwater mix follows the actual height of the waves. Listen for the creaking posts, trapped air near the wrecks and the change in breathing as you surface.

## Orchard House

Turn around from the starting dock and take either boardwalk toward the brick building at the end of the canal. Walk up the ramp, go around the ladder and turn toward the lamps beneath the canvas. Open the door with **E**, **X** on a standard controller or the action prompt on touch. To arrive in the common room, press **5** or choose **Shelter** under **H**.

Look at a nearby object to see what you can do. Use the switch just inside the entrance to control the house lights. The fire and the kitchen burner work independently. Heat the soup before tasting it at the table. Sit down on the upholstered furniture, then interact again or move to stand. Aim at a bunk to sleep. The game advances the clock according to missing energy and resumes the natural day and night cycle.

The desk beyond the lounge has a map. Interact with the central monitor to cycle through house systems, the entrance camera, the greenhouse camera and the map. Check the filter status here after changing it on the roof.

Follow the stairs by the kitchen. The short return at the far end of each landing takes you up to the next level. The clinic overlooks the commons. Repair benches, a reading room and sleeping quarters occupy the upper floors. The stairwell opens beside the greenhouse. Walk between the growing beds to reach the roof seating. Both elevated bridges lead back to the older rooftops. To use an exterior fire escape, climb from the porch and take the wall side of each landing to the next flight.

## Camera motion

Open controls with **H**, the touch gear or **Start** on a controller. The game saves **Camera motion** and **Motion blur** separately on this device when browser storage is available. Both default to Standard. With the system reduced-motion preference on, they default to Reduced and Off. Each explicit selection takes priority.

| Camera motion | Camera response |
| --- | --- |
| Off | Fixed aim and mount. Physical height changes, obstacle clearance and ladder alignment still apply. |
| Reduced | Light positional response with no added rotation, sprint widening or blur. |
| Low | Gentler weight shifts, turns and impact response. |
| Standard | Full shoulder movement, breathing, footing and impact response. |
| High | Stronger movement within the same clearance limits. |

**Motion blur** has three settings. Off closes the shutter effect entirely. Low halves the shutter interval. Standard lets the interval vary with light and turning speed. Camera motion Off and Reduced always suppress blur, sprint widening and the deep water-entry dip. Your blur preference remains saved when you switch back.

The controller integrates acceleration, gravity, climbing and contacts in steps of at most 12 ms. Critically damped springs follow the supporting foot, torso and head. Each foot contact drives compression, shoulder rotation and sound together, including individual stair treads and ladder rungs. The same surface map drives the mixer and mount. A 12 cm contact patch transfers pressure across plank seams. The pontoon and the hinged launch follow the moving deck. On land, impact speed and surface compliance control the depth and duration of landing compression.

The standing lens is about 1.67 m above level ground. On a 16:9 display the horizontal view starts near 99°. A sustained forward sprint on Standard gradually widens the vertical view by about 1.8°. Mouse and stick input turn the view immediately. Camera motion leaves jump height, travel speed and reach unchanged. If two actions are within 13.6 cm of the same distance, looking toward a handle or ladder can break the tie. The marker projects through the current lens, including the slight barrel correction in the antialiasing pass.

The lens shortens its forward reach near a wall, handle or ladder and eases back up after low beams. Clearance uses the game's collision shapes, including pilings and submerged ladders. Small decorative details can extend beyond their simplified colliders.

The existing depth pass reconstructs motion from the previous view and clips blur at depth changes. The center stays sharper than the edges. View cuts, abrupt turns, pauses and resizes reset the shutter. Loose props and particles have no separate motion vectors. A 25-point exposure meter samples the rendered scene up to 30 times per second. It adjusts by −0.39 to +0.43 stops, opening more slowly in shade than it closes in sun. It holds through lightning and brief immersion. The water reflection can reuse a projected capture longer when the player is high above the canal and the viewing angle changes slowly.

## Movement

### Hands and equipment

Start with bare hands. Press **G** or open **H → Gloves** to equip the lined leather gloves. On touch screens use the gear, then **Gloves**. The setting is available through the controller menu and persists on this device when browser storage is available.

Press **P**, tap the phone icon or press **D-pad Up** to raise the field phone on land. Use **E**, the on-screen prompt or gamepad **X** to cycle through the canal map, station readouts and field notes. The map follows your position. The station shows the current time, weather and four systems at Orchard House.

To try the grips, use **E** by the bodega door, then follow the same bank past the apartment building to the green Essex dumpster. At **Orchard House (5)** look for the teal canteen at the end of the dining table. Pick it up and press **E** again over clear, dry ground or a table. Changing viewpoints while carrying it returns it to the table. Upstairs in the workshop you can slide the red tool drawer and swing open the locker. The station, stove, cooker, tap and bowl have individual gestures.

At the Orchard House sink, use **Drink filtered water** to press the blue tap, lift the enamel cup and set it back on the drainboard. The rooftop filter must be running. Use **Taste the soup** at the dining table to try the spoon grip. Swim into the canal, dive and pull yourself onto a dock to see water coming off the palms.

The original interaction radii still apply to doors and house controls. Stand close and face the hardware for the best contact. At the outer edge of the prompt range the arm reaches only to its extension limit. The phone, canteen and tools use the existing visual quality settings.

### Climbing and jumping

Approach a ladder from either landing and press E or tap the interaction prompt. Look down during the climb to see the boots meet each rung. The camera aligns on approach and remains steerable. Each hand reaches for the side rail as it clears the last rung.

Move into a low crate and press Jump to mantle it if the landing and headroom are clear. A short input buffer also catches a jump pressed just before touching down. Hold crouch to move through a low gap. The player stays low until the ceiling clears.

## Finding your way

Take the left path past the flood pump. The first steel ladder is beside the bodega. Walk up the stairs, then return along the narrow wall-side passage at each landing. At the top, cross onto the roof and find the wooden stairs to the adjoining roof. A second working fire escape is across the canal. Twelve additional roof ladders are on the rear service walks.

The rooftop shortcut starts on a timber lookout beside the tomato planters. To get down, walk back under the canopy and go around the solar panels. Follow the aisle between the panels and the water tower to the ladder at the far parapet. The original rooftop camp above the bodega is accessible from the front fire escape.

The bodega opens onto the left walkway. Continue past it to enter the residential hallway and apartment. Use the deli door across the water on the right. Shuttered businesses are closed. If you fall in, swim to a ladder or an unrailed edge. The four viewpoint shortcuts are always available.

Follow the right waterfront past the deli to the floating pontoon, just before the bridge. Cross the small gangway and walk down the timber launch facing the canal. As the water deepens, the player's gait slows, the sound of the boots gives way to splashes, and the lens follows the waves. Swim back to the submerged end to walk back up.

Mercer Coffee is on the same bank as the deli, beyond the break between blocks. Look for the burnt orange awnings. Use the glass door, press 4 or choose Café from the controls panel. Look behind the bar for the boat crew’s supplies.

## Places to look closely

- Look at the shift log on the dock pump. Follow the amber lights across the bridges and behind the tenements. From the water you can see the dark tide band and foam on the piles.
- Compare the October 13 newspaper in the shops with the water shutoff notices. Follow the references to the roof distribution point. In the apartment, look for the Vega family’s Pier 36 tag.
- On the dock, turn left toward Orchard Pizza. Look up past the faded Katz Bros lettering to see the stone headers, sash tracks, curtains, and damage behind the fire escape.
- Climb the bodega fire escape and turn toward the awning on the roof. The camp has a curtained bunk, an improvised kitchen, a rain barrel and a rug-covered lounge. Crouch beside the newspaper to see the camp at seated height. The mechanical sheds are locked. Use the marked escape and rear ladders to move between levels.
- Press 3 to face the deli counter, fruit stand and stocked aisles. Follow the aisle to the rear storeroom. Turn around to see the cooler, cash register and glass door to the dock. The deli across the street has its own layout, counter and back room. The twelve closed businesses have their own displays and shuttered frontages.
- The two stores use 56 package designs and 16 different shelf tickets. The shelves mix cartons, cans, folded bags, bottles and jars at different heights and angles.
- At Mercer Coffee, follow the line from the grinder and twin portafilters to the pastry case and wash station. The window bar looks into the same street you can walk along outside. Check the supply notices and the emergency charging point.
- Visit the three rooftop kitchens. Look for a tomato preserving station, a moka pot and a frying pan. The improvised work surfaces, stoves, water systems and food stores vary by camp.
- Visit the apartment off the residential hallway for letters, personal belongings and repairs to the wood floor.

## Weather and time of day

The default Dynamic mode opens with a passing squall. To watch the first lightning strike, look between the tenements toward the spire for about 11 seconds after starting. For an on-demand storm, press R twice from Dynamic, or open the controls panel and choose Storm under Weather. On touch screens, use the gear. Rain brings showers without lightning. Clear disperses the clouds and lets puddles recede. Switch back to Dynamic to follow the moving fronts again.

For a long view of the changing sky, start on the rooftop with **2**. Use **H** or the gear to choose **Scattered** under **Weather** and **Sunset** under **Time of day**, then resume. Watch the skyline and the water, then try **Overcast** from the same spot. Clouds gather before rain and disperse gradually after it. Fog gathers close to the water. The controls select a destination, so allow several seconds for the scene to settle after each change. A paused game waits until you resume.

The canal keeps a live reflection camera. When rain and wind break up fine reflected detail, the renderer can reduce the size of the reflection texture. Close glints, water motion and individual impact rings keep their normal resolution. The thresholds for reducing and restoring reflection size differ so a changing breeze does not continually reallocate textures.

The default **Cycle** starts around 12:40 local solar time. Each second of play advances one minute, for a full day in 24 minutes. **T** selects a fixed time or resumes the cycle from the current hour. The solar clock takes the shorter path to a selected time, even when reversing direction partway through a transition. A fixed time holds the lighting angle while the weather and water keep moving. The orbit is staged for the canal sightlines and does not model a particular date.

Lightning can produce brief changes in brightness. The system reduced-motion preference softens each flash into a diffuse pulse. Only Dynamic and Storm can trigger new lightning.

The same clock drives clouds, gusts, rain, water impact rings and thunder. The sky darkens as the volume fills. The return stroke lights nearby surfaces, the atmosphere and the canal mirror. Thunder travels from the strike at 343 m/s. The simulation continues with sound disabled and freezes while paused. Surface moisture, runoff and standing water have separate drying times. Footfalls pick up moisture outdoors.

The rain renderer uses one instanced draw for the falling drops and splash spray. Up to 1,296 nearby candidate impacts use the same positions, arrival times and waves as the canal shader. A height texture covers the playable district at 12.5 cm intervals. It keeps rain off covered areas and provides a shared exposure test for materials and footsteps. It approximates roofs and shelters, so a narrow gap or overhanging edge can differ from the drawn mesh. Shallow pools use the existing sky and street captures plus local lights. The main canal keeps its own mirrored camera. Rain does not alter the navigable flood depth.

## Listening in the district

Start with headphones and turn slowly toward the pilings. The current, the two banks, drain outlets and individual impacts come from different positions. Step onto the left walkway and listen for plank flex, then climb the bodega ladder. On the roof, compare the wind at the parapet with the wind beneath the central tarp. In the bodega, face away from the chiller and close the street door. The controls panel's audio switch mutes the whole scene.

The sound library includes 336 edited cues, including 21 for food, drink, hunger and sleep. The browser streams the broad wind layer when it supports media routing. Other recordings decode in parallel with scene construction. The offline download embeds everything. If the browser blocks playback, interact with the title to release the audio context. Audio loading never gates movement. A missing bank leaves the other layers playable.

- The patch of water beneath the lens controls immersion. A hard landing in deep water can briefly submerge the camera and muffle the sound as the view passes through the surface. Hold C or Ctrl to dive and Space to rise.
- The actual buoyancy solver reports contact speeds, sliding speed, body mass and water uptake. Wave crests at pilings, the moving pontoon and visible drain drops drive additional sounds. Static furnishings, birds, loose metal and similar background details use spatial sound events. They do not acquire new rigid bodies.
- Contact sounds use foot position, support material, landing velocity, stance, moisture, rung spacing and the swing of each working door. Some small debris, rugs and puddles use mapped areas within an existing floor collider.
- Wind exposure uses local building obstructions, roof height, doors and 22 awnings and canopies. Rain sounds follow nearby glass, paving, wood, water, canvas and metal. Isolated drips continue after rainfall.
- Nearby voices use headphone spatialization. Distant voices use simpler directional panning. Filtered paths through room partitions, doors and floors approximate absorption. The bodega, deli, café and apartment have different diffusion tails derived from their dimensions and finishes. Three early reflections follow the listener across the canal and between the facades.
- The mixer refreshes at roughly 30 Hz while player contacts fire immediately. It allocates up to 12 continuous regions and 21 transients plus two slots for release fades. The compact budget is 8, 13 and 2. HRTF processing is limited to 11 or 5 sources, respectively. The streamed wind sits outside these budgets. The reverb buses, filters and spatial processing slots are shared or reused. Loop transitions are prepared in place in decoded audio.

Run `node tests/acoustics.mjs` for doors, overhead cover, weather, simulated stream failure and release checks. For a stereo capture, install the optional `node-web-audio-api@2.3.0` test dependency and run `node tests/audio.mjs tour.wav` on Node 24. The saved excerpt goes from the dock through the fire escape, rooftop and store to the canal. Additional checks cover immersion, resurfacing, muting, reactivation, jumping, stance changes and other surfaces. They are excluded from the excerpt.

The v46 offline audio test decoded 336 regions without errors. The route peaked at 30 active slots out of 35. It simulates 60 steps per second and excludes the native audio thread, GPU work and rendering. The survival recordings share the same spatial mixer and use the existing low-pass filter as the eyes close. Their source credits are in `dist/SURVIVAL.txt`.

See `dist/CREDITS.txt` and the sound bank notices in `dist` for recording sources, contributors, edits and license terms. The offline version includes these notices in the HTML source.

## Rendering and scope

The simulation covers 16 tenements, the multi-storey Orchard House shelter, five accessible buildings and connected canal paths. The surrounding city uses exterior models and two distant layers of relief cards. Block spacing and the distance to the skyline are compressed to frame the original sightlines. Some fire escapes are fixed architectural detail.

The renderer uses scanned surface maps, shadow-mapped sunlight, a moving three-dimensional cloud density field, shadow-sampled atmospheric scattering, screen-space ambient occlusion and a mirrored camera for the water. Refraction uses an estimate of water depth. The physics model uses a finite wave sum with buoyancy probes, drag and approximate collisions. Web Audio places edited recordings in the 3D scene.

The sixteen main buildings and the opposing service walls have recessed sash openings. The upper flats are shallow dressed recesses behind the windows. Enterable rooms have their own geometry directly behind the glass. On High, nearby glass refracts a copy of the scene using the pane thickness and two air/glass interfaces. Other settings preserve transparency without the extra copy. Window reflections combine a static two-bank capture of the actual street with the current sky and ripples. The large canal surface uses a separate live reflection camera.

The brick, wood, concrete, plaster, iron and roof surfaces sample scanned normal maps and packed cavity, roughness and metalness data. Close views get a second normal scale in Balanced and High. Mineral deposits and darkened, damp material follow a common flood level. The water has receded below the store floors. Reflected light near the windows, lamp scatter and the pattern of light cast onto the floor are approximations.

The cloud renderer samples an evolving volume above the canal. A 64³ texture stores the broad shape, two scales of cellular noise and fine turbulence. The low broken deck and the taller convective bodies have separate profiles, velocities, wind shear and lift. High, thin cirrus uses a less expensive sheared ice layer. The ray marcher varies step length and erosion detail with distance, stops at high opacity and takes additional samples toward the light to estimate self-shadowing. Diffuse scattering and forward highlights are approximations.

An octahedral sky map stores opacity, direct and diffuse scattering, and height. Its full sizes are 512², 768² and 1216² for Performance, Balanced and High. The frame loop updates strips in a third buffer while the two complete buffers are sampled with wind compensation and edge-aware blending. Sustained slow frames reduce the internal size to keep the sky evolving. The initial sky is computed at loading. A turn or camera cut immediately samples the existing hemisphere. For fast weather or clock changes the most recent cloud shape and self-shadow estimate can trail the simulation by a few seconds.

A separate 192² transmission map uses the same cloud density along the current light direction. It updates in four strips with a blend between complete projections. The air pass samples both this map and the building shadow map to place sun shafts. The renderer resolves mist, ambient occlusion and shaft light together using scene depth. Illumination, rain, the live canal mirror, glass and shallow pools share solar, lunar and weather coefficients. The moon follows a simplified opposite orbit. There is one shadow-casting celestial light at a time.

Desktop starts in Balanced. Touch devices start in Auto. Auto targets 60 FPS by adjusting resolution and reflection cost. Press F or enable Frame rate in the controls to see FPS, mean frame time and P95. P95 reports the 95th percentile of the last 240 active frame intervals, or the samples since the last reset if fewer. At 60 Hz a steady reading is about 16.7 ms. Resizing, pausing or hiding the game resets the sample window. The meter uses browser frame timestamps and does not wait for the GPU. Performance, Balanced and High are fixed presets. High uses up to a 4096-pixel shadow map and a 1776-pixel-wide reflection. The mirror reuses projected reflection data between refreshes. Waves, surface glints and buoyancy update every frame. A faster turn or a change of viewpoint forces a fresh reflection.

Large street textures use a bounded queue during startup. Each slot handles one image through its first texture upload. Touch devices have two slots and desktop has four. The texture keeps its full mip chain. Temporary mesh buffers transfer ownership when the browser supports it. Rusted iron and worn enamel share a shader program with a separate finish setting for each material. The hand and door shaders compile against the same linear scene target used in gameplay, so the first grip can reuse them.

In portrait mode, dense groups of rigid triangles receive a second visibility test for the eye and the reflection separately. These smaller ranges share the original level of detail and leave the full caster list available for shadows. See [frame-time and memory checks](tests/pacing.md) for the comparison with version 32.

For climbing, swimming and quiet turns, the canal renderer can prepare stationary surfaces up to three frames early. The previous image stays available while the new colour and depth buffers fill. The renderer adds moving objects and glass on the scheduled refresh frame. Hard turns, flashes and changes of viewpoint can interrupt this work. Reflections above 1.2 million pixels use the original full update to bound extra memory. The surface mesh keeps the same wave detail and submits only the grid bands that can meet the view. The renderer uploads the visible indices from offset zero so graphics adapters that ignore source offsets retain the correct water coverage. Shop interiors and elevated climbs reuse the existing opaque depth draw. The submerged street is shaded after the wrecks and curbs in front of it.

During a door swing a small GPU tile stores the stationary shadow behind the moving door. It resets when the sun map changes. See [frame pacing and test instructions](tests/frame-pacing.md) and the [per-frame samples](tests/frame-pacing.json) for the three paired comparisons with versions 30 and 31.

Orchard House now draws a single layer of depth from the visible solid furnishings before shading. The sun renderer normally spreads static work over seven frames, updates the door's swept area during a swing and swaps complete maps with their matching light matrices. Water and glass can reuse one full-size refraction buffer. For measurements, memory tradeoffs and the test commands, see [Shelter performance](tests/shelter-performance.md).

The ceramic tile maps derive edge wear, normal and roughness from the same relief. The shared print sheets carry pricing, coffee labels, route maps, packaging and handwritten notices. Smaller props use simpler collisions than their visible silhouettes.

Room mesh data is constructed in stages during loading. The active scene selects nearby batches, tests their visibility through the storefronts and updates only the changed index ranges. Beyond 54 metres a room switches to one mesh built from its original walls, floor and large fittings. The full room returns at 52 metres. Performance mode can release one distant geometry buffer set per frame beyond 66 metres. The CPU retains arrays for these rooms so the browser can upload them again, even offline. Permanent batches can release their static vertex arrays after upload. A lost graphics context requires reloading the game.

For lower geometry cost, the renderer groups details by size and location. It packs the faces seen only by the player, those seen by both cameras, and those seen only in reflection into consecutive ranges of one index buffer. Shadow updates also retain offscreen casters. Reflected light from masonry and window glass is approximate. This real-time prototype uses simplified collisions and fluids. Actual frame rate depends on hardware, display resolution and browser.

The street and the three roof levels have separate contact shadows in a shared four-channel map. This preserves shadows under furniture that is off screen. Neighboring surfaces pick up different wet highlights from the carved grain, masonry joints and exposed metal. The glass and wet-surface atlas was captured again after the façade changes.

### Orchard Street and the flooded crossings

From the starting landing, look down at the planks, then follow the left bank past the bodega. Both banks have distinct signs, notices and repairs. The street lamps, traffic heads and crossing displays are unpowered. Their lenses and signs can still reflect the sky and lightning. The separate string lights, shop fixtures and shelter lights still work.

Loose objects keep their own position when the player moves away. They wake in gusts and respond to deck seams, ramps and nearby obstacles. Once in the canal, the same objects follow the wave field. Newsprint takes on water, cans ride lower as water enters their openings and capped bottles stay buoyant. The simulation uses approximate shapes and local water impulses. Stay through a gust or select Storm for stronger wind.

The new cues use the positional mixer and the recordings credited in `dist/LITTER.txt`. Run `node tests/litter.mjs`, `node tests/litter-art.mjs` and `node tests/litter-audio.mjs` for dock motion, rendering budgets and spatial sound. After changing street obstacles, run `node tools/bake-rat-routes.mjs` and repeat the navigation and audio walkthroughs. See [Street and waterfront measurements](tests/streets.md) for the paired results and limits of the tests.

### Light, shelter and materials

At night, walk toward the bodega and look past the display case at the back counter. In Orchard House, face the upper rail from the common room and switch off the main circuit. The fire, lanterns and table candles have separate power. See the [lighting checks](tests/lighting.md) for test results, performance and limitations. The [portrait performance report](tests/portrait-v36.md) covers the revised light grid, memory and route timing.

The main view, surveillance cameras and canal reflection all use the same district grid. Each one-metre cell lists the lamps that can reach it, including the soft edge of every shadow. The shader uses each surface's position to find its lights, then evaluates distance falloff, surface orientation and occlusion. A separate two-metre grid supplies reflected bulb highlights and backlit rain. The room furniture can stream out while the luminous meshes retain the window, floor and frustum tests. Static apartment surfaces use their existing high-resolution light sheet.

The geometry contributes to a static three-dimensional light field with 2.16 million cells spaced 40 cm apart. Thirty-two directional sweeps estimate how much sky reaches each cell. A separate local diffusion calculation estimates enclosure and the spread of light from 145 fixtures, with additional contributions from small bulb strings. The three channels share a single WebP containing 60 horizontal slices. Two filtered samples interpolate the field at each shaded surface. A small offset along the face normal helps stop light passing through thin walls.

The sun, moving cloud shadows, storm light, local fixtures, exposure and material response remain dynamic. The sun-facing bank determines how much warm light returns from the brick across the street. The shader approximates the shape of shop windows for secondary light. The shadow camera handles direct light through the actual openings. A nine-sample filter softens shadow edges with distance. The existing atmospheric pass concentrates more of its samples near indoor windows and uses the cloud transmission map for distant sunbeams. The light field and reflection atlas do not include movable objects. Travelling shadows, fine details below the probe resolution, and multiple reflections are approximate.

The painted hardware and camp canvas use separate 512 × 512 sets of albedo, normal and packed cavity, roughness and metalness maps. Each uses a different area of its texture according to its placement. Cylinders use circumference, cap diameter and slant length for the finish. The commercial floors share a chipped ceramic surface with local grime, patches and threshold wear. Geometry is still batched by material and area. Long-lived detail ranges use a 27 cm margin to reduce flicker near a visibility threshold. The canal surface uses the view direction and visible range to reduce the grid submitted for shading.

### Manhattan beyond the canal

From the dock, follow the canal toward the faceted glass crown of One World Trade Center. On the roof, turn back toward the opposite end of the waterway to see the Empire State Building, the Chrysler Building and One Vanderbilt. The other four modelled landmarks are 3 World Trade Center, the Woolworth Building, 70 Pine Street and 56 Leonard. They are hand-shaped interpretations. The neighbourhood is fictional and the perspective is compressed. The towers provide orientation and cannot be entered.

The 60 closest buildings use the original service wall locations. They include separate parapets, stair galleries, balcony rails, relief grilles, chimneys, roof tanks and access houses. Along the water, look for high-water deposits, delivery notices, evacuation paint, the ice works and a thread warehouse. Beyond those walls, 374 sites have independent frontage schedules, floor counts, setbacks and roof plant. Eight special sites break the roofline. The layout is fixed across visits and does not consume additional random numbers from the water or gameplay systems.

Eight surface families share two mipmapped sheets. One provides masonry, glazing, trim, curtain and fixture colours at 64 pixels per bay. The other stores two tangent normal components and a glass mask at 32 pixels per bay. The shader samples derivatives before wrapping each tile. The most distant window highlights, relief and illuminated rooms soften as their projected area shrinks. The nearest skyline faces receive the existing sun shadow texture. Farther away a 512² height map estimates solar occlusion and neighbouring roof reflections. This map and the live sky are approximations of the light reaching each facade. Each clock and weather preset uses the same sky buffers in the primary and canal cameras.

Two outer arcs add 296 folded silhouettes with real parallax. Features too small to model are printed on the surface. Geometry for them is static and instanced. Only the visible sectors are packed into one draw per camera. The two arcs remain fixed as the player moves, which avoids an abrupt switch from solid geometry to a flat billboard. Their scale and detail are intended for the playable district. The new buildings have no simulated interiors or additional physics. The existing layout, interaction triggers and controller are unchanged.

### Submerged streets and lighting

The asphalt is 5.85 m below the mean water surface. The new foundations, pilings and sunken windows share the original coordinates of the buildings above. The shop basements are sealed displays. The ten vehicles have collision hulls and trapped air sources. Drift, wake, clothing, camera and audio follow the same swimming state.

A back-facing draw shares the displaced surface mesh. It uses the opaque image from the same camera for refraction and internal reflections, falling back to a scattering colour when the reflected scene is outside the screen. A projected wave-focusing texture drives moving caustics. The existing low-resolution atmospheric pass integrates 6, 11 or 16 samples through the shadowed water column. The final lens pass handles absorption by wavelength, the near-plane waterline and droplets. These are real-time approximations.

Visibility cells suppress the detailed bed from above and skip the planar mirror below the surface. Reeds, floating refuse, sediment, spray and bubbles use bounded instance buffers. The game loads the street with the rest of the district so diving requires no network requests or scene changes.

## Building residential interiors

All playable apartments use the residential branch of `interior.js`. It calls `flat-kitchen.js`, `flat-joinery.js`, `flat-textiles.js` and `residential.js` in apartment-local metres. Hard surfaces use shared walnut, plaster, enamel, iron and tile materials. The couch, quilt, pillows and throws are folded meshes with panel-relative weave coordinates. Static geometry is grouped by material and indexed by position, facing and detail range. The rug shares its map with the shelter. The upper façades use ten shallow room scenes from `window-flats.js`.

Large planar faces have individual lightmap rectangles. Rounded or gathered surfaces sample the same texture once per vertex. The 1536 × 1536 lossless map stores fixture irradiance, sky irradiance and local visibility. The first two channels include one diffuse bounce. The shader relights the sky contribution with the district daylight, weather and lightning. Specular reflections use the three new box-projected captures of the galley, sitting room and bedroom. The circulating sun still uses its live shadow map. The fixed lighting bake excludes door movement and characters. Moving occlusion relies on the sun map and the screen-space contact pass.

The renderer tests the entire cell against solid partitions and projects the exterior through the sashes and the hall entrance. It retains a margin for camera travel. The mirror is skipped only for a fully enclosed view. Opaque depth coverage uses original large triangles. The existing distance bands, simplified exterior shells and staggered GPU eviction apply to the apartment.

For a new apartment, use the same builder and supply its own bake name in `city.js`. An unbaked address keeps dynamic lighting. Arrange the household pieces and keep the original collision records where the route stays the same. Update the local emitters in `tools/flat-trace.cpp` and the specular fixture and room bounds in `flat-light.js` and `room-light.js` for the new address. Add matching capture positions in `tools/bake-rooms.cjs`. Check the front openings in `visibility.js` if altering the window wall. Those bounds are specific to 127 Orchard. A change to static geometry, batch ordering, receivers or emitters requires a new lighting bake. Recheck the geometry fingerprint in `tests/flats.mjs` after inspecting the result. Current checks and timings are in [the apartment report](tests/flats.md).

Rebuild the shipped apartment with Node 24, the optional dependencies below, a C++17 compiler and FFmpeg with lossless WebP support. Run from the checkout root. The solver uses four threads by default. `FLAT_THREADS` changes the count and `FLAT_FAST=1` produces a draft.

```sh
node tools/flat-surfaces.cjs
work=$(mktemp -d)
g++ -std=c++17 -pthread -O3 tools/flat-trace.cpp -o "$work/trace"
node tools/bake-flat.mjs "$work" "$work/trace" orchard-flat
ROOM_ATLAS=dist/assets/room-returns.webp W=192 Q=2 node tests/renderer.cjs
node tests/flats.mjs
```

## Source and checks

The dock meshes live in `salvage.js`, `carting.js`, `freight.js`, `market-cart.js`, `bike.js`, `street.js` and `docks.js`. The dive layer shares the new finishes through `submerged-props.js`. A course list in `turnings.js` determines which rings make the distant silhouette. The two index sets share positions, vertex shading, seam vertices and UVs. Preserve both sides of a cavity in that list. Mark moving geometry separately from the rigid coverage surfaces used by `interior-depth.js`.

With Node 24 and `@napi-rs/canvas` available, use `node tools/prop-surfaces.cjs` for the four material sets and `node tools/wharf.cjs` for the label sheet. The press uses a halftone of the existing street reflection capture. Its layout comes from `dist/wharf.js`. The older numbered crate stencils occupy the lower-right corner. Rebuild the contact and window fields together after changing the rigid geometry, using the lighting commands below. The generated WebPs are already in the release.

Run `node tests/props.mjs` to check the printed regions, texture channels, probe rays into the bins, and each distance transition. Set `PROPS=1 PAIR_DIST=/path/to/version27/dist` for the exact layout comparison in `tests/district.mjs` and the rattle, collision and placement comparison in `tests/props.mjs`. The renderer also accepts `PROPS=1` for four exterior walking routes. Leave it unset for the standard tour.

- `manhattan.js` places the skyline. `landmarks.js` builds the towers, `perimeter.js` dresses the service streets, and `skyline.js` lights the outer blocks and instances the horizon.
- Run `node tools/frontages.cjs` to regenerate the colour and relief WebPs. Run `node tests/skyline.mjs` for parcel, texture, normal and horizon coverage checks. Both use the same optional canvas dependency as the benchmark.
- `world.js` sets up the scene and validation cameras. `main.js` handles game state, input and render timing.
- `boot.js` loads the title before the renderer. `title.js` coordinates progress, controls and camera handoff. `title-art.js` and `title.css` draw and animate the frame and typography. `sound.js` mixes the opening cues into gameplay audio.
- `ui.js` handles UI events and projects nearby actions through the camera. `panel.js`, `instruments.js` and `interface.css` define the three responsive layouts, vector artwork and interaction states.
- `kit.js` creates and batches meshes. `visibility.js` culls groups of static details. `city.js` places the buildings.
- `facade.js`, `glazing.js`, `stores.js` and `shop-display.js` build the tenements and commercial frontages. `interior.js`, `shopwork.js` and `goods.js` build and stock the rooms. `mercer.js` builds the café, `residential.js` dresses the apartment and `ceramic.js` generates the tile material.
- `docks.js`, `access.js`, `rooftop.js`, `roofworks.js` and `camp.js` build the canal walks, mechanical equipment and camps.
- `storm.js` tracks the weather. `celestial.js` drives the clock and lighting. `cloud-volume.js`, `sky.js` and `skylight.js` define the density, cache and illumination of the sky.
- `light.js`, `water.js`, `rain.js`, `player.js` and `sound.js` implement light transport, precipitation, water, traversal and audio.
- `motion.js` calculates rung positions and handoffs. `climb-body.js` poses the hands, boots and clothing in world space. `contact.js` bakes floor contacts.
- `anatomy.js` builds the shared hand surface and joint palettes. `skin.js` handles skin and nails, with two maps from `tools/skin.cjs`. Run `node tools/hand-relief.cjs` to bake the joint relief and glove panels into one 512 × 512 atlas. The atlas depends on the bind dimensions in `anatomy.js`. `manipulation.js` owns action timing, `handle.js` and `handling.js` provide hardware anchors, and `phone.js` builds the phone and display.
- Run `node tests/anatomy.mjs`, `node tests/handles.mjs` and `node tests/handling.mjs` for grip and action checks. Run `node tests/hand-shape.mjs`, `node tests/grip-paths.mjs` and `node tests/swim-hands.mjs` for the version 37 contact and water checks. See [version 37 measurements](tests/hands-v37.md), [earlier glove checks](tests/gloves.md) and [the original interaction profile](tests/hands.md).
- Run `node tests/context-hands.mjs` for dry movement and palm cues, `node tests/tactile.mjs` for the phone and canteen, `node tests/dermis.mjs` for nail placement and joint blending, and `node tests/aquatic.mjs` for swim entry and obstacle clearance.
- Run `node tests/pose-palette.mjs` for the exact hand-transform comparison. Run `node --expose-gc tests/view-route.mjs` for moving-camera visibility checks and the district heap sample. For paired interaction tests, `GAME_QUEUE=1` uses the game’s bounded texture upload path on both builds. Set `EXACT=1` to require equal action-end pixels, triangle counts, draw counts and passes. See [version 38 memory and timing results](tests/performance-v38.md).
- `body-camera.js` implements the mount, `footing.js` samples contact surfaces, and `gamepad.js` reads standard controllers.
- Run `node tests/camera.mjs` for movement across six frame rates, five intensity settings, aim response, stair timing, wall clearance and a round trip into the canal. Run `node tests/lens-clearance.mjs` for wall, ceiling, door, ladder, piling and water recovery checks. Run `node tests/footing.mjs` for plank and water samples and `node tests/gamepad.mjs` for simulated controller input and disconnects.
- Run `node tests/motion.mjs` to check jumps at 20–144 Hz, crouch clearance, mantling, water exits and the actual hand and boot transforms on both directions of all 34 ladders.
- Run `node tests/weather.mjs` for synchronized rain and thunder, weather selection, particle and lightning budgets, shelter coverage, drying and mute recovery.
- Run `node tests/routes.mjs` with Node 24 or newer to check finite vertex positions, index ranges, door proportions, thresholds, the camera starting positions, fire escapes, interior routes, roof links, ladders and water recovery. These controller tests use the production geometry with a stub for the 2D painting API. Run `node tests/visibility.mjs` to check the shared geometry ranges against the eye, mirror and shadow views.
- To run the interface checks or rebuild the standalone game, install the optional dependencies with `npm install --no-save --package-lock=false jsdom@26.1.0 esbuild@0.25.2`. Run `node tests/interface.mjs` to check menu layouts, focus, control updates and HUD projection. Run `node tools/offline.cjs` to write `After-Manhattan.html` to the current directory.
- See `dist/CREDITS.txt` and `dist/THREE-LICENSE.txt` for asset sources and licensing.

### Pigeon checks

The flock uses three instanced mesh levels and a lower-detail reflection batch. Each bird has one row in a shared pose texture. Wings interpolate between folded and deployed feather positions, with separate left and right shoulder and wrist transforms. The neck sheen changes with viewing direction. `tools/bake-plumage.cjs` rebuilds the vane texture using `@napi-rs/canvas`. It is already included in the game.

Run these from the project root with Node 24 or later.

| Command | Coverage |
| --- | --- |
| `node tests/pigeon-model.mjs` | Mesh indices, scale, normals, 200 joint poses, culling, reflection layer and detail budgets |
| `node tests/roosts.mjs` | Foot contact and feather clearance against the district's surfaces |
| `node tests/pigeon-wires.mjs` | Cable deflection, toe anchors, bulb alignment and recoil at several frame rates |
| `node tests/pigeon-brain.mjs` | Route clearance, launch timing, landing, occlusion, inactivity and three minutes of simulated crossing flights |
| `node tests/pigeon-audio.mjs` | Recorded starts, sound placement, interrupted calls, echoes and voice limits. Requires `node-web-audio-api`. |

Flight paths use hand-placed departure and arrival points, then curves inside the clear air over the canal. Changes to the canopy, railing, roofline or lamp strings should be checked against `roosts.js` and `pigeon-flight.js`. The collision checks sample a flight envelope and distances between birds. They do not compute individual feather collisions.

### Diving checks

- Run `node tests/dive.mjs` to verify controls, depth, currents, collision hulls and access to all 16 water ladders.
- Run `node tests/dive-audio.mjs` to check the sound transition, exhalation timing and voice management. The optional `tests/audio.mjs` tour renders through the actual audio mixer.
- Run `IMMERSION=1 W=288 node tests/renderer.cjs` to check both surface crossings, the underside in clear, storm and fog conditions on each graphics tier, and lens drainage.
- Set `VIEWS=5` in the benchmark to swim underwater after a controlled descent. View indices in the benchmark start at zero. See [the dive measurements](tests/dive-profile.json).

### Visiting the bodega and Orchard House

Press **3** for the bodega. The price cards, prepared sandwiches, layered produce and scratched refrigerator doors share the original store layout. The stainless counter, tiles and convex mirror reflect the shop through a parallax-corrected capture. Its shape changes with the viewing direction. The reflected furnishings are static, so moving doors and wildlife can differ from the live room.

Press **5** for Orchard House. Follow the windows past the stove and bookcase to the radio desk. Try the cooker, switch the lights, change the video feed and take the return stairs up to the repair shop and the private bunks. Outside light, animated dust, candle flames, the firebox, cup steam and the hanging fabric respond independently. Walk around the cooler grille and try the stove and lights with headphones to hear the directional and thermal changes.

The building shell, mezzanine and furnishings use separate visibility bounds. Opaque stock and furniture go first in the depth buffer. Floor occlusion tests use the area of the real slabs and leave the stair openings clear. Reflections and shadow casters have separate visibility tests.

The [interior profile](tests/interiors.md) reports paired traversal times, resources and rendering checks against version 23. The [individual samples](tests/interiors-profile.json) include CPU time and WebGL elapsed queries. A fixed simulation step of 1/60 second does not measure display FPS.

### Reproducing the rendering benchmark

The optional Node test uses ANGLE with WebGL 2 and a canvas adapter. In a development checkout, run `npm install --no-save --package-lock=false esbuild@0.25.2 node-gles-webgl2@0.5.2 @napi-rs/canvas@0.1.100`. None of these test dependencies are needed to play.

Use Node 24 or newer with the same optional dependencies to rebuild district assets. The shipped files are already baked.

Run `node tools/frontages.cjs` to regenerate the shopfront plates. After editing the static geometry, rebuild the mesh and floor lighting with a C++17 compiler, then verify that the new mesh signatures match. The bake samples geometry, so material changes alone do not require a new bake. Keep the trace output outside the distribution directory.

```sh
work=$(mktemp -d)
node tools/bake-insets.mjs
node tools/bake-insets.mjs --check
g++ -O3 -std=c++17 -pthread tools/courtyard.cpp -o "$work/trace"
node tools/bake-courtyard.mjs "$work"
g++ -O3 -std=c++17 -pthread tools/lamp-depth.cpp -o "$work/lamps"
node tools/bake-lamps.mjs "$work"
node tools/bake-reach.mjs
node tools/bake-light.mjs "$work"
node tests/fixtures.mjs
node tests/courtyard.mjs
```

The inset bake finds hidden triangles inside opaque boxes and the inscribed volumes of capped columns, pipes and tapers in the same scene section. It excludes moving cables, alpha materials, alternate topology and the independently charted apartment. A box crossing the waterline cannot hide a triangle in this calculation because the reflection clips the bottom of the box. The check reconstructs the original primitive ranges and compares retained indices and positions. Run it before the contact and lamp bakes. Use `node tests/structure.mjs` to compare culled and complete structural depth for both cameras.

To recreate the new interior textures, run `node tools/bake-tile.cjs`, `node tools/hall-textiles.cjs`, `node tools/provisions.cjs` and `node tools/loft-art.cjs` from the repository root. After baking the lighting and any changed apartment receivers, run `ROOM_ATLAS=dist/assets/room-returns.webp W=192 Q=2 node tests/renderer.cjs`. This renders nine six-face room captures with border padding for the roughness mip levels, with the previous reflection gain set to zero. Rebuild the atlas when the furniture layout changes.

For testing, `node tests/indoor-audio.mjs` checks the compressor and shelter ambience. `STABILITY=1 ROOMS=1 W=264 node tests/renderer.cjs` includes 27 additional cameras at each quality setting, with daylight, night storms and a foggy dawn on emergency power. `INTERIORS=1` in the paired timing test fixes both cameras to the same two clear walking routes and rejects blocked runs.

1. Run `node tools/surfaces.cjs` to regenerate cotton duck and worn enamel.
2. After changing solid geometry or changing the order, placement or reach of a lamp, rebuild both lamp depth and indirect light with the commands above. The reach mask keeps every direction that can transmit light through the filtered shadow map. The indirect bake records sky visibility, local enclosure and light from fixtures. It uses the game geometry and a stubbed painting context.
3. Run `node tests/district.mjs` to check the atlas, material channels and layout. Set `PAIR_DIST=/path/to/version14/dist` for exact comparisons of walls, floors, ramps, ladders, doors, pilings, lights, shelters and the placement seed.
4. After changing the street layout, run `REFLECTION_ATLAS=dist/assets/canyon.webp Q=2 node tests/renderer.cjs` from the project root to rebuild the two rows of window reflections. This command uses the same optional test dependencies and captures eight tiles from the world with glass reflections disabled.

Run `OUT=run.json node tests/renderer.cjs` for the three original starts. Set `VIEWS=0123` to include Mercer Coffee in a standalone run. Set `WEATHER=storm` to precondition the simulation for a downpour, or `WEATHER=clear` for the dry reference. Each weather setting is available by its lowercase name. To compare revisions, set `DIST` to the older build’s dist folder for the baseline and save its result with `OUT=before.json`. Then run `BASE=before.json OUT=after.json node tests/renderer.cjs`. Comparison mode uses the original starting positions for both runs. The simulation advances at fixed 1/60-second steps while actual draw time is measured with GPU synchronization.

Run `OPTICS=1 WEATHER=clear W=384 node tests/renderer.cjs` to check sprint projection, immersion, shutter resets, blur controls and the exposure response on a walk through the bodega doorway. Meter readbacks force a driver wait, so the optics test is separate from timing runs.

### Checking for black frames

The renderer queues viewport changes and resizes the display only after composing a complete frame offscreen. [Frame stability results](tests/frame-stability.md) include the reproduction on version 22, render checks and comparison runs.

- Run `STABILITY=1 W=320 node tests/renderer.cjs` to check every pass, force a failed attachment, verify recovery and compare consecutive frame brightness. The test covers all six starts, all weather modes and all three graphics tiers.
- Add `jsdom@26.1.0` to the optional dependencies above. Run `node tools/offline.cjs /tmp/after.html` and `node tests/presentation.cjs /tmp/after.html` to exercise the packaged game's actual animation loop during adaptive scaling, minimization, fullscreen, pause and resize events. The native driver has a fixed surface, so the test emulates WebGL's clear on each canvas dimension write.
- The paired renderer benchmark records the final RGBA image hash for each viewpoint after timing. Compare matching cameras on the same driver and graphics settings.

### Checking the atmosphere

With the optional rendering dependencies installed, run the following commands from the project root.

- `W=288 FULL=1 OUT=qa.json node tests/atmosphere.cjs` exercises the eight weather settings, five clock modes, seven camera directions and three graphics tiers. The seven views cover the four playable starts, the horizon, the zenith and the direction of the sun or moon. Each group settles the simulation for 45 seconds before rendering. Set `SHOTS=qa` to keep the images. Omit `FULL=1` for a 40-case smoke test. Both paths force a complete sky refresh when changing presets and include extra frames for stability checks.
- `Q=1 N=321 OUT=motion.json node tests/sky-motion.cjs` samples two cameras and the projected cloud shadow every frame as the sky changes. Repeat with `Q=0` and `Q=2` for the other tiers. Use `ADAPT=1 Q=1 N=481 node tests/sky-motion.cjs` to test changing frame intervals and buffer sizes. The test uses the actual sky shaders and a fixed metering gain. It checks for large local and average changes, stalled animation and growth in renderer resource counts once all the buffers are in use. These tests read pixels back to the CPU, so use `renderer.cjs` for frame timings.

### Current movement and environment measurements

See [the earlier rendering profile](tests/performance.md) for the comparison with version 8. Run with `--expose-gc` for retained memory measurements. The optional `GPU_TIME=1` setting uses the WebGL 2 elapsed-time extension. Use the same setting for both revisions.

### Earlier environment measurements

Before the weather update, a matched run on Mesa llvmpipe using four software rendering threads produced the following results. Both runs used Balanced at 512 × 288, eight warmup frames followed by 24 measured moving frames per view.

| Metric | Previous release | Environment upgrade |
| --- | ---: | ---: |
| Mean frame time | 156.13 ms | 149.02 ms |
| 95th-percentile frame time | 238.57 ms | 213.72 ms |
| Mean draw calls per frame | 327 | 309 |
| Mean triangles per frame | 450,222 | 381,100 |

These timings include the extra rendering passes. They exclude asset loading, shader warmup, browser compositing and audio. This measures the change in software rendering cost. Hardware frame rates remain unverified.

## Weather rendering check

These are the results from one matched run on the cloud CPU renderer using ANGLE and Mesa llvmpipe with four threads. All three starting routes used Balanced at 512 × 288 with six warmup frames and 16 measured frames each. The storm was already raining heavily at the start of the test. The timing window excludes shader warmup, audio and compositing.

| Build | Mean frame | 95th percentile | Mean draw calls | Mean passes |
| --- | ---: | ---: | ---: | ---: |
| Version 7 | 171.02 ms | 255.07 ms | 304.50 | 6.58 |
| Dynamic | 163.02 ms | 261.60 ms | 305.50 | 6.58 |
| Storm | 169.67 ms | 245.28 ms | 304.67 | 6.54 |

The storm's longest measured frame took 389.85 ms. Software timings vary between runs. During overcast conditions the renderer skips direct sun shafts and refreshes the cloud shadow map less often. A visible lightning strike can add an instanced draw and force an early refresh of the existing mirror. Use the in-game meter on a hardware-accelerated device to check the 16.7 ms target.


### Body camera rendering check

The same four-thread ANGLE and Mesa llvmpipe software renderer ran the previous release and the camera update at 576 × 324, Balanced, with dynamic weather. Each viewpoint had ten warmup frames and 30 measured frames. The simulation advanced at 60 Hz while the renderer ran at its actual speed.

| Measurement | Previous release | Body camera |
| --- | ---: | ---: |
| Mean controller time | 0.14 ms | 0.15 ms |
| Mean full frame | 162.56 ms | 157.47 ms |
| 95th-percentile full frame | 244.13 ms | 224.17 ms |
| Draw calls per frame | 287.14 | 293.50 |
| Triangles per frame | 344,602 | 351,676 |

These are individual runs. Small timing differences can be noise. The wider view submits more triangles and the exposure reading uses a 1 × 1 target. Both tests exclude startup, browser compositing and audio. Real desktop and mobile GPU frame rates remain unverified. Press F during play to check the frame time on your device.

### District rendering check

The environment update was compared with version 11, commit `a9e539aa0fa74ae2d3559e3751207995149ed33f`. The [recorded samples](tests/environment-profile.json) use ANGLE with Mesa llvmpipe, four threads, Balanced at 576 × 324, seeded dynamic weather and 60 simulation steps per second. Each original viewpoint had ten warmup frames followed by thirty measured frames. The timing includes a wait for rendering to complete. Startup, warmup, sound and browser compositing are excluded.

| Route | Version 11 mean | Updated mean | Version 11 p95 | Updated p95 |
| --- | ---: | ---: | ---: | ---: |
| Dock | 210.59 ms | 184.72 ms | 296.37 ms | 253.08 ms |
| Rooftop | 171.67 ms | 168.55 ms | 240.67 ms | 251.58 ms |
| Bodega | 190.70 ms | 141.81 ms | 296.50 ms | 207.92 ms |
| All 90 frames | 190.99 ms | 165.03 ms | 285.68 ms | 251.58 ms |

Mean draw calls increased from 293.5 to 299.8. Average submitted triangles increased from 351,676 to 364,700. The largest increase was on the rooftop at 9.8%. That route also had a 4.5% higher 95th-percentile frame time. The rendering test passed 124 GL checks per build. The café is new and has no earlier route for comparison.

These timings are from individual runs on a software renderer. They can vary with host load. No hardware frame rate is inferred. The 60 FPS target remains device dependent. For a repeat run, set `LP_NUM_THREADS=4 W=576 Q=1 WARM=10 N=30 GPU_TIME=1` when running the comparison described above.

### Volumetric weather checks

The [rendering checks](tests/atmosphere-checks.json) cover all 840 combinations at 288 × 162. All 1,717 graphics error checks passed. This full matrix was taken before tuning the rainy-weather reflection resolution. At that test size both implementations use the same 288-pixel minimum reflection width. A second pass on the final build at 640 × 360 passed all 40 weather and time combinations across a rotation of cameras and graphics settings, with 117 graphics checks. Luminance entries give each frame’s mean and standard deviation on a 0–255 scale. The temporal probes cover 321 frames on each graphics tier, plus 481 frames with varying frame intervals. In the latter run the Balanced sky cache switched between 768, 576 and 432 pixels per side. The steady-state object counts held across buffer rotations. These checks can catch a blank frame, a large discontinuity or a growing pool of live resources within the sample. They cannot rule out subtler artifacts or long-session leaks.

The [before and after timings](tests/atmosphere-profile.json) compare the published version 12, commit `8a4023c138a5d5eb24e4ec911f67f0eccda2dd5e`, with this update. Both builds used the same four routes and the opening Dynamic weather. Each route ran ten warmup frames and thirty measured frames in each of two independent runs per build. The table combines the two runs, with p95 calculated from the pooled frame times. To repeat, use `LP_NUM_THREADS=4 VIEWS=0123 W=576 Q=1 WARM=10 N=30 GPU_TIME=1` with the benchmark commands above and Node's `--expose-gc` flag. The simulation advances at 60 Hz. The table gives real elapsed milliseconds per frame including a graphics completion wait.

| Route | Version 12 mean | Updated mean | Version 12 p95 | Updated p95 |
| --- | ---: | ---: | ---: | ---: |
| Dock | 176.81 | 164.42 | 242.72 | 243.55 |
| Rooftop | 160.88 | 157.90 | 222.92 | 207.03 |
| Bodega | 146.60 | 134.27 | 201.26 | 214.22 |
| Mercer Coffee | 89.42 | 80.46 | 103.77 | 97.13 |
| All 240 frames | 143.43 | 134.26 | 226.12 | 213.14 |

Mean WebGL elapsed time from the timer extension went from 142.70 to 133.38 ms. Process CPU time across all threads went from 411.13 to 405.51 ms per frame. Mean draw calls went from 256.53 to 256.58. Each run completed 165 graphics checks. The updated shaders used at most 12 active samplers in the measured routes. The updated build had 127 renderer textures, compared with 126 before.

The overall mean improved by 6.4% and the overall 95th percentile improved by 5.7%. Slow frames still occurred. On the dock and in the bodega the 95th percentile went up, and the slowest measured frame across all views went from 270.16 ms to 377.77 ms.

The paired tests ran on ANGLE with Mesa llvmpipe. Rendering runs on the CPU here, so the WebGL timer and CPU results overlap. The timings exclude startup, shader warmup, audio and browser compositing. They are sensitive to host load. Checking 60 FPS on a specific phone or desktop requires a hardware-accelerated browser on that device. Press **F** in play to see the measured frame interval.

### Stabilized camera checks

The [camera timings](tests/camera-profile.json) compare version 13, commit `e065620a149d9887852f8f6f85f29c56ff8c9052`, with the stabilized camera. Both ran twice on the same four routes in opening Dynamic weather. Each run included ten warmup frames and 30 measured frames per route. Repeat with `LP_NUM_THREADS=4 VIEWS=0123 W=576 Q=1 WARM=10 N=30 GPU_TIME=1` and `node --expose-gc tests/renderer.cjs` as described above. The table shows elapsed time per frame, including a graphics completion wait. Each 95th percentile uses the individual samples from both runs.

| Route | Version 13 mean | Updated mean | Version 13 p95 | Updated p95 |
| --- | ---: | ---: | ---: | ---: |
| Dock | 166.93 ms | 180.19 ms | 252.58 ms | 285.59 ms |
| Rooftop | 143.55 ms | 157.34 ms | 183.95 ms | 212.44 ms |
| Bodega | 129.83 ms | 147.50 ms | 199.80 ms | 235.92 ms |
| Mercer Coffee | 76.41 ms | 83.11 ms | 91.44 ms | 103.48 ms |
| All 240 frames | 129.18 ms | 142.04 ms | 203.87 ms | 238.71 ms |

Mean player update time went from 0.185 to 0.239 ms. The camera uses the existing depth, exposure and film targets. Average render passes went from 7.95 to 7.41 per frame. Tighter camera bounds and reflection reuse reduced average draw calls from 256.58 to 245.57 and submitted triangles from 308,866 to 293,553. The slowest frame went from 331.60 to 316.57 ms. All four runs passed 165 graphics checks each. The number of textures, geometries and shader programs stayed the same.

The two new standalone runs differed substantially in elapsed time (124.52 and 159.55 ms per frame). A second test launched both versions side by side and rendered one frame at a time, alternating which version went first. This gives each build similar exposure to changes in host load. The synchronization happens outside the timing window. The longer routes and two active contexts make this a separate comparison.

Run `PAIR_DIST=/path/to/previous/dist LP_NUM_THREADS=4 VIEWS=0123 W=576 Q=1 WARM=10 N=60 GPU_TIME=1 OUT=paired.json node --expose-gc tests/camera-pair.cjs`. This requires enough memory to hold two copies of the game. Each version completed 285 graphics checks across the four routes with 240 timed frames. CPU time sums all threads, including the software graphics driver.

| Alternating frames | Mean ms | p95 ms | CPU ms | Controller ms | Passes | Calls | Triangles |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Version 13 | 159.89 | 249.13 | 439.50 | 0.166 | 7.96 | 256.52 | 307,703.19 |
| Stabilized | 155.66 | 243.31 | 430.20 | 0.221 | 7.41 | 244.67 | 292,207.69 |

In the separate 185-frame optics check the vertical field of view increased from 67° to 68.61° during a short sprint. The camera dipped under the water for eight frames at 30 simulation steps per second, reaching 18 cm below the surface. Exposure correction increased from +0.064 to +0.299 stops during the bodega test. The largest change after turning toward the interior was under 0.008 stops per frame.

These timings use ANGLE and Mesa llvmpipe on four CPU threads. The tests exclude loading, browser compositing and audio. The host load varies and software rendering is slower than real time. The simulation advances at 60 Hz in the timing tests. They cannot verify a sustained 60 FPS on a desktop or phone.

### District lighting and materials measurements

The [before and after timings](tests/district-profile.json) compare version 14 (`5bc7ff34a6df50b458558e8c11e91672f644a6d4`) to the updated district. Both builds ran on the same four routes at 576 × 324 on Balanced in Dynamic weather, with ten warmup frames per route. The paired test alternated which build drew first. Each build supplied 48 timed frames per route. Times include waiting for graphics completion.

| Route | Previous mean | Updated mean | Previous p95 | Updated p95 |
| --- | ---: | ---: | ---: | ---: |
| Dock | 199.43 ms | 198.84 ms | 287.02 ms | 284.73 ms |
| Rooftop | 151.61 ms | 153.75 ms | 199.29 ms | 209.72 ms |
| Bodega | 143.01 ms | 144.79 ms | 206.77 ms | 202.83 ms |
| Mercer Coffee | 83.16 ms | 74.71 ms | 107.04 ms | 95.03 ms |
| All 192 frames per build | 144.30 ms | 143.02 ms | 242.96 ms | 229.15 ms |

Mean process CPU time per frame fell from 399.81 to 392.16 ms across all threads. WebGL timer queries averaged 143.26 and 141.98 ms, with 192 valid queries and 237 graphics checks per build. Mean controller time fell from 0.233 to 0.204 ms. Submitted triangles fell from 295,928 to 253,382 per frame, draw calls from 247.16 to 246.27, and average passes held at 7.42. The café accounts for most of the time saved. Rooftop and bodega mean times increased slightly. Host variance is large enough that the small overall change should be treated as roughly even.

In the paired run, city construction took 10.76 and 10.92 seconds and asset decoding took 1.03 and 1.00 seconds. Peak resident process memory rose from 2,055,436 to 2,101,720 KiB. The renderer reported 322 then 319 geometries, 127 then 129 textures, 61 then 63 programs and a peak of 12 then 13 samplers. The static geometry buffers grew by 102,372 bytes. The generated atlas area decreased by 655,360 texels.

A separate single-process run used 40 frames per route and passed 205 graphics checks per build. Mean time went from 141.99 to 134.50 ms, p95 from 215.51 to 188.57 ms and peak resident memory from 2,681,276 to 2,614,156 KiB. The slowest frame increased from 350.34 to 382.58 ms.

Reproduce the comparisons with the optional dependencies above. Set `PAIR_DIST` to the previous release's dist folder.

```sh
export LP_NUM_THREADS=4 W=576 Q=1 VIEWS=0123 WARM=10 GPU_TIME=1
N=40 DIST="$PAIR_DIST" OUT=baseline.json node --expose-gc tests/renderer.cjs
N=40 BASE=baseline.json OUT=release.json node --expose-gc tests/renderer.cjs
N=48 PAIR_DIST="$PAIR_DIST" OUT=paired.json node --expose-gc tests/camera-pair.cjs
```

The [environment checks](tests/district-checks.json) include 40 weather and time combinations, 321 frames of adaptive sky updates and the 185-frame optics test. The largest single exposure adjustment measured in the doorway sequence stayed below 0.008 stops. The layout comparison matched all tested placement and collision signatures.

These profiling runs use ANGLE and Mesa llvmpipe. The software driver runs on CPU threads, so CPU time overlaps the WebGL timer. The tests advance the simulation at 60 Hz and exclude browser compositing, network transfer, audio and initial shader compilation. Physical GPU timing, mobile thermal performance, long-session stability and sustained 60 FPS still need testing on target hardware.

### Skyline measurements

The [skyline timings](tests/skyline-profile.json) compare the previous release (`59f42d5235fc63c1a923322d1c342ab8ea2ad73c`) and this release with identical routes, inputs, weather and camera settings. Use the district benchmark commands above with the previous dist folder in `PAIR_DIST`. The paired runs alternate drawing order to reduce the impact of changes in host load. Each build drew 48 timed frames per route following ten warmups at 576 × 324 on Balanced. Time includes waiting for graphics completion.

| Route | Previous mean | Updated mean | Previous p95 | Updated p95 |
| --- | ---: | ---: | ---: | ---: |
| Dock | 188.00 ms | 192.86 ms | 284.60 ms | 313.61 ms |
| Rooftop | 163.30 ms | 158.27 ms | 224.83 ms | 206.02 ms |
| Bodega | 156.71 ms | 158.83 ms | 217.99 ms | 232.77 ms |
| Mercer Coffee | 79.26 ms | 80.86 ms | 101.09 ms | 104.04 ms |
| All 192 frames per build | 146.82 ms | 147.70 ms | 229.10 ms | 243.99 ms |

The average frame cost rose 0.6% and the 95th percentile rose 6.5%. The roof was faster. The other three routes cost slightly more, especially the slowest frames on the dock. Worst measured frame time rose from 330.37 to 400.45 ms. Controller time averaged 0.253 then 0.234 ms, CPU process time 404.54 then 405.70 ms, and WebGL timer queries 145.64 then 146.54 ms. Both completed 192 timer queries and 237 graphics checks. Submitted triangles fell from 253,382 to 251,060, while average draw calls were nearly equal at 246.27 and 246.26. Both used 7.42 passes per frame.

The full static scene gained 814,232 geometry bytes. The paired run reported 319 geometries in each version, 129 then 130 textures, 63 then 64 programs and a peak of 13 active samplers. Asset decoding took 1.12 then 1.11 seconds, and world construction took 8.01 then 7.98 seconds. Paired peak resident memory rose from 2,052,320 to 2,064,604 KiB. The total size of the files served from dist grew by 664,472 bytes. The comparison gallery and captures are separate from the game.

Separate single-process runs of 40 frames per route gave mean times of 145.01 and 135.58 ms and p95 times of 221.32 and 210.87 ms. Each completed 205 graphics checks. The difference between the two experiments is larger than the paired mean change. Treat small timing differences as uncertain. ANGLE used Mesa llvmpipe with four CPU threads. The graphics timer overlaps CPU time. The tests exclude audio, browser compositing, download time and shader warmup. A 60 Hz simulation step does not establish a 60 FPS hardware frame rate. Test in a hardware-accelerated browser with **F** for the actual display rate.

`node tests/skyline.mjs` checks all 442 footprints, the materials and the active subsets over 432 camera selections. It also checks that 11,745 on-screen projections from above the roofs stay present when the two cameras share the horizon buffer. `SKYLINE_SHOTS=shots W=1600 Q=2 node tests/renderer.cjs` captures the 16 matched views. Set `DIST` to repeat on a previous release. Two are aerial surveys. The remaining cameras sample the playable space. The district comparison also preserved the wall, floor, ramp, door, ladder, piling, light, shelter and random sequence signatures.

### Checking structural visibility

Version 16 read missing start and end coordinates from closed storefront colliders. That allowed a single shop to hide surfaces across an open street. The renderer now derives both endpoints from the centre and half-length of the collider and joins only touching solids. The rear walls of the four accessible rooms remain part of the exterior when viewed from the service walks. Distance limits still apply to small details. The camera's clipping plane controls the structural range.

The main and reflected views share one index buffer. Both account for the movement allowed between visibility updates, and the mirror uses the same overscan as the water shader. Submerged foundations cannot hide objects above the reflection clip. Either view can initiate a shadow refresh without dropping off-screen casters. The fog pass uses the depth at each pixel to integrate a ground layer up to 33 metres high. Only the drift in density is reconstructed at reduced resolution. The sky has its own scattering model, selected by clear depth.

Use the same Node and native WebGL dependencies as the rendering benchmark. The [rendering profile](tests/rendering-profile.json) records these checks against version 16, commit `176e94362e4feb66910a1567b4d4ccb7ea2d684f`.

- `node tests/visibility.mjs` checks shuttered and glazed shops, exposed street openings, the waterline, shadow refreshes, detail thresholds and the far plane.
- `SWEEP=1 node tests/structure.mjs` samples 672 camera poses and 1,312 direct and reflected views. At each pose it compares the nearest opaque structural depth with a reference that retains the full structural mesh. The 160 × 160 sample grid uses the actual projection for each aspect ratio. The test also casts 216 rays against the full and distant meshes of the four accessible rooms. Set `DIST` to the older dist directory to reproduce the regression.
- Of 19,988,141 comparable depth samples, 1,469,970 were missing or too far away in version 16. The corrected build lost zero. With `HARDWARE=1 SWEEP=1` a second run included the complete triangles behind the masked metalwork textures and lost zero of 20,011,722 samples. This extra test checks visibility of the truss and railing meshes. It does not simulate each texture cutout.
- `STREETS=1 W=256 OUT=streets.json node tests/atmosphere.cjs` renders 14 views under all eight weather settings, five clock modes and three graphics tiers. It checks for blank frames, shader and framebuffer errors, resource stability at rest and excess contrast on the far roofline in fog. Set `SHOTS` to a directory to save the images.
- `STRUCTURE_SHOTS=shots W=1440 Q=2 node tests/renderer.cjs` captures 14 detailed views for comparison. Repeat with the previous build in `DIST` and a different output directory. The last view is an elevated survey.

All 1,680 cases, 3,397 graphics checks and three steady camera probes passed. The contrast check sampled the east crossing under thick fog in all 15 combinations of graphics tier and clock mode. The skyline test covered 11,745 visible projections. No geometry or texture files were added to the game. The static buffers retained 962,478 triangles and 52,999,078 bytes. The district comparison matched the previous layout for walls, floors, ramps, doors, ladders, pilings, lights, shelters and placement seed.

The paired performance test uses ANGLE and Mesa llvmpipe with four CPU threads, Balanced graphics at 576 × 324 and seeded dynamic weather. Run `PAIR_DIST=/path/to/version16/dist W=576 Q=1 N=48 WARM=10 LP_NUM_THREADS=4 GPU_TIME=1 VIEWS=0123 OUT=paired.json node tests/camera-pair.cjs` twice with separate output files. The renderer alternates the order of the two builds. Each route contributes 48 timed frames per run after ten warmup frames. The table pools both runs and computes each 95th percentile from the individual frame times, including the wait for graphics completion.

| Route | v16 mean | Updated mean | v16 p95 | Updated p95 |
| --- | ---: | ---: | ---: | ---: |
| Dock | 187.82 ms | 186.38 ms | 288.16 ms | 277.23 ms |
| Rooftop | 166.73 ms | 167.66 ms | 241.96 ms | 248.10 ms |
| Bodega | 153.43 ms | 154.21 ms | 229.27 ms | 232.25 ms |
| Café | 84.98 ms | 79.99 ms | 119.72 ms | 122.28 ms |
| All 384 frames per build | 148.24 ms | 147.06 ms | 241.76 ms | 248.10 ms |

The mean fell 0.8% and the 95th percentile rose 2.6%. Draw calls averaged 246.26 before and 225.22 after, with 7.42 render passes per frame in both versions. The average number of submitted triangles fell from 251,060 to 247,915. The renderer registered 319 geometries and 130 textures in each build. Complete static files grew by 3,524 bytes.

The software renderer varies with host load. The measurements exclude shader warmup, audio, network time and browser compositing. The simulation runs at a fixed 60 Hz. Actual frame rate on desktop and mobile GPUs was not measured. The managed browser preview timed out. The separate offline checks used a DOM adapter and a native WebGL context for touch, keyboard and controller input.

### Street wildlife and the waterfront

On the starting dock, look down toward the leading edge of the boards, between the life ring and the radio crate. Stay quiet to see a rat sniff, raise its head or turn. Walk closer or take a running step to startle it. More animals forage near the shops. At the bodega, check the floor beside the counter. Ambient sound controls both the location recordings and the animals.

Rats can cross the fixed decking and enter the shops through open doors. `tools/bake-rat-routes.mjs` samples static triangle heights, checks overhead cover and records clearance in 5 cm cells. A packed field takes roughly 107 KB on disk and 2.23 MB decoded. Runtime checks use moving door panels, the other animals, the player, the actual plank rises and the low bridge ramp. The animal routes cover the fixed docks, street-level walkways, crossing and interiors. They exclude the moving launch, ladders, flooded channels and upper stories. An opening must fit the conservative body envelope. Sliding along a door uses its exact panel clearance first. When a leaf presses an animal into a corner the solver can still move it to the nearest free cell.

Each of the fifteen home ranges retains its own random stream and behavior state. Nearby animals listen for the player's actual footfalls and react to their speed, stance and landing impulse. They can investigate, groom, stand up, take shelter or sprint. The animator advances each stride from the distance traveled. Planted paws stay in world coordinates. The skinned spine supplies moving hip and shoulder anchors to the legs. The tail uses a damped chain with twelve collision-constrained links. The nearest coat mesh adds 2,750 tapered hairs over directionally combed colour and relief maps. Run `node tools/rat-pelt.cjs` with the canvas dependency to build both maps. The 21 animal sounds are synthesized in memory and routed through the district's directional mixer.

Between two and four rigs can be visible, depending on graphics quality. The three mesh resolutions share a coat material. Pose updates slow with distance, off-screen contacts stay audible and distant animals sleep. The rigs receive shadows, weather lighting and the water reflection pass. A soft local contact patch follows the body instead of leaving a moving silhouette in the cached shadow map.

The district update added brick piers, stone returns, updated grilles and eight ghost signs. Inside, look for the produce scale, paper order rail, ticketed ferry counter, pressed booth backs, co-op supplies and breakfast table. The roof watch has a fog bell and radio. The kitchens have different cookware and handwritten provisions. Repairs on the waterfront include damaged board ends, replacement hardware, a loaded pontoon, and branded flotsam with directional wakes.

Lighting and material changes include roughness variation, light returned from facing brickwork and windows, softer distant penumbrae, and contact sampling in metres. A pair of signed bytes stores the distances to the edges of each rectangular face. The shader rounds the light response according to the thickness of the wood, metal, stone or cloth. Detail range follows the drawing buffer's angular resolution. Structural geometry retains its previous visibility rules. The indirect light volume and storefront reflections were regenerated with the completed district.

### Checking this update

Rebuild the navigation field after moving structural geometry with `node tools/bake-rat-routes.mjs`. Use the dependencies in the previous testing sections and run these tests from the source directory.

- `node tests/rat-routes.mjs` checks all home positions, 278 routes, the store doorway, floor materials, shallow door contact, the animated skeleton, contact timing, pausing and rig limits.
- `node tests/rat-brain.mjs` exercises 27,000 movement samples, eight states, three sound events and alarm responses at 30, 60 and 120 Hz. All 15 animals reached shelter after an approach.
- `node tests/rat-tail.mjs` checks 37,037 link samples under motion, at rest and during turns at walls.
- `node tests/rat-audio.mjs` checks 21 distinct cues across four surface materials, stereo placement, obstruction, contact frequency and dormancy.
- `node tests/visibility.mjs` and `PAIR_DIST=/path/to/version17/dist node tests/district.mjs` include the new resolution scaling, edge radius, UV orientation and encoded vertex attributes. All placement, collision, door, light, shelter and seed signatures matched version 17.

The two structural sweeps lost zero of 19,988,610 and 20,012,185 comparable samples. The environment pass covered 1,680 combinations of view, clock, weather and quality, with 3,397 graphics checks. After integrating the animals, 40 additional cases passed with 117 graphics checks. These are sampled checks. They cannot certify every viewpoint or animation. The packaged game passed the touch and desktop input scripts on native GLES with a DOM adapter. The managed browser relay timed out.

The [measurement archive](tests/craft-profile.json) records the paired runs against published version 17, commit `5694ff87b80c5fbb612e099ed82a411ee6da4669`. The static district went from 962,478 to 1,000,926 triangles and from 52,999,078 to 50,056,052 bytes of geometry buffers. These counts exclude dynamic animals and other runtime effects. The paired test includes both. Use `PAIR_DIST=/path/to/version17/dist W=576 Q=1 N=48 WARM=10 LP_NUM_THREADS=4 GPU_TIME=1 VIEWS=0123 OUT=paired.json node tests/camera-pair.cjs` twice with separate output paths. Each route contributes 96 frames per build across both runs. Timing includes the graphics completion fence.

| Route | v17 mean | Updated mean | v17 p95 | Updated p95 |
| --- | ---: | ---: | ---: | ---: |
| Dock | 243.94 ms | 239.00 ms | 359.39 ms | 355.07 ms |
| Rooftop | 201.73 ms | 196.89 ms | 311.80 ms | 310.93 ms |
| Bodega | 213.83 ms | 214.30 ms | 351.98 ms | 333.41 ms |
| Café | 91.64 ms | 93.99 ms | 129.79 ms | 132.17 ms |
| All 384 frames per build | 187.79 ms | 186.04 ms | 329.55 ms | 320.56 ms |

Overall mean frame time fell 0.9% and the 95th percentile fell 2.7%. The café and bodega were slightly slower on average. Differences varied between runs on the shared host. Draw calls averaged 225.22 and 225.13, with 247,915 and 236,548 submitted triangles respectively. The number of registered geometries grew from 319 to 327 and textures from 130 to 134. Static site files grew by 718,908 bytes. The peak active sampler count was 13 in both builds.

These measurements use ANGLE with Mesa llvmpipe at 576 × 324 on Balanced. The test advances simulation at 60 Hz and excludes startup, audio, browser compositing and network transfers. Hardware frame rates on desktop and mobile devices remain unverified.

## Beneath the canal

Choose **Dive** or press **6** to tread water between the boardwalks. You can also use the timber launch, jump off an open edge or descend a water ladder. Swim forward as you descend to find the first yellow cab. Turn toward the sidewalk for a shopping cart and bicycle. Follow the painted lines past the bridge to the intersection and look for the submerged subway entrance on the left.

| Input | Descend | Ascend | Swim |
| --- | --- | --- | --- |
| Keyboard | Hold C or Ctrl | Hold Space | WASD and mouse |
| Standard gamepad | Hold B | Hold A | Both sticks |
| Touch | Hold ↓ | Hold ↑ | Left stick and drag to look |

Once underwater, aim up or down to steer a forward stroke. Releasing the controls lets you drift slowly upward. Swim out from under a platform before surfacing. Use E or the interaction prompt at a ladder or open dock edge. There is no oxygen timer. Camera movement and blur still follow the settings in Controls.

For the strongest shafts of sunlight choose Day and Clear or Scattered. At night a short-range dive light catches nearby lettering. The air above you grows muffled and the underwater mix follows the actual height of the waves. Listen for the creaking posts, trapped air near the wrecks and the change in breathing as you surface.

## Orchard House engineering notes

The house faces the canal at world Z 19. Local +Z points toward the entrance. Decks sit at 1.65, 5.60, 9.55, 13.50 and 17.45 metres. A shared opening connects every return stair to the headhouse. Each stair uses two sloped walking surfaces and an intermediate metal landing. The hall has a cutaway mezzanine over the kitchen and bunks. Every window looks into the same world as the street. The same ceiling lamps illuminate each landing from the doorway, the loft and the street. Roof cover, the shadow camera and the diffuse field extend to the far wall.

The desk uses a hand-drawn district chart and the game’s live system values. The two video views share a single 352 × 152 texture. The active feed refreshes at roughly 1.7 to 3.8 Hz depending on quality, only when the screen is near and in view. The camera pass omits water, shadow updates and postprocessing. Glazing uses reflection probes, analytic highlights and a short-range screen copy on High. These are approximations. Sun shafts and contact shadows use the district’s existing passes.

Run `node tests/refuge.mjs` to operate every interaction, try both approaches, climb and descend the interior stairs, cross both roof bridges and check rain coverage. `node tests/refuge-audio.mjs` checks the shelter sounds. `node tests/routes.mjs`, `node tests/motion.mjs` and `node tests/interface.mjs` cover the original district, the added ladder endpoints and the fifth viewpoint. Use `VIEWS=4 W=576 Q=1 WARM=10 N=48 node tests/renderer.cjs` for an isolated walk starting at the hearth.

### Comparison with version 18

`tests/orchard-profile.json` contains the measured results. The paired test alternates the order of two WebGL contexts on the same machine. Each viewpoint uses 10 warmup and 48 timed frames at 576 × 324 on Balanced with dynamic weather. The last row is an independent measurement of the new area. All numbers are milliseconds per frame.

| Walk | Previous mean | Current mean | Previous 95th percentile | Current 95th percentile |
| --- | ---: | ---: | ---: | ---: |
| Dock | 249.34 | 225.10 | 390.62 | 339.91 |
| Rooftop | 241.38 | 229.97 | 377.88 | 386.86 |
| Bodega | 197.01 | 219.92 | 316.65 | 377.00 |
| Café | 96.47 | 109.00 | 151.59 | 250.38 |
| All 192 paired frames | 196.05 | 196.00 | 346.63 | 339.91 |
| Orchard House | — | 148.74 | — | 224.75 |

The first comparison showed a 22% increase in average frame time. After moving more of the warm return into the lighting bake, the final paired run had essentially the same overall mean as version 18. The two old interior routes were slower. Average draw calls increased from 225.1 to 227.0. The scene build took 11.2 seconds versus 10.2 in this harness. The software renderer and scheduling introduce run-to-run variation. The 60 Hz simulation advances at fixed intervals in these tests. The results do not establish 60 FPS on a desktop GPU or a phone. The harness excludes browser layout and audio.
