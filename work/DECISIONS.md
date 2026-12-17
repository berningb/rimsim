# Hearth surface decisions

The existing Sculta silhouettes, roof courses, pivots and collision shapes stay intact. I used PixelCore’s clustered marks and warm-to-cool value ramps in Hearth’s Three.js renderer. The visible relief comes from painted edges and the existing geometry. Sunlight and shadow still come from the scene.

Each finish repeats over eight metres at 32 art pixels per metre. Instance scale converts local coordinates to metres before projection, so turning a building carries its texture with it. Close views use crisp nearest sampling. Mipmaps quiet the smallest marks in distant views. One deterministic texture per finish is shared across opaque and fading batches.

- Roof tiles measure 16 by 8 pixels. Alternating courses shift half a tile. Recessed seams, nicked lips and warm highlights distinguish individual tiles while retaining the building’s chosen roof colour.
- Timber grain runs along the main axis of a beam. Floorboards add staggered butt joints, nail heads and dark gaps.
- Cut stone uses staggered blocks with chipped corners. Plaster leaves large quiet areas around sparse patches of exposed brick.
- Glass uses a fine pane grid and paired diagonal glints. Leaf clusters have dark undersides and small groups of lighter tips.

I checked the first two building previews from different angles at 210, 380 and 540 pixels. The first building retained readable tile courses at library size. Shared texture disposal was checked across pairs of materials for all seven finishes.
