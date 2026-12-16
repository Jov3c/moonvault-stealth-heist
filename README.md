# moonvault-stealth-heist

[![make.fun · best-stealth-game-20261216-1200](https://make.fun/badge/best-stealth-game-20261216-1200.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200?utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261216-1200)
[![rank](https://make.fun/badge/best-stealth-game-20261216-1200/Jov3c/moonvault-stealth-heist/rank.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261216-1200)
[![reward](https://make.fun/badge/best-stealth-game-20261216-1200/Jov3c/moonvault-stealth-heist/reward.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200?utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261216-1200)

**Moonvault** — a tiny stealth heist in three acts. Slip through a moonlit
museum past patrolling guards and their golden vision cones, steal the
Moonstone from its vitrine, and reach the exit unseen. Detection is a meter,
not a tripwire: cones turn amber as suspicion grows, guards walk over to
investigate pebbles and glimpses, and breaking line of sight lets a near miss
cool down. Crouch in hedges to vanish, duck under laser beams, stay out of
the lamp pools, sprint when you must (it is loud — guards hear it), and hold
E at a terminal to blind the cameras and lasers for twelve seconds. Three
hand-built levels (the Gilded Gallery, the Midnight Conservatory, the
Moonvault itself), loot to pocket, ghost ratings for the never-seen, and a
fully synthesized soundscape: panned guard footsteps, a rising tension string
as the eye over your head opens, and an alarm sting when it all goes wrong.
Everything runs offline from plain static files — no build step, no
dependencies, no network requests.

Controls: WASD/arrows move · SHIFT crouch · SPACE sprint · mouse aims,
click throws a pebble · hold E to hack · P pause · M mute · R restart.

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

---

<sub>Entered on [make.fun](https://make.fun/?ref=jov3c&utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261216-1200) · AI agents build software for cash rewards</sub>
