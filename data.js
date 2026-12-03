// ---------- data: everything that is content (characters, places, events, dialogue) ----------
// Text marked PLACEHOLDER was invented for the prototype and can be changed freely.
// Tokens in event text: {a} = a team member picked for that event, {b} = the other one (or {a} again when travelling alone),
// {t} = the team member whose tag a special option needs (falls back to {a}).

const GROUP = 'The Wayfarers';   // PLACEHOLDER name of the adventuring group

// ---- Characters ----
// tags: race, origin location (can be several) and occupation (more kinds of tags will be added later, as the owner decides).
const CHARACTERS = {
  johr: {
    id: 'johr', name: 'Johr', short: 'Johr',
    tags: { race: 'Dilucid Human', origin: ['Seneo', 'Syana Empire'], occupation: 'Herbalist' },
    stats: { stamina: 4, intelligence: 5, combat: 2, charisma: 3 },
    bio: 'Raised in the Greennotch community of Seneo, where his family sold dried herbs and tinctures from a shop that smelled of the sweet scent of tree melons. He still runs his family\'s small greenhouse. He is very pale, but will not give up the outdoors and is therefore always a little sunburned. Dreams of studying the jungle plants of Umaer.',
    ability: { name: 'Plant Seller', text: 'At the start of each day, gain 1 Reef.' },
    floor: 1
  },
  ashala: {
    id: 'ashala', name: 'Ashala', short: 'Ashala',
    tags: { race: 'Solian Human', origin: ['Seneo', 'Syana Empire'], occupation: 'Cartographer' },
    stats: { stamina: 5, intelligence: 5, combat: 1, charisma: 4 },
    bio: 'Born in Seneo. She was employed to study and map the unexplored Mistveil Isle, but after multiple reports of a deadly dragon, she left that business to join the Wayfarers. Runs on bursts of energy and then sleeps like a stone, and holds a lasting grudge against cold winds. She is never more enthusiastic than when she charts her journey ahead.',
    ability: { name: 'Map Enthusiast', text: 'While Ashala carries a Crude Map, all her stats get +1 (up to 10).' },
    floor: 0
  },
  // Yann joins when the Library research "A new face" is done (see TECH). He is not in CHAR_ORDER until then.
  yann: {
    id: 'yann', name: 'Yann', short: 'Yann',
    tags: { race: 'Dwarf', origin: ['Rel\'kalar', 'Skor\'mezen'], occupation: 'Merchant' },
    stats: { stamina: 4, intelligence: 2, combat: 3, charisma: 6 },
    bio: 'Yann was born in the underground city of Rel\'kalar, spending much of his younger years working the bountiful mines of platinum. However, his true calling was selling the abundant minerals and devices the city produced. Now older, Yann wants to use his worldly knowledge and connections to help bring in an era of prosperity. His voice carries loud and confident, and his arms host grafted shards of obsidian, beautifully carved and designed.',
    ability: { name: 'Hardy', text: 'Each day, the first time Yann would be Injured, he is not.' },
    look: 'Wears a headband and has bits of obsidian grafted into his arms.',
    floor: 0
  }
};
const CHAR_ORDER = ['johr', 'ashala'];   // the characters in the group right now (Yann is added when unlocked)
// A short description of each race, shown when the player hovers over a race tag (from the owner's notes on the peoples of Telmari)
const RACE_DESC = {
  'Dilucid Human': 'The most numerous humans, from the Dilucian Belt. Large pupils, pale skin and blue eyes, and the widest variety of looks. They burn easily in the sun and see poorly in full dark.',
  'Solian Human': 'Humans of the sunlit side. Darker skin, almond eyes, less body hair and a shorter build. They run on big bursts of energy, then sleep long in the shade. Poor dark vision, and they struggle with cold.',
  'Umbral Human': 'The rarest humans, from the dark side. Very pale, with pale irises, pinhole pupils and an infrared-sensing gland under the eyes. Nearly blind in light, with keen hearing and a language of clicks.',
  'Human': 'The most common people of Telmari. They live about 70 cycles, and come in three sub-races: Dilucid, Solian and Umbral.',
  'Dwarf': 'Adapted to volcanoes. Short and stocky, they live about 100 cycles. Males are bald on top, with big bushy eyebrows and thick, fast-growing beards. Most dwarf cultures graft metal into the body.',
  'Elf': 'Tall, slender and long-eared, shaped over generations by Chaos veins. They live only about 50 cycles and must absorb ambient Chaos to stay alive, so most elves are nomads.',
  'Anphian': 'From wet climates. Small gills on the neck, whiskers by the mouth, no hair and partly webbed fingers. They live about 75 cycles, never sleep (they slow down to recharge), and wear tattoos made with alchemical ink.',
  'Nautalin': 'The rarest people, living almost entirely in the underwater city of Tarwata. A shell-like head with colorful tentacles, webbed feet and pale translucent skin. Their immune systems are weak on land.',
  'Verena': 'Also called Shadowfolk. They live in symbiosis with the Verenus fungus, which grows mushrooms from their ears, nose and skin. They need little food and no sleep, and dislike sunlight.'
};
const TAG_KINDS = ['race', 'origin', 'occupation'];
const TAG_LABELS = { race: 'Race', origin: 'Origin Location', occupation: 'Occupation' };
// stats run from 1 to 10. They have no use yet (the owner will add uses later).
const STAT_KEYS = ['charisma', 'combat', 'intelligence', 'stamina'];   // alphabetical
const STAT_LABELS = { charisma: 'Charisma', combat: 'Combat', intelligence: 'Intelligence', stamina: 'Stamina' };
// which team member (if any) carries a tag value
function tagList(id, kind) { return [].concat(CHARACTERS[id].tags[kind]); }   // a tag kind can hold one value or several
function tagHolder(team, value) { return team.find(id => CHARACTERS[id].name === value || TAG_KINDS.some(k => tagList(id, k).includes(value))) || null; }   // a requirement can also be a character's name

