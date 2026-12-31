# Trenches test results

## Solo 1v1 difficulty

The 30 December 2026 UTC standalone build was 38,005,118 bytes with SHA-256 `785223f9d66792b7bf0fe2abf911dbd12197046088ecf210ca595d831b6093f9`. The launcher and LAN builds matched the standalone game. The live page matched build `1798605311`, including all 87 asset blocks in its three packs.

The controlled drill used the same 24 starting conditions per level, a stationary target seven to eight metres away and an M4 for both rivals. The game simulated shots for up to two seconds after contact. Damage stops accumulating once the target falls. These measurements describe that specific drill.

| Difficulty | Mean time to first shot | Mean damage | Eliminations in 24 starts |
| --- | ---: | ---: | ---: |
| Easy | 1,047 ms | 10.3 | 1 |
| Normal | 584 ms | 57.8 | 11 |
| Hard | 401 ms | 94.0 | 22 |
| Super Hard | 235 ms | 100.0 | 24 |

The bow drill used the same starting positions and stopped after one fully drawn arrow per start. Mean time to release was 2.287 seconds on Easy, 1.674 on Normal, 1.421 on Hard and 1.205 on Super Hard. Opening arrows hit 0, 0, 11 and 24 times out of 24 respectively. Every shot used one arrow and respected the draw time and recovery interval.

A moving target crossed an open lane at 7.77 metres in the Forecourt. It used the normal strafe controls, reversed direction 0.92 metres either side of centre and never returned fire. Each level faced 12 runs with each of the 14 shuffled weapons. The drill stopped at two seconds for firearms or 0.2 seconds after the first arrow was released. The 672 encounters measure the bot under these specific conditions.

| Difficulty | Starts with at least one hit out of 168 | Eliminations in 168 starts |
| --- | ---: | ---: |
| Easy | 19 | 1 |
| Normal | 56 | 16 |
| Hard | 130 | 88 |
| Super Hard | 164 | 162 |

- The 1v1 regression covered 14 sections, 4,360 movement checks and an 11-round match. Another 56 first rounds used seeds 8200 through 8213 once per level. Each bot had to find and defeat a stationary player from its normal spawn. All 56 finished within the time limit. Median time from first sight to elimination was 6.43 seconds on Easy, 3.53 on Normal, 2.52 on Hard and 1.15 on Super Hard.
- Switching levels from Pause preserved ammo, health, timer, score and positions. Keyboard selection, storage recovery, reload and seven window sizes from 320 × 640 to 1920 × 1080 passed. Switching to Crossfire restored the loadout controls.
- On the packaged online page, typing Super Hard set the opening countdown. After GO, the test paused with P, selected Easy, resumed and paused again. Easy persisted through the trip to Crossfire and back.
- The room replay checked every seat in two- and three-player 1v1. No solo skill appeared in a player room. Returning to solo restored Super Hard. Two clients in a private room on the live site replayed a Rescue evacuation and started a Metro duel. Both received identical match rules.
- The visibility checks compared 232,704,000 pixels across 1,010 views at 640 × 360. All six maps matched with culling on and off, using surface normals for Cape Sira. The highest channel change was zero. The Oil Rig instrument test repeated four edge-on views 20 times each in alternating day and night light. All 80 pairs matched.
- The regression suite also passed bow handling, enemy hearing, defenders, night vision, both helicopter doors, the co-op flight, smoke and sparks, practice, rescue and escort. Browser tests ran on Intel UHD 630 under a CPU quota of 15% of one core. No frame rate was measured.

## Rescue flyaway and map models

The 30 December 2026 UTC standalone build was 37,999,640 bytes with SHA-256 `d10df83276541b2a3eaa4b0bc1dd9f45a8a877ad9fa86574bba4286e19dffb20`. The headless checks ran under a CPU quota of at most 15% of one core. Timing below uses the simulation clock. These checks do not estimate live FPS.

