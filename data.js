// ---------- data: everything that is content (characters, places, events, dialogue) ----------
// Text marked PLACEHOLDER was invented for the prototype and can be changed freely.
// Tokens in event text: {a} = a team member picked for that event, {b} = the other one (or {a} again when travelling alone),
// {t} = the team member whose tag a choice needs (falls back to {a}).

const GROUP = 'The Wayfarers';   // PLACEHOLDER name of the adventuring group

// ---- Characters ----
// tags: race, origin location and occupation (more kinds of tags will be added later, as the owner decides).
const CHARACTERS = {
  johr: {
    id: 'johr', name: 'Johr Waanu', short: 'Johr',
    tags: { race: 'Dilucid Human', origin: 'Seneo', occupation: 'Herbalist' },
    bio: 'Raised in the Greennotch community of Seneo, where his family sold dried herbs and tinctures from a shop that smelled of the sweet scent of tree melons. Very pale, as Dilucid humans are, and always a little sunburned, because he will not give up the outdoors. Dreams of studying the jungle plants of Umaer.',
    floor: 1
  },
  ashala: {
    id: 'ashala', name: 'Ashala Neemo', short: 'Ashala',
    tags: { race: 'Solian Human', origin: 'Seneo', occupation: 'Cartographer' },
    bio: 'Born in Seneo. She was employed to study and map the unexplored Mistcloaked Isle, but after multiple reports of a deadly dragon, she left that business to join the Wayfarers. Runs on bursts of energy and then sleeps like a stone, and holds a lasting grudge against cold winds.',
    floor: 0
  }
};
const CHAR_ORDER = ['johr', 'ashala'];
const TAG_KINDS = ['race', 'origin', 'occupation'];
const TAG_LABELS = { race: 'Race', origin: 'Origin Location', occupation: 'Occupation' };
// which team member (if any) carries a tag value
function tagHolder(team, value) { return team.find(id => Object.values(CHARACTERS[id].tags).includes(value)) || null; }

// ---- Locations ----
// A location has Difficulties (the player unlocks them through play) and trip lengths.
// lengths: min = minutes, events = how many choices pop up, talks = how many conversations, reefs = pay for a trip where nobody
// makes choices, at difficulty 1. Good choices add a % bonus on top of that pay.
// difficulties: level, reefs = pay multiplier. Only level 1 exists so far.
const LOCATIONS = {
  veiled_edge: {
    id: 'veiled_edge', name: 'Veiled Desert Lowlands', region: 'Veiled Desert, Duellum',
    blurb: 'The Veiled Desert covers most of the continent, kept dry by the Korik Mountains to the south and a general lack of moisture. It is not bare rock: the ground is hardened, rust-colored soil mixed with brownish stone. A few tough plants and small trees dot it in specks of olive green. Fog is common, especially near the coast, and it hides the way ahead. That little moisture is enough for the creatures and plants adapted to it, but not for big animals or big cities. Only the Haven and Ukan river valleys run green, and life thickens the farther you travel from the mountains.',
    difficulties: [
      { level: 1, reefs: 1 }
    ],
    lengths: [
      { id: 'short', name: 'Survey',    min: 3,  events: 2, talks: 2, reefs: 2 },
      { id: 'mid',   name: 'Campaign',  min: 10, events: 3, talks: 5, reefs: 5 },
      { id: 'long',  name: 'Chronicle', min: 60, events: 5, talks: 9, reefs: 20 }
    ],
    events: ['vein_line', 'cactus_stand', 'waystone', 'the_veil', 'salt_caravan', 'desert_rain']
  }
};