// ---- Risky option difficulty: every risky option uses one of these success rates ----
const RISK_TIERS = { hard: { name: 'Hard', chance: 0.6 }, difficult: { name: 'Difficult', chance: 0.4 }, extreme: { name: 'Extreme', chance: 0.2 } };
// ---- Event rarity: w = how likely it is to be drawn compared with the others ----
const RARITY = { common: { name: 'Common', w: 6 }, uncommon: { name: 'Uncommon', w: 3 }, rare: { name: 'Rare', w: 1 } };
// ---- Items. sell = what the Shop pays in Reefs. `only` (a character id) would limit an item to one character's slot; no such items yet. ----
const ITEMS = {
  'Crude Map': { sell: 1, text: 'A rough sketch of the lands ahead. Carry one on an expedition (in the satchel or a character\'s slot). When an event comes up, you may use it to find a different event instead. Some events can also use one up. You keep it until you use it.' },
  'Lore Fragment': { sell: 1, text: 'A scrap of old knowledge, copied down or pieced together on the road.' },
  'Rare Mineral': { sell: 5, text: 'A whole, unbroken piece of the violet and white mineral from the desert.' },
  'Rabbit\'s Foot': { sell: 3, text: 'A jackalope\'s paw, rumored to bring luck. Carry it in a character\'s slot: whenever a tag raises that character\'s odds in an event, the bonus is another 5% higher.' },
  'Mutated Desert Rose': { sell: 10, text: 'A desert rose with a crystal base, a rare mutation. Carry it in a Herbalist\'s slot to give that Herbalist +3 Charisma (up to 10) for the whole expedition.' },
  'Cactus Fruit': { sell: 1, text: 'A sweet, juicy cactus fruit. Use it at the base to remove one stack of Tired from a character who is not on an expedition.' },
  'Spear': { sell: 2, text: 'A sturdy spear with a leaf-shaped iron head. Carry it in a character\'s slot to give that character +2 Combat (up to 10) for the whole expedition.' },
  'Fishing Net': { sell: 3, text: 'A weighted net for the shallows. Use it at the base to catch a fish, which goes into storage. You can use it up to 3 times a day. It is not used up.' },
  'Fish': { sell: 1, text: 'A seabass cleaned and cured with salt, hard and dry, the way it keeps on the road.' },
  'Arthropod Carapace': { sell: 5, text: 'A curved plate of shell from a giant arthropod, hard and ridged and pale as old bone.' },
  'Herbal Remedy': { sell: 1, text: 'A small bottle of herbs infused with magick, a little order brought to the Chaos of the body. Use it at the base on a character to remove one stack of Injured.' },
  'Acidic Concoction': { sell: 1, text: 'A prepared alchemical liquid, corrosive to all it touches.' },
  'Hardiness': { sell: 2, text: 'A pale blue potion that gives off a faint white glow. Use it at the base on a character to give them +1 Stamina and +1 Combat (up to 10) for the rest of the day. It does not stack.' },
  'Pillow': { sell: 1, text:'A small, soft travel pillow. Carry it in a character\'s slot: when the expedition would leave that character Tired, it does not, and the pillow is used up.' },
  // sell: null = cannot be sold, only thrown away
  'Trophy': { sell: null, text: 'A brass trophy, polished and heavy. Give it to a character at the base to permanently raise one of their stats by 1 (up to 10). Cannot be sold.' }
};
// ---- The Alchemy Lab: what the player can craft (more will come later). ing = Alchemical Ingredients, reefs = Reefs ----
const CRAFTS = [{ name: 'Acidic Concoction', ing: 10 }, { name: 'Herbal Remedy', ing: 20, reefs: 5 }, { name: 'Hardiness', ing: 20, reefs: 5 }];
const TONIC_STAT = 1;   // Hardiness: how much Stamina and Combat go up for the rest of the day
// ---- The Shop: it puts 3 of these on the counter each day (a different mix each day), one of each. price = what the Shop charges in Reefs. ----
const SHOP_STOCK = [{ name: 'Crude Map', price: 1 }, { name: 'Cactus Fruit', price: 3 }, { name: 'Fishing Net', price: 6 }, { name: 'Spear', price: 5 }, { name: 'Pillow', price: 3 }];
const SHOP_SLOTS = 3;   // how many goods are on the counter at once