- Four Rescue runs cleared all five levels with both hostages alive. Day seeds 1 and 2 finished in 110 and 129 seconds. Night seeds 3 and 4 finished in 117 and 118 seconds. Boarding froze the mission timer.
- The helicopter tests used both doors, two or six passengers and 248 samples of the blast. With no new look input during the turn, the target stayed within 0.072 radians of the lens axis. An intentional turn held through the explosion. The roof remained intact until the helicopter cleared it. Redeploying restored visibility and reused the departure geometry.
- The co-op test replayed 75 world updates from a downed lead. The guest called for boarding from the other door, lost 1.125 seconds of simulation and skipped five updates during the blast. The two views were within 18 ms during the collapse. Each heard all three reports once.
- The offline mix measured −28.9 dB RMS just before the blast and −13.7 dB RMS in the loudest blast window. The full test mix peaked at −4.5 dBFS.
- The smoke comparison used 11 frames at 512 × 288. Trimming the corners of the particle quads reduced their covered pixel samples from 2,221,849 to 1,841,365 (17.12%). Mean absolute channel difference was 0.00179 on a 0–255 scale. Aircraft culling passed 56 views covering 2,064,384 pixels.
- The graphics pass covered all six locations, including both light settings at the clinic, pressure readings on the rig and curtain movement on Ashline. The refreshed contact shading matched all 428,142 scenery vertices. All 96 reflection captures were refreshed.
- Escort, landing, practice, weather, convoy, freighter, tunnels, Dead Drop, weapon alignment and all 13 LAN relay checks passed. The LAN page matched the standalone file. The launcher matched with its shared Three.js library inlined.
- Hosted build `1798601615` passed byte comparisons for all 87 asset blocks in the three packs. A private two-seat Rescue room relayed the boarding action, five flight snapshots and a win over live WebSockets.

## Dead Drop, map effects and animation

The standalone release on 29 December 2026 was 37,902,550 bytes with SHA-256 `38e57cd484401d283d3385b7e4347f8a7d7c5fed446911e4778f85b3e7ead3b2`.

The gameplay test stepped the actual simulation without a continuous render loop. Camera checks used a separate pass. Both ran with a CPU quota of 15% of a single core. The times below are in-game durations. These runs do not measure frame rate.

- All 20 matches ended with a third upload. With a stationary human seat and four active bots, match times ranged from 53.08 to 149.59 seconds. The median was 86.79 seconds. Five seeds per map yielded 224 bot pickups and 105 uploads. The seeds were 761, 97, 1159, 933 and 442.
- A player could win without an elimination, lose progress by leaving the radio, and break a five-minute tie with the next upload on all four maps. A solo replay tour went from Metro to Oil Rig, Ashline, Dust Veil and back to Metro. It kept the night setting and kit, cleared the scores and reset the case.
- One page replayed 15 JSON world updates from the lead through the guest handler. It checked the lead's interrupted upload, a recovery, fog, the drone restriction and a guest victory with three uploads. The transport in this test was in memory.
- An isolated navigation test moved a courier along the game's routes with collision active, with 49 deliveries on Ashline, 21 on Metro and 26 on the rig. All four maps had four working canister positions in the game. The fixture tests checked blocked shots, duplicate releases and recovery of bot vision.
- The shoulder test checked 3,450 poses at four render cadences from 30 to 120 Hz. The game tests covered 42 vault landings, 4,110 character poses and 5,457 first-person transitions. The final grip gap measured zero and maximum sight movement in the alignment check was 0.36 pixels.
- The warmup test checked five deployment selections. It kept dormant locations out of the warm draw and preserved scene order, parents, culling and visibility. A genuine WebGL context loss was induced with Metro active after visiting Oil Rig. Both scenes rendered with textures and the flight recorder after recovery.
- The camera checks covered the day and night station clock, the rolling evacuation notice, a case on the deck, in hand and on a carrier, the upload meter, fog by day and night and the personal results row. Separate views checked the clinic, Ashline, Blackpine and Cape Sira.
- All 13 relay tests passed. They include queued kits and independent pause menus in Dead Drop.
- The hosted page matched the release build. All 87 asset blocks in the three live packs matched the offline file. Two clients joined a private night Metro room, changed a kit mid-match, relayed a case update and a canister event, and returned to the lobby after the round.

