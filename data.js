// ---------- data: everything that is content (characters, places, events, dialogue) ----------
// Text marked PLACEHOLDER was invented for the prototype and can be changed freely.
// Tokens in event text: {a} = a team member picked for that event, {b} = the other one (or {a} again when travelling alone).

// ---- Characters (PLACEHOLDER names and backgrounds) ----
const CHARACTERS = {
  ilo: {
    id: 'ilo', name: 'Ilo Marren', short: 'Ilo',
    species: 'Human', origin: 'Seneo, Syana Empire', role: 'Fisher-scout',
    bio: 'Grew up mending nets on the Uwaji Bay docks, then spent two cycles as a deckhand in the Idle Fleet, which mostly meant waiting. Reads wind and sand the way other people read faces. Still talks to the sea out of habit, even in the desert.',
    floor: 0
  },
  brask: {
    id: 'brask', name: 'Brask Tollen', short: 'Brask',
    species: 'Dwarf', origin: 'Kimenzo, Syana Empire', role: 'Alchemist',
    bio: 'Left the alchemy schools of Kimenzo one exam short of a seal, and does not like to talk about which exam. Carries more reagents than food. Believes every vein follows a rule if you are patient enough to find it, and that most explosions are educational.',
    floor: 1
  }
};
const CHAR_ORDER = ['ilo', 'brask'];

// ---- Things the team can bring home ----
const FINDS = {
  vein_glass:   { name: 'Vein Glass',        desc: 'Sand fused into glass along a Chaos vein. Alchemists pay well for it.' },
  cup_leaf:     { name: 'Cup-leaf Cuttings',  desc: 'Cuttings from a desert plant whose leaves hold water. The Seneo gardens would take them.' },
  map_fragment: { name: 'Map Fragment',       desc: 'A scrap of old survey map. Most of it is sand. Enough of them might point somewhere new.' },
  rainwater:    { name: 'Desert Rainwater',   desc: 'Rare, and oddly pure. Brask insists it behaves differently in a formula.' }
};

// ---- Codex entries (unlocked by events) ----
const LORE = {
  veins:       { title: 'Chaos Veins', text: 'Invisible lines of Chaos energy run through the ground. Where one surfaces under sand, the grains fuse into glass along a line as straight as a ruler. Alchemists call it vein glass.' },
  cup_leaf:    { title: 'Cup-leaf', text: 'A low plant whose leaves grow as shallow cups. They catch fog or rain and hold it for a long while. A hollow full of cup-leaf means water, and usually company.' },
  waystones:   { title: 'Imperial Waystones', text: 'Squat stones carved with the distance to Seneo, set along roads the empire once kept open into the desert. Most of the roads are gone. The stones are still pointing.' },
  the_veil:    { title: 'The Veil', text: 'The cold wind off the Belt picks up fine dust at the desert\'s edge and carries it sunward in slow walls. Caravaners call it the veil. It rarely hurts anyone. It just makes the world disappear for a while.' },
  caravans:    { title: 'Salt Caravans', text: 'Salt from the coast goes inland by wagon, wrapped in cream canvas against the sun. The caravaners know every well and every rumor between Seneo and the dunes, and will trade either for a good cup of tea.' },
  fog_beetles: { title: 'Fog Beetles', text: 'Black-shelled beetles that climb dune crests when fog drifts in from the Belt and drink what gathers on their backs. Follow their tracks downhill and you usually find water. (PLACEHOLDER creature)' },
  desert_rain: { title: 'Rain on the Sand', text: 'Once in a long while a storm strays far enough from Aternus to rain on the desert\'s edge. It lasts minutes. People remember it for cycles.' }
};

// ---- Locations ----
// lengths: min = minutes, events = how many choices pop up, talks = how many conversations, reefs = base pay, finds = random finds on return
const LOCATIONS = {
  veiled_edge: {
    id: 'veiled_edge', name: 'Edge of the Veiled Desert', region: 'Syanai, sunward of the Belt', tier: 1,
    blurb: 'Where the river farms give out, the sand begins. Fog from the Belt reaches this far and no farther, and the wind carries a fine dust the caravaners call the veil. Old waystones still mark roads nobody uses.',
    lengths: [
      { id: 'short', name: 'Short Survey', min: 2,  events: 2, talks: 2, reefs: 15,  finds: 1 },
      { id: 'mid',   name: 'Survey',       min: 10, events: 3, talks: 5, reefs: 60,  finds: 2 },
      { id: 'long',  name: 'Deep Survey',  min: 60, events: 5, talks: 9, reefs: 300, finds: 5 }
    ],
    events: ['vein_line', 'cup_hollow', 'waystone', 'the_veil', 'salt_caravan', 'desert_rain'],
    loot: [['cup_leaf', 3], ['vein_glass', 2], ['map_fragment', 1]]
  }
};

