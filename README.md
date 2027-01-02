# Light Slice — Web Edition

A clean rebuild of the browser game, focused on a readable street-level first-person experience.

## Foundation
- New deployment screen and restrained HUD.
- Three themed environments: Old Town, The Works, Harbourfront.
- Street-level WASD movement, mouse-look, sprinting, firing, reload, score and timed contracts.
- Procedural city blocks, street furniture, trees, lighting and moving targets.
- Free Roam, Street Sweep and Precision contract presets.

## Controls
- WASD — move
- Shift — sprint
- Mouse — look
- Left click — fire
- R — reload
- Escape — release/pause

This replaces the previous rooftop shooting-gallery structure rather than extending it.

## Feature development ledger

### Release wave: combat feedback foundation
- Added headshot recognition with differentiated scoring.
- Added short-lived shot tracers and hit impact bursts.
- Added empty-magazine feedback while retaining per-weapon reload/ammo pools.
- Made mouse-look Euler order explicit to reduce camera orientation drift.

Further releases will expand world simulation, NPC behaviour, traversal, mission variety, audio, visual effects, progression, and stability. Features are counted only when implemented and checked; fixes are tracked separately from additions.


### Release wave: traversal and movement stability
- Added sprint stamina with gradual recovery.
- Added crouching with a lower camera height and slower movement.
- Added jumping and gravity-based landing.
- Added collision checks against building footprints, trees and streetlights.
- Expanded walking bounds to include sidewalks while keeping the player out of buildings.

Controls: Shift sprint, Ctrl crouch, Space jump.


### Release wave: sandbox systems
- Added toggleable rain with recycled falling droplets.
- Added a first-person flashlight toggle.
- Added a live minimap showing player position and living targets.
- Added a minimap visibility toggle.
- Added persistent local high-score tracking.
- Added confirmed elimination count to operation results.
- Added weather toggle and clearer control hints.

### Release wave: open-world systems
- Added enter/exit vehicle interactions, steering, acceleration, reverse, braking and handbrake.
- Added vehicle collision response, occupied-vehicle camera follow, headlights and horn.
- Added collectible intel and medkit pickups.
- Added kill-combo score bonuses and contract milestone counters.
- Added a dynamic day/night lighting cycle with a pause toggle.
- Added proximity interaction prompts and persistent lifetime elimination and milestone totals.

### Release wave: law, danger and mission systems
- Added a five-level wanted system with escalating police dispatch and pursuit pressure.
- Added police vehicle pursuit, emergency light effects, player damage and recovery.
- Added a contract objective tracker and elimination progress.
- Added procedural ambient street furniture and additional lighting.
- Added procedural Web Audio weapon and reload feedback.
- Added wanted-level, health and objective HUD indicators.
