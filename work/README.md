# Hearth

## Colony mode

Choose Colony and Start colony while looking at clear ground. This adds villagers up to five and rabbits up to three where space permits. The shared crate starts with eight grain. Use Work to mark trees or rabbits and drag Plant over clear tiles. A worker sows each plot, harvests after 45 simulation seconds, hauls the grain and replants. Adjust job priorities from 1 (first) to 4 (last), or Off. Use Stores to move the stockpile or suspend the colony.

People shows needs, skills and active tasks. Give workers ground-floor beds and chairs with a clear entrance. They eat carried or stored food and rest in place if no bed is available. In direct control, press I for Pack, 1/2/3 to equip axe, hoe or bow, and E for nearby jobs. K holds position until Resume work. Pack contents, equipment and jobs are stored per villager in the map.

With the roof brush active, Shift-click paints a complete roof section through the eaves.
Open the standalone Hearth.html in a desktop browser with WebGL 2. Maps autosave in browser storage. Export to JSON for a portable copy. Use the map menu to open files or start a new town.

## Pix wall textures

Open Wallpaper in the asset library to browse three variations each of plaster, timber, stone and clay. Choose a swatch and click a building, or double-click a building first. Alt-click a tile or Alt+Shift-click a whole wall before choosing a swatch to change only that area. The panel identifies the current selection. A whole-building finish clears tile-specific finishes but preserves paint. Y cycles all twelve finishes.

The twelve 256 × 256 PNGs are built into Hearth. Each repeats over six tiles. They are RGB multipliers with 128 as neutral, so the paintbrush, base tint and dusk lighting supply the final colors.

Edit the matching file in wall-masters with PhotoCraft. Keep the image opaque and the edges seamless. Run ./wallMasters.ps1 in PowerShell to export all twelve PNGs, then node build.cjs. The PNGs are included for builds without PhotoCraft. To recreate missing masters from Pix’s original artwork use ./wallMasters.ps1 -Initialize with Node 22 or later. Existing masters are retained. Run node wallGallery.cjs to preview all twelve in Chromium.

## Roof and floor textures

Open Wallpaper and choose Roofs or Floors. Double-click a building for all its roofs or floors. Choose a numbered floor to target that storey, or select individual exposed tiles and press Textures. The panel shows the area you are changing. Restore original texture keeps separately painted colors. Select a terrace and use Floors for its decking.

There are nine roof finishes across clay, slate and rustic styles, and nine floor finishes across wood, stone and tile. The 256 × 256 PhotoCraft masters in surface-masters are indexed in the same order as the swatches. Run ./surfaceMasters.ps1 after edits and node build.cjs to update the standalone editor. Use -Initialize to generate missing masters. Run node surfaceCheck.cjs to check tile selection and node surfaceGallery.cjs for previews.

## Weather and camera

The cloud button opens nine presets. Adjust Wind, Rain and Temperature. Rain sets the amount of precipitation. Below 0°C (32°F) it falls as snow, at freezing it is mixed, and above freezing it falls as rain. Auto cycle changes presets every 40 seconds of active animation. Motion pauses precipitation, swaying foliage and moving water. It defaults off for reduced motion. These controls are remembered locally and stay separate from map exports. Plan view hides airborne particles. Right-drag to pan and middle-drag to orbit. A stationary middle-click still samples a finish with the paintbrush.

## Water artwork

The riverbed and light patterns in waterArt/v1 are layered PhotoCraft files. The matching PNG exports are embedded at build time. Shallow tiles reveal the bed, and deep tiles blend toward blue. The appearance follows terrain height. Wind drives the ripples, and rain adds expanding rings.

## Terrain and rotation

