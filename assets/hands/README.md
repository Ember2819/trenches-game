# Operator hands and sleeves

| File | Contents |
| --- | --- |
| `glove.bin` | Gloved hand and a knit undersleeve over the wrist. 19 joints and 15 half-angle helpers, solved grasps (`guard`, `mag`, `grip`, three trigger-finger poses, `open`, `flat`, `fist`) through the rifle actions, nine sidearm poses for the paired grip, trigger, magazine, seating and slide check, and a `pressPad` pose for the right palm on a field dressing. The final attribute stores local shelter for four grasps. |
| `glove-color.webp`, `glove-relief.webp` | Olive leather palms, reinforced heels and fingertips, knitted thumb panels and stitched cuffs. Relief holds the slope in red and green and polish in blue. |
| `pistol-contact.bin` | Four contact-shadow channels ray-traced against the pistol frame, magazine and both hands in the paired shooting, insertion and slide poses. |
| `plant-shadow.bin` | Sky occlusion under the spread `plant` grip, sampled across a 24 cm square for ledge contact. |
| `sleeve.bin` | Four-bone field shirt sleeve shaped on a bent arm. Two inner rings turn the hem back over the knitted wrist so the lining stays closed as the hand rotates. |
| `sleeve-color.webp`, `sleeve-relief.webp` | Original camouflage print, seams, cuff tab and elbow patch. |

The hand is adapted from "Hand - Realistic" in the Blender Studio
Human Base Meshes bundle v1.4.1, released under CC0. The glove, rig, grasps,
sleeve and every texture were made for this project.

The rescue sequence uses three additional grasps. `rescueGrip` fits the right
hand around the strap cutter. `brace` and `braceSmall` fit the left fingers to
each civilian's posed forearm, sleeve and cuff. The contact pass uses the
room's depth buffer so knuckles can curl behind the visible clothing.
The operator's palm follows an arc in the cuff's coordinate system on the
way in and out. `tests/rescue.js` matches both camera projections and
samples the finger pads as the hand clears the rim. The bare hands and
their finger joints belong to the civilian rigs.

After changing the palm used for climbing, run `blender -b -P tools/bake-glove-shadows.py -- plant` to update its contact shadow.

The two mesh files contain a length, a JSON header and the vertex arrays in the order they
are read at the top of `src/hands.js`. `pistol-contact.bin` is the raw vertex order of the glove mesh, four bytes per vertex. Rebuild it with `blender -b -P tools/bake-glove-shadows.py` from the project root.

The seven `switch0` through `switch6` poses roll the grip hand from the indexed position onto the selector and back. Poses 1–5 follow the grooved lever at quarter turns of its 90° travel. The endpoints keep three fingers closed while the index settles along the receiver. The handling test tracks the fingertips in weapon space and reverses the motion partway through a throw.

After moving the handguard, pressure switch or support hand, run `python tools/bake-handguard.py` to rebuild the contact shadows on the rifle grasp. This exports the camera model in local coordinates and ray-traces the glove against it. Run `node build.mjs` again to include the new shadow channel.

`python tools/bake-gloves.py` repaints both glove maps from the mesh. Add `--draft` to sample at half resolution on each axis. On older meshes the tool also updates the fit once. Version 1 of the `tailored` header flag records the tapered fingertips, turned hem and gathered undersleeve. Version 2 curves the elastic under the base of the thumb and fits the tab over it. The fingers, joint weights, vertex order and contact maps are unchanged by the second pass. The sleeve maps were baked separately from the original cloth simulation.

## Squad and opposing forces

The five long guns each have a fitted left and right glove in
`../outfits/grips.bin`. Each fit is a reduction of the operator glove, with
a wrist, a three-joint trigger finger on the right and a thumb and two
finger groups on the left. Poses were fitted offline to the weapon surfaces.
These hands are part of the uniform draw at both distances.

`src/actorHands.js` reads two shared index lists, surface values and joint
weights followed by five sets of positions and index-finger rotations.
Positions use 0.02 mm units and rotations are axis-angle vectors in
ten-thousandths of a radian. After changing the mesh, run
`python tools/bake-outfits.py` to update the contact shadows.
`tests/grips.js` exercises the bones, magazine seams and visible belt.
