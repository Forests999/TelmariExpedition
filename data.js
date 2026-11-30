// ---------- data: everything that is content (characters, places, events, dialogue) ----------
// Text marked PLACEHOLDER was invented for the prototype and can be changed freely.
// Tokens in event text: {a} = a team member picked for that event, {b} = the other one (or {a} again when travelling alone),
// {t} = the team member whose tag a choice needs (falls back to {a}).

const GROUP = 'The Wayfarers';   // PLACEHOLDER name of the adventuring group

// ---- Characters ----
// tags: race, location and occupation (more kinds of tags will be added later, as the owner decides).
const CHARACTERS = {
  johr: {
    id: 'johr', name: 'Johr Waanu', short: 'Johr',
    tags: { race: 'Dilucid Human', location: 'Seneo', occupation: 'Herbalist' },
    bio: 'Raised in a garden district of Seneo, where his family sold dried herbs and tinctures from a shop that smelled of cinnamon bark. Burns in the lightest breeze, as Dilucid skin does, and refuses to give up the outdoors anyway. Knows every plant that grows along the Belt, and is curious about the ones that do not. (PLACEHOLDER background)',
    floor: 1
  },
  ashala: {
    id: 'ashala', name: 'Ashala Neemo', short: 'Ashala',
    tags: { race: 'Solian Human', location: 'Seneo', occupation: 'Cartographer' },
    bio: 'Born in Seneo to a Solian family, and drawn to the blank parts of the map ever since she could hold a pencil. Charts the places the imperial surveys skipped. Runs on bursts of energy and then sleeps like a stone, and has a quiet, lasting grudge against the cold wind off the ice. (PLACEHOLDER background)',
    floor: 0
  }
};
const CHAR_ORDER = ['johr', 'ashala'];
const TAG_KINDS = ['race', 'location', 'occupation'];
// which team member (if any) carries a tag value
function tagHolder(team, value) { return team.find(id => Object.values(CHARACTERS[id].tags).includes(value)) || null; }

// ---- Locations ----
// A location has Difficulties (the player unlocks them through play) and trip lengths.
// lengths: min = minutes, events = how many choices pop up, talks = how many conversations, reefs = base pay at difficulty 1.
// difficulties: level, reefs = pay multiplier. Only level 1 exists so far.
const LOCATIONS = {
  veiled_edge: {
    id: 'veiled_edge', name: 'Edge of the Veiled Desert', region: 'Syanai, sunward of the Belt',
    blurb: 'Where the river farms give out, the land turns to rust-red stone and hard-packed soil. Only a few squat cacti and short, woody scrub grow here. The cold wind off the Belt carries fine red dust, and old waystones still mark roads nobody uses.',
    difficulties: [
      { level: 1, reefs: 1 }
    ],
    lengths: [
      { id: 'short', name: 'Short Survey', min: 2,  events: 2, talks: 2, reefs: 15 },
      { id: 'mid',   name: 'Survey',       min: 10, events: 3, talks: 5, reefs: 60 },
      { id: 'long',  name: 'Deep Survey',  min: 60, events: 5, talks: 9, reefs: 300 }
    ],
    events: ['vein_line', 'cactus_stand', 'waystone', 'the_veil', 'salt_caravan', 'desert_rain']
  }
};