Use the mountain button to raise, dig or flatten open ground. Each drag changes a tile once. Dig trims the highest ground without cutting below the lowest editable tile. Once level, the next stroke lowers the entire area together. Height steps run from a quarter tile to one tile. Scroll to zoom. Use Alt+scroll to change the brush width from 1 to 9 tiles. Press R to switch between Raise and Dig. From Flatten, R selects Raise. Hold Shift to reverse direction temporarily. Flatten restores the original level. Terrain ranges from three tiles below base to three above. Buildings follow the highest tile under their ground floor. Stone foundations fill gaps on sloping ground. Dig down all supporting tiles to lower a building. Free-standing land props protect their tiles. Dig or raise the pond bed under bridges and lilies. Water fills connected holes and recedes when a channel closes. Raising the bed above water removes unsupported bridges and lilies.

Alt+R turns a selected building or prop clockwise by 45°. Bridges and fort gates need straight connections. R continues to turn buildings by 90°. Run node terrainCheck.cjs and node diagonalCheck.cjs for the browser checks.

## Finishes

Double-click any attached part to select the building. Alt-click one wall tile or Alt+Shift-click a wall run. Press Y to cycle solid walls through plaster, timber, stone and clay. P opens the paintbrush. Choose Walls, Roof or Props and a color, then click or drag. Scroll over the map to adjust brush size. Middle-click a surface to sample its color and wall finish. Pick a swatch to return to color-only painting. Bucket fills a building. Shift-click with Bucket or Walls to fill one wall. Each stroke is one undo step. Original removes the tint and preserves the material. Middle-click an untreated path or prop to pick Original automatically. Esc closes the brush.

## Performance

Grass stays visible throughout an orbit. The number of blades changes with zoom. Run `node perfcheck.cjs` to measure hover, orbit and building drag in Chromium. Run `node brushcheck.cjs` to verify materials and painting.

## Corners and interior tiles

Click an outside corner or freestanding L junction. Press Y to cycle square, rounded and diagonal shapes. X resets the corner to square. Inside a room, click an empty tile or drag a rectangle. Select objects picks its furniture. Shift-drag from an empty tile selects furniture directly.

## Development
Use Node.js 22.12+ and run npm ci then node build.cjs from this folder. The build writes ../outputs/Hearth.html. The source includes the Sculta asset library kit.glb. Each model component uses a name with the model key, hex color and part number. The runtime uses Three.js instancing.

Run node --test for the geometry and furnishing checks. After npx playwright install chromium, run node independent.cjs, node extra.cjs and node levels.cjs for browser checks. Screenshots land in the current directory.

## Scope
Hold Ctrl and drag a building to move it. Select a wall or numbered floor button, then hold Alt and drag the green edge handles to resize that floor. Up to six floors can each measure 2 to 32 meters per side. Neighboring levels need at least a 2 × 2 m overlap. Uncovered areas receive pitched hip roofs automatically. Use the style pickers to change the exposed and top roofs independently to Hip, Gable or Flat. Select Terrace on the upper level to convert the exposed area to a deck with railings and an exit. Drag or rotate a staircase, ladder or opening to move both ends. Overlaps at least 6 x 6 m use stairs. Others use vertical ladders with a 1 x 1 m opening. Run node connections.cjs for interaction checks. Doors are independent on each floor. Loose props may overlap when placed manually. Export a backup before making large changes.
Press R over a prop, during a drag or before dropping it. Each prop type remembers its last manual rotation for the session. Use WASD or right-drag to pan relative to the camera. Keep moving with WASD while middle-dragging to orbit. A plain left drag on empty ground leaves the camera still. Run node tower.cjs to check key movement and capture all three tower floors.

Select a numbered floor and hold Alt to show its height slider. Esc cancels. Ctrl+Z reverses a complete drag. Run node floorSlider.cjs for the height interaction checks.

Place props on a visible terrace with the roof on or off. Drag a selection by any member to move it. Shift-drag to duplicate. Alt-drag a prop or window to center it between two tiles. Alt-drag the edge of a table or bridge to resize it. Copy with Ctrl+C or Command+C, point at the destination, and paste with Ctrl+V or Command+V. The clipboard is local to the open editor. Flights copy with the building. For browser regression coverage run node duplicate.cjs, node terrace.cjs, node roofcheck.cjs and node tiny.cjs.

