// ---------- data: everything that is content (characters, places, events, dialogue) ----------
// Text marked PLACEHOLDER was invented for the prototype and can be changed freely.
// Tokens in event text: {a} = a team member picked for that event, {b} = the other one (or {a} again when travelling alone),
// {t} = the team member whose tag a special option needs (falls back to {a}).

const GROUP = 'The Wayfarers';   // PLACEHOLDER name of the adventuring group

// ---- Characters ----
// tags: race, origin location and occupation (more kinds of tags will be added later, as the owner decides).
const CHARACTERS = {
  johr: {
    id: 'johr', name: 'Johr', short: 'Johr',
    tags: { race: 'Dilucid Human', origin: 'Seneo', occupation: 'Herbalist' },
    stats: { stamina: 4, intelligence: 5, combat: 2, charisma: 3 },
    bio: 'Raised in the Greennotch community of Seneo, where his family sold dried herbs and tinctures from a shop that smelled of the sweet scent of tree melons. He is very pale, but will not give up the outdoors and is therefore always a little sunburned. Dreams of studying the jungle plants of Umaer.',
    floor: 1
  },
  ashala: {
    id: 'ashala', name: 'Ashala', short: 'Ashala',
    tags: { race: 'Solian Human', origin: 'Seneo', occupation: 'Cartographer' },
    stats: { stamina: 5, intelligence: 5, combat: 1, charisma: 4 },
    bio: 'Born in Seneo. She was employed to study and map the unexplored Mistveil Isle, but after multiple reports of a deadly dragon, she left that business to join the Wayfarers. Runs on bursts of energy and then sleeps like a stone, and holds a lasting grudge against cold winds.',
    floor: 0
  }
};
const CHAR_ORDER = ['johr', 'ashala'];
const TAG_KINDS = ['race', 'origin', 'occupation'];
const TAG_LABELS = { race: 'Race', origin: 'Origin Location', occupation: 'Occupation' };
// stats run from 1 to 10. They have no use yet (the owner will add uses later).
const STAT_KEYS = ['charisma', 'combat', 'intelligence', 'stamina'];   // alphabetical
const STAT_LABELS = { charisma: 'Charisma', combat: 'Combat', intelligence: 'Intelligence', stamina: 'Stamina' };
// which team member (if any) carries a tag value
function tagHolder(team, value) { return team.find(id => Object.values(CHARACTERS[id].tags).includes(value)) || null; }

// ---- Risky option difficulty: every risky option uses one of these success rates ----
const RISK_TIERS = { hard: { name: 'Hard', chance: 0.6 }, difficult: { name: 'Difficult', chance: 0.4 }, extreme: { name: 'Extreme', chance: 0.2 } };
// ---- Event rarity: w = how likely it is to be drawn compared with the others ----
const RARITY = { common: { name: 'Common', w: 6 }, uncommon: { name: 'Uncommon', w: 3 }, rare: { name: 'Rare', w: 1 } };
// ---- Items. `only` (a character id) would limit an item to one character's slot; no such items yet. ----
const ITEMS = {
  'Map Fragment': { text: 'A torn scrap of a survey map. Carry one on an expedition (in the satchel or a character\'s slot) and at the end, one event gets a second event to choose between. It is used up when it helps.' },
  'Rare Mineral': { text: 'A whole, unbroken piece of the violet and white mineral from the desert. It has no use yet.' }
};

// ---- Locations ----
// A location has Difficulties (the player unlocks them through play), trip lengths, and a pool of events.
// lengths: min = minutes. (Every trip has 2 to 4 events at the end, plus one live event if the page is open.)
//   talks = how many conversations, reefs = base pay (what the team earns if nobody ever makes a choice), at difficulty 1.
// events (on the location) = general events, used at every difficulty.
// difficulties: level, name, blurb, reefs = pay multiplier, events = extra events used only at that difficulty,
//   river = draw the Haven River in the scene. Only level 1 exists so far.
const LOCATIONS = {
  veiled_edge: {
    id: 'veiled_edge', name: 'Veiled Desert Lowlands', region: 'Veiled Desert, Duellum',
    blurb: 'The Veiled Desert covers most of the continent, kept dry by the Korik Mountains to the south and a general lack of moisture. It is not bare rock: the ground is hardened, rust-colored soil mixed with brownish stone. A few tough plants and small trees dot it in specks of olive green. Fog is common, especially near the coast, and it hides the way ahead. That little moisture is enough for the creatures and plants adapted to it, but not for big animals or big cities. Only the Haven and Ukan river valleys run green, and life thickens the farther you travel from the mountains.',
    difficulties: [
      { level: 1, name: 'Haven River', reefs: 1, river: true,
        blurb: 'Follow the Haven River through its green valley. The easiest travel in the desert, with fresh water, farms and reed boats along the way.',
        events: ['reed_boat', 'clogged_channel'] }
    ],
    lengths: [
      { id: 'short', name: 'Survey',    min: 3,  talks: 2, reefs: 2 },
      { id: 'mid',   name: 'Campaign',  min: 10, talks: 5, reefs: 5 },
      { id: 'long',  name: 'Chronicle', min: 60, talks: 9, reefs: 20 }
    ],
    events: ['strange_mineral', 'cactus_stand', 'waystone', 'the_veil', 'salt_caravan']
  }
};