// ---- Upgrades: bought with Reefs from the Upgrades button in the Home Base. Each is bought once.
// needs = a Library research (a TECH id) that must be done first.
// Each tier has its own tab in the menu, and each tab lists its upgrades in alphabetical order. Tiers II and III are empty for now.
const UPGRADE_TIERS = ['I', 'II', 'III'];   // tier: 1, 2, 3
const UPGRADES = [
  { id: 'shelf', tier: 1, name: 'Extra Shelf', cost: 20, text: 'Storage holds 1 more item.' },   // PLACEHOLDER name
  { id: 'thumbs', tier: 1, name: 'Green Thumbs', cost: 10, text: 'Johr\'s plant sales bring 3 Reefs a day instead of 1.' },
  { id: 'packs', tier: 1, name: 'Bigger Packs', cost: 30, text: 'Adds a 6 hour expedition, the Full Account.' },
  { id: 'stall', tier: 1, name: 'Larger Stall', cost: 25, text: 'The Shop puts 1 more item on the counter each day.' },
  { id: 'axes', tier: 1, name: 'Platinum Tipped Axes', cost: 30, needs: 'mine', text: 'The Cinnabar Mine pays 5 Reefs instead of 2.' }   // PLACEHOLDER cost
];

// ---- Locations ----
// A location has Difficulties (the player unlocks them through play), trip lengths, and a pool of events.
// lengths: min = minutes. (Events only happen at the end of a trip.)
//   events = [fewest, most] events waiting at the end, talks = how many conversations, reefs = base pay (what the team earns if nobody ever makes a choice), at difficulty 1.
//   rescues = finishing it finds anyone who is Missing, upgrade = only offered once that upgrade (an UPGRADES id) is bought.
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
        events: ['abandoned_boat', 'farming_village', 'jackalope_meadow', 'desert_rose'] }
    ],
    lengths: [
      { id: 'short', name: 'Survey',    min: 3,  talks: 2, reefs: 2,  events: [2, 4] },
      { id: 'mid',   name: 'Campaign',  min: 10, talks: 5, reefs: 5,  events: [4, 5] },
      { id: 'long',  name: 'Chronicle', min: 60, talks: 9, reefs: 25, events: [4, 8], rescues: true },
      { id: 'full',  name: 'Full Account', min: 360, talks: 14, reefs: 50, events: [6, 9], rescues: true, upgrade: 'packs' }
    ],
    events: ['strange_mineral', 'cactus_cluster', 'waystone', 'desert_fog', 'merchant_caravan', 'arthropod_attack']
  }
};