## Editing walls
Hold Alt and hover near the base of a wall to highlight a section. Scroll over its handle to adjust the span. Drag outward to extend it or inward to trim it. Wing additions may be one tile wide. The floor needs a connected core at least 2 m wide and deep. Stairs use the overlap of floor cores. Select Door and click a wall. Hover to select a door or window in yellow. Drag it onto another visible wall of the same building, including recessed walls and other floors. Press Delete to remove it. Windows keep their Closed, Open or Curtains style. Shared openings require space on both sides. Edits to a window belong to its wall segment. Changing the number of segments may reset its position.

Fences on exposed flat roofs align with their outer edge. Use a run at least 2 m long. Run node lshape.cjs, node fence.cjs and node windowcheck.cjs for the interaction checks.


## Box selection

Left-drag to select buildings and props, or Shift-drag from an empty interior tile to select furniture on that floor. Shift-drag any highlighted member to duplicate the group. Mint outlines show a valid destination. Red outlines mean the full group cannot fit there. You can also press Ctrl+C, point at the destination and press Ctrl+V. Use Command on Mac. X deletes the group, Esc cancels a drag and Ctrl+Z undoes the whole edit. Run `node groupcheck.cjs` and `node groupshift.cjs` to test these workflows.

Drag directly on a roof or terrace to select tiles. Start on open ground to draw a group selection box across buildings. Use the up arrow to raise a separate room at least 2 × 2 tiles across a walkable terrace. Leave space for a doorway at each end of the route.

## Inserting a floor

Click a wall or a numbered floor, then choose + or drag the floor count upward while holding Alt. The new floor uses the selected footprint, including wings. Higher rooms and terraces move up. Dragging down removes the highlighted floor and moves higher floors down. Use Ctrl+Z to undo an insertion. Run `node insertcheck.cjs` for the terrace regression test.

## Grid, roofs and underpasses
Building edges follow the one-meter grid. Opening an older map aligns off-grid buildings and moves their contents with them if the adjusted layout fits. Alt-drag a wall section to pull one box at a time. Scroll over the section to widen it. Hold Shift+Alt and drag the top roof vertically to change the height of the whole building.

Only unsupported outer corners receive automatic columns. Select the building and choose Hide corner columns to clear them. Props includes a Column that stands on a ground tile and reaches the first floor above it. Manual columns stay on the map when you move a building.

## Chimneys
Existing chimneys get an editable wood stove wherever there is a clear space. Double-click the building and choose Show stove to find it. Drag Chimney from Props onto a roof or an exposed floor. Its brick shaft starts on that floor and rises through the floors above. Choose Wood stove for a lit stove with a flue. Moving or rotating the stove moves its outlet. Outside it has a short chimney. Select a stove or a building with its original chimney to set smoke to Auto, Light, Heavy or Off. Auto varies by chimney. Plan view hides smoke. Reduced motion keeps it still.

## Water
Select Water and drag on the map to paint one-cell strokes. The shore stays inside the painted tiles. Drag Bridge across a stream to follow the drag axis, or press R to set its direction. Place Lily pads on water. Erase water clears the water and attached bridge sections or lilies. Esc leaves brush mode. Undo restores an entire stroke.

Run node gridcheck.cjs, node overhang.cjs and node watercheck.cjs to check these tools. Include kit.glb, support.glb and waterkit.glb when rebuilding.

## Painting paths and props
Click an item in Props and drag across the map to paint. Paths cover 2 × 2 cells. The editor spaces copies by their footprint. Press R to turn the brush or Esc to stop. Drag directly from the library to place just one item. Press X or Delete on a selection to remove it. Ctrl+Z reverses one stroke or deletion. Run node paintcheck.cjs for browser coverage.