## Scenery and multiplayer controls

On 29 December 2026 the standalone build was 37,853,588 bytes with SHA-256 `2e638327ea6ee595b6135cbc292864a619d6c4ae0aed0488ab7f6e9b49042a47`. The online build uses three cacheable files. The pack check compared 87 asset blocks with their standalone equivalents. A browser test truncated one download, dropped two more requests, retried only the affected files and kept the selected map.

### Multiplayer

- A guest could move and damage the lead during the lead’s menu. A private two-browser convoy test on the local Worker checked both players’ clocks with each menu open. In solo Crossfire the clock stopped.
- Each Crossfire player changed kits, kept the current magazines and received the queued kit at the next respawn. Both scores survived. A round could end with the menus open. The clock continued with animation frames disabled for a hidden lead, and a rematch started correctly with the guest already hidden.
- The original black spectator feed reproduced with a nonfinite camera field of view. The regression checks read the rendered world and both camera matrices as the host and guest watched each other, switched to a bot, detonated drones and lost the observed bot. A second test looked down at the platform in Vesper Metro, where an invalid light sample had kept the exposure black even after looking up. The helicopter and three-player duel checks also inspected the spectator feed.
- All 12 relay tests passed. A stale pause request could not freeze another seat. A loadout change from the wrong round or game mode could not change the roster.

### Maps and rendering

- The automated player completed 20 matches across four arenas. After 12, 24, 36 and 48 deployments the renderer held 842 geometries, 204 textures and 126 shader programs. All six maps restored the active mission after forced WebGL context loss.
- Shots broke 12 passenger windows, eight control room panes and two workshop windows. The eight cab panes stopped shots. Tests checked eleven material hits, wet and sheltered footsteps, bullet splashes, expiry and reset. A comparison with the full mesh raycaster checked 407 rays in the hospital and trenches.
- Moving a wheelchair, a refuse bag and a fire extinguisher restored the ward route, the street approach and a civilian's sheltered position. The traversal, partition, duel and escort drills passed after those changes. The duel drill included 4,360 movement trials across 14 sections.
- Diagnostic captures compared optimized and full geometry across 1,010 camera views. In a repeat Metro comparison, one pixel in each lighting mode exceeded the two-level tolerance. The largest channel difference was 6 out of 255. The strict visibility test remains sensitive to this difference. No tolerance was changed.

During development, a 1920 × 1080 Adaptive run on the i5-8400T with UHD 630 averaged 59.04 FPS in Dust Veil and 57.68 FPS in Ashline. These measure headless Chrome frame intervals on an intermediate build. The final release did not receive another performance run. The extended browser checks were stopped early to limit CPU usage.

## Convoy Ambush at Blackpine Pass

Tested on 29 December 2026 UTC on an Intel Core i5-8400T with UHD Graphics 630. The standalone build is 25,241,564 bytes with a SHA-256 of `1bb7e7207f30e86765c409dc80ac7ee99ad2a0b8e68f45de660295d1d093da31`. The online build prepared locally is 25,241,593 bytes. The LAN server returned the exact standalone file. The Game Vibes install matched after inlining its separate Three.js file.

In a 1920 × 1080 window, Adaptive averaged **59.95 FPS** over 4,937 frames. The internal height ranged from 648 to 720 pixels and averaged 716. The median interval was 16.7 ms, the 95th percentile was 23.0 ms and the 99th was 24.5 ms. There were 32 intervals over 25 ms. The longest was 51.8 ms. Seed 1 reached green smoke at 16.7 seconds, held for 54 seconds and completed extraction.

The browser ran the live audio mixer with the output device muted. These are browser callback intervals in headless Chrome with ANGLE and Mesa OpenGL ES 3.2, excluding startup and menus. The pilot reads the map and aims much faster than a typical player. It uses normal movement, firing and reloading. The timing run includes the entire ride, impact, escape, defence, approach, boarding and lift-off. The mission clock stops at touchdown.

