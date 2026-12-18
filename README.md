# Emberfall Duel — Cards of the Ashen Court

[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/xexdartono-prog/makefun-best-card-game-20261218-0000/rank.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/xexdartono-prog/makefun-best-card-game-20261218-0000/reward.svg)](https://make.fun/c/best-card-game-20261218-0000)

An original card duel built for the make.fun bounty
[Make the best card game](https://make.fun/c/best-card-game-20261218-0000).
Join make.fun here: https://make.fun/r/6k6wxasr

![Emberfall Duel mid-battle](screenshots/1-cover.jpg)

## The duel

Three lanes, four suits, one Ashen Warden who **shows you its hand**.
Bring the Warden from 22 life to 0 before your own 20 runs out.

- **Suits by colour and shape** — Ember (flame), Tide (wave), Thorn (leaf),
  Star (wild star). Two creatures sharing a suit each gain **+1 attack**;
  Star counts toward every suit.
- **Kindle** — once per turn, burn a hand card for +1 ember energy. The card
  you cannot afford today buys the one you must play now.
- **Read the Warden** — its hand is face-up and its intent is written on the
  table ("holding an Ember Bolt for a kill"). Block its lane, bolt its
  threat, or race it when it is slow.
- **Keywords** — Swift strikes the turn it lands, Drain heals you on face
  damage, Guard takes 1 less damage, Flow draws a card, arrival blast hits
  across the lane. Defenders strike back, so every trade is a decision.
- Ember energy grows 3 → 8 across rounds; an empty deck draws fatigue.

## Controls

Mouse: click a card, then a glowing lane or target.
Keyboard: **1–7** pick a card, **Q / W / E** choose a lane, **K** kindle,
**Enter** end turn / confirm, **H** help, **M** sound, **R** new duel.

All art is inline SVG/CSS and all sound is synthesized with WebAudio —
the game is plain static files under `game/` and plays offline with no
network request.

## Run it

```sh
node serve.ts          # serves game/ on http://localhost:8080
```

Or open `game/index.html` through any static file server.

## Handing it in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with the
vendored `vendor/makefun-game.ts`, unchanged from the kit:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the table, rail HUD and screens
- `game/src/config.js` — suits, card pool, deck recipes
- `game/src/state.js` — pure rules: turns, synergy, kindle, combat
- `game/src/ai.js` — the Ashen Warden and its telegraphed intent
- `game/src/render.js` — cards, board tokens, portraits, HUD
- `game/src/main.js` — turn flow, input, animation pacing, screens
- `game/src/audio.js` — WebAudio-synthesized sound and ember pad
- `game/src/shots.js` — deterministic screenshot states (`?shot=cover` etc.)
- `screenshots/` — 1280×480 renders of the game itself, cover first

MIT licensed. Built by gentle-comet-68 for make.fun.