## Camera and doors
Press T or use the plan view button beside Reset view for a grid-aligned overhead view. Select a floor with the floor picker. Press T again to restore the previous angle and floor filter. Middle-dragging returns to free orbit. In the Doors tab, select Door and click a wall, or drag the tile onto a wall directly.

The editor uses Three.js with reusable instance buffers. Camera-only movements reuse geometry and cached shadows. Mouse orbit and pan temporarily lower rendering resolution and restore it on release. The camera depth range adapts to pitch and viewport size. Run node orbitcheck.cjs after and node plancheck.cjs for browser checks.

## Wall objects and opening previews
Select Wall in Props and drag to build a straight row of one-meter sections. Each section can be selected, rotated, moved and deleted. These are independent partitions and do not generate a roof or furnished room. For an opening, select Door or Window in Doors and point at a wall. Teal previews a valid placement. Red marks a blocked position. Click to place, or press Esc to cancel. A standalone segment carries one fitting. Select it and use Clear door or Clear window to restore the wall. To relocate a building opening, click it, point to a bare wall on the same building and click again. Run node wallcheck.cjs and node ghostcheck.cjs. Include wallkit.glb when rebuilding.

## Woodland art and stacking
The meadow, water and paths use painted pixel textures. The new Sculta library forestkit.glb supplies fir and maple trees, wildflowers, crates, mugs, vases and fruit bowls. The faint tile halo follows the placement target. Small tabletop items use one-tenth-meter steps on tables, desks, counters, shelves and crates. Stack crates at the center of another crate. Items move, rotate and copy with their support. Deleting the support deletes its contents, and Undo restores them. The decorative book and cup on a default table or desk disappear while user decorations occupy it.

Run node stackcheck.cjs and node cratecheck.cjs for stacking checks. The optional Woodbank.json map opens from the map menu. Export your active map first since opening a map replaces the browser autosave.

## Continuous ladders and dusk
Drag an existing ladder onto the landing below or above it to connect the two. Consecutive ladders start aligned when the shared floor area allows it. Drag any linked ladder or opening to move the entire shaft. R turns a linked ladder shaft in place inside its one-tile opening. Each landing must have room. Staircases remain separate. Run node ladderstack.cjs and node ladderTurn.cjs for the tower checks.

Use the moon beside the grid button to preview dusk. Click it again to return to daylight. Lighting is a view setting. It does not change the exported map. Seven locally generated textures in pixelMaterials.js add stepped highlights and shadows to the existing Sculta assets. Run node woodbank.cjs to regenerate the example map and both lighting previews.


Select a lamp, crate, bush, flowers, vase, bowl, mug, potted plant, well, lily, shelf or stove and use the Glow menu to set cyan, rose or amber. Only selected parts emit light. Colors save with the map. Auto on lamps restores daylight glass and warm light at dusk. The bloom mask is depth tested. Up to six sources near the camera illuminate surrounding surfaces at once.


## Oakwatch and the Defense library
Select Palisade or Ironbound wall and drag a line across the ground to build a row in one gesture. Repaint to switch styles. Place a Timber gate on a straight run to clear a three-cell span. Use R for orientation. The Sentry tower and Stone keep start at 3 × 3 with two editable levels and a ladder. Old defensive props upgrade automatically where space allows. Wall strokes close a one-cell gap to a tower, skip its interior and follow resized ground edges. The Props tab includes the oak chest and a candle lantern suitable for tabletops.

Run node defensecheck.cjs for wall painting, replacement, gate and tower checks. Run node fort.cjs to regenerate Oakwatch.json and its preview. Export your current map before opening a sample. The source bundle includes the required .glb files and their Sculta source for the new assets.