### Gameplay and integration checks

- The map test found 10,454 connected cells and checked 113 routes. All five seats had a clear path through the tailgate. The canopy stopped upward shots, the bed stopped downward shots and the landing pad had overhead clearance.
- The mission test checked the opening trigger lock, human presence at the smoke, the single resupply, all four attacks, a paused approach, squad takeover, a squad wipe, timeout and a clean restart. A second run played through the complete mission and debrief.
- Two LAN clients occupied different truck seats. The guest dismounted first and held the signal alone while the lead stayed in the truck. Both saw the same boarding time and outcome, then redeployed in daylight. The guest's solo night briefing survived the change.
- The local Worker tests covered the room listing, invitation, both loadouts, the opening objective, squad status and shared pause. All 11 relay tests passed, including restoration of a night-only room.
- All 47 gameplay drills passed, as did the controls and all four seeded Rescue routes. The drone pilots completed 12 pursuits and 12 dives on each of the six maps.
- The deployment tests switched between the six maps 48 times. At the end of each batch of 12, the renderer reported 848 geometries, 190 textures and 125 programs. A graphics context loss during loading and another during play both recovered. The second retained the selected map, clock, seed, health and magazine.
- The offline mixer test checked the diesel engine, wind, fire, impact and pilot calls. The measured engine and impact windows were −30.5 and −15.1 dBFS RMS. The dialogue bank contains 12 cues.

Run `node tests/blackpine.mjs`, `python tests/convoy.py --out screenshots/pass`, `python tests/lan.py --convoy` and `python tests/arenas.py --map pass --combat --height 1080` from the project root. See the [test commands](../README.md) for the audio, deployment and isolated multiplayer checks.

## Vesper Metro and Oil Rig 07

An Intel Core i5-8400T with UHD Graphics 630 ran the standalone game from a local file in headless Google Chrome on 29 December 2026 UTC. Chrome used ANGLE with Mesa OpenGL ES 3.2. The audio mixer ran throughout combat, with Chrome's output muted. The SHA-256 of the timed standalone file is `49846777544b16b0e9cc2280219a9adef876d538b46f8ba25891fa129967bc1d`.

Each run drives a full Breakthrough match, including the approach to the first transmitter, all three captures, aiming, firing and reloading. The pilot supplies inputs on the normal 120 Hz simulation ticks. It knows the map and aims much better than a human. Timings measure the interval between browser animation callbacks, excluding startup and menus. They can't measure when the monitor actually displays each frame.

The viewport size is the browser window. **Adaptive** adjusts the internal rendering height according to load. The three heights in each row are the minimum, mean and maximum. Other desktop programs were in use during these measurements, and an average near 60 FPS still includes slower frames.

| Window | Location | Light | Frames | Mean FPS | p95 ms | p99 ms | Over 25 ms | Height (px) |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| 1920 × 1080 | Vesper Metro | Day | 2,308 | 59.80 | 17.7 | 22.0 | 8 | 612 / 688 / 720 |
| 1920 × 1080 | Oil Rig 07 | Day | 2,204 | 59.74 | 20.2 | 23.5 | 11 | 612 / 670 / 720 |
| 1920 × 1080 | Vesper Metro | Night | 2,359 | 59.42 | 19.4 | 25.1 | 24 | 576 / 702 / 720 |
| 1920 × 1080 | Oil Rig 07 | Night | 2,098 | 59.75 | 21.4 | 25.4 | 26 | 648 / 703 / 720 |
| 1280 × 720 | Vesper Metro | Day | 2,310 | 59.85 | 17.7 | 22.4 | 11 | 684 / 714 / 720 |
| 1280 × 720 | Oil Rig 07 | Day | 2,217 | 60.01 | 17.1 | 21.1 | 6 | 684 / 720 / 720 |
| 1920 × 1080 | Dust Veil | Day | 2,219 | 59.41 | 21.7 | 23.6 | 10 | 689 / 746 / 810 |
| 1920 × 1080 | Ashline | Day | 1,703 | 59.61 | 21.0 | 23.5 | 6 | 648 / 679 / 720 |