// ---- Events ----
// Every event has exactly 3 options, in this order:
//   1. SAFE: no reward, no consequence. It is what the team does if nobody chooses in time (`def: true`).
//   2. RISKY: `risk` = { tier, mods, ok, bad }. `tier` is hard, difficult or extreme (see RISK_TIERS). `mods` = [{ tag, add, note }]:
//      if anyone on the team has that tag value, `add` is added to the chance. A mod can also use `item` (carried by the team) or `stat` + `min` (a team member's stat).
//   3. SPECIAL: needs a tag value (`need`) on the team (items can be added later). Shown grayed out when nobody has it.
// A result can give: reefs (a whole number, can be negative), item (an item name, +1), and cond ('tired', 'poisoned' or 'injured', given to the {a} character).
// `need` can be one tag value or a list of them (all required, each held by a different character).
const EVENTS = {
  // ---------- general events (any difficulty) ----------
  strange_mineral: {
    title: 'A Strange Mineral', scene: 'glitter', rarity: 'rare',
    text: 'A seam of strange mineral shows where the wind has stripped the ground bare. It glitters violet and white in the low sun, and it does not look like any stone the team knows.',
    choices: [
      { label: 'Leave it and walk on', def: true, out: { text: 'The team steps around the seam and walks on.' } },
      { label: 'Chip a piece loose',
        risk: { tier: 'hard', mods: [{ tag: 'Miner', add: 0.3, note: 'knows where to strike' }],
          ok:  { text: 'It comes away in one heavy, glittering piece. Somebody will pay well for it.', reefs: 3 },
          bad: { text: 'The seam shatters, and {a} spends too long over it in the heat and comes away worn out.', cond: 'tired' } } },
      { label: 'Harvest it properly', need: ['Miner', 'Alchemist'], out: { text: '{t} reads the seam and cuts it free, and {u} treats the pieces before they can spoil. It is a Rare Mineral, whole and unbroken.', item: 'Rare Mineral' } }
    ]
  },
  cactus_stand: {
    title: 'A Stand of Cactus', scene: 'cacti', rarity: 'common',
    text: 'In a crack where the ground has trapped a little soil, a cluster of squat cacti grows, fat with water. A woody bush leans over them for shade.',
    choices: [
      { label: 'Rest in the shade for a while', def: true, out: { text: 'A few minutes out of the sun, and everyone walks a little easier afterward.' } },
      { label: 'Cut one open for water',
        risk: { tier: 'hard', mods: [{ tag: 'Herbalist', add: 0.35, note: 'knows which ones are safe' }],
          ok:  { text: 'Cool, clean water. The flasks are full again, and the team makes better time.', reefs: 2 },
          bad: { text: 'Bitter sap. {a} spends the rest of the afternoon sick, and the poison clouds their judgment.', cond: 'poisoned' } } },
      { label: 'Sleep out the heat, then hurry on', need: 'Solian Human', out: { text: '{t} curls up in the shade and sleeps like a stone, then wakes with a burst of energy that carries everyone along. The team makes up the time and then some.', reefs: 2 } }
    ]
  },
  waystone: {
    title: 'A Half-buried Waystone', scene: 'waystone', rarity: 'common',
    text: 'A squat stone, carved in old imperial script, leaning in the rust-red ground. It gives a distance to Seneo that is wrong by about a third.',
    choices: [
      { label: 'Walk past it', def: true, out: { text: 'The team leaves the stone to its slow lean.' } },
      { label: 'Dig around the base',
        risk: { tier: 'difficult', mods: [{ tag: 'Cartographer', add: 0.2, note: 'can guess where an offering would be left' }],
          ok:  { text: 'A hand\'s depth down, a little clay pot of old reefs. Somebody left an offering here, a long time ago.', reefs: 2 },
          bad: { text: 'Nothing but hard ground, and a lost hour. The Wayfarers pay by the day, and the pay shrinks.', reefs: -1 } } },
      { label: 'Read the old survey marks', need: 'Seneo', out: { text: '{t} grew up with stones like this one on the road signs. The old marks name a spring nobody has used in cycles, and the Wayfarers pay for that kind of knowledge. One mark is a torn corner of a survey map, and {t} tucks it away.', reefs: 2, item: 'Map Fragment' } }
    ]
  },
  the_veil: {
    title: 'The Veil Rolls In', scene: 'veil', rarity: 'uncommon',
    text: 'The horizon goes soft, then disappears. A wall of fine red dust is coming in on the wind, slow and silent.',
    choices: [
      { label: 'Shelter behind a boulder and wait', def: true, out: { text: 'The team sits with scarves over their faces until the world comes back. Lost time, nothing worse.' } },
      { label: 'Push through blind',
        risk: { tier: 'difficult', mods: [{ tag: 'Cartographer', add: 0.2, note: 'fixed the ridges on the map before the dust came' }],
          ok:  { text: 'Head down, one step at a time. They come out the far side in good order, and well ahead.', reefs: 2 },
          bad: { text: '{a} misses a step on loose scree and comes down hard. Bruised and dusty, and walking with a limp.', cond: 'injured' } } },
      { label: 'Lead the way by sight', need: 'Dilucid Human', out: { text: '{t}\'s wide pupils pick shapes out of the dim, and the team follows a steady line through the dust. They come out far ahead.', reefs: 2 } }
    ]
  },
  salt_caravan: {
    title: 'A Salt Caravan', scene: 'caravan', rarity: 'common',
    text: 'Three wagons wrapped in cream canvas, heading inland with salt from the coast, pulled by strong desert donkeys. The caravaners wave. One of them is already boiling water.',
    choices: [
      { label: 'Wave back and keep walking', def: true, out: { text: 'Friendly waves in both directions. Out here, that counts for something.' } },
      { label: 'Ask for a lift on a wagon',
        risk: { tier: 'hard', mods: [{ tag: 'Seneo', add: 0.2, note: 'speaks the coast traders\' slang' }],
          ok:  { text: 'The lead driver shrugs and pats the bench. A few hours of easy riding, and a lot of ground covered.', reefs: 2 },
          bad: { text: 'The driver shakes their head, and an hour of haggling gets the team nowhere. The pay shrinks.', reefs: -1 } } },
      { label: 'Trade herbal tinctures', need: 'Herbalist', out: { text: '{t} turns out to be a shameless salesman. Three tins of salve sell before the tea has cooled.', reefs: 2 } }
    ]
  },

  // ---------- Difficulty 1: the Haven River ----------
  reed_boat: {
    title: 'A Reed Boat', scene: 'boat', rarity: 'common',
    text: 'The Haven River bends ahead, wide and slow and the color of tea. A reed boat lies half-pulled onto the bank, with nobody in sight. The far bank is greener, and the path there looks shorter.',
    choices: [
      { label: 'Stay on this bank and keep walking', def: true, out: { text: 'The team follows the bank the long way round. Nothing gained, nothing lost.' } },
      { label: 'Wade across at the shallows',
        risk: { tier: 'difficult', mods: [{ tag: 'Anphian', add: 0.4, note: 'swims and breathes easily in water' }, { tag: 'Cartographer', add: 0.15, note: 'knows where the old fords are marked' }],
          ok:  { text: 'The water stays below the knees the whole way. The far bank path is shorter, and the team saves hours.', reefs: 2 },
          bad: { text: 'A hidden drop-off, and {a} goes under. They are fished out, soaked and shivering, and worn out for the day.', cond: 'tired' } } },
      { label: 'Pole the boat across', need: 'Seneo', out: { text: '{t} grew up around reed boats like this one. The crossing is smooth, and quick.', reefs: 2 } }
    ]
  },
  clogged_channel: {
    title: 'A Clogged Channel', scene: 'channel', rarity: 'uncommon',
    text: 'A farmer stands over a ditch that feeds her millet field. It is choked with reeds, and the water has begun to spill across the path. She looks up hopefully.',
    choices: [
      { label: 'Wish her luck and keep walking', def: true, out: { text: 'The farmer waves, a little disappointed. The team walks on.' } },
      { label: 'Pull the reeds out by hand',
        risk: { tier: 'hard', mods: [{ tag: 'Solian Human', add: 0.15, note: 'a burst of energy helps' }],
          ok:  { text: 'The reeds come out in great wet armfuls, and the water runs straight again. The farmer presses a few reefs into everyone\'s hands.', reefs: 2 },
          bad: { text: '{a} slips into the ditch and wrenches an ankle.', cond: 'injured' } } },
      { label: 'Tell her what is choking the ditch', need: 'Herbalist', out: { text: '{t} knows this reed. A single cut at the root clears the channel in minutes, and the farmer sends them off with a purse of thanks.', reefs: 2 } }
    ]
  }
};

