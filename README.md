# Icebound Escape: Volcano Core

A browser-based 2D platformer inspired by your fire-and-ice concept and the supplied visual reference.
You begin as an ice **block** and evolve into a **humanoid ice guardian** while surviving a lava-filled stage.

## Core gameplay
- Melt-meter system: health drains in heat zones and rises in cooling zones.
- Cooling chambers: restore survivability and set checkpoints.
- Lava hazards: creek, lava falls, geyser bursts, and falling magma rocks.
- Evolution mechanic:
  - **Cube** → **Guardian** → **Titan** forms
  - Evolution increases by surviving, collecting frost shards, and using cooling chambers.
- Character roster with 10 heroes and distinct power skills.

## Heroes
1. Cubey (Hero)
2. Glacier (Tank)
3. Mist Runner
4. Cryo Engineer
5. Shard Ninja
6. Polar Warden
7. Wave Rider
8. Storm Skater
9. Ice Monk
10. Frost Forge

## Controls
- Move: `A / D` or `← / →`
- Jump: `W`, `Space`, or `↑`
- Power: `Shift`

## Run locally
```bash
python3 -m http.server 4173 --bind 0.0.0.0
```
Open `http://localhost:4173`.
