# EMBERLINE — the last train through the ash

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/fulede9394/makefun-emberline/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/fulede9394/makefun-emberline/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

A roguelike deckbuilder. You conduct an armored train across a burned
country; your cards are orders to the crew. Cross ten stations of ash
fights, elites, water towers and scrap yards, build your deck order by
order, and break the Terminus Engine at the end of the line — or stop
in the ash forever.

## How to play

- **Map:** click a glowing station to roll forward. ⚔ fight, ★ elite
  (wins a relic), ✚ water tower (repair hull or forge a card stronger),
  ⚖ scrap yard (buy cards/relics, strike a card from the deck),
  ⬢ the boss that ends the run.
- **Combat:** you draw 5 orders a turn and spend **steam** (3 a turn) to
  give them. Enemies telegraph their **intent** above their heads —
  attack, charge, shield, burn or summon — so plan your plating before
  the hit lands. Plating blocks damage and falls away each turn;
  stoked makes every attack hit harder; burn ticks down each round.
- **Controls:** click a card, then click its target (or keys 1–9 to
  select, **E** to end turn, **R** for a new run). Self and all-enemy
  orders fire on click.
- Win fights to draft 1 of 3 new orders into your deck and earn scrap.
  Every run is seeded (`?seed=42` in the URL); the seed shows top-right.

## Run it

Static files, no build step, no network:

```
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `index.html`.

## Layout

- `game/src/cards.js` — card, enemy and relic definitions
- `game/src/run.js` — station map, combat turns, rewards, rest, shop
- `game/src/render.js` — canvas art: train, enemies, cards, map, HUD
- `game/src/main.js` — input, render loop, screenshot director
- `game/src/rng.js` — seeded randomness
- `main.ts` — hands the game in (copies `game/` + `screenshots/`,
  writes `dossier.json` via `vendor/makefun-game.ts`)