To repeat these matches, run `python tests/arenas.py --combat --height 1080`. Add `--night` for the second pair or use `--height 720` for the third. Use `--map district` or `--map ashline` to time the original locations. The night results come from separate browser sessions after the first test process stopped during the rig run. The table uses complete matches only.

### Loading

The standalone file is 24,772,044 bytes. Decompressing the 12 embedded asset streams reproduced all 5,023,415 original bytes with both base64 decoders. The local online build and Game Vibes copy share the same gameplay code.

The new maps' timed runs reached a playable title screen in 9.3 to 9.4 seconds. Starting a different map from the title also has a one-time cost. At a 1280 × 720 viewport, a test waited 1.6 seconds after selecting each card and measured from the Deploy click until a GPU fence signaled the first frame was complete. Without preparation the station took 533 ms and the rig 733 ms. With preparation the station took 83 and 95 ms and the rig 119 and 66 ms in two runs. Preparation moves work into the menu, where one rig frame still took 247 ms under load. Deploying immediately can still require a synchronous build.

### Play and rendering checks

- The route tests reached all 4,475 walkable grid cells in the station and all 6,732 on the rig. They checked 132 and 141 routes respectively, including access to the objectives, spawns and duel areas.
- The pilot completed Breakthrough, Holdout, Crossfire, Gun Run and Bows on both maps by day and by night. All 20 matches ended in a win. A separate rules test covers 16 mode and map combinations across all four field locations, including contested captures, signal loss, respawns and 116 lives.
- The duel drill checked all 14 areas, including the three new station sections and two on the rig. The full set of 47 gameplay drills passed. Four accelerated Dust Veil rescues reached the roof with both hostages and replayed exactly from a mid-mission restart.
- The five-map sprint drill measured 3.3 m/s walking and 4.4 m/s running in the station and on the rig. The stamina check returned to walking after 5.3 seconds and recovered during rest.
- In `python tests/drone_flight.py --perf`, the FPV pilot finished 60 of 60 routes and 60 of 60 dives across five maps. The new routes crossed a train vestibule and passed beneath the rig catwalk. Across the ten 150-frame walking and drone samples at 1280 × 720, the 95th percentile was 16.8 to 16.9 ms.
- Both locations recovered from a forced graphics context loss during startup and again during play. The tests checked the map, lighting, health, ammunition, shot count and match clock after restoration.
- The host and guest in `python tests/lan.py --arenas` captured the first post, played a 1v1 round and piloted a drone on each new map before returning to Rescue. The two clients' reported drone heights differed by less than 0.5 mm under the carriage roof and rig catwalk in the final run. The existing multiplayer mode, drone and duel suites also passed, including three-player spectating and flight with simulated packet jitter.
- Two browsers joined by invite on a local instance of the online Worker. Both new maps passed the loadout, first objective, squad status, shared pause and resume checks. A guest watching the room list saw the host switch to Metro and then to the rig, and joined the correct location. The relay passed all 10 Node tests, including restoration of both maps in each of their six modes.
- Forty deployments alternated between the five locations in both lighting conditions. Every ten deployments the renderer reported 822 geometries, 185 textures and 121 shader programs. Rapid browsing, an interrupted station build and a completed rig build all preserved the correct map and navigation data.
- On the established maps, culling checks compared 174 views in Dust Veil, 110 in Ashline and 150 at Cape Sira. All 434 matched with and without the optimization. The ship comparison isolates static surface normals to exclude motion on the water.

### Models and camera

These measurements isolate individual changes. Triangle counts describe the work submitted for those models. The full-match table above reports overall performance.

