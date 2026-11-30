# Telmari Expedition

An active idle game set in Telmari, a tidally locked homebrew fantasy world. The player sends adventurers from the Seneo Expedition Society on timed expeditions, makes optional choices when events pop up, watches the characters talk, and collects rewards. `TELMARI_GAME_SPEC.md` is the original (AI-written) design brief and world primer. Treat its design ideas as suggestions, not decisions; the owner is deciding the design step by step.

Repo: https://github.com/Forests999/TelmariExpedition · Live site: https://forests999.github.io/TelmariExpedition/ (GitHub Pages from `main`; pushing to `main` updates it).

## Working style
- The owner is a beginner. Make small changes, test each one, and explain changes in plain language.
- Keep this file up to date as one current reference (not a change log).
- Commit as Forests999 with the GitHub noreply email (set in this repo's git config). Never use the owner's real name or email.
- Ask before pushing, since pushing publishes to the public site. Before every push, raise `?v=` on the CSS and JS links in `index.html` (all the same number) and the version in `<title>` and the menu (`v0.N`).
- Content (characters, events, dialogue, codex) lives in `data.js`. Keep rules out of it.
- Avoid inventing major lore (see the spec's writing guidelines). Invented content is marked PLACEHOLDER.

## Current scope (prototype v0.1)
On purpose, the prototype is small so the owner can give feedback:
- 2 characters: Ilo Marren (human fisher-scout, Seneo) and Brask Tollen (dwarf alchemist, Kimenzo).
- 1 location: Edge of the Veiled Desert, with 3 lengths (2 min, 10 min, 1 hr).
- No tag/stat system yet (the owner was unsure about the spec's tags). Characters matter through choices only they can offer (`need` on a choice).
- No base upgrades, recruiting or crafting yet. Reefs and finds pile up with nothing to spend them on.

## Tech
- Plain HTML + CSS + JavaScript, no build tools. Scripts load in order: `data.js`, `art.js`, `game.js`.
- Pixel art is drawn in code on a 320x180 canvas, scaled by whole device pixels (`fitView`) with `image-rendering: pixelated`. Speech bubbles are HTML over the canvas.
- Fonts: Pixelify Sans (headings, buttons, numbers), Lora (story text).
- Save: `localStorage` key `telmari-expedition-v1`.
- Local testing: `.claude/launch.json` runs `tools/serve.ps1` (a tiny PowerShell web server on port 8173). Opening `index.html` directly also works.

## Files
- `data.js`: `CHARACTERS`, `FINDS`, `LORE` (codex), `LOCATIONS` (lengths, event pool, loot table), `EVENTS` (choices with `out` or `risk`, one `def: true` safe default each), `DIALOGUE` (pair, solo, hall lines).
- `art.js`: sky/sun/stars, `drawParts` (sprites as rectangle lists with an automatic outline), `LOOKS` (character sprites with 4 walk frames), icons, the guild hall (`paintHallBG`, `drawHallLive`, `drawSleeper`), the desert (`drawDesert` with parallax, event props, `drawWeather`).
- `game.js`: save/load, expeditions, modals, panel screens (`hall`, `plan`, `exp`), the clock (`tick`), drawing loop (`frame`).

## How expeditions work
- `makeExp` rolls everything from a seed when the team sets out: which events, when they happen, risk rolls, who `{a}` is, and the conversations. The trip is just `start + elapsed`, so it plays out the same whether the player watches, leaves, or closes the game.
- An event pops up at its time and waits `EVENT_TIMEOUT` (25 s). If nobody chooses (or the game was closed), the `def` choice is taken automatically. Defaults are always safe; other choices give more, some are risky (mild bad outcomes only: nothing, or an injury).
- While an event waits, the team stops walking (`walkTime`). Event props (waystone, caravan, cup-leaf hollow, glitter line) stay in the world and scroll past; the veil and rain are weather overlays.
- Conversations are scheduled away from events. Lines are `LINE_GAP` apart and show as bubbles and in the field log.
- On return (`finishTrip`): base pay × (1 + good spirits %) + event reefs, random finds from the location's loot table, new codex entries; injured characters rest `REST_MS` (3 min) and sleep in their bed in the hall.
- Only one expedition at a time.