// ---- Events ----
// Each choice has `out` (a sure result) or `risk` ({chance, ok, bad}). `need` = a tag value (race, location or occupation):
// the choice is only offered when someone on the team has it. Exactly one choice per event is `def: true`: that is what the team
// does when nobody chooses in time, and it is always safe.
// A result can give: reefs, morale (adds % to the base pay), injure (the {a} character rests after the trip).
const EVENTS = {
  vein_line: {
    title: 'A Line of Glitter', scene: 'glitter',
    text: 'The rust-red stone ahead is cut by a perfectly straight, glittering line, where the rock has fused into glass. It runs off toward the horizon like a ruler stroke.',
    choices: [
      { label: 'Note it and keep moving', def: true, out: { text: '{a} notes the line and the team walks on. Somebody will pay for that.', reefs: 5 } },
      { label: 'Chart the line\'s course', need: 'Cartographer', out: { text: '{t} paces the line out and sketches it onto a clean page. A straight vein like that is worth money to anyone who can find it again.', reefs: 25 } },
      { label: 'Break off a big piece of glass', risk: { chance: 0.6,
        ok:  { text: 'It comes away in one heavy, glittering piece. Worth the extra weight.', reefs: 40 },
        bad: { text: 'The glass shatters, and a splinter finds {a}\'s hand. Nothing serious, but it will need rest.', injure: true } } }
    ]
  },
  cactus_stand: {
    title: 'A Stand of Cactus', scene: 'cacti',
    text: 'In a crack where the stone has trapped a little soil, a cluster of squat cacti grows, fat with water. A woody bush leans over them for shade.',
    choices: [
      { label: 'Rest in the shade for a while', def: true, out: { text: 'A few minutes out of the sun, and everyone walks a little easier afterward.', morale: 5 } },
      { label: 'Pick the safe ones for water and medicine', need: 'Herbalist', out: { text: '{t} knows which of them are safe to cut. The flasks fill, and a few useful stems go into the bag.', reefs: 15, morale: 10 } },
      { label: 'Cut one open for water', risk: { chance: 0.5,
        ok:  { text: 'Cool, clean water. A lucky guess.', reefs: 10, morale: 10 },
        bad: { text: 'Bitter sap. {a} spends the rest of the afternoon feeling sick, and will need rest.', injure: true } } }
    ]
  },
  waystone: {
    title: 'A Half-buried Waystone', scene: 'waystone',
    text: 'A squat stone, carved in old imperial script, leaning in the rust-red ground. It gives a distance to Seneo that is wrong by about a third.',
    choices: [
      { label: 'Copy the inscription', def: true, out: { text: '{a} copies the carving carefully. The Wayfarers pay a small bounty for these.', reefs: 10 } },
      { label: 'Correct the distance on the map', need: 'Cartographer', out: { text: '{t} paces back to a known ridge and works out the true distance. "Off by a third. Wonderful." The corrected figure is worth a good deal.', reefs: 30 } },
      { label: 'Dig around the base', risk: { chance: 0.5,
        ok:  { text: 'A hand\'s depth down, a little clay pot of old reefs. Somebody left an offering here, a long time ago.', reefs: 40 },
        bad: { text: 'Nothing but hard ground, and a sore back for {a}.' } } }
    ]
  },
  the_veil: {
    title: 'The Veil Rolls In', scene: 'veil',
    text: 'The horizon goes soft, then disappears. A wall of fine red dust is coming in on the cold wind, slow and silent.',
    choices: [
      { label: 'Shelter behind a boulder and wait', def: true, out: { text: 'The team sits with scarves over their faces until the world comes back. Lost time, nothing worse.' } },
      { label: 'Navigate by the ridges', need: 'Cartographer', out: { text: '{t} had fixed three ridges on the map before the dust arrived, and walks a straight line through it. They come out far ahead.', reefs: 25 } },
      { label: 'Push through blind', risk: { chance: 0.55,
        ok:  { text: 'Head down, one step at a time. They come out the far side in good order, and well ahead.', reefs: 25 },
        bad: { text: '{a} misses a step on loose scree and comes down hard. Bruised and dusty, but walking.', injure: true } } }
    ]
  },
  salt_caravan: {
    title: 'A Salt Caravan', scene: 'caravan',
    text: 'Three wagons wrapped in cream canvas, heading inland with salt from the coast. The caravaners wave. One of them is already boiling water.',
    choices: [
      { label: 'Wave back and keep walking', def: true, out: { text: 'Friendly waves in both directions. Out here, that counts for something.', reefs: 5 } },
      { label: 'Share their tea and trade rumors', out: { text: 'An hour of tea and gossip. The caravaners know every well between here and the dunes, and the team leaves in good spirits.', reefs: 10, morale: 10 } },
      { label: 'Trade herbal tinctures', need: 'Herbalist', out: { text: '{t} turns out to be a shameless salesman. Three tins of salve sell before the tea has cooled.', reefs: 35 } }
    ]
  },
  desert_rain: {
    title: 'Rain', scene: 'rain',
    text: 'Rain. Real rain, out here. Fat drops darken the rust-red stone, and the whole desert smells like warm iron.',
    choices: [
      { label: 'Stand in it and enjoy it', def: true, out: { text: 'Everyone stands with their faces turned up until it passes. Nobody says anything. Nobody needs to.', morale: 15 } },
      { label: 'Catch it in every flask you have', out: { text: 'Every container is uncorked and held up to the sky. Not much, but it is rain from the desert, and people will pay for that.', reefs: 15 } },
      { label: 'Gather the seed pods that burst open', need: 'Herbalist', out: { text: '{t} spots seed pods splitting open on the nearest bush, and collects handfuls before the rain stops. Herbalists pay well for rain-fed seed.', reefs: 30, morale: 10 } }
    ]
  }
};