- Across 13 firearms in carry and sight views at 960 × 540, the weapon color pass went from 1,487,573 to 1,113,856 triangles. With depth and fresh shadows included the total went from 2,526,903 to 2,142,879. Of 34 comparisons with full geometry, 31 were pixel-identical. Three scopes differed by one color step, also observed between repeated reference frames. The handwork drill passed 24,123 frames.
- Packing the arrow and removable magazines along the narrowest available axis reduced weapon volume storage from 82,502,298 to 63,968,688 bytes. The 27 component scans in 15 models matched all 60,116,142 logical shading bytes. The maximum change in sample position over 581,269 vertices was 0.008 texel. The median CPU time for three runs of the volume fill fell from 1,546 to 986 ms.
- Four allied and four hostile models together, excluding weapons, cost 2.2% more triangles at 1 m. They cost 6.9% fewer at 4 m, 7.4% fewer at 7 m and 12.1% fewer at 20 m. The head, shoulder and equipment changes preserved all eight collision meshes. The grip and hit tests passed 141 frames and 55 probes respectively.
- Hiding occluded helicopter parts removed 33% of submitted aircraft triangles over 56 views. All 2,064,384 tested pixels matched. Added exterior detail costs 1,140 triangles at close range. Draw calls for the flying drone fell from 9 to 4, and from 19 to 6 on approach to its case.
- At a 1280 × 720 viewport the Cape Sira ride, approach, deck, stern, engine room, pilot and passenger views each averaged 60.0 FPS. These were short 100-frame samples from `python tests/coast_perf.py 720`. Adaptive used heights of 684 to 720 pixels.
- The 720p lens comparison alternated the two shaders over 32 pairs per view. Paired median GPU savings were 11.4% on the deck, 14.1% through the scope, 8.4% turning in the station, 24.5% aiming through night vision and 11.1% during a night vision transition with damage. The maximum RGB difference was one step out of 255 in each test.

## Earlier release measurements

An Intel Core i5-8400T with Intel UHD Graphics 630 ran the standalone release in headless Google Chrome using ANGLE with Mesa OpenGL ES 3.2, on 28 December 2026. Ordinary desktop programs were open at the time. The SHA-256 of the benchmarked game is `e614dbe9ee7ae7c1a0360b01d5fa7e88b39a50993568223077e61832971f00f5`. The release that followed it only corrects one line of help text in the armory.

### Real-time mission

Run `python tests/check.py --benchmark` to repeat the scripted rescue using seed 1. The test runs from a local file with a 1920 × 1080 viewport. Adaptive used an internal height between 648 and 810 pixels. Both hostages reached the helicopter. The player fired 66 rounds and finished with 100 health.

The test records wall-clock time between browser animation callbacks from deployment through takeoff, including firefights, falls, stairs and hostage release. Chrome processes the audio with output muted. Loading and menus are excluded. Callback timing cannot establish precisely when the monitor displays each frame.

| Area | Intervals | Mean FPS | 95th percentile | 99th percentile | Longest | Over 25 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Street and reception | 994 | 59.41 | 24.0 ms | 26.8 ms | 34.1 ms | 20 |
| Medical wing | 1,526 | 59.83 | 24.4 ms | 25.0 ms | 29.2 ms | 16 |
| Administration | 1,569 | 59.90 | 24.6 ms | 25.6 ms | 28.3 ms | 33 |
| Residential | 2,008 | 59.59 | 23.8 ms | 24.8 ms | 28.0 ms | 18 |
| Roof and extraction | 1,657 | 59.54 | 23.5 ms | 25.0 ms | 52.6 ms | 17 |
| **Whole mission** | 7,754 | 59.66 | 24.2 ms | 25.3 ms | 52.6 ms | 104 |

The busiest frames reached 178 draw calls and 478,284 triangles across all passes. Those peaks can occur in different frames. Display refresh rate, GPU drivers and background activity can change the result.

The later build with new inspections and reloads (SHA-256 `6275e74d2e2167ebcec0a872ca3895be74a6f17c0c4ae45775912aa8063a96b1`) ran the same mission by night at a mean of 58.99 FPS over 8,709 intervals: 23.6 ms at the 95th percentile, 24.8 ms at the 99th, 52.1 ms at the longest and 70 over 25 ms. The internal height ranged from 486 to 810 pixels.

