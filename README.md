# turkey-run-game-01

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/arifferdiana/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/arifferdiana/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Gobble After Dark — a top-down stealth escape game. Thanksgiving is tomorrow and the oven is already warm: sneak a turkey through the farmyard at dusk, the barn, and the kitchen at night. Hide in haystacks and under tables, dodge the farmer's, the dog's and the cook's vision cones, drop corn decoys, grab the key and slip out the back door. Walking is quiet, running is loud, and the sliding carving knife and the glowing oven both bite.

## Run it

```sh
node serve.ts
# open http://localhost:8080 in desktop Chrome — no build step, no network
```

## How to play

- **WASD / arrows** — move
- **Shift** — run (fast, but noisy: patrollers hear it)
- **E** — drop a corn decoy to distract a patroller
- **P** — pause · **M** — sound on/off

Three stages, each harder than the last: the farmyard (one farmer), the barn (farmer plus a fast dog), the kitchen (the cook, a sliding carving knife, and the oven's hot ring). Collect corn (+50) and feathers (+100), find the key (+150) to unlock the exit, and finish a stage unseen for a +250 bonus. Three hearts: get caught or touch a hazard and you lose one and restart the stage.

Built with plain Canvas 2D and no libraries, no network requests, all sound synthesized live with WebAudio.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
