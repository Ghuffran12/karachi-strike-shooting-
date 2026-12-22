# Karachi Strike

Survive the city. Complete the mission. A third-person action and zombie-survival game set in Karachi, built with React, React Three Fiber, Rapier and Zustand. It runs entirely in the browser: no backend, no external services, no downloaded assets. All models, sound and music are generated in code.

## What is in the game

**Five Karachi story chapters**, each with its own loading screen, intro and ending cinematic, map, objectives, civilians, animals, infected encounters, supplies and save checkpoints: DHA Karachi, Gulistan-e-Johar, NIPA, 4K Nagan, Shahrah-e-Faisal. Chapters unlock in order. Stages are plain data (`src/game/missions/chapters.js`): reach a location, recover mission items, survive waves, rescue survivors (some on rooftops, some against a timer), board the evacuation vehicle.

**Six original competitive arenas**: Urban District, Industrial Complex, Desert Outpost, Ancient City, Underground Facility, Modern Commercial Complex. Multi-level layouts with ramps, rooftops, connected rooms and long sightlines (`src/game/missions/arenas.js`).

**Game modes**: Zombie Survival (endless waves, safe zone, restocks, a boss every fifth wave, any map), Team Objective (Aegis Unit against Vortex Cell with AI squads, rounds of capture, plant-and-defend and rescue, scoreboard, first to three), Sniper, Pistol and Rifle challenges (three timed stages of static and moving targets, limited ammunition, accuracy scoring, scoped camera), Training Ground, Free Roam (unlocks after chapter 5).

**Infected**: standard, fast, heavy, special (lunges) and boss, on a full state machine (dormant, awakening, wandering, alerted, pursuing, attacking, stunned, defeated). They wake to gunshots, noise events and the flashlight beam.

**Player**: four characters with perks and five equipment classes (pistol, rifle, precision, heavy arcade, non-lethal stunner), three-slot loadouts, health and armour, medkits, battery-powered flashlight, inventory, hitscan shooting with reload and ammunition. Characters and equipment unlock through the story.

**Menu and progression**: all 15 menu entries work (new game, continue, mission selection, game modes, map selection, character selection with 3D preview, equipment selection with 3D preview, training ground, free roam, settings, graphics, audio, controls, credits, exit), three difficulty levels, local save and Continue, best scores, 13 achievements, settings for sensitivity, volume, music, effects and graphics preset. Desktop keyboard and mouse, plus landscape touch controls.

## Run

```
npm install
npm run dev        # development server
npm run build      # production build into dist/
npm run preview    # serve the production build
npm test           # 74 data and logic tests (plain Node)
npm run lint
```

Add `?unlock` to the address to unlock every chapter, character, weapon and Free Roam for testing.

## Controls

| Action | Desktop | Touch (landscape) |
|---|---|---|
| Move / sprint / crouch / jump | WASD / Shift / C / Space | Left stick (push fully to sprint) / Crouch / Jump |
| Look | Mouse (click the screen to capture it) | Drag the right side |
| Shoot / aim (scope for the sniper rifle) | Left / right mouse button | Fire / Aim |
| Reload / interact / medkit | R / E / H | Reload / Use / Med |
| Flashlight | F | Light |
| Equipment slots | 1, 2, 3 | Swap |
| Inventory / scoreboard | I / Tab | Bag |
| Pause | Esc | Pause |

## Quality assurance

- `tests/maps.mjs`: map data integrity for all 12 levels (nothing placed inside a wall, stages valid, six arenas, five chapters).
- `tests/logic.mjs`: zombie state machine, every story stage type, timed rescue, collect stages, checkpoints, Continue, unlocks, achievements, difficulty, character perks, every mode's rules, persistence.
- `tests/browser.mjs`: drives the real game in headless Chromium (software WebGL). Setup once with `npm i --no-save puppeteer-core @sparticuz/chromium`, then `npm run build`, start `npx vite preview --port 4173`, and run `node tests/browser.mjs <scenario>` (`menus`, `unlock`, `story <id> [full]`, `team <arena>`, `survival <map>`, `range <sniper|pistol|rifle|training>`, `free <map>`, `resume`, `mobile`). It plays all five chapters from first objective to the ending, runs a team match on each arena, survival on two maps, Free Roam, all range challenges with real shots, the `?unlock` shortcut, Continue after a reload, and touch controls on an emulated phone.

Not yet tested: real GPUs and real phones (the browser run uses software rendering, so its frame rates say nothing about device performance), long play sessions, balance and difficulty tuning by human players.

## Differences from the full brief

- Characters, weapons and maps are procedural low-poly shapes. There are no Blender or GLB models, textures or recorded audio; sound effects and music are synthesized with Web Audio. Drei, Howler, React Router and Postprocessing are not used because no feature needed them.
- Infected chase in straight lines (no navmesh); team bots steer around walls with whisker checks and can still get stuck occasionally.
- Interiors are single-storey rooms with walkable roofs reached by ramps. Vertical play is ramps, rooftops, platforms and tiered steps.
- Not built: key rebinding, day/night cycle, object pooling, level of detail and instancing (enemy and civilian counts are capped instead), reload and shooting animations beyond arm pose and sound, mission-specific music tracks, hospital staff and similar extra civilian roles, children NPCs.
- Characters: four operatives, not a larger roster. Chapter intros are staged on the street rather than in interior corridors.

## Structure

- `src/game/missions/`: `chapters.js`, `arenas.js` (all level data), `helpers.js` (rooms, ramps, rows), `index.js` (map registry)
- `src/game/zombies/`: state machine (`zombieFsm.js`), entities and wave manager (`Zombies.jsx`)
- `src/game/modes/`: `Team.jsx` (rounds, bots), `Range.jsx` (targets, scoring)
- `src/game/player/`, `controls/`, `combat/`: player controller, keyboard, mouse and touch input, weapons, hitscan
- `src/game/maps/World.jsx`, `loot/`, `npcs/`, `effects/`, `cinematics/`: level renderer, pickups and objectives, civilians and animals, lighting and flashlight, cinematics
- `src/game/audio/sfx.js`, `progression/`, `save/`: procedural audio, unlocks and achievements, local storage
- `src/store/gameStore.js`: game state and rules (Zustand)
- `src/ui/`: menus, HUD, overlays, settings, touch controls, 3D previews

## Deploy

`vercel.json` is included. Push to Git and import the repository in Vercel (Vite preset), or run `npx vercel --prod`. The production build (`npm run build`) is verified.
