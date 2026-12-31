# Art sources

## Photographic references

The team used these photographs for visual study. The game contains no copies of them. See [credits](../CREDITS.md) for the licensed meshes and their textures.

- The [carbine profile](https://cdn11.bigcommerce.com/s-6faujhppx4/images/stencil/1920w/products/2039/4452/R0977HB-INT-3QUARTERRIGHT__36340.1727458857.jpg?c=1) informed proportions, the surface finish and how the light breaks across the receiver. [Mechanix gloves](https://www.mechanix.com/us-en/all-work-gloves/FFTAB-55.html) informed the seams and cuff.
- The [right side of a carbine in motion](https://www.dvidshub.net/image/2830675/usag-benelux-soldiers-qualify-with-brand-new-m4a1-carbines) informed the contrast between the dark receiver and the pressed cover. The wear marks in `kit/flanks.webp` are generated from the game's mesh using `tools/bake-receiver.py`.
- [U.S. Army squad photographs](https://www.army.mil/article/197924/cacti_clears_the_room_during_squad_live_fire) informed the gear placement, posture and spacing of the characters' arms.
- The curved seams and folds on the operator's gloves draw on [Hatch flight gloves](https://files.knifecenter.com/knifecenter/hatch/images/HA200a.jpg) and [an olive knit and leather palm](https://images.esellerpro.com/2296/I/277/561/Pentagon%20Long%20Cuff%20Pilot%20Gloves%20Olive_1_NEW.jpg). The shorter cuff makes room for the watch.
- [Raqqa](https://prezly.msf.org.uk/syria-demining-urgently-needed-in-raqqa-as-msf-treats-33-blast-victims-in-one-week) and [Sarmada](https://www.deutschlandfunk.de/uno-kritisiert-ausbleibende-erdbebenhilfe-der-regierung-in-damaskus-100.html) informed the irregular heaps of masonry, projected metalwork and fine debris at street level. The clinic and its location are fictional.

- The [Dexion impact swing door](https://techlinkstorageengineering.com/wp-content/uploads/2022/02/Dexion-Impact-Swing-Door.pdf) informed the observation windows, edge seals and trolley guards on the clinic doors. Their geometry, paint and glass are generated locally.
- The sidearm's finish and sights draw on photographs of the [M17](https://commons.wikimedia.org/wiki/File:Sig_Sauer_M17_transparent.gif), [XM17 and XM18](https://commons.wikimedia.org/wiki/File:XM17-XM18_Modular_Handgun.jpg) and [M18](https://commons.wikimedia.org/wiki/File:M18_pistol.png).

- Published screenshots of [Bodycam](https://store.steampowered.com/app/2406770/Bodycam/) and articles on [distortion](https://www.police1.com/officer-safety/uncovering-the-hidden-distortions-in-body-worn-camera-footage) and [image quality](https://www.policemag.com/374540/testing-body-cameras-for-image-fidelity) in body-worn cameras informed the lens, exposure, color and camera mounting. The game contains none of those images.

## Blackpine Pass

The cover, `pass-cover.webp`, is a frame rendered by the game looking down the road from behind the convoy. The truck, ranger station, recovery yard, tunnel, trees, moonlit sky, fire, signal smoke and helicopter lighting come from the playable scene. The game draws the road signs and surface markings locally. The [credits](../CREDITS.md) cover the voices. The engine, metal impacts, fire and wind are synthesized in Web Audio.

To capture the same view, build the game and run `python tests/convoy.py --height 810 --quality 1080 --out screenshots/pass`. Use `screenshots/pass/column.webp` for the 1440 × 810 cover. The test also saves views of the ride, ambush, hold and evacuation.

## Vesper Metro and Oil Rig 07

The game captures each location twice, once in daylight and once at night. The station uses the same train, tile patterns, enamel signs and fictional line diagram as the playable map. Its platform lighting switches between the station supply and emergency circuits. The offshore shot looks back across the landing pad during a lightning strike. The green perimeter lights draw on photographs of [Equinor's Troll A helideck](https://www.equinor.com/energy/troll).

The geometry, signs, sky, sea and storm effects are built in the game. The rig's radar and deck plan use the supply boat position and deck collision geometry. The station and offshore ambience come from the game's Web Audio synthesizer.

To reproduce the covers, build the game and run `python tests/arenas.py --height 810 --quality 1080 --out screenshots/arenas` from the project root. This saves first-person views and four 1440 × 810 WebP covers. Review the images before copying the WebP files into `assets/` and rebuilding.

## Generated artwork

The following are the original image generation prompts for the surface atlases.

## atlas.webp

A square 2x2 texture atlas, 4 equal square quadrants, absolutely no gutters or borders, full bleed, game environment high resolution photorealistic materials. Each square is an independent seamless tiling texture. All orthographic perfectly frontal flat scanned material photographs with even cloudy diffuse light, natural weathering, sharp and very fine grain. Top left quadrant: distressed aged offwhite concrete plaster wall blast damaged with water streaks, chips, bullet pocks and cracks, no features. Top right: overhead dusty broken concrete desert city road covered in light tan grit, gravel and scattered tiny stone rubble, no markings. Bottom left: straight-on telephoto flat orthographic texture of a Middle Eastern dilapidated tenement apartment facade, 4 stories of weathered beige concrete repeating windows, black window openings shutters AC units balconies and satellite dishes, edge to edge, absolutely no sky or ground. Bottom right: top down worn dusty square pale beige terrazzo floor tile grid exactly 6x6 tiles with several cracked tiles and dark grout. No people, no labels or typography.

## Hospital, Ashline and Coast covers

The game renders the day and night previews for these three maps. Run `python tests/field.py --only art --height 1080 --out assets` to capture them again after changing a map, a gun or the operators.

## gear.webp

A professional 2x2 photographic surface texture sampler for 3D game materials: square 2 by 2 grid of exactly four equally sized seamless macro material swatches, no gutters, no framing, no labels, each swatch fills its quadrant. 100% texture, orthographic straight down flat even natural light. Real scanned three dimensional surfaces with gorgeous tactile detail. Top left: weathered mottled blackened parkerized dark gray gun metal surface, fine parallel machining marks, many very fine silver scratches, small scattered worn scuffs and dry dust. Top right: aged gray-black hard grip polymer plastic texture with subtle fine pebbled molded grain and worn spots. Bottom left: charcoal grey worn tactical glove leather, fine natural skin with diagonal fine wrinkle lines and abrasions on a leather surface. Bottom right: muted olive drab dark gray green cotton ripstop military jacket fabric, subtle realistically irregular small wrinkles, fine crosswoven reinforced square checks and mild wear, no camouflage. Each of the top and bottom four images should show a span of about 12 centimeters of surface. All four images are medium dark grays except the dark olive of the woven fabric, realistic three dimensional texture, no separate objects.

## rooms.webp

Single square 3x3 game texture atlas of NINE square high-realism photographic scans. Three columns, three rows EXACTLY equal size. NO gaps, no border or margins, no frames, no captions, each scan full bleed to all four edges of its own square with straight alignment. All nine separate images are viewed straight on, perfectly flat with no perspective. Visual theme: ordinary life in a fictional Levantine city, a clinic and a home before a war. Documentary authenticity, sharp fine detail.
TOP ROW left: an entire old ornate square Syrian wool rug, worn dusty brick-red field and large central ink-blue floral medallion, beige and navy border design. Center: close-up of a crumpled ivory cotton hospital bed sheet, two parallel faded teal woven stripes near left edge running vertically, shallow irregular wrinkles, a few faint tan stains. Right: close-up of a worn warm beige and faded red brown plaid woven blanket, soft slight folds, visible threaded texture.
MIDDLE ROW three individual vintage unframed analog photographs of fictional people and places, slightly grainy and faded. Left: 1980s color family snapshot, smiling young Arab couple holding their little daughter in an olive grove. Center: panoramic golden evening rooftops, stone houses and an elegant minaret over a Syrian market street, muted kodachrome colors. Right: vintage black and white photo of four smiling doctors and nurses in white coats standing together outside a clinic, tightly grouped.
BOTTOM ROW left: closeup of a worn manila office file cover with a white gummed label, small blue Arabic handwriting, a small faded red circular stamped seal, brown string tied around file horizontally and vertically. Center: aged off-white paper clinic medical chart, many fine blue grid lines and a wavering red hand-drawn line graph with small handwritten entries. Right: a close-up of a single old ivory office ledger page ruled in columns of dark hand-written blue Arabic cursive with a red stamped seal, a tea ring, a little torn and lightly singed at the edges. No readable headlines, titles or logos.

## Civilian portraits

These contact sheets guided the sculpture and projection of the heads in `teacher.rig` and `business-woman.rig`. Both heads use independently animated eyes.

The right edge of each civilian's atlas holds two hand charts and a strip of fabric. The hands use a separate reduction of the Blender Studio base mesh and fifteen finger joints per hand. Their painted creases follow the bend axes of the fingers. The shading between fingers combines six poses, including the moment the plastic strap comes free. Each jacket sleeve continues from the original mesh to a turned cuff fitted inside the strap.

### Face and profile

Create a single square professional head-scan texture contact sheet for 3D modelling. Four forensic-quality unretouched orthographic head photographs, perfectly arranged in a two columns by two rows grid with no padding, no outlines, absolutely NO text or graphics. Both people are entirely fictional everyday adults. Each image fills exactly its quadrant. Flat uniform neutral middle gray background. In each quadrant the entire top of the head is visible at about 4% down, chin around 83%, ears and jaw and a little neck visible, the same scale in both views. Strict orthographic long-lens studio reference. PERFECTLY FLAT AMBIENT DIFFUSE cross-polarized lighting all around and below, no directional cast shadows or highlights. Sharp natural human skin and pores, photographic, no retouching, no facial expression. Eyes level and open, brown irises, lips closed relaxed, neutral gaze straight forward level along nose, identical features in front and profile. 
TOP LEFT quadrant: dead straight-on symmetrical identification photograph of a down-to-earth, lean 58 year old man of Middle Eastern ancestry, light warm olive weathered complexion, broad brow with a few forehead lines, brown tired eyes, subtle undereye bags, salt and pepper cropped very short grey hair receding into a pronounced bald crown, slightly crooked nose, rough unshaven dark grey five o'clock stubble on upper lip chin and cheeks. Thin buttoned ivory shirt collar just visible. NO glasses.
TOP RIGHT quadrant: EXACT IDENTICAL man from top left in exact 90 degree side profile with his nose pointing to the LEFT edge, full silhouette with his near ear and back of head visible and eyes looking level toward the left. 
BOTTOM LEFT quadrant: exact front identification view of an ordinary 42 year old woman of Middle Eastern ancestry, a touch of sun pigmentation, sober broad face with softly rounded cheeks, slightly olive medium complexion, dark brown alert eyes and full dark brows, real fatigue and pores, a few fine smile lines at the outer eyes. No makeup. Dark near-black hair with subtle silvery streaks drawn fully back and tied tightly behind her head in a small low bun, hair brushed back behind ears leaving BOTH ears and entire forehead clearly visible. Dark business jacket, white shirt collar just visible.
BOTTOM RIGHT quadrant: EXACT IDENTICAL woman from bottom left in exact 90 degree side profile with nose pointing to the LEFT edge, near ear fully visible, eyes looking level toward the left. 
No motion, jewelry, hats, eyeglasses, shadows, labels, grids, watermark, borders, illustrations or visible lines. Neutral camera raw photographic color. The two frontal portraits are perpendicular to lens, the two profiles precisely face left.

### Rear and three-quarter views

For 3D texture projection, give the exact two ordinary fictional adults in the source head-scanning reference sheet a SECOND matching set of orthographic camera angles. The final image is only the NEW views, same square 2 by 2 grid, same precise natural photographic detail, a grey seamless background and absolutely diffuse neutral cross-polarized studio light. No frames, text, labels, numbering, or logos. The top row is the SAME weathered balding man with olive skin, prominent dark eyebrows, receded short salt-and-pepper hair, dark grey stubble, white shirt. Bottom row is the SAME woman with olive skin, dark hair drawn straight back tightly into a small round bun LOW at the nape and dark jacket with white collar. Reproduce their anatomy, age and expressions faithfully.
Both LEFT squares are exact REAR view identification portraits. Looking directly at the BACK of each person's head with the face completely invisible, both ears equally visible, level, entire crown, nape and top of shirt collar. The older man's very short grey hair around a broad bald crown. The woman's dark hair forms a tight, low twisted bun behind the ears at the very back. 
Both RIGHT squares are the new 45-degree angle: photographed from midway between front and side with noses pointing to the LEFT edge. Both eyes visible, one ear. Their neutral gaze at eye level aligned with nose. Mouth closed. No smile. NO glasses. Identical scale and distance to original sheet in all four views with top of head 4 percent down from the top of each quadrant and chin level 82 percent down from the top of that quadrant. Hair cannot touch the edge of any quadrant. Consistent long-lens studio camera. Precise unretouched pores, ears, stubble, realistic human skin texture and fine hair like a real photogrammetry dataset. Entirely neutral flat even lighting from all sides. No graphic design of any kind.

## Scenery

The [source list](../CREDITS.md#map-models-and-materials) credits each model and surface scan. The game ships the baked files in `assets/scenery`. They are shared by the standalone and hosted builds. The source downloads and offline processing tools stay outside the game.

### Rebuilding the models

Use Python with Requests and a recent Node.js. The bake uses the project's copy of Three.js. These commands install the two offline processing libraries in the same cache that holds the original glTF files.

```sh
npm install --prefix "$HOME/.cache/trenches/scenery" meshoptimizer@1.3.0 sharp@0.35.6
python tools/scenery-fetch.py
node --expose-gc tools/bake-scenery.mjs
node tools/bake-wear.mjs
node tools/bake-terrain.mjs
node tools/bake-finish.mjs
node --expose-gc tools/bake-foliage.mjs
node tools/bake-site-light.mjs
node tests/site-shade.mjs
node build.mjs
```

The fetcher requests only the models in `tools/scenery.json` and the vegetation and surface sources in `tools/scenery-nature.json`. It verifies the file digests supplied by Poly Haven. To inspect individual assets, run `node tools/scenery-source.mjs wheelchair_01 rock_face_02`. The source meshes of the conifers are large. Allow several gigabytes of free memory for the foliage bake.

Each prop has one vertex pool and two index lists. Both use the same UVs, material and tangent space. The renderer chooses the index list by distance and projects a separate soft contact mask under the prop or against a wall. Shots use a stable index of the close geometry. A change of view or Adaptive resolution cannot move a bullet stop. The simplified navigation footprints are authored in the map files.

The material atlas holds two normal components and surface gloss. The wear channels combine scratches, embedded dirt and oxide. Terrain channels carry rock relief, damp sand and broken concrete. The vegetation atlas comes from rendering the original meshes with cutout leaves and directional shadows. The runtime bends their tips in the wind while keeping roots still.

### Contact lighting

The optional art rebuild for Metro, Oil Rig 07 and Blackpine Pass needs Embree 4, g++ with OpenMP and the Sharp package above. `node tools/bake-site-light.mjs` uses the same mesh builders as the game. It casts short rays from the panels and fittings against each level, including the placed glTFs. Each truck sees its own body, equipment and ground plane so its lighting follows it down the road. The road shader handles the moving shadows.

The baker gives large surfaces a piece of a shared single-channel atlas. Small fittings use the intensity ramp at the top of that image, so all panels can use the same shader. The UV data includes a signature for each batch. A stale batch uses neutral lighting and logs a warning. Run `node tests/site-shade.mjs` to check for mismatches. `--layout` reports the packing without writing anything. `--quick` writes a lower-sample preview, so repeat the full bake before shipping.

### Capturing reflections

Use the built game to capture the surfaces seen by windows, metal and optics. With Playwright and a hardware-accelerated browser available, run the following from the project root.

```sh
python tools/bake-reflections.py --sites
node build.mjs
```

The site probes cover the train and platform, the rig, Blackpine Pass and Cape Sira. The city and trench probes have separate bakes described in the [build guide](../README.md#build-and-test).
