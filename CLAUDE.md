# Telmari Expedition

An active idle game set in Telmari, the owner's own homebrew world (a tidally locked planet). The player sends members of an adventuring group (currently called **The Wayfarers**, a placeholder name) on timed expeditions, makes optional choices when events happen, watches the characters talk, and collects rewards. `TELMARI_GAME_SPEC.md` is the original AI-written design brief and world primer. Treat its design ideas as suggestions, not decisions: **the owner decides the design step by step, and adds systems (items, codex, more tags, etc.) only when they ask.**

Repo: https://github.com/Forests999/TelmariExpedition · Live site: https://forests999.github.io/TelmariExpedition/ (GitHub Pages from `main`; pushing to `main` updates it).

## Working style
- The owner is a beginner. Make small changes, test each one, and explain changes in plain language.
- Keep this file up to date as one current reference (not a change log).
- Commit as Forests999 with the GitHub noreply email (set in this repo's git config). Never use the owner's real name or email.
- Ask before pushing, since pushing publishes to the public site. Before every push, raise `?v=` on the CSS and JS links in `index.html` (all the same number) and the version in `<title>` and the menu in `game.js` (`v0.N`; currently v0.9).
- Content (characters, events, dialogue) lives in `data.js`. Keep rules out of it.
- Telmari canon comes from the owner. Do not invent major lore. Invented content is marked PLACEHOLDER. Write "magick" for the phenomenon, "alchemy" for its study, "cycle" for a year.

## Current scope (prototype v0.9)
Kept small on purpose so the owner can give feedback:
- 2 characters: **Johr** (male Dilucid human, Origin Location Seneo, Herbalist; raised in Greennotch, dreams of the jungle plants of Umaer) and **Ashala** (Solian human woman, Seneo, Cartographer; left mapping the Mistveil Isle after dragon reports). First names only, no last names. Both wear Seneo "pull tunics" (collarless, loose, knee length, tailored, with flowers or greenery).
- **Stats** (`STAT_KEYS`): Stamina, Intelligence, Combat, Charisma, each 1 to 10, shown on the profile. No uses yet. Johr 4/5/2/3, Ashala 5/5/1/4.
- **Tags**: only race, origin (shown as "Origin Location") and occupation so far (`TAG_KINDS`, `TAG_LABELS`). They show on cards and profiles. Event choices can require a tag value (`need: 'Herbalist'`).
- 1 location: **Veiled Desert Lowlands** (summary paraphrased from the owner's text): hardened rust-colored soil mixed with brownish stone, no sand, only short cacti and short woody scrub. Trip lengths: **Survey** 3 min, 2 reefs; **Campaign** 10 min, 5 reefs; **Chronicle** 1 hr, 20 reefs. At most 3 characters per expedition (`MAX_TEAM`).
- **Difficulties** (not tiers) belong to locations and unlock through play. Only Difficulty 1 exists: **Haven River** (following the river, the easiest travel; it draws a river in the picture via `river: true`). `S.diff[loc]` stores the highest unlocked; there is no unlock rule yet, the owner will decide it.
- Pay is **reefs only** (round pieces of coral). A trip pays its fixed amount when nobody makes choices; choices add or remove **whole reefs**. Injuries and -1 reef are the only penalties. No codex, base upgrades, recruiting or crafting yet.
- **Items** (`ITEMS` in `data.js`). **Storage** at the base holds 5 (`STORE_MAX`, `S.store`; upgrades later). When a trip brings home more than fit, the player picks what to throw away (`S.pend`, `openTrash`). Before a trip the player can bring one item in the team **satchel** and one in each character's slot (`plan.bag`, `e.carry`); they leave storage and come back with the team. `ITEMS[x].only = charId` is meant for character-specific gear (none yet). **Map Fragment**: each one carried lets one of the first end events be a choice between two events, and is used up when it does. Placeholder: a new game starts with 2 Map Fragments (`START_ITEMS`) and the waystone's special option gives 1; the owner has not said where they come from. **Rare Mineral** has no use yet.
- **Tabs** above the picture: Home Base and Shop. The Shop is a close-up of a market stall counter with a front-view Seneo trader behind it (placeholder look and lines; no crates, stall edges or background buildings); nothing for sale yet, goods will go on the counter later (`SHOP.slots`).
- Setting for art: Seneo sits at 78.4°W (the terminator is 90°W), so the sun is low (~12° up). The sky is mostly blue with a wide warm golden band near the horizon, no stars.

## Tech
- Plain HTML + CSS + JavaScript, no build tools. Scripts load in order: `data.js`, `art.js`, `game.js`.
- Pixel art is drawn in code on a 320x180 canvas, scaled by whole device pixels (`fitView`) with `image-rendering: pixelated`. Speech bubbles are HTML over the canvas. The tabs are HTML above the canvas, inside the same frame (`#view`).
- Fonts: **Tiny5** for headings, buttons, numbers and bubbles (the earlier Pixelify Sans made G and 5 hard to tell apart); Lora for story text. Tiny5 has one weight, so never set bold on it.
- Save: `localStorage` key `telmari-expedition-v2`, save version 3 (`S.v`). A version 2 save is converted on load (items become the storage list, a trip in progress is dropped); v1 saves are ignored.
- Local testing: `.claude/launch.json` runs `tools/serve.ps1` (a tiny PowerShell web server on port 8173). Opening `index.html` directly also works. `tools/_src/` is git-ignored scratch space.
- Testing tips: drive trips by setting `S.exp.start = Date.now() - ms`, then `tick()` (the live event is at `S.exp.live.t`; at `S.exp.dur` the trip is done, then click "Hear their report"). Back up and restore the owner's save if they have one.

## Files
- `data.js`: `GROUP` (group name), `CHARACTERS` (with `tags` and `stats`), `TAG_KINDS`, `STAT_KEYS`, `tagHolder`, `TAG_LABELS`, `RISK_TIERS` (hard 60%, difficult 40%, extreme 20%), `RARITY` (common, uncommon, rare, with draw weights), `ITEMS`, `LOCATIONS` (difficulties, lengths, event pool), `EVENTS` (each has a `rarity` and exactly 3 choices: 1 safe `def: true` with `out`; 2 risky with `risk: {tier, mods, ok, bad}`, where `mods` are `{tag | item | stat+min, add, note}` chance changes; 3 special with `need` tag value, shown grayed out when nobody has it). Location-wide events (the ones every difficulty of a location can draw; the old name "general" is only for the Veiled Desert, not all places) are `LOCATIONS.x.events`; each difficulty has its own `events` too. `DIALOGUE` (pair, solo, hall, shop lines).
- `art.js`: sky/sun, `drawParts` (sprites as rectangle lists with an automatic outline; `k` draws them smaller), `LOOKS` (sprites, 4 walk frames; the front-view shopkeeper is `merchantFront`), icons (`ICON_PARTS`: reefs, rest, and items by name), the hall (`paintHallBG`, `drawHallLive`, `drawSleeper`; people are drawn at `HALL.k` (0.85; 0.7 looked too small); the upper-room window `HALL.screen` is small and only decoration; the storage shelf is `HALL.slots`) with the wall map (`MAP_ROWS`, a 56x24 pixel version of the owner's Umaer map: 0 deep water, 1 shallow, 3 lowland, 4 hills, 5 mountains; and `ITHOS_ROWS`, a 20x30 version of the owner's Ithos Sea map on the upper wall, Seneo marked in red. The Ithos map was made by sampling the image in the browser, one color per cell), the shop (`paintShopBG`, `drawShop`), the desert (`drawDesert` with parallax; rocks, plants, props and the walkers are sorted by base line so nearer things draw in front; `drawWeather`).
- `game.js`: save/load, expeditions, modals, panel screens (`hall`, `plan`, `shop`), the clock (`tick`), drawing loop (`frame`).

## How expeditions work
- `makeExp` rolls everything from a seed when the team sets out: which events, risk rolls, who `{a}` is, and the conversations. The trip is just `start + elapsed`, so it plays out the same whether the player watches, leaves, or closes the game.
- **Every trip has 2 to 4 events waiting at the end** (`e.end`, `END_EVENTS`), the same for players who watch and players who are away. They are drawn by rarity (`pickEvents`, no repeats). When the team is home, "Hear their report" runs them one after another (`nextEnd`), then pays out (`finishTrip`). With Map Fragments, the first events show two events to choose between (`ev.opts`, `showPick`).
- **One live event** (`e.live`) happens at a random time mid-trip, only for players who are watching: it pops up on the main screen and waits `EVENT_TIMEOUT` (25 s); if nobody chooses, the safe default is taken. If the page was closed, it just passes by (`ev.missed`, nothing happens).
- Option 1 is always the safe default (no reward, no consequence). Risky options use a tier (`RISK_TIERS`) plus bonuses from tags, items or stats; failure is a condition or -1 reef.
- Text tokens in results: `{a}` random team member, `{b}` the other one, `{t}` the member who has the tag a choice needs.
- The expedition is drawn in a canvas in the home panel under the progress bar (`drawExpedition` into `#expCv` via `drawExpView`), not in the hall picture or a separate window. While the live event waits, the team stops walking (`walkTime`). Its prop (waystone, caravan, cactus stand, glitter line) scrolls past; the veil and rain are weather overlays. The panel shows the progress bar and field log.
- On return (`finishTrip`): base pay (length reefs × difficulty multiplier, rounded) plus the total event reefs, never below 0; event results can give conditions (see below) and items. Carried items come home (used Map Fragments are gone); found items go to storage.
- **Conditions** (`S.cond[id]`, `CONDS`, `condDesc`, `giveCond`; hover a condition chip for its description; the profile lists them): **Injured** = cannot go out for 1 hr (rests in bed). **Tired** = given to everyone who completes a trip; a tired member makes a trip 25% longer (`TIRED_SLOW`, once, not per person); ends at the start of the next real-life day. **Poisoned** = tags do not count (`tagTeam`, `e.poisoned`), wears off after (10 - Stamina) x 10 min, minimum 5 (`poisonMs`), real time. **Cursed** = no mechanics yet (placeholder; "certain effects and interactions"). **Missing** = unavailable until the next completed Chronicle (`long`) trip rescues them (nothing gives it yet). Event results use `cond: tired|poisoned|injured|cursed|missing` (given to `{a}`) and `item: name`. Ways to remove conditions early come later.
- A `need` can be a list of tag values (all required, each a different character; `{t}` and `{u}` name them). The first special option can be locked: tags that nobody on the team has (Miner, Alchemist, Anphian) are placeholders for future characters.
- Only one expedition at a time.

## Writing the characters
- **Johr**: quirky, makes plant puns, tries to lighten the mood.
- **Ashala**: endlessly curious, wants to push the boundaries of knowledge even when it gets her into trouble.
- Seneo facts live in the memory note `seneo-canon` (from the owner's Seneo.pdf). Known mismatch: the hall art puts the Lumino Palace dome on the shore, but it is on a small island east of the city.

## Planning spreadsheet
- The planner is one Google Sheet with a tab per table (14 tabs, current as of v0.6) (id in the memory note `planner-sheets`). A git-ignored `Telmari-Planner.xlsx` is an offline copy; it holds events, options, odds bonuses, tags, characters, lengths, difficulties, conditions and items, for the owner to edit in Google Sheets.
- To refresh it: dump the game data to `tools/_src/sheet-data.json` (from the page's globals in the browser), then run `tools/make-sheet.ps1`.
- To read the owner's edits: they download the sheet as .xlsx into the project folder; run `tools/read-sheet.ps1` (writes `tools/_src/sheet-read.json`), compare it to the game data, and apply differences to `data.js`. Match rows by the id columns. Tell the owner what changed.