### Ashline

`benchField(20, mode, 1)` in `tests/field.js` walks the trenches from the assembly bay through the bunker to the north line for 20 seconds, shooting and aiming on the way.

| Mode | Mean FPS | Median internal height | Over 25 ms |
| --- | ---: | ---: | ---: |
| Breakthrough, day | 60.0 | 648 | 0 of 1,200 |
| Alone, night | 60.0 | 648 | 0 of 1,200 |
| Holdout on Dust Veil, day | 59.2 | 689 | 16 of 1,185 |

### Under Ashline

The galleries, ladders, sniper, blankets, bodies and scares were checked on 28 December 2026. Every waiting place can be walked to from both ends and, on each side, without going outside. Climbing a ladder takes 2.7 seconds. Somebody standing in the open is first hit after about 10 seconds, or 13 when crouched. In a quiet three minutes underground there are 8 scares. All ten kinds start and stop by themselves, and none happen in player-versus-player modes. In a two-browser game, a body getting up, a man coming over the edge, the sniper and a lantern going out all appear on both screens.

Hiding what a doorway conceals was compared with drawing everything from 60 positions. No frame differed by more than five pixels. Underground a frame needs 85 to 135 draw calls, and the open trenches at the start need about 260. Four views of the trenches took 22.8 ms of GPU time at 720p and four in the galleries 20.5 ms. The same four trench views in the previous version took 24.1 ms. In real time, nine seconds through the trenches ran at 59.1 FPS and nine through the galleries at 59.0, against 60.0 in the trenches of the previous version. A longer run while a browser was starting up on the same PC fell to 45.8. The PC was in use during those measurements, so treat them as a comparison only.

### Loading

The title screen is ready in about 8 seconds from a local file. The version before the new pistols, the knife and their recordings took 6 to 7.

### Gameplay checks

All 47 drills in `python tests/check.py` passed, with the controls and four accelerated rescues by day and by night. The rescues then restart partway through a floor and must replay exactly. That check found bots keeping the lean of their last life, which let a defender see the player's starting point through the edge of a wall. The `handwork` drill inspects every gun from end to end, breaks the inspection off for a reload at three points, then reloads it with rounds left, from empty and after a missed insertion. Over 24,123 frames it checks the wrists, looks for hands or guns that jump, and requires the magazine and the action to end where they began. The `blade` drill checks every frame of every knife movement, the cuts, the hold-fire order and that the knife is gone after a respawn. The `instinct` drill checks what bots notice and what they do about it. The `trench` drill plays three nights of Alone.

The `openings` drill fires 3,407 shots at doorways, sills and corners on all six floors and compares each with the view from the lens. In 119 of them the barrel sat behind an edge the lens could see past. The build before it (`6275e74d…`) stopped all of those rounds, and this one stops none. `tests/audio.js` measures how long each step on Dust Veil goes on hissing after the heel lands. The recording used before came within about 2 dB of the average water step at its worst; the new ones are at least 20 dB below their own strike. These changes add one ray to each shot and were not benchmarked again.

The `wallbang` drill (build SHA-256 `604d862a5f9bac733bef617d259a709d05d572efad087333762dd054e61e8434`) fires all 13 guns from both sides through the 11 computers and 31 door leaves of Dust Veil and through its 4 free-standing desk lamps. Every round came out. At 161 spots on the walls between rooms the M4, Kestrel, Jackal, Longbow and Desert Eagle got through and the other eight guns did not, nor did a bot's rifle. A chest-high round through such a wall took 28 health from a defender with the M4 and 97 with the Longbow. The drill then sprays each floor and the trenches at random with the Longbow and follows every round that comes out of something. None crossed an outside wall, the stairwell, a pillar, a floor or a trench bank. Bullet holes stay on walls and floors only; computers and other furniture show dust or sparks. Finding the far side of a wall takes about 20 to 45 microseconds per hit. The frame rate was not benchmarked again.