// ---- Events ----
// Each choice has `out` (a sure result) or `risk` ({chance, ok, bad}). `need` = only offered when that character is on the team.
// Exactly one choice per event is `def: true`: that is what the team does when nobody chooses in time. It is always safe.
// A result can give: reefs, finds {id: count}, lore (codex id), morale (adds % to the base pay), injure (the {a} character rests after the trip).
const EVENTS = {
  vein_line: {
    title: 'A Line of Glitter', scene: 'glitter',
    text: 'The sand ahead sparkles in a perfectly straight line that runs off toward the horizon. Where it crosses a dune, the grains have fused into glass.',
    choices: [
      { label: 'Mark it on the map and keep moving', def: true, out: { text: '{a} pins the line on the map. Someone at the Society will want to know.', reefs: 5, lore: 'veins' } },
      { label: 'Brask takes a careful sample', need: 'brask', out: { text: 'Brask spends a long time on his knees with a little hammer, muttering. He comes back with two clean pieces of vein glass and a very satisfied look.', finds: { vein_glass: 2 }, lore: 'veins' } },
      { label: 'Break off a big chunk', risk: { chance: 0.6,
        ok:  { text: 'It comes away in one heavy, glittering piece. Worth the extra weight.', finds: { vein_glass: 2 }, lore: 'veins' },
        bad: { text: 'The glass shatters into useless splinters, and one of them finds {a}\'s hand. Nothing serious, but it will need rest.', injure: true, lore: 'veins' } } }
    ]
  },
  cup_hollow: {
    title: 'A Hollow of Cup-leaf', scene: 'hollow',
    text: 'Down between two dunes, a hollow full of low cup-leaf plants. Every leaf still holds a mouthful of water from the last fog. Small tracks lead away downhill.',
    choices: [
      { label: 'Refill the flasks and move on', def: true, out: { text: 'Cool water, and the flasks are full again. Small mercies.', lore: 'cup_leaf', morale: 5 } },
      { label: 'Take cuttings for the Seneo gardens', out: { text: 'The plants come up easily from the soft sand. The gardeners at home will be glad of them.', finds: { cup_leaf: 3 }, lore: 'cup_leaf' } },
      { label: 'Ilo follows the little tracks', need: 'ilo', out: { text: 'Ilo follows the tracks to a line of black beetles drinking from a seep, and finds an old survey scrap pinned under a stone beside it.', finds: { map_fragment: 1 }, lore: 'fog_beetles' } }
    ]
  },
  waystone: {
    title: 'A Half-buried Waystone', scene: 'waystone',
    text: 'A squat stone, buried to its shoulders, carved in old imperial script. It gives a distance to Seneo that is wrong by about a third.',
    choices: [
      { label: 'Copy the inscription', def: true, out: { text: '{a} copies the carving carefully. The Society pays a small bounty for these.', reefs: 10, lore: 'waystones' } },
      { label: 'Dig around the base', risk: { chance: 0.5,
        ok:  { text: 'A hand\'s depth down, a little clay pot of old reefs. Somebody left an offering here, a long time ago.', reefs: 40, lore: 'waystones' },
        bad: { text: 'Nothing but sand, more sand, and a sore back for {a}.', lore: 'waystones' } } },
      { label: 'Brask reads the alchemical marks', need: 'brask', out: { text: 'Under the imperial script, faint and older, Brask finds survey marks. "They were tracking a vein," he says, and sketches the line onto a scrap of map.', finds: { map_fragment: 1 }, reefs: 10, lore: 'waystones' } }
    ]
  },
  the_veil: {
    title: 'The Veil Rolls In', scene: 'veil',
    text: 'The horizon goes soft, then disappears. A wall of fine dust is coming in on the cold wind, slow and silent.',
    choices: [
      { label: 'Shelter behind a dune and wait', def: true, out: { text: 'The team sits with their scarves over their faces until the world comes back. Lost time, nothing worse.', lore: 'the_veil' } },
      { label: 'Ilo leads by the feel of the wind', need: 'ilo', out: { text: 'Ilo keeps the cold wind on the back of the neck and walks a straight line through the dust. When it clears, they are further than they had hoped, beside something half-buried.', reefs: 25, finds: { map_fragment: 1 }, lore: 'the_veil' } },
      { label: 'Push through blind', risk: { chance: 0.55,
        ok:  { text: 'Head down, one step at a time. They come out the far side in good order, and well ahead.', reefs: 25, lore: 'the_veil' },
        bad: { text: '{a} misses a step on a dune face and comes down hard. Bruised and sandy, but walking.', injure: true, lore: 'the_veil' } } }
    ]
  },
  salt_caravan: {
    title: 'A Salt Caravan', scene: 'caravan',
    text: 'Three wagons wrapped in cream canvas, heading inland with salt from the coast. The caravaners wave. One of them is already boiling water.',
    choices: [
      { label: 'Wave back and keep walking', def: true, out: { text: 'Friendly waves in both directions. Out here, that counts for something.', reefs: 5 } },
      { label: 'Share their tea and trade rumors', out: { text: 'An hour of tea and gossip. The caravaners know every well between here and the dunes, and they sell {a} an old map scrap for the price of a story.', finds: { map_fragment: 1 }, lore: 'caravans', morale: 10 } },
      { label: 'Brask sells them lamp powder', need: 'brask', out: { text: 'Brask turns out to be a shameless salesman. The caravaners leave with three pouches of lamp powder, and Brask leaves with a heavy purse.', reefs: 35, lore: 'caravans' } }
    ]
  },
  desert_rain: {
    title: 'Rain', scene: 'rain',
    text: 'Rain. Real rain, out here. Fat drops leave dark spots on the sand, and the whole desert smells like stone.',
    choices: [
      { label: 'Stand in it and enjoy it', def: true, out: { text: 'Everyone stands with their faces turned up until it passes. Nobody says anything. Nobody needs to.', lore: 'desert_rain', morale: 15 } },
      { label: 'Catch it in every flask you have', out: { text: 'Every container is uncorked and held up to the sky. Not much, but it is rain from the desert, and that is rare.', finds: { rainwater: 2 }, lore: 'desert_rain' } },
      { label: 'Ilo spreads a net to catch it', need: 'ilo', out: { text: 'Ilo strings a fishing net between two walking poles, and the rain beads along it and runs into the flasks. "Told you the net was worth carrying."', finds: { rainwater: 3 }, lore: 'desert_rain', morale: 10 } }
    ]
  }
};

