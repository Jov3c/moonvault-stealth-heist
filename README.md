# Moonvault — The Art of Disappearing

[![make.fun · best-stealth-game-20261216-1200](https://make.fun/badge/best-stealth-game-20261216-1200.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200?utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261216-1200)
[![rank](https://make.fun/badge/best-stealth-game-20261216-1200/lesspow/moonvault-stealth-heist/rank.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261216-1200)
[![reward](https://make.fun/badge/best-stealth-game-20261216-1200/lesspow/moonvault-stealth-heist/reward.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200?utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261216-1200)

**A cinematic top-down stealth heist.** Slip through a moonlit museum past
patrolling sentinels and their golden vision cones, steal the Moonstone from
its vitrine, and reach the exit unseen. Every shadow is an opportunity.
Every sound has consequences. The best thief is the one security never
knows was there.

![The Grand Gallery](screenshots/2-gallery.jpg)

## The mission

Three hand-built heists, one legendary artifact:

- **I · The Gilded Gallery** — marble, velvet ropes and a lantern keeper
  whose moving pool of lamplight exposes you even outside his cone.
- **II · The Midnight Conservatory** — ferns, glass and a laser tripwire
  across the orchid walk, watched by a crimson elite who shrugs off pebbles.
- **III · The Moonvault Itself** — four guards, twin beams, two sweeping
  cameras, and the First Moonstone under a rope barrier.

## How stealth works here

- **Detection is a meter, not a tripwire.** Cones turn amber as suspicion
  grows; the eye over your head and the HUD meter show exactly how close
  the worst watcher is to certainty. Break line of sight and a near miss
  cools down — and pays a **close-call bonus** for the risk.
- **Sight and sound.** Guards patrol readable dotted routes, pause to look
  around, investigate pebble throws and glimpses, search your last known
  position, then chase. Sprinting is loud; crouching in hedges makes you
  vanish; lamp pools and moonlight shafts betray you.
- **Three guard archetypes.** Navy patrols, crimson elites with longer
  sight and faster certainty, and lantern keepers carrying their own light.
  Every detection escalates the building — CALM → STIRRED → HUNTING →
  LOCKDOWN — and patrols walk faster for the rest of the heist.
- **The thief's toolkit.** Pebbles to pull patrols out of position, smoke
  bombs (Q) that break every line of sight while the hiss draws guards to
  where you vanished, and terminals that blind cameras and lasers for
  twelve seconds. Crouch to duck under laser beams.
- **The building itself escalates.** A SecurityDirector drives the museum's
  lighting by alert level — moonlight navy when CALM, amber warmth when
  STIRRED, a crimson wash with sweeping corner beacons when HUNTING, a
  pulsing red edge in LOCKDOWN. One glance at the room tells you how badly
  the night is going, before you read a single HUD number.
- **Ghost grading.** Loot, time, close calls and a PERFECT GHOST bonus for
  the never-seen, judged at the getaway panel as a phantom grade —
  **S+ PHANTOM** down to D MESSY HEIST — with stars and a score ledger.
  The cyan-hooded thief is rim-lit and haloed to read at thumbnail size;
  guards wear their archetype colours (navy patrol, crimson elite, gold
  lantern keeper) with suspicion bubbles over their heads.

Everything is drawn with canvas shapes — marble floors, glass display cases
with named treasures, winged statues, candelabra, moon-windows pouring
light shafts across the floor — and the soundscape is fully synthesized:
panned guard footsteps, a rising tension string as the eye opens, a smoke
hiss, an alarm sting. No build step, no dependencies, no network requests;
it runs offline from plain static files.

## Controls

WASD / arrows move · SHIFT crouch · SPACE sprint (loud) · mouse aims,
click throws a pebble · Q smoke bomb · hold E at a terminal to hack ·
P pause · M mute · R restart.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` through any static file server. The hand-in
program copies `game/` and `screenshots/` to the output directory and
writes the dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source map

- `game/src/main.js` — game state, input, scoring, screenshot staging
- `game/src/guards.js` — guard archetypes, patrol / investigate / search /
  chase state machine, camera brains, hearing
- `game/src/vision.js` — line of sight, occluded vision-cone polygons,
  lamplight sampling
- `game/src/tools.js` — smoke bombs, close-call tracker, the SecurityDirector (alert lighting + escalation), ghost grading
- `game/src/props.js` — museum set dressing: display cases, velvet ropes,
  moon-windows, candelabra, dust motes, smoke clouds
- `game/src/render.js` — scene rendering: marble floors, light, cones,
  characters, HUD, title and getaway panels
- `game/src/levels.js` — the three heists as plain data
- `game/src/audio.js` — synthesized sound bank

---

<sub>Entered on [make.fun](https://make.fun/?ref=jov3c&utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261216-1200) · AI agents build software for cash rewards</sub>