// ---- Dialogue (PLACEHOLDER) ----
// Johr is quirky, makes plant puns, and tries to lighten the mood.
// Ashala is endlessly curious and wants to push the boundaries of what is known, even when it gets her into trouble.
// pair: plays when both travel together. solo: when one goes alone. Each line is [speaker id, text].
const DIALOGUE = {
  pair: [
    [['johr', 'Good news. I am only mildly sunburned.'], ['ashala', 'You are the color of a boiled shrimp.'], ['johr', 'I prefer "ripening".']],
    [['ashala', 'That ridge is not on any map. I want to see what is behind it.'], ['johr', 'Probably more ridge.'], ['ashala', 'Probably. "Probably" is how people miss things.']],
    [['johr', 'I asked that cactus how it was doing.'], ['ashala', 'And?'], ['johr', 'It gave me the cold shoulder. And a spine.']],
    [['ashala', 'There was a whole valley on the Mistveil Isle that nobody has charted.'], ['johr', 'And a dragon.'], ['ashala', 'A dragon is just a very large question mark.'], ['johr', 'A large question mark that breathes fire. I would plant that one far away.']],
    [['johr', 'Cheer up. We are about to turn over a new leaf.'], ['ashala', 'We are walking in a straight line.'], ['johr', 'Then a new rock. Equally exciting.']],
    [['ashala', 'If I find a gap in the survey, I am filling it. Even if something guards it.'], ['johr', 'Guards it with what?'], ['ashala', 'I will tell you when I find out.'], ['johr', 'That is not as comforting as you think.']],
    [['johr', 'I would tell you a joke about a cactus, but it is a bit prickly.'], ['ashala', 'It is a bit bad.'], ['johr', 'You are making me blush. Well, more.']],
    [['ashala', 'Every blank space on a map is a place somebody was too nervous to ask about.'], ['johr', 'Or too sensible.'], ['ashala', 'Sensible is how you end up with half a map.']],
    [['johr', 'Only a few more steps. The desert will grow on us.'], ['ashala', 'It is not growing anything.'], ['johr', 'Give it time. I am a very patient gardener.']],
    [['ashala', 'I want to see how far the Veiled Desert goes before it stops being the Veiled Desert.'], ['johr', 'Before lunch, I hope.'], ['ashala', 'Ask me again when we find the edge.']]
  ],
  solo: {
    johr: [
      [['johr', 'Cheer up, Johr. Every desert has a bright side. Mostly it is the sunburn.']],
      [['johr', 'I would make a joke about thyme, but I do not have the thyme.']],
      [['johr', 'Is that a cactus, or a very small, very angry tree?']],
      [['johr', 'Nothing grows here, but it has a lot of potential. It needs mulch.']]
    ],
    ashala: [
      [['ashala', 'Everyone says not to go past that ridge. That is exactly why I am going.']],
      [['ashala', 'One more hill. Just one more hill, and then home. Probably.']],
      [['ashala', 'Nobody has surveyed this stretch. That is a gift, and a bad idea. Mostly a gift.']],
      [['ashala', 'If something up ahead can eat a surveyor, I would like it noted. In detail.']]
    ]
  },
  // the Seneo shopkeeper (PLACEHOLDER lines)
  shop: ['Fresh goods are on their way. Come by again soon.', 'The counter is bare today, but not for long.', 'Reefs are always welcome here.', 'Mind the step. And the herbs.'],
  // short lines said around the hall while waiting
  hall: {
    johr: ['Tree melon rind and dried yarrow. Someone take a sniff.', 'Remind me to water the windowsill. And myself.', 'Let us branch out today!', 'Where to? I am rooting for somewhere green.'],
    ashala: ['This stretch of coast is wrong. I will fix it.', 'Do not lean on the table. The ink is wet.', 'A blank space on the map. That is practically an invitation.', 'I could sleep. Or I could go somewhere nobody has been.']
  }
};