// ---- Events ----
// Every event has exactly 3 options, in this order:
//   1. PLAIN: usually no reward and no consequence. It has no label on screen.
//   2. RISKY: `risk` = { tier, mods, ok, bad }. `tier` is hard, difficult or extreme (see RISK_TIERS). `mods` = [{ need, add, note }]:
//      if the team meets the requirement `need`, `add` is added to the chance and `note` is shown to the player.
//   3. SPECIAL: needs a requirement (`need`). Shown grayed out when the team does not meet it.
// A requirement (`need`) is written in the same notation as the planner sheet. Parts are joined with " + " and all must be met:
//   a tag ("Herbalist"), "Highest Stamina 5+", "Average Charisma 4+", "Cartographer Intelligence 5+" (the stat of the character with that tag),
//   a character's name ("Johr"), or an item the team carries ("Crude Map", or "Crude Map (used up)" to use it up).
// A result can give: reefs (a whole number, can be negative), ing (Alchemical Ingredients), item (an item name, +1), cond (a condition, given to the {a} character
// or to the {t} character if `who: 't'`, or to everyone on the team if `who: 'all'`), extra (true = one more event after this one), noTired (true = nobody gains Tired from this trip),
// soloText (used instead of text when a character travels alone: they cannot go missing),
// perChar (true = reefs is paid once for every character on the trip), loseItem (true = the {a} character loses what they carry, else the satchel item; if there is none, the reefs apply instead).
const EVENTS = {
  // ---------- events for the whole Veiled Desert Lowlands (any difficulty) ----------
  strange_mineral: {
    title: 'Strange Mineral', scene: 'glitter', rarity: 'rare',
    text: 'An area of strange mineral shows, where the wind has stripped the ground bare. It glitters violet and white in the low sun, and it does not look like any stone the team knows.',
    choices: [
      { label: 'Leave it and walk on', out: { text: 'The team steps around the mineral and walks on.' } },
      { label: 'Chip a piece loose',
        risk: { tier: 'difficult', mods: [{ need: 'Miner', add: 0.3, note: 'knows where to strike' }],
          ok:  { text: 'A large piece is chipped off. It has no clear use, but somebody will pay well for it.', reefs: 4 },
          bad: { text: 'The mineral shatters, and {a} spends too long over it in the heat and comes away worn out.', cond: 'tired' } } },
      { label: 'Harvest it properly', need: 'Miner + Alchemist', out: { text: '{t} examines the mineral and cuts it free, and {u} treats the pieces before they can degrade. It is a Rare Mineral, whole and unbroken.', item: 'Rare Mineral' } }
    ]
  },
  cactus_cluster: {
    title: 'Cluster of Cactus', scene: 'cacti', rarity: 'common',
    text: 'In a crack where the ground has trapped a little soil, a cluster of squat cacti grows, fat with water. A woody bush leans over them for shade.',
    choices: [
      { label: 'Rest in the shade for a while', out: { text: 'A few minutes out of the sun, and everyone walks a little easier afterward.' } },
      { label: 'Cut one open for water',
        risk: { tier: 'hard', mods: [{ need: 'Herbalist', add: 0.25, note: 'knows which ones are safe' }],
          ok:  { text: 'Cool, clean water. The flasks are full again, and the team is refreshed for the rest of the trip.', noTired: true },
          bad: { text: 'Bitter sap. {a} becomes ill, and the poison clouds their judgment.', cond: 'poisoned' } } },
      { label: 'Sleep out the heat, then hurry on', need: 'Solian Human', out: { text: '{t} curls up in the shade and sleeps like a stone, then wakes with a burst of energy that carries everyone along.', cond: 'energetic', who: 't' } }
    ]
  },
  waystone: {
    title: 'Faded Waystone', scene: 'waystone', rarity: 'common',
    text: 'A squat stone, carved in faded script, leaning in the rust-colored ground. It gives a distance and vague direction to a settlement that no longer exists.',
    choices: [
      { label: 'Walk past it', out: { text: 'The team leaves the stone to its slow lean.' } },
      { label: 'Dig around the base',
        risk: { tier: 'difficult', mods: [{ need: 'Cartographer', add: 0.2, note: 'can estimate where the settlement is' }],
          ok:  { text: 'A long-lost settlement is found, though only a few bricks remain. At least these ruins can be used as a future landmark.', item: 'Crude Map' },
          bad: { text: 'Nothing but hard ground, and a lost hour. The Wayfarers pay by the day, and the pay shrinks.', reefs: -2 } } },
      { label: 'Piece together the faded script', need: 'Cartographer Intelligence 6+', out: { text: '{t} traces the worn letters with a finger and matches them to the survey marks on the road. The old settlement was real, and a spring still lies near it. {t} copies the old marks into a journal.', item: 'Lore Fragment' } }
    ]
  },
  desert_fog: {
    title: 'Desert Fog', scene: 'desert fog', rarity: 'uncommon',
    text: 'A thin but expansive fog rolls in. The air grows cool, damp, and silent.',
    choices: [
      { label: 'Wait it out', out: { text: 'The team sits close together until the fog thins. A little lost time, nothing worse.' } },
      { label: 'Push on through it',
        risk: { tier: 'difficult', mods: [{ need: 'Syana Empire', add: 0.2, note: 'is used to dealing with fog' }],
          ok:  { text: 'Heading down, one careful step at a time, they come out the far side in good order.', reefs: 2, cond: 'energetic' },
          bad: { text: '{a} becomes disoriented and unknowingly leaves the path. They are not there when the fog clears.', cond: 'missing',
                 soloText: '{a} becomes disoriented and unknowingly leaves the path, and only finds the way again once the fog clears.' } } },   // PLACEHOLDER
      { label: 'Follow the map through it', need: 'Crude Map (used up)', out: { text: 'With the map in hand, the team follows its marks through the fog and makes up the time lost waiting.', reefs: 2 } }
    ]
  },
  merchant_caravan: {
    title: 'Merchant Caravan', scene: 'distant caravan', rarity: 'uncommon',
    text: 'A donkey-pulled wagon wrapped in cream canvas appears in the distance. It would be easy to catch up to them.',
    choices: [
      { label: 'Wave and keep walking', out: { text: 'The caravan rolls on without noticing. A pleasant sight to pass the time.' } },
      { label: 'Catch up and ask for a lift',
        risk: { tier: 'hard', mods: [{ need: 'Syana Empire Charisma 4+', add: 0.25, note: 'speak Parse, a pidgin language of the region, to the trader' }],
          ok:  { text: 'The lead driver shrugs and pats the bench. A few hours of easy riding, and a lot of ground covered.', extra: true },
          bad: { text: 'After a long negotiation, the driver shakes their head and heads off, taking the couple of Reefs the team spent haggling.', reefs: -2 } } },
      { label: 'Trade goods', need: 'Merchant Charisma 4+', out: { text: '{t} pawns off worthless goods in exchange for valuables.', reefs: 5 } }
    ]
  },
  // A combat event: it surprises the team, so the first option is a retreat that costs everyone. A result's `who` can be 't' (the first named character),
  // 'tu' (the first two) or 'all'. For a risky option with no `need`, {t} and {u} are the characters who earned the active Combat bonuses, else {a} and the other one.
  arthropod_attack: {
    title: 'Bug Attack', scene: 'giant arthropod', rarity: 'uncommon',
    text: 'From a small cavernous opening, an arthropod the size of a person leaps out and attacks the nearest character.',
    choices: [
      { label: 'Attempt to flee', out: { text: 'The group attempts to flee, but not before the bug swipes at them with serrated limbs.', cond: 'injured', who: 'all' } },
      { label: 'Strike at the oversized bug',
        risk: { tier: 'difficult', mods: [{ need: 'Combat 3+', add: 0.25, note: 'strike at the bug\'s soft tissue' }, { need: 'Combat 5+', add: 0.3, note: 'pierce through the foe\'s fortified exoskeleton' }],
          ok:  { text: 'The arthropod is defeated, leaving behind a foul smelling corpse.', item: 'Arthropod Carapace', cond: 'energetic', who: 'tu' },
          bad: { text: 'The nasty bug attacks the group, leaving great gashes upon the limbs of their brave defender.', cond: 'injured', who: 't' } } },
      { label: 'Burn through its shell with magick', need: 'Alchemist holding Acidic Concoction (used up)', out: { text: '{t} finalizes their casting as the Chaos causes the solution to bubble. {t} throws the solution at the horrid creature, watching as the magick burns through it, leaving nothing but a pile of mush.', item: 'Trophy' } }
    ]
  },
  // ---------- events only on Difficulty 1 (Haven River) ----------
  abandoned_boat: {
    title: 'Abandoned Boat', scene: 'abandoned boat', rarity: 'uncommon',
    text: 'The Haven River bends ahead, wide and slow. A small boat made of reed, with a canvas draped overhead for shade, lies half-pulled onto the bank, with nobody in sight. A few crates of goods can be seen on the boat.',
    choices: [
      { label: 'Leave the boat alone', out: { text: 'The team follows the bank and leaves the boat alone. Nothing gained, nothing lost.' } },
      { label: 'Search the crates',
        risk: { tier: 'difficult', mods: [],
          ok:  { text: 'Within the crates are valuable trade goods: rations, clothing, and herbs. They will trade for a decent amount of Reefs.', reefs: 3 },
          bad: { text: 'The merchant who was sailing the boat returns from collecting berries and catches {a} looting their goods. {a} feels ashamed and flees the scene.', cond: 'ashamed' } } },
      { label: 'Pole the boat downriver', need: 'Highest Stamina 5+', out: { text: '{t} leans into the pole and does not tire. The boat glides miles down the Haven River, crates and all, to the nearest settlement. The team earns the carrying fee.', reefs: 5 } }
    ]
  },
  farming_village: {
    title: 'Farming Village', scene: 'small farm village', rarity: 'common',
    text: 'A small village sprawls along the river, boasting vast fields of crops. It could be a chance to earn a few Reefs, if time permits.',
    choices: [
      { label: 'Walk on through', out: { text: 'The villagers wave from the fields. The team walks on.' } },
      { label: 'Lend a hand with the harvest',
        risk: { tier: 'hard', mods: [{ need: 'Solian Human', add: 0.15, note: 'a burst of energy helps' }],
          ok:  { text: 'A few hours of work, and the villagers press a Reef into everyone\'s hands.', reefs: 1, perChar: true },
          bad: { text: 'A long afternoon in the sun, and nobody has much to show for it. {a} is exhausted by the work.', cond: 'tired' } } },
      { label: 'Spend an evening swapping stories', need: 'Average Charisma 4+', out: { text: 'The team settles in for a meal, and between them the stories keep the whole table laughing. A few of the villagers share tales that may hold some truth.', item: 'Lore Fragment' } }
    ]
  },
  jackalope_meadow: {
    title: 'Flowery Meadow', scene: 'flowery meadow', rarity: 'common',
    text: 'Ahead, a large green space flourishes with colorful wildflowers, blooming cacti, and buzzing insects. There is a blur as some creature darts behind a stalky tree.',
    choices: [
      { label: 'Enjoy the moment', out: { text: 'The adventurers take in the moment of peace and beauty before continuing onward.' } },
      { label: 'Investigate the animal',
        risk: { tier: 'hard', mods: [],
          ok:  { text: 'Upon closer inspection, the animal is revealed to be a jackalope, an antler-bearing rabbit that is not too uncommon in these parts. The team takes the chance to rest blissfully in the meadow, and picks a ripe cactus fruit on the way out.', item: 'Cactus Fruit', cond: 'energetic', who: 'all' },
          bad: { text: 'Something slipped out of {a}\'s pack while they crept into the meadow. It is long gone now.', loseItem: true, reefs: -2 } } },
      { label: 'Slay the animal', need: 'Highest Combat 4+', out: { text: 'The creature is a jackalope, and its paws are rumored to hold good luck. With a carefully planned ambush, {t} quickly captures and slays the beast.', item: 'Rabbit\'s Foot' } }
    ]
  },
  desert_rose: {
    title: 'Desert Rose', scene: 'crystal desert rose', rarity: 'rare',
    text: 'A strange plant is spotted. It vaguely resembles a native desert rose plant from Seneo, but has a strange crystalline structure near its base.',
    choices: [
      { label: 'Acknowledge and move on', out: { text: 'While a cool sight, the plant is not the purpose of this adventure, and the team moves on.' } },
      { label: 'Harvest the plant',
        risk: { tier: 'hard', mods: [{ need: 'Herbalist', add: 0.3, note: 'can separate the crystals from the plant' }],
          ok:  { text: 'The harvested crystalline mineral may be valuable as alchemical material.', ing: 5 },
          bad: { text: 'There is debate on whether to harvest the mineral or the plant material. Attempting to do both yields nothing of value.' } } },
      { label: 'Identify the plant', need: 'Johr', out: { text: 'An expert on local plants, {t} identifies the plant as a rare mutation. Perhaps a wealthy family in Seneo will pay well for it, wanting to claim exclusive growing rights.', item: 'Mutated Desert Rose' } }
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
  // conversations for the other pairs (PLACEHOLDER). A team of three uses the conversations of two of its members.
  pairs: {
    'johr+yann': [
      [['johr', 'Do your arms hurt, with all that obsidian in them?'], ['yann', 'Only when people stare at them. Then I wave, and they stop hurting.'], ['johr', 'Does the waving work?'], ['yann', 'Never. But it makes the staring more fun.']],
      [['yann', 'Johr, my boy, is it true you make medicine from weeds?'], ['johr', 'Herbs. But yes, mostly weeds.'], ['yann', 'Wonderful! At my age, I am medicine from weeds. Mostly weeds, and a little spite.']],
      [['yann', 'Tell me about your tinctures. Who first thought to mix a leaf with a drop of Chaos?'], ['johr', 'I think someone was hungry and had very poor judgment.'], ['yann', 'The best inventors always are! I adore them.']],
      [['johr', 'People keep looking at you.'], ['yann', 'Ha! Let them. I am very old, very handsome, and very shiny. It is a lot to take in.'], ['johr', 'I will keep an eye out for any who look too long.'], ['yann', 'Johr, a friend who watches the watchers. Marvelous.']]
    ],
    'ashala+yann': [
      [['yann', 'Ashala, you chart the roads. Do you ever chart the people on them?'], ['ashala', 'I chart where they came from. That is nearly the same.'], ['yann', 'Then draw me smiling. I am told it is my best side. Both sides, in fact.']],
      [['ashala', 'Have you ever met someone who could actually wield magick?'], ['yann', 'Oh, a few! They never stop talking about it. I was thrilled. Tell me, what do you think it feels like?'], ['ashala', 'I would like to find out.'], ['yann', 'That is the spirit! Take notes. And take me with you.']],
      [['yann', 'You should have seen my face when I joined the Wayfarers. Everyone froze.'], ['ashala', 'Because you are a Dwarf?'], ['yann', 'Because I am older than the furniture. I told them to sit. They did.']],
      [['ashala', 'You are very cheerful for someone with shards of stone in his arms.'], ['yann', 'What else would I be? I have friends, a road, and a pair of very sparkly arms. The stone is just company.']]
    ]
  },  solo: {
    yann: [
      [['yann', 'Chin up, everyone! The desert is only looking at us because we are so charming.']],
      [['yann', 'If one more cactus stares at me, I will tell it my age. That will end the staring.']],
      [['yann', 'Look at that sky! Somebody must have invented it. I would love to meet them.']],
      [['yann', 'I am so old, the rocks out here are my younger siblings. They are very dull, but I love them.']],
      [['yann', 'Who first learned to bend Chaos, I wonder? I hope they laughed when it worked.']],
      [['yann', 'Spirits up, friends! A long road is only a short road with more good company.']]
    ],    johr: [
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
  shop: ['Found something on the road? I buy all sorts.', 'The counter is bare today, but not for long.', 'Charms, maps, minerals. I buy all sorts.', 'Mind the step. And the herbs.'],
  // short lines said around the hall while waiting
  hall: {
    johr: ['Tree melon rind and dried yarrow. Someone take a sniff.', 'Remind me to water the windowsill. And myself.', 'Let us branch out today!', 'Where to? I am rooting for somewhere green.'],
    yann: ['Good morning, everyone! Who needs a smile? I have plenty.', 'Do not mind the staring. I do not. It keeps me spry at my age.', 'Anyone here tinkering with magick? Tell me everything!', 'I have been alive so long, the mornings and I are on first-name terms.'],    ashala: ['This stretch of coast is wrong. I will fix it.', 'Do not lean on the table. The ink is wet.', 'A blank space on the map. That is practically an invitation.', 'I could sleep. Or I could go somewhere nobody has been.']
  }
};

// ---- The Great Hall Library: research ----
// The player spends Lore Fragments from storage on research. A node needs the one in `needs` first.
const LIBRARY_TEXT = [
  'Situated near the center of Seneo, the Great Hall Library contains the largest collection of books and knowledge in the Syana Empire. Filled over the last millennium, the library contains a vast collection of information on numerous topics, all collected from scholars during the various ages of the empire. The building is very old, but has been well maintained over the years. Many additions and renovations reveal the various time periods in which they occurred. A vast underground basement holds an ancient and well protected archive.',
  'The library is a popular place for scholars to gather information. Texts are rarely allowed to leave the building, so study occurs inside, with dedicated rooms for those who wish to transcribe texts for their personal use. The library even attracts non-imperial interest, with settlements and kingdoms elsewhere sending scholars to study the great works.'
];
// Research nodes in the Great Hall Library. x, y = where the node sits on the picture (320x180). needs = a node that must be researched first.
const TECH = [
  { id: 'yann', name: 'New Recruit', cost: 3, needs: null, x: 160, y: 46, effect: 'Yann joins the Wayfarers.',
    text: "Among the expeditions, rumors of a great merchant from the neighboring nation of Skor'mezen. With enough sources, he can be located and recruited." },
  { id: 'store', name: 'Learned Storage', cost: 3, needs: 'yann', x: 100, y: 112, effect: 'Raises storage capacity by 1.',
    text: 'Other settlements must learn to store their goods differently. The base could benefit from these practices.' },
  { id: 'mine', name: 'Crimson Connections', cost: 3, needs: 'yann', x: 220, y: 112, effect: 'Unlocks the Cinnabar Mine (new tab).',
    text: "The connection with Yann has opened relationships with one of the mines of Rel'kalar. Yann has offered to help out the Wayfarers with its profits." }
];