The `duel` drill (build SHA-256 `6165ca0944b4f91bcbf947a015c69b1e0cf4a359d9cf0e531866227b8d80f0d3`) checks the eight 1v1 areas. It runs, jumps and climbs at every edge from 366 places in eight directions and never gets out. The gun that goes through the most is fired at every set of boards from both sides, at four heights, and nothing passes. The drill then plays a match with a trade, two time-outs, a lost round and seven wins, and no gun comes round twice. A bot found a player who stood still in every area, within 8 to 54 seconds. `lan.py --duel` plays it with two and then three browsers, including a guest's shot, a rematch and players leaving mid-match. `online-duel.py` passed on the deployed site on 2026-12-28 with three browsers and a refused fourth player.

The `bow` drill draws the compound, lets the string down, looses at full and half draw, and kills somebody five metres away with an arrow that stays in him. Each of the three pins is within a millimetre of where its arrow goes. The string stays 84 mm from the forearm. Five bots then play 55 seconds on each map: 12 kills from 33 arrows on Dust Veil and 7 from 9 on Ashline at night. `python tests/lan.py --bows` has a guest draw and kill the lead, and checks that both screens saw the same arrow.

The `drone` drill flies the quadcopter from its case into walls, a floor and a ceiling, runs it at full speed down a trench (8.5 m/s), puts rounds and an arrow through it without bringing it down, and checks who a blast reaches past a wall. `python tests/drone_flight.py` hands it to a pilot who reacts late and overcorrects, on all three maps: 36 of 36 routes finished and 36 of 36 dives hit. `python tests/lan.py --drone` repeats a guest's flight with packets 45 to 135 ms late.

The `coast` drill plays the helicopter mission by day and by night, takes the crew aboard, flies home by hand, lands on both pads, hits the bridge, the cliff and the sea, lets the deadline pass and ends the mission from the pause menu's control. `python tests/coast_trace.py` follows everybody in the cabin bone by bone over twelve flights. Before the fix a head in the cabin moved by up to 15 cm between frames and the aircraft lagged by 75 cm. Both are now under a hundredth of a millimetre. `python tests/lan.py --coast` repeats the mission with two browsers, including a pilot who drops out in the air.

The `sprint` drill measures the pace on all three maps: 4.15 m/s against a walk of 3.08 on Dust Veil, 3.5 against 2.55 on Ashline and 3.7 against 2.68 at sea. A burst lasts 5.3 seconds and the gun is back up a tenth of a second after letting go.

Running `instinct` after `duel` found that bots kept the waiting time of a 1v1 and stood still at the start of the next match. They no longer do.

A scripted rescue with precise aim won 31 of 32 missions, 15 of 16 at night. No squadmate hit the player in any of them. Before this version a squadmate's burst could drift onto the player, and one mission in twelve ended that way.

A second pilot reacts in 0.6 seconds, aims unsteadily, sees only what is in front of it and never uses cover. It won 1 of 10 Breakthroughs on Ashline before the bots were changed and 4 of 10 after. On Dust Veil it went from 0 to 3 of 10. It rarely survives all five waves of Holdout.

The field checks covered both maps in all four shared modes. LAN co-op, all LAN modes including a knife fight between two browsers, the lobby server, joining by code (wrong, taken, full and mid-match codes, reconnecting and refreshing), the online build with two browsers, both locally and on the deployed site, and closing and restoring the tab mid-mission also passed.

`online-public.py` starts a public game in one browser, finds it on the list in a second and joins it. It switches the room to private and back, refreshes the lead in both states, and picks a game that has already closed. `online.mjs` follows a listed room through a second player, a match, going private and closing. Both ran on a local Worker only. A separate run with shortened timeouts dropped a lead that had stopped answering, passed the room to the guest and kept the other room listed.

The [handling clip](../screenshots/handling.mp4) and [visual comparison](../screenshots/compare.html) predate the current lens and trenches.