// ---- Dialogue (PLACEHOLDER) ----
// pair: plays when both travel together. solo: when one goes alone. Each line is [speaker id, text].
const DIALOGUE = {
  pair: [
    [['ilo', 'Wind\'s coming off the ice. Feel it on your neck?'], ['brask', 'I feel sand on my neck. And in my boots. And in my beard.']],
    [['brask', 'Did you know the Osmo Works takes the salt out of seawater in three stages?'], ['ilo', 'I know it makes the fish taste wrong.'], ['brask', 'That\'s the second stage.']],
    [['ilo', 'Why\'d you leave Kimenzo?'], ['brask', 'Creative differences.'], ['ilo', 'With who?'], ['brask', 'The examining board. And a wall.']],
    [['ilo', 'Two cycles in the Idle Fleet and I never once left the bay.'], ['brask', 'Why do they call it the Idle Fleet?'], ['ilo', 'You\'ve answered your own question.']],
    [['brask', 'The sun hasn\'t moved since we left.'], ['ilo', 'It hasn\'t moved since anyone left.'], ['brask', 'Still unsettling, walking straight at it.']],
    [['ilo', 'Sand\'s a lot like water if you squint.'], ['brask', 'It is nothing like water.'], ['ilo', 'You\'re not squinting.']],
    [['brask', 'If I don\'t come back, my notes go to the Society.'], ['ilo', 'It\'s a survey, Brask.'], ['brask', 'Notes. Society. I\'m only saying.']],
    [['ilo', 'Stars are getting harder to see.'], ['brask', 'Means we\'re nearer the sun. Good. I like knowing where I am.']],
    [['brask', 'What\'s in your pack, anyway?'], ['ilo', 'Water, rope, a net.'], ['brask', 'A net. In the desert.'], ['ilo', 'You never know.']],
    [['ilo', 'What happens if you drop that satchel?'], ['brask', 'Depends which way it lands.'], ['ilo', 'And if it lands wrong?'], ['brask', 'Then you won\'t have to carry anything home.']]
  ],
  solo: {
    ilo: [
      [['ilo', 'Nobody out here but me and the wind. Suits me fine.']],
      [['ilo', 'Hello, sea. You\'d hate it out here.']],
      [['ilo', 'Tracks. Small ones. Something lives out here.']],
      [['ilo', 'Keep the cold on your neck and the sun on your face. Can\'t get lost.']]
    ],
    brask: [
      [['brask', 'Talking to myself again. Best conversation I\'ve had all cycle.']],
      [['brask', 'If this sample is what I think it is, Kimenzo can keep its seal.']],
      [['brask', 'Left boot, right boot. Left boot, right boot. Sand.']],
      [['brask', 'Should have brought more water. And fewer flasks. No. More flasks.']]
    ]
  },
  // short lines said around the guild hall while waiting
  hall: {
    ilo: ['This map ends at the river. Not much use.', 'Smells like rain. It won\'t, though.', 'Ready when you are.', 'I could sleep. Or I could go somewhere.'],
    brask: ['Nobody touch the blue flask.', 'Almost got it. Almost.', 'If you hear a pop, that was on purpose.', 'Hm. That shouldn\'t be that color.']
  }
};
