# Ember vs Tide — Two-Player Fighting Game

[![Bounty](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Nghyuu/best-two-player-fighting-game-20261129-1200-entry/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Nghyuu/best-two-player-fighting-game-20261129-1200-entry/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

**Ember vs Tide** is a complete two-player fighting game on one keyboard: KOBAR, a slow heavy ember knight with a long-reaching sword, against RAKA, a fast storm monk with quick jabs and a lunging dash. Best of 3 rounds, 60-second timer, health bars, round pips, hitstop, a readable block, hit sparks, and a practice mode against a simple CPU when no second player is around. All art is drawn in canvas code and all sounds are synthesized with WebAudio — no assets, no network.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or just open `game/index.html` directly in desktop Chrome — the game runs from `file://` too.

## Controls

- **P1 (KOBAR):** A/D move, W jump, S block, F light, G heavy, H Flame Wave
- **P2 (RAKA):** Arrow keys move/jump/block, `,` light, `.` heavy, `/` Tempest Dash
- Click **Two Players** or **Practice vs CPU** on the menu (or press 1 / 2). R rematches, M returns to the menu.