// ---- Dialogue (PLACEHOLDER) ----
// pair: plays when both travel together. solo: when one goes alone. Each line is [speaker id, text].
const DIALOGUE = {
  pair: [
    [['johr', 'My nose is burning. Through the scarf.'], ['ashala', 'It is not. That is the wind.'], ['johr', 'It is the sun. It is always the sun.']],
    [['ashala', 'Hold still. I am pacing out the distance to that ridge.'], ['johr', 'You could just look at it.'], ['ashala', 'Looking is how people draw rivers in the wrong place.']],
    [['johr', 'What do you put on your maps for ground like this?'], ['ashala', 'Rock.'], ['johr', 'Surely there is a more poetic symbol.'], ['ashala', 'A smaller rock.']],
    [['ashala', 'I could sprint to that ridge right now.'], ['johr', 'Please do not.'], ['ashala', 'Then I would sleep for six hours.'], ['johr', 'Exactly. Please do not.']],
    [['johr', 'Seneo smells like salt and jasmine. This place smells like a warm coin.'], ['ashala', 'Very specific.'], ['johr', 'Noticing smells is the job.']],
    [['ashala', 'That tunic has more flowers than the bay market.'], ['johr', 'Yours has a gemstone.'], ['ashala', 'One. Tasteful.']],
    [['ashala', 'That wind has teeth.'], ['johr', 'It is the only mercy out here.'], ['ashala', 'For you. I can feel it in my bones.']],
    [['ashala', 'A good map shows what is there, and what is not.'], ['johr', 'There is a great deal of not.'], ['ashala', 'It will be a very honest map.']],
    [['johr', 'I should be gathering something.'], ['ashala', 'There is nothing here.'], ['johr', 'That is exactly what a cartographer would say.']],
    [['ashala', 'Have you ever been past the edge of the farms?'], ['johr', 'I was born in Seneo. Seneo was always the world.'], ['ashala', 'Seneo is one small mark on a very large page.']]
  ],
  solo: {
    johr: [
      [['johr', 'Nothing green out here but the stubborn kind. I respect it.']],
      [['johr', 'Hat down, scarf up. The nose still burns.']],
      [['johr', 'Dry as paper. Even the cactus looks tired.']],
      [['johr', 'The ground rings under my boots, like walking on a bell.']]
    ],
    ashala: [
      [['ashala', 'Flat. Flat. Ridge. Flat. Mark the ridge.']],
      [['ashala', 'Nobody has drawn this part. That makes it mine.']],
      [['ashala', 'Warm stone under my boots. Finally, something agreeable.']],
      [['ashala', 'Pencil still sharp. That is half of surveying.']]
    ]
  },
  // short lines said around the hall while waiting
  hall: {
    johr: ['Dried yarrow and cinnamon bark. Someone take a sniff.', 'Remind me to water the windowsill.', 'Ready when you are.', 'Where are we going, then?'],
    ashala: ['This stretch of coast is wrong. I will fix it.', 'Do not lean on the table. The ink is wet.', 'I could sleep. Or I could go somewhere.', 'Another blank space. Lovely.']
  }
};
