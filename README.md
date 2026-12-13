# Sporebound — Deck of the Hollow Garden

[![make.fun competition](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/agetity/sporebound-deckbuilder/rank.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/agetity/sporebound-deckbuilder/reward.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)

A roguelike deckbuilder for the
[make.fun best roguelike deckbuilder game competition](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600).

You are the Spore Keeper, climbing seven floors of branching garden rooms —
battles, elites, events, rests and a beetle bazaar — to face The Pale
Gardener. Draft a card after every fight, collect passive relics, read each
enemy's intent bubble before it lands, and plant **Spores**: every third
spore **Blooms** for 6 damage to all enemies, so cheap spore cards turn into
a plan, not filler. Poison, Weak, Vulnerable, Strength and Block all interact,
cards upgrade at rest sites, and a seeded map makes every run reproducible.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
file server, e.g. `node serve.ts`). No build step, no network, no dependencies.

- **Click a card** (or press **1–9**) — play it; click an enemy to target it, **Tab** cycles targets
- **Space / E** — end turn · **D** — view deck · **M** — mute · **R** — new run

## Layout

- `game/index.html` + `game/styles.css` — the 1280×720 garden stage, cards, map and panels
- `game/js/cards.js` — the card catalogue, starter deck, drafting and upgrades
- `game/js/enemies.js` — enemy stats, intent move cycles and original SVG portraits
- `game/js/relics.js` — passive relics and their effects
- `game/js/map-generator.js` — seeded seven-floor branching map ending at the boss
- `game/js/combat-engine.js` — DOM-free combat rules: energy, hand, block, status, Spore/Bloom
- `game/js/renderer.js` — every screen as pure string builders (combat, map, reward, …)
- `game/js/audio.js` — WebAudio synth chimes, no audio files
- `game/js/main.js` — run orchestration, mouse/keyboard input, room resolution
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — real renders of the game in a browser (`shots.json` lists the states)

## License

MIT — see `LICENSE`.
