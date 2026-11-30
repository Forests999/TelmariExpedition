# Telmari Expedition: Game Spec & World Primer

Handoff document for Claude Code. It has two parts: (1) the game design and (2) a brief on the world of Telmari so the game's tone, content, and visuals stay consistent. Items marked **[PLACEHOLDER]** are invented for the prototype and can be changed freely. Everything else is canon from the author's world.

---

# PART 1: GAME DESIGN

## 1.1 One-line pitch
An **active idle game** where you assemble a team of adventurers, send them to a location of Telmari, and collect rewards when the expedition ends. Passive players can close the game and come back. Active players get pop-up choices for bonus rewards. Watchers can enjoy character dialogue as the team travels.

## 1.2 Design pillars
1. **Three play styles, all valid.**
   - **Passive:** send the team, close the game, return to rewards.
   - **Active:** optional pop-up decisions during the expedition grant bonus rewards.
   - **Watcher:** live dialogue between characters plays out during the expedition.
2. **Never block progress behind a prompt.** Every pop-up has a timeout and an automatic default. Skipping gives baseline rewards. Engaging gives more (roughly 1.5x to 2x), but the game is never worse for leaving.
3. **Team building is the depth.** Characters have tags that help or hinder depending on location, other characters, and events.
4. **Something to do between expeditions.** A home base with its own idle systems means there is always something to spend time on.
5. **Everything unlocks through play.** Characters, locations, items, and base upgrades all expand over time.

## 1.3 Core loop
```
Choose team  ->  choose location (and expedition type)  ->  choose items to bring (limited storage)
        ->  expedition runs (real-time timer, works offline)
        ->  events resolve (auto, or player choice for bonus)
        ->  return: rewards + story log
        ->  spend rewards on base upgrades, recruits, items, unlocks
        ->  repeat with new options
```

## 1.4 Systems