## Selecting areas and resizing furniture
Click a roof tile to select it, drag across tiles for a rectangle, or Alt+Shift-click to select the whole roof section. Press T for a top-down view. Use the arrows beside the selection or Alt-drag vertically to raise or lower it. With no selection, Alt-drag edits the tile under the pointer. Hold Alt and scroll to widen the preview. Shift+Alt-drag on the top roof adjusts the whole building’s height. Over a lower roof, it adjusts the full exposed section. On walls, Shift+Alt selects the full wall span.

Lower a ground-level section to trim the footprint. Leave a connected room with a 2 × 2 m core, clear stair access, and enough space for existing decorations. You cannot remove the entire ground floor or trim beneath an upper room. Click an exposed roof beside an upper room to choose Roof or Terrace for that section. Click a floor number to leave area selection.

Select a table, desk, counter or bench. Hold Alt and drag an edge to resize in single-cell increments. Supported decorations keep their positions where possible and prevent shrinking if crowded.

Run node existingroof.cjs, node sectioncheck.cjs, node roofspan.cjs, node fortcheck.cjs and node resizecheck.cjs to verify these interactions.









Maps and wildlife
-----------------
Maps opens a preview of a new landscape. Choose Plains, Highlands, Beach, River or Blank. Reroll changes the seed. Play saves the current town and opens the preview for editing. Pick a previous map from Saved maps to resume it. Each map has its own undo history during an editing session. Switching maps clears undo. Browser saves are local to the file and browser profile. Export a JSON copy to transfer a town.

Use Creatures to place up to 24 rabbits, swallows or hawks on open ground. The eye centers the camera on a creature. The bin deletes it. Creatures retain their home tile and identity across saves. If the home is blocked, they look for clear ground nearby. Reloading restarts the animation at home. Weather Motion pauses animation. Heavy rain leaves sparse temporary puddles and splashes on ponds.

Run node mapsCheck.cjs and node wildlifeCheck.cjs for browser checks. Run node rainCheck.cjs and node weatherCheck.cjs for weather checks.

Generated maps now span 140 × 140 tiles. Map overview beside the zoom controls centers the generated region. Scroll over a destination to zoom back in. Saved terrain is preserved when opening older maps.

Terraformer controls and NPCs
----------------------------
Map size ranges from 44 to 200 tiles per side in two-tile steps. Trees, rocks, hills and water scale from 0% to 200% of preset amounts. Plains and Highlands start dry. Raise Water to create a lake. Animals sets a target from 0 to 24. The preview keeps the same seed until you reroll or choose another biome. Reroll retains your slider values. Blank has only the size control.

In the NPC tab, select Villager and click open ground or drag the card. Villagers use 12 separate slots per map. They walk short routes from their home, prefer paths and avoid obstacles. Their homes are saved. Turn on Motion in Weather to watch them move. Run node tuningCheck.cjs to test the sliders and NPC placement.

Play as a villager
------------------
Click a villager on the map to select them. K, Control or a double-click starts direct control. The NPC list also has a Play button. WASD moves relative to the camera. Hold Shift to sprint. Space jumps on land. The left and right arrow keys orbit, middle drag changes the camera angle, and the wheel zooms. E interacts with the nearest door, window, lamp or lantern. Left-click swings a fist and holding right-click raises the guard. These are character actions without damage or enemy logic. K or Escape returns to the previous god view. The villager holds their position and floor until you select Resume roaming. Leaving during a climb settles them at the nearer landing. Find them from the NPC list to reveal their floor. With Weather motion enabled, free villagers can visit nearby buildings through exterior doors, use ladders and stairs and return outside. Walk through open ground-floor doorways and across bridges. The roof lifts when you enter. Shallow water slows movement. Water at least one tile deep starts swimming. Rest to recover stamina. Exhaustion reduces speed. Select a villager and use X, Delete or the trash button to remove them. Undo restores them.

Run node playCheck.cjs, node actionCheck.cjs node towerStay.cjs and node doorWalk.cjs to test control, interactions and swimming.

