# Light Slice

A browser-based first-person shooting sandbox with multiple locations, moving pedestrian targets, traffic and atmospheric weather.

## Locations

- **Rainy Downtown** — the original overcast city street, wet asphalt, rain and lightning.
- **Industrial Zone** — a muted industrial district with storage tanks, gantry cranes and elevated pipework.
- **Coastal District** — a brighter waterfront setting with palm trees, a waterfront boardwalk and moored boats.

Choose a location and difficulty before entering the session.

## Gameplay

- Fixed rooftop vantage point with first-person mouse-look.
- Hold right-click to scope; left-click to fire.
- Hold Shift while scoped to steady your aim temporarily.
- Four switchable weapons: M700 sniper, AR-15, 9mm pistol and pump shotgun.
- Weapon-specific magazine sizes, fire rates, recoil, ranges, adjustable scope zoom and reload times.
- Hold left-click for automatic rifle fire; use 1–4 or Q to switch weapons.
- Three ammunition profiles: Standard, Precision and Heavy (V to cycle), each changing spread and damage.
- Reticle-aligned hitscan: scoped sniper shots follow the exact centre of the scope; weapon spread is applied in camera-space only where appropriate.
- Shotgun pellets can register separate hits on multiple targets in one blast.
- Moving traffic can also be hit for bonus points.
- Individual ammunition reserves are maintained when switching weapons.
- 18 moving pedestrian targets with hit reactions, varied clothing and accessories.
- Body hits award 100 points; headshots award 250.
- Session statistics, accuracy, score and end-of-session summary.
- Shell ejection, casing bounce, bullet trails and impact particles.
- Animated traffic, tyre spray, rain, lightning and delayed thunder.
- Procedural rifle, reload, hit-confirmation and weather audio.

## Controls

| Input | Action |
| --- | --- |
| Mouse | Look around |
| Hold right-click | Scope |
| Hold Shift while scoped | Steady aim |
| Mouse wheel while scoped | Adjust scope zoom |
| Left-click | Fire |
| R | Reload |
| 1–4 | Select weapon |
| Q | Cycle weapon |
| V | Cycle ammunition type |
| Esc | Pause / release mouse |

## Tech

- Three.js (loaded from jsDelivr)
- JavaScript modules
- HTML and CSS
- Web Audio API for generated sound effects

## Run locally

Run a static server from the repository root:

```bash
python -m http.server 8000
```

Then open http://localhost:8000.

## Status

Playable browser prototype. The environments, NPC models, sound design and gameplay feedback are being iterated. Browser compatibility and performance still need hands-on testing across devices.


### Field Build 03 — movement and weapon feel

- Pedestrians now pause briefly at the edges of their walking path, turn their heads and resume walking instead of constantly reversing direction.
- Arm and leg movement blends smoothly between walking and idle states.
- The first-person weapon now has restrained idle sway and a visible recoil response.
- Location selection rebuilds the selected district, and pedestrians remain within the open central street corridor.

### Latest environment and pedestrian polish

- Added distinct location landmarks: a downtown clock tower, industrial gantry cranes and pipework, and a coastal boardwalk with boats.
- Added pedestrian silhouette variety with backpacks, caps, and shoulder bags.

## Performance and graphics
- Choose Low, Medium or High graphics before starting.
- Low reduces render resolution and visible rain; Medium balances resolution and weather density.
- Medium disables real-time shadows; High enables reduced-resolution shadows and higher render resolution.
- Graphics presets can be changed from the start menu before or during a session.
- Building facade windows use instanced meshes to reduce draw calls.
- Hit particles and shell casings share geometry/material resources and are capped.

## Game systems
- Timed contracts with increasing target counts and payouts.
- Credits and XP are earned for confirmed target hits and completed contracts.
- Rank progression levels up as XP thresholds are reached.
- Hit streaks grant escalating rewards and expire after a short pause.
- Credits, XP, rank, completed contracts and personal best score persist locally.
- Session results include earnings and completed contracts.

## Presentation and replayability
- Refined animated front menu, profile summary, daily operation card, session results and responsive layouts.
- Four modes: Contract Run, Time Attack (120 seconds), Precision Trial (90 seconds) and Daily Ops (120 seconds).
- Precision Trial gives headshots a larger score multiplier.
- Daily Ops rotates its target-hit requirement each local calendar day and grants a one-time daily reward.
- Personal best score and accuracy records are tracked separately for each mode, difficulty and location.
- Session results identify new personal bests and show mode hits and headshots.
- Profile progression and records are stored locally in the browser.


## Field Build 02 revamp

The current visual pass refreshes the main menu, loading screen, HUD, contract panel and results screen with a darker urban-operations art direction. The city layout has also been opened up around the central avenue: the central road is wider, buildings no longer occupy the two plots immediately beside the main shooting corridor, and starting camera angles have been adjusted to favor a clearer street view.

This remains an evolving browser prototype. The revamp has been committed to the default branch, but a live browser playtest is still required to validate camera sightlines, map readability, performance and weapon feel across all four shooting positions.


## Overhaul 01 — city atmosphere pass

- Added a consistent street-furniture pass across all districts: roadside trees, streetlights, illuminated lamp heads and traffic-signal assemblies at major crossings.
- The new props are placed outside the central pedestrian and vehicle corridor to preserve the main road sightline.
- Updated the front-menu build label to Overhaul 01.
- The scene remains procedural and should be visually checked in a live browser for prop placement, sightlines and performance on each graphics preset.


## Overhaul 02 — combat feel foundation

- First-person weapon silhouettes now include additional receiver, magazine, handguard and rail details, with weapon-specific visibility and proportions.
- Weapon reports now use separate synthesized sound profiles for the M700, AR-15, pistol and pump shotgun rather than one shared rifle sound.
- Reloading now has a visible weapon dip and return animation, and the HUD displays the active weapon's reserve count.
- Hitscan rounds now test world geometry and stop at nearer cover instead of passing through buildings and props.
- JavaScript syntax was checked after the changes. A live browser playtest is still required to validate the new weapon visuals, audio balance and cover interactions.


## Overhaul 03 — district layout pass

- Industrial Zone now has a freight-yard identity with paired rail lines, sleepers, stacked cargo, gantry loading frames and a hazard barrier.
- Coastal District now has a marina promenade with mooring posts, pier-side sheds and buoy lights along the water edge.
- Rainy Downtown now has a civic square with raised planters, a glass-sided transit shelter and a clock-plaza structure.
- The new district pieces are placed outside the central pedestrian shooting corridor; live browser checks are still needed for final composition, sightlines and performance.
- JavaScript syntax check passed after the layout changes.


## Overhaul 04 — traffic motion polish

- Vehicle wheels now rotate in sync with each car's movement.
- Cars have a subtle suspension/body movement so traffic feels less like rigid boxes sliding along the road.
- Traffic motion remains delta-time based and uses the existing small vehicle pool to avoid creating new objects during gameplay.
- JavaScript syntax check passed. Live browser testing is still needed to assess the visual result and frame pacing.


## Overhaul 05 — district atmosphere

- Industrial Zone now has lightweight animated smoke drifting from its industrial skyline.
- Coastal District has subtle animated water-surface ripples along the waterfront.
- Effects use small point sets and update existing buffers rather than spawning meshes during gameplay.
- JavaScript syntax check passed; visual tuning still needs live browser testing.