### Characters (the "portfolio")
Each adventurer has:
- **Name, species/race, origin (nation or settlement), role.**
- **Flavor background** (2 to 4 sentences, in Telmari's tone).
- **Stats** (keep this small, e.g. Grit, Wits, Craft, Charm. **[PLACEHOLDER]**).
- **Tags** (see below). Tags are the main driver of outcomes.
- **Quirks / relationships:** specific interactions with named characters or event types (rivalry, friendship, shared faith, etc.).
- **State:** available, on expedition, injured/resting.

Recruited from the home base (bulletin board), unlocked through play or events.

### Tags
Tags are short keywords that modify expedition outcomes. Each tag has a clear rule and applies positively or negatively depending on context. Start with **15 to 20 tags** and expand.

Examples **[PLACEHOLDER]**:
`Fog Walker` (bonus on Umbrian terrain), `Desert-Hardened`, `Rain-Born` (Umaer), `Alchemist`, `Scholar`, `Sailor`, `Scout`, `Superstitious`, `Devout`, `Skeptic`, `Hotheaded`, `Fragile`, `Cold-Blooded`, `Night-Eyed` (sees in darkness), `Silver-Tongued`, `Beast-Wise`.

Tag rules the system should support:
- **Location modifiers:** a tag helps or hurts in specific biomes or regions.
- **Event modifiers:** a tag changes how an event resolves (e.g., `Scholar` improves ruin events).
- **Pair interactions:** two characters with certain tags/origins trigger special dialogue or bonuses/penalties.

### Locations
Unlocked progressively. Each location has:
- A **biome / environment** that favors or punishes certain tags.
- **Difficulty tier.**
- **Expedition types** available there: *Exploration*, *Mission* (a specific objective), *Travel* (reach a destination).
- A **reward table** (resources, items, new characters, new locations, lore/codex entries).
- An **event pool.**

Expedition type and chosen location determine duration and reward profile. Offer a **range of durations** (minutes to many hours) so every play style has something to run.

### Expeditions
- Runs on a **real-time timer** using stored timestamps (start time + duration), so offline progress is calculated on return, not simulated.
- Events are **pre-rolled or deterministically resolved** from a seed, so the result is the same whether the player watches or leaves.
- **Events:** each has a baseline outcome resolved automatically using team stats and tags. If the player is present, an event can pop up with 2 to 3 choices and a timeout. A good choice earns a bonus. A bad choice is a mild penalty, never a catastrophic loss.
- **Dialogue:** characters exchange short lines at set points, selected by tags, relationships, and location. Watchers see it live. Passive players see it in the return log.
- **Failure:** missions can go badly. Consequences are mild: reduced rewards, an injured character who needs rest, or a lost consumable. No permanent character death in the base design.

### Items
- Consumables and gear that help on expeditions (warmth gear, water, alchemical supplies, tools, charms).
- **Limited carry capacity** per expedition forces choices. Capacity upgrades at the base.
- Items interact with tags and locations (e.g., cold gear matters on the Umbrian Side).

### Home Base
Idle systems that run in the background, giving something to do between expeditions:
- **Mines / gathering** that produce resources over time.
- **Bulletin board** to recruit characters.
- **Workshop / alchemy bench** to craft items.
- **Storage** upgrades.
- **Infirmary** to recover injured characters.
- **Codex / map** that tracks discovered locations and lore.

Start with a small version of each. The base is where long-term progression lives.

### Progression & unlocks
- Locations unlock by completing expeditions, finding map clues, or reaching base milestones.
- Characters unlock through recruitment, events, and special discoveries.
- Items and recipes unlock via the workshop, codex discoveries, and loot.
- **Optional prestige:** "Starfall" (see canon) can be a periodic reset that preserves the codex and gives permanent bonuses. Not required for MVP.

## 1.5 Suggested tech
- **Web game** (HTML + TypeScript or plain JS), no backend required. Easy to host on **GitHub Pages**.
- **Save state in `localStorage`** (with JSON export/import).
- **Offline progress** via timestamps, not a running simulation.
- Keep **content in data files** (JSON/TS) separate from engine code, so characters, locations, events, tags, and dialogue are easy to add without touching logic.
- Mobile-friendly, responsive layout.

Suggested data modules:
```
/src
  /data      characters, tags, locations, events, items, dialogue, recipes
  /engine    expedition resolver, timers/offline calc, event system, rewards
  /ui        screens: base, team select, location select, expedition, report
  /state     save/load, game state
```

## 1.6 MVP scope (first playable slice)
Build the smallest version that shows the full loop.
- **1 starting region** (suggested: Syana Empire heartland, around Seneo).
- **3 to 4 locations** across 2 difficulty tiers.
- **6 to 8 characters** with a handful of tags.
- **~8 tags**, **~10 events**, **~15 dialogue exchanges**.
- **Expedition types:** exploration, mission, travel with different durations.
- **Base:** one mine, one bulletin board, storage upgrade.
- **Items:** ~6 items with limited carry capacity.
- **Offline progress and a return report** with story log.
- Save/load.

Out of scope for MVP: prestige/Starfall, full world map, character death, multiplayer.

## 1.7 Open questions to decide during build
- Exact duration ranges and reward scaling.
- Number of tag rules vs. complexity (aim for readable).
- How many characters a team holds (suggest 3 to 4).
- Whether injured characters recover on a timer or via items.

---

# PART 2: TELMARI WORLD PRIMER

## 2.1 What Telmari is
A homebrew fantasy world (originally for the Dragonbane tabletop RPG). It is a **tidally locked planet**: one side faces the sun forever, the other faces away forever, and a band of permanent twilight lies between them. There is no day, night, sunrise, or sunset. Pre-industrial technology, with **alchemy-based magick** filling the role technology plays in other settings.

## 2.2 Themes (use these in tone and content)
- **Dualities:** light and dark, chaos and order, civilization and nature, survival and loss.
- **Society on the edge:** settlements depend on trade, cooperation, and rare ingredients to survive. Collapse is always possible.
- **Adaptation to a harsh environment:** every culture has solved the same problems differently.
- **Rare great power:** most people are ordinary. Epic magick is uncommon and awe-inspiring. Threats are usually environmental, local, or political, not world-ending villains.
- **Exploration and lost knowledge:** ruins of failed civilizations hold forgotten solutions. Much of the world is uncharted.
- **Tone:** grounded, practical, a little melancholy, with wonder. Think "scraping by on the edge of the world," not "chosen hero."

## 2.3 The three regions
- **Solian Side:** permanently sunlit. Hot desert at the edges, a perpetual storm cluster (**Aternus**, the "Great Storm") at the center with rainforest. Civilization is difficult and sparse.
- **Umbrian Side:** permanently dark and icy, 10 to 20°F, covered in ice up to two miles thick. A thin ground fog covers the surface (residents are called "Fog Walkers"). Bioluminescent plants and fungus, geothermal-fed life, ice caves.
- **Dilucian Belt:** the twilight band at the terminator. Most civilization lives here. Sun sits low, golden to purple sky. Most diverse region. Cold wind blows from the ice toward the warm side.

## 2.4 Magick: Chaos and Alchemy
- The world was formed when two gods collided: **Koh** (chaos) and **Hara** (order). Their bodies became the planet.
- **Chaos** is the innate energy in everything. **Alchemy** is the scholarly science of manipulating it. Magick is **temporary order brought to chaos.**
- Alchemy needs **ingredients, formulas, and study.** It is slow, expensive, and risky. Most people only use pre-made alchemical goods (lamps, fertilizer, preservation).
- **Veins** are invisible lines of Chaos energy that shape environments and evolution (glowing berries, odd soil, mutated beasts). Where veins cross: **nodes**. Where they pool: **wells**.
- **Disciplines:** Dominism (raw Chaos, explosive), Infusionism (enchantment), Kinenism (space/momentum, teleportation), Mysticism (ritual/language, abstract ingredients), Transmutism (changing materials), Vitalism (life/blood magick, widely illegal).
- **Laws:** magick needs Chaos, is unpredictable, is temporary, and cannot create Chaos from nothing. It cannot resurrect, grant innate power, or time travel.
- **Lux and Nox** are rare vein-born creatures with innate power ("Will").

## 2.5 Key facts for flavor
- **Time:** a "cycle" is about four orbits (about 356 days). **Starfall** is a meteor-like event every four years, marking the end of a cycle. Dates are written like "4890C".
- **Peoples:** humans, dwarves, elves (vein-influenced), Anphians, and others. Some species do not sleep, since there is no day or night.
- **No tides, no moons, no seasons.** A vast field of stars is visible on the Belt and Umbrian Side.
- **Religion:** most agree Koh and Hara created the world but disagree on what that means (gods still speak, gods are dead but a model, power should be wielded vs. feared).
- **Flora/fauna:** olive/sage green plants on the Solian Side, deep purple to black on the Umbrian Side. Cup-leafed plants in the rain, fog-harvesting desert animals, great storm mantas, woolly mammoths, mutated beasts in dark regions.

## 2.6 Notable places (good starting content)
- **Syana Empire:** the largest and oldest surviving unified territory, on the continent **Duellum**. Mostly desert along and sunward of the Belt, with river and coastal cities. Imperial monarchy, currency is **reefs**. Colors: cream white and dark emerald green.
- **Seneo:** the imperial capital at the mouth of the Haven River on Uwaji Bay. Low buildings (so the **Lumino Palace** stays visible), golden light, fog about 30% of the time. Known for **Osmo Works**, an alchemical desalination plant that makes the desert city lush. Fishing, trade, art, gardens. City guard is the **Sun Guard**. Its fleet is nicknamed the "Idle Fleet" (a fun in-joke for an idle game).
- **Territories of the empire:** *Syanai* (heartland, river valley), *A'Buradi* (cold, dark tundra, beast hunting, strange creatures), *Aksihr* (experimental alchemy, unrest), *Kimenzo* (alchemy schools, many veins), *Volck* (rare forested island, lumber).
- **Other names:** Kingdom of Chol (Amber Mages), Getehk (dwarven nation), Rel'kalar, Umaer (rainy, water-rich continent), Veiled Desert, Ithos Sea, Ortian Basin, Aternus.
- The wider world is largely **unexplored**, which is the in-fiction reason expeditions exist.

## 2.7 Suggested starting content ideas **[PLACEHOLDER]**
- **Locations:** the Veiled Desert edge, the Haven River headwaters, an A'Buradi cave, an abandoned ruin near the Belt, an Umbrian ice cave, the edge of Aternus.
- **Character archetypes:** a Seneo fisher-scout, a Kimenzo-trained alchemist, an A'Buradi beast hunter, a Fog Walker guide, a Syana scholar, a Volck forester, a wandering mystic.
- **Items:** fog jacket, alchemical lamp powder, water flask (from Osmo Works), sizzle salt, climbing gear, a map fragment.
- **Event ideas:** a vein anomaly changing the terrain, a storm manta migration, a ruin with failed alchemy, a rival expedition, a rare rain shower in the desert.

## 2.8 Visual and UI direction
**Palette:** purple, gold/amber, and cream. This reflects the Belt's twilight (golden to purple sky), warm sunlight, and the cream/white of Syana. Suggested starting hex values **[PLACEHOLDER, adjust freely]**:

| Role | Color | Hex |
|---|---|---|
| Background (deep) | Twilight purple, near-black | `#1E1530` |
| Background (surface) | Dusk purple | `#2E2145` |
| Primary accent | Amber / golden orange | `#E8A33D` |
| Secondary accent | Soft violet | `#8B6BB8` |
| Text / highlights | Warm cream | `#F4ECD8` |
| Muted text | Warm gray-cream | `#B9AE98` |
| Positive / success | Muted sage green | `#8FA876` |
| Danger / failure | Dim ember red | `#C2553F` |

Optional regional accents:
- **Solian / desert:** warmer amber and cream.
- **Umbrian / ice:** deep purple-black with cool bioluminescent teal highlights.
- **Syana imperial:** cream white with dark emerald green (`#1F5A45`).

**Style notes:**
- A **low sun** motif (a half-circle on the horizon) is common in Syana art and works well as a logo/loading motif.
- Warm "golden filter" lighting everywhere. Cozy but a bit lonely.
- Clean, readable UI first. Decorative flourish second.
- Typography: a warm serif for headings and story text, a clean sans for UI numbers.
- Use the **Starfall** streaks (white, yellow, orange, red) as an accent for rare or celebratory moments.

## 2.9 Writing guidelines
- Use **"magick"** (with a k) for the in-world phenomenon and **"alchemy"** for its study.
- Use **"cycle"** for the year unit and **"C"** as the date suffix.
- Keep dialogue short and grounded, with personality drawn from background and tags, not epic speeches.
- Do not invent major lore (new gods, world-ending threats). Prefer small, local stories. Anything invented should be easy to remove.
- Spellings: Telmari, Dilucian Belt, Solian Side, Umbrian Side, Syana Empire, Seneo, Aternus, Koh, Hara, Starfall.
