# Telmari Expedition

An active idle game set in Telmari, the owner's own homebrew world (a tidally locked planet). The player sends members of an adventuring group (currently called **The Wayfarers**, a placeholder name) on timed expeditions, makes optional choices when events pop up, watches the characters talk, and collects rewards. `TELMARI_GAME_SPEC.md` is the original AI-written design brief and world primer. Treat its design ideas as suggestions, not decisions: **the owner decides the design step by step, and adds systems (items, codex, more tags, etc.) only when they ask.**

Repo: https://github.com/Forests999/TelmariExpedition · Live site: https://forests999.github.io/TelmariExpedition/ (GitHub Pages from `main`; pushing to `main` updates it).

## Working style
- The owner is a beginner. Make small changes, test each one, and explain changes in plain language.
- Keep this file up to date as one current reference (not a change log).
- Commit as Forests999 with the GitHub noreply email (set in this repo's git config). Never use the owner's real name or email.
- Ask before pushing, since pushing publishes to the public site. Before every push, raise `?v=` on the CSS and JS links in `index.html` (all the same number) and the version in `<title>` and the menu in `game.js` (`v0.N`; currently v0.5).
- Content (characters, events, dialogue) lives in `data.js`. Keep rules out of it.
- Telmari canon comes from the owner. Do not invent major lore. Invented content is marked PLACEHOLDER. Write "magick" for the phenomenon, "alchemy" for its study, "cycle" for a year.

## Current scope (prototype v0.5)
Kept small on purpose so the owner can give feedback:
- 2 characters: **Johr Waanu** (male Dilucid human, Origin Location Seneo, Herbalist; raised in Greennotch, dreams of the jungle plants of Umaer) and **Ashala Neemo** (Solian human woman, Seneo, Cartographer; left mapping the Mistcloaked Isle after dragon reports). Both wear Seneo "pull tunics" (collarless, loose, knee length, tailored, with flowers or greenery).
- **Tags**: only race, origin (shown as "Origin Location") and occupation so far (`TAG_KINDS`, `TAG_LABELS`). They show on cards and profiles. Event choices can require a tag value (`need: 'Herbalist'`).
- 1 location: **Veiled Desert Lowlands** (summary paraphrased from the owner's text): hardened rust-colored soil mixed with brownish stone, no sand, only short cacti and short woody scrub. Trip lengths: **Survey** 3 min, 2 reefs; **Campaign** 10 min, 5 reefs; **Chronicle** 1 hr, 20 reefs.
- **Difficulties** (not tiers) belong to locations and unlock through play. Only Difficulty 1 exists: **Haven River** (following the river, the easiest travel; it draws a river in the picture via `river: true`). `S.diff[loc]` stores the highest unlocked; there is no unlock rule yet, the owner will decide it.
- Pay is **reefs only** (round pieces of coral). A trip pays its fixed amount when nobody makes choices; choices add or remove **whole reefs** (`reefs` in event results; percentages vanish at small pay). Injuries and -1 reef are the only penalties. **No items, stash or codex** (removed on purpose; the owner will add them back as they choose). No base upgrades, recruiting or crafting yet.
- Setting for art: Seneo sits at 78.4°W (the terminator is 90°W), so the sun is low (~12° up). The sky is mostly blue with a wide warm golden band near the horizon, no stars.

## Tech
- Plain HTML + CSS + JavaScript, no build tools. Scripts load in order: `data.js`, `art.js`, `game.js`.
- Pixel art is drawn in code on a 320x180 canvas, scaled by whole device pixels (`fitView`) with `image-rendering: pixelated`. Speech bubbles are HTML over the canvas.
- Fonts: **Tiny5** for headings, buttons, numbers and bubbles (the earlier Pixelify Sans made G and 5 hard to tell apart); Lora for story text. Tiny5 has one weight, so never set bold on it.
- Save: `localStorage` key `telmari-expedition-v2` (v1 saves are ignored).
- Local testing: `.claude/launch.json` runs `tools/serve.ps1` (a tiny PowerShell web server on port 8173). Opening `index.html` directly also works. `tools/_src/` is git-ignored scratch space.
- Testing tips: drive trips by setting `S.exp.start = Date.now() - ms`, then `tick()`. Back up and restore the owner's save if they have one.

## Files
- `data.js`: `GROUP` (group name), `CHARACTERS` (with `tags`), `TAG_KINDS`, `tagHolder`, `TAG_LABELS`, `LOCATIONS` (difficulties, lengths, event pool), `EVENTS` (exactly 3 choices each: 1 safe `def: true` with `out`; 2 risky with `risk: {chance, mods, ok, bad}`, where `mods` are `{tag, add, note}` chance changes for tags the team holds; 3 special with `need` tag value, shown grayed out when nobody has it). General events are `LOCATIONS.x.events`; each difficulty has its own `events` too. Lengths set `events` count (Survey 2, Campaign 3, Chronicle 0, meant for when the player is away), `DIALOGUE` (pair, solo, hall lines).
- `art.js`: sky/sun, `drawParts` (sprites as rectangle lists with an automatic outline), `LOOKS` (sprites, 4 walk frames), icons (`ICON_PARTS`: reefs, rest), the hall (`paintHallBG`, `drawHallLive`, `drawSleeper`) with the wall map (`MAP_ROWS`, a 56x24 pixel version of the owner's Umaer map: 0 deep water, 1 shallow, 3 lowland, 4 hills, 5 mountains), the desert (`drawDesert` with parallax, cacti, scrub, event props, `drawWeather`).
- `game.js`: save/load, expeditions, modals, panel screens (`hall`, `plan`, `exp`), the clock (`tick`), drawing loop (`frame`).

## How expeditions work
- `makeExp` rolls everything from a seed when the team sets out: which events, when they happen, risk rolls, who `{a}` is, and the conversations. The trip is just `start + elapsed`, so it plays out the same whether the player watches, leaves, or closes the game.
- An event pops up at its time and waits `EVENT_TIMEOUT` (25 s). If nobody chooses (or the game was closed), the `def` choice is taken automatically. Option 1 is always the safe default (no reward, no consequence). Risky failure is an injury or -1 reef.
- Text tokens in results: `{a}` random team member, `{b}` the other one, `{t}` the member who has the tag a choice needs.
- While an event waits, the team stops walking (`walkTime`). Event props (waystone, caravan, cactus stand, glitter line) stay in the world and scroll past; the veil and rain are weather overlays.
- On return (`finishTrip`): base pay (length reefs × difficulty multiplier, rounded) plus the total event reefs, never below 0; event results can give conditions (see below) and items.
- **Conditions** (`S.rest`, `S.cond`): **Tired** = rests 5 min at the base (`REST_MS`), cannot go out, sleeps in bed. **Poisoned** = their tags do not count (`tagTeam`) until the end of the next trip they go on, or 10 min at the base. **Injured** = a trip with an injured member takes 10% longer (`INJURY_SLOW`); heals after 1 hr at the base (the timer is pushed out by the trip length while away). Event results use `cond: tired|poisoned|injured` (given to `{a}`) and `item: name` (kept in `S.items`, shown as the Satchel in the hall; no use yet).
- A `need` can be a list of tag values (all required, each a different character; `{t}` and `{u}` name them). The first special option can be locked: tags that nobody on the team has (Miner, Alchemist, Anphian) are placeholders for future characters.
- Only one expedition at a time.

## Writing the characters
- **Johr**: quirky, makes plant puns, tries to lighten the mood.
- **Ashala**: endlessly curious, wants to push the boundaries of knowledge even when it gets her into trouble.
- Seneo facts live in the memory note `seneo-canon` (from the owner's Seneo.pdf). Known mismatch: the hall art puts the Lumino Palace dome on the shore, but it is on a small island east of the city.

## Planning spreadsheet
- The planner lives in Google Drive as a folder of Sheets (ids in the memory note `planner-sheets`). A git-ignored `Telmari-Planner.xlsx` is an offline copy; it holds events, options, odds bonuses, tags, characters, lengths, difficulties, conditions and items, one table per tab, for the owner to edit in Google Sheets (upload to Drive, open with Sheets).
- To refresh it: dump the game data to `tools/_src/sheet-data.json` (from the page's globals in the browser), then run `tools/make-sheet.ps1`.
- To read the owner's edits: they download the sheet as .xlsx into the project folder; run `tools/read-sheet.ps1` (writes `tools/_src/sheet-read.json`), compare it to the game data, and apply differences to `data.js`. Match rows by the id columns. Tell the owner what changed.