// ---- Events ----
// Each choice has `out` (a sure result) or `risk` ({chance, ok, bad}). `need` = a tag value (race, origin or occupation):
// the choice is only offered when someone on the team has it. Exactly one choice per event is `def: true`: that is what the team
// does when nobody chooses in time, and it is always safe.
// A result can give: bonus (adds this % to the trip's pay) and injure (the {a} character rests after the trip).
const EVENTS = {
  vein_line: {
    title: 'A Line of Glitter', scene: 'glitter',
    text: 'The rust-red ground ahead is cut by a perfectly straight, glittering line, where the stone has fused into glass. It runs off toward the horizon like a ruler stroke.',
    choices: [
      { label: 'Note it and keep moving', def: true, out: { text: '{a} notes the line and the team walks on. Somebody will pay for that.', bonus: 5 } },
      { label: 'Chart the line\'s course', need: 'Cartographer', out: { text: '{t} paces the line out and sketches it onto a clean page. A straight vein like that is worth money to anyone who can find it again.', bonus: 25 } },
      { label: 'Break off a big piece of glass', risk: { chance: 0.6,
        ok:  { text: 'It comes away in one heavy, glittering piece. Worth the extra weight.', bonus: 40 },
        bad: { text: 'The glass shatters, and a splinter finds {a}\'s hand. Nothing serious, but it will need rest.', injure: true } } }
    ]
  },
  cactus_stand: {
    title: 'A Stand of Cactus', scene: 'cacti',
    text: 'In a crack where the ground has trapped a little soil, a cluster of squat cacti grows, fat with water. A woody bush leans over them for shade.',
    choices: [
      { label: 'Rest in the shade for a while', def: true, out: { text: 'A few minutes out of the sun, and everyone walks a little easier afterward.', bonus: 5 } },
      { label: 'Pick the safe ones for water and medicine', need: 'Herbalist', out: { text: '{t} knows which of them are safe to cut. The flasks fill, and a few useful stems go into the bag.', bonus: 25 } },
      { label: 'Cut one open for water', risk: { chance: 0.5,
        ok:  { text: 'Cool, clean water. A lucky guess.', bonus: 20 },
        bad: { text: 'Bitter sap. {a} spends the rest of the afternoon feeling sick, and will need rest.', injure: true } } }
    ]
  },
  waystone: {
    title: 'A Half-buried Waystone', scene: 'waystone',
    text: 'A squat stone, carved in old imperial script, leaning in the rust-red ground. It gives a distance to Seneo that is wrong by about a third.',
    choices: [
      { label: 'Copy the inscription', def: true, out: { text: '{a} copies the carving carefully. The Wayfarers pay a small bounty for these.', bonus: 10 } },
      { label: 'Correct the distance on the map', need: 'Cartographer', out: { text: '{t} paces back to a known ridge and works out the true distance. "Off by a third. Wonderful." The corrected figure is worth a good deal.', bonus: 30 } },
      { label: 'Dig around the base', risk: { chance: 0.5,
        ok:  { text: 'A hand\'s depth down, a little clay pot of old reefs. Somebody left an offering here, a long time ago.', bonus: 40 },
        bad: { text: 'Nothing but hard ground, and a sore back for {a}.' } } }
    ]
  },
  the_veil: {
    title: 'The Veil Rolls In', scene: 'veil',
    text: 'The horizon goes soft, then disappears. A wall of fine red dust is coming in on the wind, slow and silent.',
    choices: [
      { label: 'Shelter behind a boulder and wait', def: true, out: { text: 'The team sits with scarves over their faces until the world comes back. Lost time, nothing worse.' } },
      { label: 'Navigate by the ridges', need: 'Cartographer', out: { text: '{t} had fixed three ridges on the map before the dust arrived, and walks a straight line through it. They come out far ahead.', bonus: 25 } },
      { label: 'Push through blind', risk: { chance: 0.55,
        ok:  { text: 'Head down, one step at a time. They come out the far side in good order, and well ahead.', bonus: 25 },
        bad: { text: '{a} misses a step on loose scree and comes down hard. Bruised and dusty, but walking.', injure: true } } }
    ]
  },
  salt_caravan: {
    title: 'A Salt Caravan', scene: 'caravan',
    text: 'Three wagons wrapped in cream canvas, heading inland with salt from the coast, pulled by strong desert donkeys. The caravaners wave. One of them is already boiling water.',
    choices: [
      { label: 'Wave back and keep walking', def: true, out: { text: 'Friendly waves in both directions. Out here, that counts for something.', bonus: 5 } },
      { label: 'Share their tea and trade rumors', out: { text: 'An hour of tea and gossip. The caravaners know every well in the desert, and the team leaves in good spirits.', bonus: 20 } },
      { label: 'Trade herbal tinctures', need: 'Herbalist', out: { text: '{t} turns out to be a shameless salesman. Three tins of salve sell before the tea has cooled.', bonus: 35 } }
    ]
  },
  desert_rain: {
    title: 'Rain', scene: 'rain',
    text: 'Rain. Real rain, out here, which almost never happens. Fat drops darken the rust-red ground, and the whole desert smells like warm iron.',
    choices: [
      { label: 'Stand in it and enjoy it', def: true, out: { text: 'Everyone stands with their faces turned up until it passes. Nobody says anything. Nobody needs to.', bonus: 15 } },
      { label: 'Catch it in every flask you have', out: { text: 'Every container is uncorked and held up to the sky. Not much, but it is rain from the desert, and people will pay for that.', bonus: 15 } },
      { label: 'Gather the seed pods that burst open', need: 'Herbalist', out: { text: '{t} spots seed pods splitting open on the nearest bush, and collects handfuls before the rain stops. Herbalists pay well for rain-fed seed.', bonus: 40 } }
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
    [['ashala', 'There was a whole valley on the Mistcloaked Isle that nobody has charted.'], ['johr', 'And a dragon.'], ['ashala', 'A dragon is just a very large question mark.'], ['johr', 'A large question mark that breathes fire. I would plant that one far away.']],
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
  // short lines said around the hall while waiting
  hall: {
    johr: ['Tree melon rind and dried yarrow. Someone take a sniff.', 'Remind me to water the windowsill. And myself.', 'Let us branch out today!', 'Where to? I am rooting for somewhere green.'],
    ashala: ['This stretch of coast is wrong. I will fix it.', 'Do not lean on the table. The ink is wet.', 'A blank space on the map. That is practically an invitation.', 'I could sleep. Or I could go somewhere nobody has been.']
  }
};
