// ---------- data: everything that is content (characters, places, events, dialogue) ----------
// Text marked PLACEHOLDER was invented for the prototype and is waiting for the owner's approval.
// Tokens in event text: {a} = a team member picked for that event, {b} = the other one (or {a} again when travelling alone),
// {t} = the team member whose tag a special option needs (falls back to {a}).

const GROUP = 'The Wayfarers';   // PLACEHOLDER name of the adventuring group

// ---- Characters ----
// tags: race, origin (shown as "Origins"; several or none) and occupation (shown as "Role"). More kinds may come later, as the owner decides.
const CHARACTERS = {
  johr: {
    id: 'johr', name: 'Johr', short: 'Johr',
    tags: { race: 'Dilucid Human', origin: ['Seneo', 'Syana Empire'], occupation: 'Herbalist' },
    stats: { stamina: 4, intelligence: 5, combat: 2, charisma: 3 },
    bio: 'Raised in the Greennotch community of Seneo, where his family sold dried herbs and tinctures from a shop that smelled of the sweet scent of tree melons. He still runs his family\'s small greenhouse. He is very pale, but will not give up the outdoors and is therefore always a little sunburned. Dreams of studying the jungle plants of Umaer.',
    ability: { name: 'Plant Seller', text: 'At the start of each day, gain 1 Reef.' },
    ability2: { tech: 'herbgrower', name: 'Herb Grower', cost: 2, text: 'The first item crafted in the Alchemy Lab each day costs 3 fewer Alchemical Ingredients.' },
    floor: 1
  },
  ashala: {
    id: 'ashala', name: 'Ashala', short: 'Ashala',
    tags: { race: 'Solian Human', origin: ['Seneo', 'Syana Empire'], occupation: 'Cartographer' },
    stats: { stamina: 5, intelligence: 5, combat: 1, charisma: 4 },
    bio: 'Born in Seneo. She was employed to study and map the unexplored Mistveil Isle, but after multiple reports of a deadly dragon, she left that business to join the Wayfarers. Runs on bursts of energy and then sleeps like a stone, and holds a lasting grudge against cold winds. She is never more enthusiastic than when she charts her journey ahead.',
    ability: { name: 'Map Enthusiast', text: 'While Ashala carries a Crude Map, all her stats get +1 (up to 10).' },
    ability2: { tech: 'burst', name: 'Burst of Energy', cost: 2, text: 'While Ashala has 2 or fewer stacks of Tired, she is also Energetic.' },
    floor: 0
  },
  // Yann joins when the Library research "A new face" is done (see TECH). He is not in CHAR_ORDER until then.
  yann: {
    id: 'yann', name: 'Yann', short: 'Yann',
    tags: { race: 'Dwarf', origin: ['Rel\'kalar', 'Skor\'mezen'], occupation: 'Merchant' },
    stats: { stamina: 4, intelligence: 2, combat: 3, charisma: 6 },
    bio: 'Yann was born in the underground city of Rel\'kalar, spending much of his younger years working the bountiful mines of platinum. However, his true calling was selling the abundant minerals and devices the city produced. Now older, Yann wants to use his worldly knowledge and connections to help bring in an era of prosperity. His voice carries loud and confident, and his arms host grafted shards of obsidian, beautifully carved and designed.',
    ability: { name: 'Hardy', text: 'Each day, the first time Yann would be Injured, he is not.' },
    ability2: { tech: 'eye', name: 'Merchant\'s Eye', cost: 4, text: 'When Yann returns from an expedition (excluding Surveys), there is a 15% chance he brings back a Rare Mineral.' },
    look: 'Wears a headband and has bits of obsidian grafted into his arms.',
    floor: 0
  },
  // Ronan joins through the Village Alchemist event (a result with `recruit: 'ronan'`). He is not in CHAR_ORDER until then.
  ronan: {
    id: 'ronan', name: 'Ronan', short: 'Ronan',
    tags: { race: 'Dilucid Human', origin: ['Rasmali', 'Syana Empire'], occupation: 'Alchemist' },
    stats: { stamina: 4, intelligence: 6, combat: 4, charisma: 2 },
    bio: 'Ronan grew up in the chasms of Rasmali, a settlement of darkness and the monsters that lurk within. He was fortunate enough to learn how to hunt monsters and collect their strange anatomy for alchemical purposes. However, after one of his castings went wrong, swarms of monsters attacked the town. After many casualties and destruction, the town fended off the attack, but Ronan was banished from the town. He then spent many cycles farming away in small villages, but longs to hunt and experiment again.',
    ability: { name: 'Harvester', text: 'At the end of an expedition Ronan is part of, gain 1 Alchemical Ingredient for every full 10 Reefs it paid.' },
    ability2: { tech: 'conserve', name: 'Conservation', cost: 4, text: 'Whenever an item Ronan holds would be used up or lost, there is a 50% chance it is not.' },
    look: 'Wears brown clothes and a brown cloak, and looks a bit dirty and rugged.',
    floor: 1
  },
  // Lukas joins when the Library research "Pack Carrier" is done (see TECH). He is not in CHAR_ORDER until then.
  lukas: {
    id: 'lukas', name: 'Lukas', short: 'Lukas',
    tags: { race: 'Anphian', origin: ['Drinn'], occupation: 'Cartographer' },
    stats: { stamina: 2, intelligence: 3, combat: 1, charisma: 8 },
    bio: 'While most people of the world keep to the safety of their settlement, Lukas loves to travel. The world is full of dangers, excitement, people, and good food. Not very skilled at defending himself, Lukas has survived thanks to a combination of luck and the kindness of strangers. And he makes sure to find space to carry all knick-knacks he finds along the way. After traveling much of the world, Lukas has joined up with the Wayfarers in hopes of seeing even more.',
    ability: { name: 'Pack Man', text: 'Lukas can carry two items during an expedition.' },
    ability2: { tech: 'explorer', name: 'Explorer', cost: 4, text: 'Expeditions Lukas goes on have a 20% chance to include an extra event.' },
    look: 'Thick catfish-like whiskers, external gills like an axolotl, watercolor tattoos, a massive pack on his back and small satchels and pouches all over.',
    floor: 0
  },
  // Coreek joins through the Library research "Deep Miner" (see TECH). She is not in CHAR_ORDER until then.
  coreek: {
    id: 'coreek', name: 'Coreek', short: 'Coreek',
    tags: { race: 'Umbral Human', origin: [], occupation: 'Miner' },
    stats: { stamina: 6, intelligence: 3, combat: 4, charisma: 1 },
    bio: 'Coreek was a nomad of the dark, Umbral Side of the world, never having a place to call home. After a disaster on the ice killed her family, Coreek traveled sunwards, hoping for a fresh start. She was eventually recruited by the Kingdom of Chol, utilizing her ability to work in dark conditions to mine vein amber for the Amber Mages. After some time, she realized she was being exploited and underpaid. Fleeing the amber mines, Coreek found herself in Seneo, wishing for a more fulfilling job.',
    ability: { name: 'Resilient Traveler', text: 'Coreek has a 50% chance to ignore any harmful condition she would gain.' },
    ability2: { tech: 'soloist', name: 'Soloist', cost: 3, text: 'When Coreek goes on an expedition alone, it takes half the time, with half the base Reefs (rounded down) and half the events (rounded up).' },
    look: 'Wears rusty orange and brown clothes, her head shaven short, and carries a wooden staff.',
    floor: 1
  },
  // Ulnora turns up at the front door of the home base (`visits` = the chance each day); tapping her lets her in.
  ulnora: {
    id: 'ulnora', name: 'Ulnora', short: 'Ulnora', visits: 0.5,
    tags: { race: 'Solian Human', origin: ['Kingdom of Chol'], occupation: 'Alchemist' },
    stats: { stamina: 2, intelligence: 5, combat: 6, charisma: 3 },
    bio: 'Ulnora was born into a wealthy family in a small settlement along the Oasis Coast. Being a citizen of Chol, Ulnora was raised to learn magick by highly trained alchemists. While not innately talented, Ulnora climbed her way through her studies. Then, a day came where she was requested to fight in the kingdom\'s army, as many Amber Mages are expected to do. Scared, she fled, leaving her life of luxury behind. She now lives in hiding, hoping to earn enough Reefs to put food in her belly. She still utilizes the Chaos of her amber spheres, unleashing powerful combat magick.',
    ability: { name: 'Amber Mage', text: 'On an expedition, can spend 5 Alchemical Ingredients on an event to add 10% to the risky option.' },
    ability2: { tech: 'ward', name: 'Ward', cost: 5, text: 'Once each expedition, when an event is failed, Ulnora can spend 15 Alchemical Ingredients to cancel the effects of the failure.' },
    look: 'Wears navy blue clothes with brown accents, a headband set with small spheres of amber, and a belt with a few more.',
    floor: 1
  }
};
const CHAR_ORDER = ['johr', 'ashala'];   // the characters in the group right now (the others are added when unlocked)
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
const TAG_LABELS = { race: 'Race', origin: 'Origins', occupation: 'Role' };
// stats run from 1 to 10. They have no use yet (the owner will add uses later).
const STAT_KEYS = ['charisma', 'combat', 'intelligence', 'stamina'];   // alphabetical
const STAT_LABELS = { charisma: 'Charisma', combat: 'Combat', intelligence: 'Intelligence', stamina: 'Stamina' };
// which team member (if any) carries a tag value
// a tag kind can hold one value or several; tempTags (game.js) adds ones that are borrowed for a while
function tagList(id, kind) {
  const own = [].concat(CHARACTERS[id].tags[kind]);
  return typeof tempTags === 'function' ? own.concat(tempTags(id, kind).filter(v => !own.includes(v))) : own;
}
function tagHolder(team, value) { return team.find(id => CHARACTERS[id].name === value || TAG_KINDS.some(k => tagList(id, k).includes(value))) || null; }   // a requirement can also be a character's name

// ---- Risky option difficulty: every risky option uses one of these success rates ----
const RISK_TIERS = { hard: { name: 'Hard', chance: 0.55 }, difficult: { name: 'Difficult', chance: 0.4 }, extreme: { name: 'Extreme', chance: 0.2 } };
// ---- Event rarity: w = how likely it is to be drawn compared with the others ----
const RARITY = { common: { name: 'Common', w: 6 }, uncommon: { name: 'Uncommon', w: 3 }, rare: { name: 'Rare', w: 1 } };
// ---- Items. sell = what the Shop pays in Reefs. food = tagged as Food (can go in the Pack Rations slot). `only` (a character id) would limit an item to one character's slot; no such items yet. ----
const ITEMS = {
  'Crude Map': { sell: 1, text: 'A rough sketch of the lands ahead. Carry one on an expedition (in the satchel or a character\'s slot). When an event comes up, you may use it to find a different event instead. Some events can also use one up. You keep it until you use it.' },
  'Lore Fragment': { sell: 1, text: 'A scrap of old knowledge, copied down or pieced together on the road.' },
  'Rare Mineral': { sell: 5, text: 'A whole, unbroken piece of the violet and white mineral from the desert.' },
  'Rabbit\'s Foot': { sell: 3, text: 'A jackalope\'s paw, rumored to bring luck. Carry it in a character\'s slot: whenever a tag raises that character\'s odds in an event, the bonus is another 5% higher.' },
  'Mutated Desert Rose': { sell: 10, text: 'A desert rose with a crystal base, a rare mutation. Carry it in a Herbalist\'s slot to give that Herbalist +3 Charisma (up to 10) for the whole expedition.' },
  'Cactus Fruit': { sell: 1, food: true, text: 'A sweet, juicy cactus fruit. Use it at the base to remove 1 stack of Tired from a character who is not on an expedition.' },
  'Spear': { sell: 2, text: 'A sturdy spear with a leaf-shaped iron head. Carry it in a character\'s slot to give that character +2 Combat (up to 10) for the whole expedition.' },
  'Fishing Net': { sell: 3, text: 'A weighted net for the shallows. Use it at the base to catch 1 Fish, which goes into storage. You can use it up to 2 times each day. It is not used up.' },
  'Fish': { sell: 1, food: true, text: 'A seabass cleaned and cured with salt, hard and dry, the way it keeps on the road.' },
  'Arthropod Carapace': { sell: 5, text: 'A curved plate of shell from a giant arthropod, hard and ridged and pale as old bone.' },
  'Herbal Remedy': { sell: 1, text: 'A small bottle of herbs infused with magick, a little order brought to the Chaos of the body. Use it at the base on a character to remove all stacks of Injured.' },
  'Acidic Concoction': { sell: 1, text: 'A prepared alchemical liquid, corrosive to all it touches.' },
  'Hardiness': { sell: 2, text: 'A pale blue potion that gives off a faint white glow. Use it at the base on a character to give them +2 Stamina and +1 Combat (up to 10) until the end of the day. It does not stack.' },
  'Pillow': { sell: 1, text:'A small, soft travel pillow. Carry it in a character\'s slot: when the expedition would leave that character Tired, it does not, and the pillow is used up.' },
  'Lute': { sell: 3, text: 'A small, well-worn stringed instrument. Carry it in a character\'s slot to give that character +1 Charisma (up to 10) for the whole expedition.' },   // sell price PLACEHOLDER
  'Blasting Brew': { sell: 7, text: 'A mixture of sulfur and other rare minerals. An alchemist can use it to send streams of explosive magick outward. Carry it in an Alchemist\'s slot to give that Alchemist +3 Combat (up to 10) for the whole expedition.' },
  'Bottle of Red Wine': { sell: 1, food: true, text: 'Made from grapes grown outside Seneo, a city famous for its wine. It brings a moment of triumph, followed by a pounding headache. Carry it on an expedition and open it during an event for +10% to the risky option. One random character on the team gains Tired.' },
  'Blue Pear': { sell: 1, food: true, text: 'A common fruit throughout the Syana Empire, though still very tradable among its merchants. Carry it on an expedition: when you choose the third option of an event, the pear is traded away for 3 Reefs.' },
  'Olives': { sell: 1, food: true, text: 'Not common outside the Syana Empire, olives are a local favorite. Carry them on an expedition: each Syana Empire character has a 50% chance to resist Tired. They are used up at the end of the expedition.' },
  'Fermented Fungi': { sell: 1, food: true, text: 'A staple of Rasmali but gag-inducing elsewhere, fermented fungi taste as sour and tangy as they smell. They are a good way to get toxins out of someone. Use them at the base to remove Poisoned and Cursed from a character.' },
  'Transmuted Lore Fragment': { sell: 1, text: 'A Lore Fragment drawn out of other materials in the Alchemy Lab. It counts as a Lore Fragment, but it vanishes 36 hr after it is made.' },
  'Vigor': { sell: 1, text: 'A few ingredients and some expertise in infusionism grants someone a temporary boost of energy. However, it seems to alter reality as a cost. Use it at the base on a character to give them Energetic and Unlucky.' },
  'Fin Transmutation': { sell: 2, text: 'Alchemy used to mimic the aquatic features of the Anphian people, the user grows a tail, small external gills, and webbing between their fingers. Like all magick, the transformation is only temporary. Use it at the base on a character to add the Anphian tag to their race until the start of a new day.' },
  'Scholar\'s Journal': { sell: 3, text: 'A bound journal for notes and findings. Carry it in a character\'s slot to give that character +2 Intelligence (up to 10) for the whole expedition.' },   // description PLACEHOLDER
  // foods from The Narrows (and Speckled Fish from Seneo). The first sentences are the owner's; the "Carry"/"Use" sentences say what the item does.
  'Highland Berries': { sell: 2, food: true, tech: 'narrows', text: 'A small red berry that grows at the ends of an evergreen tree native to the highlands of the Veiled Desert. Carry them on an expedition: it takes 10% less time. They are used up at the end of the expedition.' },
  'Ghost Pepper': { sell: 1, food: true, text: 'Named after its appearance of a ghost, the pepper packs a punch when it comes to spice. Carry it in a character\'s slot to give that character +2 Combat (up to 10). It is used up at the end of the expedition, and that character gains Itching.' },
  'Banjo Squash': { sell: 1, food: true, text: 'A long and hearty squash, the banjo squash is said to have a natural ability to lessen bodily toxins. Carry it in a character\'s slot to give that character +1 Stamina (up to 10) and a 50% chance to ignore Injured. It is used up at the end of the expedition.' },
  'Pico Berry': { sell: 1, food: true, text: 'A small berry with a punch of sweet flavor, a rare profile in The Narrows. It is claimed that it temporarily heightens awareness. Carry it in a character\'s slot to give that character +1 Intelligence (up to 10). It is used up at the end of the expedition.' },
  'Potato': { sell: 1, food: true, text: 'Throw it, eat it. A potato has many uses. Carry it in a character\'s slot: during an event, use it to give that character +5 Combat (up to 10) for that event. It is used up when used.' },
  'Speckled Fish': { sell: 2, food: true, text: 'Salted cod topped with olives and clumped goat cheese. It is a favorite of Seneo citizens. Use it at the base: every character there gains Bonded.' },
  'Mystic Charm': { sell: 7, text: 'Using the discipline of mysticism, alchemists can infuse an ordinary charm with luck-altering capabilities. However, such magick weighs on one\'s sense of self. Carry it in a character\'s slot to add 6% to the risky option of events, but that character loses 3 Charisma (never below 1).' },
  'Sun Compass': { sell: 4, text: 'Few have the mechanical and alchemical knowledge to build one. A sun compass always points sunward, allowing someone to gauge their direction in the wilderness. Carry it in a character\'s slot: that character cannot go Missing.' },
  'Trader\'s Bag': { sell: 1, text: 'A small bag that allows for extra storage. Handy when meeting traveling merchants. Carry it on an expedition to gain 1 Reef for every 2 events at the end of the expedition. An expedition can only benefit from this item once.' },
  // gear = comes from research: never in storage, never sold or lost
  'Padded Armor': { sell: null, gear: true, text: 'A piece of armor designed to aid against the dangers of the wilderness. Carry it in a character\'s slot to give that character +3 Combat (up to 10), but the expedition takes 10% longer. It cannot be sold, and events cannot take it or change it.' },
  // sell: null = cannot be sold, only thrown away
  'Trophy': { sell: null, text: 'A brass trophy, polished and heavy. Give it to a character at the base to permanently raise one of their stats by 1 (up to 10). Cannot be sold.' }
};
// ---- The Alchemy Lab: what the player can craft (more will come later). ing = Alchemical Ingredients, reefs = Reefs ----
// items = storage items a recipe also uses up (name one twice to use two), tech = a Library research needed first. A recipe is not shown until unlocked; the shown ones are centered, in two rows if there are more than 4.
const CRAFTS = [
  { name: 'Vigor', ing: 2 },
  { name: 'Acidic Concoction', ing: 4 },
  { name: 'Herbal Remedy', ing: 15, reefs: 2 },
  { name: 'Hardiness', ing: 20, reefs: 5 },
  { name: 'Mystic Charm', ing: 20, reefs: 10 },
  { name: 'Fin Transmutation', ing: 10, items: ['Fish'] },
  { name: 'Blasting Brew', ing: 5, items: ['Rare Mineral'], tech: 'brew' },
  { name: 'Transmuted Lore Fragment', ing: 20, items: ['Rare Mineral'], tech: 'transmute' }
];
const TONIC_STAMINA = 2, TONIC_COMBAT = 1;   // Hardiness: how much Stamina and Combat go up for the rest of the day
// ---- The Shop: it puts 3 of these on the counter each day (a different mix each day), one of each. price = what the Shop charges in Reefs. ----
const SHOP_STOCK = [{ name: 'Crude Map', price: 1 }, { name: 'Cactus Fruit', price: 3 }, { name: 'Fishing Net', price: 6 }, { name: 'Spear', price: 5 }, { name: 'Pillow', price: 3 }, { name: 'Lute', price: 6 }, { name: 'Bottle of Red Wine', price: 2 }, { name: 'Blue Pear', price: 1 }, { name: 'Scholar\'s Journal', price: 7, tech: 'record' }, { name: 'Speckled Fish', price: 4 }, { name: 'Sun Compass', price: 8 }, { name: 'Trader\'s Bag', price: 10 }, { name: 'Banjo Squash', price: 3, tech: 'cuisine' }, { name: 'Ghost Pepper', price: 2, tech: 'cuisine' }, { name: 'Pico Berry', price: 2, tech: 'cuisine' }, { name: 'Potato', price: 2, tech: 'cuisine' }];   // Lute price PLACEHOLDER. tech = only sold once that Library research is done
const SHOP_SLOTS = 3;   // how many goods are on the counter at once

// ---- Upgrades: bought with Reefs from the Upgrades button in the Home Base. Each is bought once.
// needs = a Library research (a TECH id) that must be done first. needsUp = another upgrade that must be bought first.
// Each tier has its own tab in the menu, and each tab lists its upgrades in alphabetical order. Tier III is empty for now.
const UPGRADE_TIERS = ['I', 'II', 'III'];   // tier: 1, 2, 3
// the headers inside each tier, in this order. group: one of these ids
const UPGRADE_GROUPS = [['exp', 'Expeditions'], ['char', 'Characters'], ['base', 'Base']];
// the Library research that opens each tier
const TIER_TECH = { 1: 'advance', 2: 'tier2', 3: 'tier3' };
const UPGRADES = [
  { id: 'shelf', tier: 1, group: 'base', name: 'Extra Shelf', cost: 30, text: 'Storage holds 1 more item.' },   // PLACEHOLDER name
  { id: 'thumbs', tier: 1, group: 'char', name: 'Green Thumbs', cost: 15, text: 'Johr\'s Plant Seller gives 2 more Reefs each day.' },
  { id: 'stall', tier: 1, group: 'base', name: 'Larger Stall', cost: 40, text: 'The Shop puts 1 more item on the counter each day.' },
  { id: 'axes', tier: 1, group: 'base', name: 'Platinum Tipped Axes', cost: 45, needs: 'mine', text: 'The Cinnabar Mine pays 3 more Reefs each collection.' },   // PLACEHOLDER cost
  { id: 'cartography', tier: 1, group: 'exp', name: 'Expanded Cartography', cost: 55, text: 'The first expedition each day takes 5 min less, which can make it instant.' },
  { id: 'pass', tier: 1, group: 'base', name: 'Membership Pass', cost: 55, text: 'The Bath House gives 1 more free soak each day.' },
  { id: 'travel', tier: 1, group: 'exp', name: 'Favored Travel', cost: 60, text: 'The Chronicle pays 5 more base Reefs.' },
  { id: 'haggler', tier: 1, group: 'base', name: 'Haggler', cost: 25, text: 'The first item sold to the Shop each day pays 2 more Reefs.' },
  { id: 'salves', tier: 1, group: 'base', name: 'Herbal Salves', cost: 25, text: 'Injured wears off 5% sooner.' },
  { id: 'studied', tier: 1, group: 'base', name: 'Well-studied', cost: 15, text: 'The Library gives its Lore Fragment 2 hr sooner.' },
  { id: 'journal', tier: 2, group: 'exp', name: 'Expedition Journal', cost: 150, text: 'Once each expedition, you can swap an event without a Crude Map.' },
  { id: 'advtravel', tier: 2, group: 'exp', name: 'Advanced Travel', cost: 135, needs: 'packs', text: 'The Full Account pays 15 more base Reefs.' },
  { id: 'snack', tier: 1, group: 'char', name: 'Snack Pack', cost: 25, needs: 'lukas', text: 'Lukas gains +1 Stamina (up to 10).' },
  { id: 'bookshelf', tier: 1, group: 'base', name: 'Bookshelf', cost: 120, text: 'A shelf outside storage holds up to 2 Lore Fragments.' },
  { id: 'shrine', tier: 1, group: 'base', name: 'Shrine', cost: 45, text: 'At the start of each day, one random character from the Syana Empire gains Lucky.' },
  { id: 'boots', tier: 1, group: 'exp', name: 'All-terrain Boots', cost: 45, text: 'Survey expeditions take 20 s less.' },
  { id: 'rations', tier: 1, group: 'exp', name: 'Pack Rations', cost: 60, text: 'The team gains an extra satchel slot for food only.' },
  { id: 'charm', tier: 1, group: 'char', name: 'Lucky Charm', cost: 60, needs: 'lukas', text: 'Adds to Lukas\' ability: the first event of each expedition he is on has 5% better odds.' },
  { id: 'restock', tier: 1, group: 'base', name: 'Restock', cost: 30, text: 'Once each day, pay 5 Reefs to restock the Shop with 2 new goods.' },
  { id: 'luckycatch', tier: 1, group: 'base', name: 'Lucky Catch', cost: 15, text: 'Each Fish has a 50% chance to sell for 2 Reefs.' },
  { id: 'rarecatch', tier: 2, group: 'base', name: 'Rare Catch', cost: 75, text: 'Each Fish sold has a 25% chance to also give 5 Alchemical Ingredients.' },
  { id: 'piles', tier: 1, group: 'base', name: 'Bigger Piles', cost: 60, needs: 'mine', text: 'The Cinnabar Mine can store 1 more collection.' },
  { id: 'excess', tier: 1, group: 'base', name: 'Excess Materials', cost: 90, text: 'The Alchemy Lab collection gives 2 more Alchemical Ingredients.' },
  { id: 'sketch', tier: 1, group: 'exp', name: 'Sketched Map', cost: 15, text: 'After a Campaign, each Missing character has a 15% chance to return.' },
  { id: 'ink', tier: 1, group: 'exp', name: 'Extra Ink', cost: 115, needs: 'packs', text: 'A completed Full Account has a 50% chance to bring back a Lore Fragment.' },
  { id: 'padding', tier: 1, group: 'exp', name: 'Leather Padding', cost: 15, text: 'Each character has a 5% chance to avoid Injured when they would get it.' },
  { id: 'tales', tier: 1, group: 'exp', name: 'Merchant Tales', cost: 60, text: 'Campaigns have 1 more event.' },
  { id: 'campsite', tier: 1, group: 'exp', name: 'Campsite', cost: 45, text: 'Chronicle expeditions take 5 min less.' }
];

// ---- Locations ----
// A location has Regions, trip lengths, and a pool of events. In the code a Region is still called a "difficulty"
// (the game shows only its name; the owner may drop difficulties altogether).
// lengths: min = minutes. (Events only happen at the end of a trip.)
//   events = [fewest, most] events waiting at the end, talks = how many conversations, reefs = base pay (what the team earns if nobody ever makes a choice), at difficulty 1.
//   rescues = finishing it finds anyone who is Missing, tireless = finishing it gives no Tired and no Merchant's Eye roll, tech = only offered once that Library research (a TECH id) is done.
// events (on the location) = general events, used at every difficulty.
// difficulties: level, name, blurb, reefs = pay multiplier, events = extra events used only at that difficulty,
//   river = draw the Haven River in the scene. Only level 1 exists so far.
const LOCATIONS = {
  veiled_edge: {
    id: 'veiled_edge', name: 'Veiled Desert', continent: 'Duellum',
    blurb: 'The Veiled Desert covers most of the continent, kept dry by the Korik Mountains to the south and a general lack of moisture. It is not bare rock: the ground is hardened, rust-colored soil mixed with brownish stone. A few tough plants and small trees dot it in specks of olive green. Fog is common, especially near the coast, and it hides the way ahead. That little moisture is enough for the creatures and plants adapted to it, but not for big animals or big cities. Only the Haven and Ukan river valleys run green, and life thickens the farther you travel from the mountains.',
    difficulties: [
      { level: 1, name: 'Haven River', reefs: 1, river: true,
        blurb: 'The Haven River is the largest river of the continent, providing a small area of lush green land and fertile soil. It has the easiest travel through the desert, hosting many small farming settlements and river traveling merchants.',
        events: ['abandoned_boat', 'farming_village', 'jackalope_meadow', 'desert_rose', 'stray_donkey', 'river_crossing', 'village_alchemist', 'olive_farm', 'family_meal', 'grateful_town', 'riverbank_bouts'] },
      // reefs = base pay multiplier (rounded up), scene = its own travel picture, tech = open once that Library research is done
      { level: 2, name: 'The Narrows', reefs: 1.5, scene: 'narrows', tech: 'narrows',
        blurb: 'Located in the western Veiled Desert, The Narrows are a region of trenches, canyons, and cliffs formed by ancient rivers. Only the Haven River still runs through the middle of it. The land is a dangerous maze of canyons, with horrid monsters hiding amongst the shadows.',
        events: ['narrows_passage', 'narrows_skitterers', 'narrows_ledge', 'narrows_jackalopes', 'narrows_screech', 'narrows_evergreen', 'narrows_pelts', 'narrows_bats', 'narrows_stalker', 'narrows_voice', 'narrows_hollow', 'narrows_hunters', 'narrows_mammoth', 'narrows_chasm', 'narrows_flood', 'narrows_den', 'narrows_barge'] }
    ],
    lengths: [
      { id: 'short', name: 'Survey',    min: 3,  talks: 2, reefs: 1,  events: [1, 2], tireless: true },
      { id: 'mid',   name: 'Campaign',  min: 10, talks: 5, reefs: 5,  events: [3, 5] },
      { id: 'long',  name: 'Chronicle', min: 60, talks: 9, reefs: 25, events: [5, 7], rescues: true },
      { id: 'full',  name: 'Full Account', min: 360, talks: 14, reefs: 50, events: [7, 9], rescues: true, tech: 'packs' }
    ],
    events: ['strange_mineral', 'cactus_cluster', 'waystone', 'desert_fog', 'merchant_caravan', 'arthropod_attack', 'hill_shadow', 'uneventful_path', 'humming_cactus', 'old_cairn', 'sunken_hollow', 'bitter_wind', 'broken_cart', 'fragrant_scrub', 'fellow_traveler', 'lichen_shelf', 'fog_nets', 'bat_roost', 'buried_jar', 'alchemist_camp', 'mijinee_tree', 'shadow_lurker', 'basking_lizards', 'succulent_bloom', 'fog_drizzle', 'loose_scree', 'rasmali_merchant', 'origin_shrine', 'skitterer_nest', 'road_robbers']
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
// perChar (true = reefs is paid once for every character on the trip), loseItem (true = the {a} character loses what they carry, else the satchel item; if there is none, the reefs apply instead),
// recruit (a character id: they join the group when the team gets home),
// lead ({ id, add }: on the next expedition, `add` extra chance that event `id` is one of its events).
// An event can have `cursedHurt: { choices, text }`: after one of those options (0, 1, 2), every Cursed character gains Injured ({c} = their names).
// An event can have `after: { who, text, special }`: once the character `who` is in the group, it shows that text and that third option instead.
const EVENTS = {
  // ---------- events for the whole Veiled Desert Lowlands (any difficulty) ----------
  strange_mineral: {
    title: 'Strange Mineral', rarity: 'rare',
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
    title: 'Cluster of Cactus', rarity: 'common',
    text: 'In a crack where the ground has trapped a little soil, a cluster of squat cacti grows, fat with water. A woody bush leans over them for shade.',
    choices: [
      { label: 'Rest in the shade for a while', out: { text: 'A few minutes out of the sun, and everyone walks a little easier afterward.' } },
      { label: 'Cut one open for water',
        risk: { tier: 'hard', mods: [{ need: 'Herbalist', add: 0.25, note: 'knows which ones are safe' }],
          ok:  { text: 'Cool, clean water. The flasks are full again, and the team is refreshed for the rest of the trip.', noTired: true },
          bad: { text: 'Bitter sap. {a} becomes ill, and the poison leaves their arms weak and shaky.', cond: 'poisoned' } } },   // PLACEHOLDER
      { label: 'Sleep out the heat, then hurry on', need: 'Solian Human', out: { text: '{t} curls up in the shade and sleeps like a stone, then wakes with a burst of energy that carries everyone along.', cond: 'energetic', who: 't' } }
    ]
  },
  waystone: {
    title: 'Faded Waystone', rarity: 'common',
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
    title: 'Desert Fog', rarity: 'uncommon',
    text: 'A thin but expansive fog rolls in. The air grows cool, damp, and silent.',
    choices: [
      { label: 'Wait it out', out: { text: 'The team sits close together until the fog thins. A little lost time, nothing worse.' } },
      { label: 'Push on through it',
        risk: { tier: 'difficult', mods: [{ need: 'Syana Empire', add: 0.2, note: 'is used to dealing with fog' }],
          ok:  { text: 'Heading down, one careful step at a time, the team comes out the far side, and {a} has a spring in their step.', cond: 'energetic' },
          bad: { text: '{a} becomes disoriented and unknowingly leaves the path. They are not there when the fog clears.', cond: 'missing',
                 soloText: '{a} becomes disoriented and unknowingly leaves the path, and only finds the way again once the fog clears.' } } },
      { label: 'Follow the map through it', need: 'Crude Map (used up)', out: { text: 'With the map in hand, the team follows its marks through the fog and makes up the time lost waiting.', reefs: 2 } }
    ]
  },
  merchant_caravan: {
    title: 'Merchant Caravan', rarity: 'uncommon',
    text: 'A donkey-pulled wagon wrapped in cream canvas appears in the distance. It would be easy to catch up to them.',
    choices: [
      { label: 'Wave and keep walking', out: { text: 'The caravan rolls on without noticing. A pleasant sight to pass the time.' } },
      { label: 'Catch up and ask for a lift',
        risk: { tier: 'hard', mods: [{ need: 'Syana Empire Charisma 4+', add: 0.25, note: 'speaks Parse, a pidgin language of the region, to the trader' }],
          ok:  { text: 'The lead driver shrugs and pats the bench. A few hours of easy riding, and a lot of ground covered.', extra: true },
          bad: { text: 'After a long negotiation, the driver shakes their head and heads off, taking the couple of Reefs the team spent haggling.', reefs: -2 } } },
      { label: 'Trade goods', need: 'Merchant Charisma 7+', out: { text: '{t} pawns off worthless goods in exchange for valuables.', reefs: 5 } }
    ]
  },
  // A combat event: it surprises the team, so the first option is a retreat that costs everyone. A result's `who` can be 't' (the first named character),
  // 'tu' (the first two) or 'all'. For a risky option with no `need`, {t} and {u} are the characters who earned the active Combat bonuses, else {a} and the other one.
  arthropod_attack: {
    title: 'Bug Attack', rarity: 'uncommon',
    text: 'From a small cavernous opening, an arthropod the size of a person leaps out and attacks the nearest character.',
    choices: [
      { label: 'Attempt to flee', out: { text: 'The team attempts to flee, but not before the bug swipes at them with serrated limbs.', cond: 'injured', who: 'all' } },
      { label: 'Strike at the oversized bug',
        risk: { tier: 'difficult', mods: [{ need: 'Combat 3+', add: 0.25, note: 'strikes at the bug\'s soft tissue' }, { need: 'Combat 5+', add: 0.3, note: 'pierces through the foe\'s fortified exoskeleton' }],
          ok:  { text: 'The arthropod is defeated, leaving behind a foul-smelling corpse.', item: 'Arthropod Carapace', cond: 'energetic', who: 'tu' },
          bad: { text: 'The nasty bug attacks the group, leaving great gashes upon the limbs of their brave defender.', cond: 'injured', who: 't' } } },
      { label: 'Burn through its shell with magick', need: 'Alchemist holding Acidic Concoction (used up)', out: { text: '{t} finalizes their casting as the Chaos causes the solution to bubble. {t} throws the solution at the horrid creature, watching as the magick burns through it, leaving nothing but a pile of mush.', item: 'Trophy' } }
    ]
  },
  hill_shadow: {
    title: 'Shadowed Land', rarity: 'uncommon',
    text: 'Ahead, a nearby hill casts a large area into shadow. The land there is likely to be frigid, dark, and potentially dangerous.',
    choices: [
      { label: 'Walk around it', out: { text: 'Though it takes extra time, the team finds a way around the shadow. The long detour wears on {a}.', cond: 'tired' } },
      { label: 'Walk through it',
        risk: { tier: 'difficult', mods: [{ need: 'Umbral Human', add: 0.3, note: 'withstands the tundra-like conditions' }],
          ok:  { text: 'The land is successfully traversed, and {a} comes out the far side feeling that fortune is with them.', cond: 'lucky' },
          bad: { text: 'The frigid conditions get to {a}, as frostbite covers their exposed skin.', cond: 'injured' } } },
      { label: 'Chart a safe way along the edge', need: 'Cartographer Intelligence 5+', out: { text: '{t} reads the slope and the low sun, and picks a line where the cold is mild and the footing is sure. The route is worth keeping, so {t} sketches it on the way.', item: 'Crude Map' } }
    ]
  },
  uneventful_path: {
    title: 'Uneventful', rarity: 'common',
    text: 'The team continues along their path, with little else occurring.',
    choices: [
      { label: 'Carry on', out: { text: 'The team continues along with idle chatter.' } },
      { label: 'Play a song',
        risk: { tier: 'hard', mods: [{ need: 'Character holding Lute', add: 0.2, note: 'plays the Lute, keeping everyone in time' }],
          ok:  { text: 'The team bonds over the shared moment.', cond: 'bonded', who: 'all' },
          bad: { text: 'The team is out of sync and the pitch is off. It was worth the effort, at least.' } } },
      { label: 'Inspire the group', need: 'Yann', out: { text: 'Yann livens up the mood, adding lyrics about his previous adventures and encouraging the others to sing along. The team shares a laugh and enjoys each other\'s company.', cond: 'cheered', who: 'all' } }
    ]
  },
  humming_cactus: {
    title: 'Humming Cactus', rarity: 'common',
    text: 'A rare, tall cactus hums. Small insects stream in and out of a hollow in its side, where a waxy comb glistens.',
    choices: [
      { label: 'Give it space', out: { text: 'The team swings wide of the cactus and leaves the insects to their work.' } },
      { label: 'Reach in for the comb',
        risk: { tier: 'hard', mods: [{ need: 'Herbalist', add: 0.2, note: 'knows how to keep the insects calm' }],
          ok:  { text: '{a} draws out a thick piece of comb. The wax is useful alchemical material.', ing: 4 },
          bad: { text: 'The insects pour out over {a}\'s arms. The bites swell and itch terribly.', cond: 'itching' } } },
      { label: 'Smoke them out', need: 'Intelligence 7+', out: { text: '{t} smolders a bundle of dry herbs beneath the hollow. The insects drift off drowsily, and the team takes some comb for the lab and some to chew on the road.', ing: 6, noTired: true } }
    ]
  },
  old_cairn: {
    title: 'Old Cairn', rarity: 'uncommon',
    text: 'A waist-high stack of flat stones stands alone on a rise. Something pale is wedged between two of them.',
    choices: [
      { label: 'Leave it standing', out: { text: 'Whoever built it had a reason. The team leaves it be.' } },
      { label: 'Pull out what is tucked inside',
        risk: { tier: 'difficult', mods: [{ need: 'Cartographer', add: 0.2, note: 'knows how travelers hide their notes' }],
          ok:  { text: 'It is a tightly rolled scrap of writing, left by someone who passed this way long ago.', item: 'Lore Fragment' },
          bad: { text: 'The stones slide and fall. The scrap crumbles to dust, and {a} cannot shake the feeling of having broken something important.', cond: 'cursed' } } },
      { label: 'Read the stonework', need: 'Intelligence 6+', out: { text: '{t} runs a thumb along the stacked edges. Each flat face points somewhere on purpose, and {t} copies them down as a rough map.', item: 'Crude Map' } }
    ]
  },
  sunken_hollow: {
    title: 'Sunken Hollow', rarity: 'uncommon',
    text: 'The hard ground has split open into a narrow hollow. Cool air rises from it, and something below catches the light.',
    choices: [
      { label: 'Step around it', out: { text: 'The team gives the edge a wide berth and walks on.' } },
      { label: 'Climb down',
        risk: { tier: 'difficult', mods: [{ need: 'Highest Stamina 5+', add: 0.2, note: 'can manage the climb back up' }],
          ok:  { text: 'At the bottom, {a} breaks a whole piece of violet and white mineral from the wall and climbs out with it.', item: 'Rare Mineral' },
          bad: { text: 'A ledge gives way, and {a} lands hard.', cond: 'injured' } } },
      { label: 'Gather what grows in the dark', need: 'Alchemist Stamina 6+', out: { text: '{t} recognizes the pale crusts and growths on the shaded walls, and scrapes a generous supply into jars.', ing: 10 } }
    ]
  },
  bitter_wind: {
    title: 'Bitter Wind', rarity: 'common',
    text: 'A cold, sharp wind pours down off the high ground and flings grit across the flats.',
    choices: [
      { label: 'Hunker down', out: { text: 'The team puts their backs to the wind and waits for it to ease.' } },
      { label: 'Press on against it',
        risk: { tier: 'hard', mods: [{ need: 'Average Stamina 4+', add: 0.2, note: 'can keep everyone at a steady pace' }],
          ok:  { text: 'The team leans into the wind, step after step, and arrives ahead of schedule.', reefs: 2 },
          bad: { text: 'The wind wins. {a} arrives raw-faced and worn out.', cond: 'tired' } } },
      { label: 'Find a cleft in the rock', need: 'Crude Map (used up)', out: { text: '{t} reads a regional map and finds a deep cleft out of the wind. Everyone rests so well that the road is soon forgotten.', noTired: true } }
    ]
  },
  broken_cart: {
    title: 'Broken Cart', rarity: 'common',
    text: 'A small cart sits tilted beside the track, one wheel split, while its owner frowns at the damage.',
    choices: [
      { label: 'Nod and pass by', out: { text: 'The team offers a sympathetic nod and keeps walking.' } },
      { label: 'Help with the wheel',
        risk: { tier: 'hard', mods: [{ need: 'Highest Stamina 5+', add: 0.2, note: 'can bear the weight of the cart' }],
          ok:  { text: 'The wheel is bound and seated. The owner counts out a few Reefs with real relief.', reefs: 3 },
          bad: { text: 'The patched wheel gives way, and the team pays toward a proper repair.', reefs: -2 } } },
      { label: 'Lift the owner\'s spirits', need: 'Charisma 5+', out: { text: '{t} has the owner laughing within minutes. In thanks, the owner hands over a spare spear.', item: 'Spear' } }
    ]
  },
  fragrant_scrub: {
    title: 'Fragrant Scrub', rarity: 'common',
    text: 'Low, woody scrub grows thick along a dry gully, and some of it gives off a sharp, clean smell.',
    choices: [
      { label: 'Walk on by', out: { text: 'The team enjoys the smell for a moment and walks on.' } },
      { label: 'Pick through the scrub',
        risk: { tier: 'hard', mods: [{ need: 'Herbalist', add: 0.25, note: 'can tell useful leaves from lookalikes' }],
          ok:  { text: '{a} fills a pouch with fragrant leaves.', ing: 3 },
          bad: { text: '{a} grabs the wrong leaves, and a rash creeps up both arms.', cond: 'itching' } } },
      { label: 'Brew a remedy on the spot', need: 'Herbalist Intelligence 6+', out: { text: '{t} steeps the best leaves over a small fire and bottles the result.', item: 'Herbal Remedy' } }
    ]
  },
  fellow_traveler: {
    title: 'Fellow Traveler', rarity: 'common',
    text: 'A traveler rests on a flat stone with their boots off, and raises a hand in greeting.',
    choices: [
      { label: 'Return the greeting', out: { text: 'The team waves back and carries on.' } },
      { label: 'Share a meal and trade news',
        risk: { tier: 'hard', mods: [{ need: 'Average Charisma 4+', add: 0.2, note: 'can keep the talk flowing' }],
          ok:  { text: 'The talk is lively, and {a} walks away with a traveler\'s good-luck wish for the road.', cond: 'lucky' },
          bad: { text: 'The meal turns into a game of dice, and the traveler is much better at it than they let on.', reefs: -3 } } },
      { label: 'Compare routes', need: 'Cartographer', out: { text: '{t} lays the routes side by side with the traveler and spots a shortcut neither had seen.', extra: true } }
    ]
  },
  lichen_shelf: {
    title: 'Lichen Shelf', rarity: 'common',
    text: 'Patches of lichen spread across a broad shelf of brownish stone.',
    choices: [
      { label: 'Leave it be', out: { text: 'The team admires the patchwork of colors and moves on.' } },
      { label: 'Scrape some loose',
        risk: { tier: 'hard', mods: [{ need: 'Herbalist', add: 0.2, note: 'knows which lichens are worth taking' }],
          ok:  { text: '{a} comes away with a good bundle of lichen, prized by dyers.', reefs: 2, ing: 2 },
          bad: { text: '{a} tastes a scrap to see if it is any good, and soon feels very ill.', cond: 'poisoned' } } },
      { label: 'Cook up a meal', need: 'Lukas', out: { text: '{t} has eaten stranger things on the road, and picks out the edible kinds for a surprisingly filling stew.', cond: 'energetic', who: 't' } }
    ]
  },
  fog_nets: {
    title: 'Fog Collectors', rarity: 'common',
    text: 'Tall nets stand in a row along a ridge, catching water from the fog for a small settlement below.',
    choices: [
      { label: 'Wave and walk on', out: { text: 'The team waves to the keepers of the nets and carries on.' } },
      { label: 'Help mend the nets',
        risk: { tier: 'hard', mods: [{ need: 'Highest Stamina 5+', add: 0.15, note: 'can haul the posts upright' }, { need: 'Fishing Net', add: 0.2, note: 'patches the gaps with spare netting' }],
          ok:  { text: 'The nets are strung tight again, and the keepers pay the team for the help.', reefs: 1 },
          bad: { text: 'A net tears loose in the wind, and {a} spends ages chasing it down the slope.', cond: 'tired' } } },
      { label: 'Strike a trade', need: 'Syana Empire Charisma 5+', out: { text: '{t} knows the customs of the Empire\'s roads, swaps news and small goods with the keepers, and leaves with a heavier purse.', reefs: 3 } }
    ]
  },
  bat_roost: {
    title: 'Bat Roost', rarity: 'common',
    text: 'A small cave opens in a rocky bank, and the rustle of bats comes from the dark inside.',
    choices: [
      { label: 'Keep your distance', out: { text: 'The team gives the cave a wide berth.' } },
      { label: 'Search the cave floor',
        risk: { tier: 'hard', mods: [{ need: 'Highest Combat 3+', add: 0.2, note: 'keeps the swarm at bay' }],
          ok:  { text: '{a} finds a heap of wing cases and shell scraps left over from the bats\' meals.', ing: 2 },
          bad: { text: 'The bats burst out all at once, and {a} runs away shrieking.', cond: 'ashamed' } } },
      { label: 'Follow the seams in the rock', need: 'Miner holding Acidic Concoction (used up)', out: { text: '{t} notices a soft rock concealing a rare mineral and uses its acidic solution to break away the rock and access the mineral for harvest.', item: 'Rare Mineral' } }
    ]
  },
  buried_jar: {
    title: 'Buried Jar', rarity: 'uncommon',
    text: 'The rim of a sealed clay jar pokes out of the hard ground beneath a leaning scrub tree.',
    choices: [
      { label: 'Leave it buried', out: { text: 'Whoever buried it may be back. The team moves on.' } },
      { label: 'Pry the jar free',
        risk: { tier: 'difficult', mods: [{ need: 'Highest Stamina 5+', add: 0.2, note: 'can break up the packed soil' }, { need: 'Spear', add: 0.15, note: 'levers the jar loose with the spear shaft' }],
          ok:  { text: 'The jar comes up whole. Inside, wrapped in cloth, is a small stash of Reefs.', reefs: 5 },
          bad: { text: 'The jar breaks apart, and a shard cuts {a} deeply.', cond: 'injured' } } },
      { label: 'Read the seal', need: 'Intelligence 5+ and Stamina 4+', out: { text: '{t} makes out the faded mark on the seal and opens the jar cleanly. A stoppered bottle of Hardiness tonic sits inside, still good.', item: 'Hardiness' } }
    ]
  },
  alchemist_camp: {
    title: 'Alchemist\'s Camp', rarity: 'uncommon',
    text: 'An empty camp holds glass flasks and a cold fire. A note says an alchemist set out to gather ingredients for a town\'s dry wells.',
    choices: [
      { label: 'Leave the camp as it is', out: { text: 'The team leaves everything in place, in case the alchemist returns.' } },
      { label: 'Search for the alchemist',
        risk: { tier: 'difficult', mods: [{ need: 'Cartographer', add: 0.2, note: 'can work out the route the alchemist took' }],
          ok:  { text: 'The team finds the alchemist nursing a twisted ankle and helps them back. In thanks, the alchemist shares some old research notes.', reefs: 4, item: 'Lore Fragment' },
          bad: { text: 'The tracks vanish into the fog, and {a} keeps searching long after hope is gone.', cond: 'tired' } } },
      { label: 'Finish the half-made mixture', need: 'Alchemist', out: { text: '{t} reads the notes, finishes the mixture, and bottles it for the road.', item: 'Acidic Concoction' } }
    ]
  },
  loose_scree: {
    title: 'Loose Scree', rarity: 'common',
    cursedHurt: { choices: [0, 1], text: 'The stones give way under {c}, and nobody else.' },
    text: 'A steep slope of broken brownish stone lies across the way, and every step sends pebbles skittering.',
    choices: [
      { label: 'Cross with care', out: { text: 'The team picks their way across, one at a time.' } },
      { label: 'Search the fallen rock',
        risk: { tier: 'hard', mods: [{ need: 'Highest Stamina 5+', add: 0.15, note: 'can shift the heavier stones' }],
          ok:  { text: '{a} turns over the fallen rock and finds a seam of useful powders.', ing: 4 },
          bad: { text: '{a} hauls stone after stone and finds nothing underneath.', cond: 'tired' } } },
      { label: 'Find a way around', need: 'Cartographer', out: { text: '{t} finds a firm path around the slope. Not one stone shifts, even for the unlucky.' } }
    ]
  },
  rasmali_merchant: {
    title: 'Rasmali Merchant', rarity: 'uncommon',
    text: 'A merchant in a heavy, dark cloak has spread their wares on a blanket: crocks of fermented fungi that can be smelled from far off, and jars of parts from monsters hunted in the chasms of Rasmali.',
    choices: [
      { label: 'Hold your breath and pass', out: { text: 'The merchant shrugs and goes back to tending the crocks.' } },
      { label: 'Haggle for a bundle',
        risk: { tier: 'difficult', mods: [{ need: 'Average Charisma 4+', add: 0.2, note: 'can keep the haggling friendly' }, { need: 'Rasmali', add: 0.25, note: 'knows what the goods are really worth' }],
          ok:  { text: 'After much back and forth, the team walks away with a crock of fungi and a pouch of monster parts at a fair price.', reefs: -2, item: 'Fermented Fungi', ing: 6 },
          bad: { text: 'The pouch turns out to be mostly grit and old shell. By the time {a} notices, the merchant is long gone.', reefs: -3 } } },
      { label: 'Appraise the monster parts', need: 'Alchemist Charisma 5+', out: { text: '{t} names each part before the merchant can. Impressed, the merchant hands over the best of the lot, with a crock of fungi besides.', item: 'Fermented Fungi', ing: 8 } }
    ]
  },
  origin_shrine: {
    title: 'Shrine of the Origin Gods', rarity: 'rare',
    cursedHurt: { choices: [0, 1, 2], text: 'The shrine does not welcome the Cursed, and {c} is struck down with pain.' },
    text: 'An old shrine of weathered stone stands alone on a rise. It honors Koh and Hara, the origin gods of chaos and order, and forgotten offerings lie at its foot.',
    choices: [
      { label: 'Bow and move on', out: { text: 'The team pays a quiet respect and walks on.' } },
      { label: 'Take from the offerings',
        risk: { tier: 'difficult', mods: [{ need: 'Highest Intelligence 5+', add: 0.15, note: 'can tell which offerings were long forgotten' }],
          ok:  { text: 'Beneath the dust lies a violet and white stone, left long ago. Nothing stirs as {a} lifts it free.', item: 'Rare Mineral' },
          bad: { text: 'As {a} touches the offerings, the air turns heavy and cold. Something has taken notice.', cond: 'cursed' } } },
      { label: 'Read the worn inscriptions', need: 'Intelligence 8+', out: { text: '{t} traces the old words and pieces together a prayer for balance between chaos and order, then copies it down with care. Fortune seems to turn in their favor.', item: 'Lore Fragment', cond: 'lucky', who: 't' } }
    ]
  },
  mijinee_tree: {
    title: 'Mijinee Tree', rarity: 'rare',
    text: 'A short, wide tree spreads a thin canopy of olive leaves, and it hangs heavy with miji fruit, a sight seen only every few cycles.',
    choices: [
      { label: 'Admire it and move on', out: { text: 'The team takes in the rare sight and moves on.' } },
      { label: 'Climb for the fruit',
        risk: { tier: 'difficult', mods: [{ need: 'Herbalist', add: 0.25, note: 'can tell which fruit is ripe' }, { need: 'Spear', add: 0.15, note: 'knocks fruit down with the spear shaft' }],
          ok:  { text: '{a} comes down with an armful of sweet fruit that fetches a high price.', reefs: 4 },
          bad: { text: 'A branch snaps, and {a} lands hard on the stony ground.', cond: 'injured' } } },
      { label: 'Pick for the wealthy of Seneo', need: 'Seneo', out: { text: '{t} knows which wealthy families in Seneo will pay for miji fruit, and wraps each one with care.', reefs: 7 } }
    ]
  },
  shadow_lurker: {
    title: 'Shadow Lurker', rarity: 'rare',
    text: 'The way ahead runs along the foot of a steep hill, deep inside its shadow. The air turns bitter cold, and something unfolds out of the dark: part mangy wolf, part great mantis. A shadow lurker.',
    choices: [
      { label: 'Back away slowly', out: { text: 'The team edges back toward the light without once turning their backs. The long way around the hill takes its toll.', cond: 'tired', who: 'all' } },
      { label: 'Stand and fight',
        risk: { tier: 'extreme', mods: [{ need: 'Combat 5+', add: 0.2, note: 'holds the clawed forelimbs at bay' }, { need: 'Combat 5+', add: 0.25, note: 'lands a blow where the hide is thin' }],
          ok:  { text: 'The lurker crumples at the edge of the shadow. The team carries home proof that few would believe.', item: 'Trophy' },
          bad: { text: 'The lurker is faster than anything that size should be. The team barely drags one another back into the light, scattering Reefs as they run.', reefs: -5, cond: 'injured', who: 'all' } } },
      { label: 'Blind it with a burst of magick', need: 'Alchemist holding Blasting Brew (used up)', out: { text: '{t} hurls the Blasting Brew, and the shadow fills with roaring light. Blinded and burning, the lurker falls before it can find them.', item: 'Trophy' } }
    ]
  },
  basking_lizards: {
    title: 'Basking Lizards', rarity: 'common',
    text: 'A flat rock is crowded with small lizards, holding perfectly still while beads of fog gather on their scales.',
    choices: [
      { label: 'Watch for a moment', out: { text: 'The lizards pay the team no mind. It is a quiet moment before the walk goes on.' } },
      { label: 'Search the cracks for shed skins',
        risk: { tier: 'hard', mods: [{ need: 'Highest Intelligence 5+', add: 0.2, note: 'can tell where lizards like to shed' }],
          ok:  { text: '{a} gathers a handful of thin, papery skins, a fine material for alchemy.', ing: 4 },
          bad: { text: '{a} reaches into the wrong crack and comes out covered in tiny biting mites.', cond: 'itching' } } },
      { label: 'Mark where they find water', need: 'Cartographer', out: { text: '{t} knows that lizards never stray far from damp ground, and marks the likely spots on a fresh sketch.', item: 'Crude Map' } }
    ]
  },
  succulent_bloom: {
    title: 'Succulent Bloom', rarity: 'common',
    text: 'A patch of succulents has burst into color, red, violet and yellow against the rust-colored ground, their thick leaves swollen with water.',
    choices: [
      { label: 'Step around them', out: { text: 'The team picks a path between the plants and leaves the color as they found it.' } },
      { label: 'Gather the thick leaves',
        risk: { tier: 'hard', mods: [{ need: 'Herbalist', add: 0.2, note: 'knows how to cut without bruising' }],
          ok:  { text: '{a} bundles the leaves with care, and a passing farmer is glad to buy them.', reefs: 3 },
          bad: { text: 'The leaves are guarded by hair-fine spines, and their sting leaves {a} dizzy and ill.', cond: 'poisoned' } } },
      { label: 'Share a meal among the colors', need: 'Average Charisma 5+', out: { text: 'The team spreads out a meal among the blooms, and the talk and laughter carry on well after the food is gone.', cond: 'cheered', who: 'all' } }
    ]
  },
  fog_drizzle: {
    title: 'Drizzling Fog', rarity: 'uncommon',
    text: 'The fog grows so thick that it begins to drizzle, a rare thing in the desert. The stone turns slick and the way ahead disappears.',
    choices: [
      { label: 'Huddle until it passes', out: { text: 'The team huddles under their cloaks until the drizzle thins and the path shows again.' } },
      { label: 'Catch the water',
        risk: { tier: 'hard', mods: [{ need: 'Fishing Net', add: 0.2, note: 'strings up the net to gather drops' }],
          ok:  { text: 'The flasks fill drop by drop, and everyone drinks their fill of cool, clean water.', noTired: true },
          bad: { text: '{a} slips on the slick stone while fussing with the flasks, and spends the rest of the walk cold and soaked.', cond: 'tired' } } },
      { label: 'Revel in the rain', need: 'Anphian', out: { text: '{t} splashes about with pure delight, gills fluttering, and nobody can stay gloomy for long.', cond: 'cheered', who: 'all' } }
    ]
  },
  skitterer_nest: {
    title: 'Crawling Mound', rarity: 'common',
    text: 'A mound of cracked soil crawls with arthropods the size of a hand, and their old shells litter the ground around it.',
    choices: [
      { label: 'Step well around it', out: { text: 'The team gives the mound plenty of room and walks on.' } },
      { label: 'Gather the old shells',
        risk: { tier: 'hard', mods: [{ need: 'Highest Combat 5+', add: 0.2, note: 'swats away the bolder ones' }],
          ok:  { text: '{a} scoops up an armful of shells, a useful material for alchemy.', ing: 4 },
          bad: { text: 'The mound boils over, and {a} is nipped all the way up both legs.', cond: 'itching' } } },
      { label: 'Break open the mound', need: 'Combat 6+ + Alchemist', out: { text: '{t} splits the mound with a few heavy blows and holds off the swarm while {u} gathers the best shells from inside.', ing: 8 } }
    ]
  },
  road_robbers: {
    title: 'Road Robbers', rarity: 'uncommon',
    text: 'Two ragged strangers step out from behind a boulder with cudgels in hand, and ask for a toll.',
    choices: [
      { label: 'Back off and go around', out: { text: 'The team backs away before words turn into blows, and finds another way.' } },
      { label: 'Stand your ground',
        risk: { tier: 'difficult', mods: [{ need: 'Combat 4+', add: 0.1, note: 'does not back down' }, { need: 'Spear', add: 0.2, note: 'keeps the robbers at a distance' }],
          ok:  { text: 'The robbers think better of it and bolt, dropping a pouch of Reefs as they go.', reefs: 4 },
          bad: { text: 'A cudgel catches {a} hard across the ribs.', cond: 'injured' } } },
      { label: 'Disarm the leader', need: 'Combat 8+', out: { text: '{t} has the cudgel out of the leader\'s hand before anyone else can move. The robbers leave their takings behind and run.', reefs: 6 } }
    ]
  },
  // ---------- events only on Difficulty 1 (Haven River) ----------
  riverbank_bouts: {
    title: 'Riverbank Bouts', rarity: 'uncommon',
    text: 'On the riverbank, a ring of boaters cheers on a sparring match with wooden staves, and calls for a new challenger.',
    choices: [
      { label: 'Watch a bout and move on', out: { text: 'The team watches a round, claps for the winner, and carries on.' } },
      { label: 'Take up a staff',
        risk: { tier: 'hard', mods: [{ need: 'Combat 4+ + Intelligence 4+', add: 0.25, note: 'reads the opponent\'s footwork' }],
          ok:  { text: '{a} sends the challenger into the shallows, and collects on the wager.', reefs: 3 },
          bad: { text: '{a} lands flat on their back in front of the whole crowd.', reefs: -1, cond: 'ashamed' } } },
      { label: 'Challenge the champion', need: 'Combat 6+ + Stamina 5+', out: { text: '{t} meets the champion blow for blow and wins. The crowd roars, and the champion hands over a fine spear along with the winnings.', reefs: 5, item: 'Spear' } }
    ]
  },
  stray_donkey: {
    title: 'Stray Donkey', rarity: 'uncommon',
    text: 'A donkey stands alone near the river, still wearing a loaded pack. A trail of hoofprints leads back the way it came.',
    choices: [
      { label: 'Let it drink and move on', out: { text: 'The donkey drinks, flicks an ear, and watches the team go.' } },
      { label: 'Lead it home',
        risk: { tier: 'hard', mods: [{ need: 'Average Charisma 4+', add: 0.2, note: 'can coax a stubborn animal along' }],
          ok:  { text: 'The hoofprints end at a worried farmer, who gladly pays for the return of both donkey and pack.', reefs: 2 },
          bad: { text: 'The lead snaps and the donkey bolts. {a} stares in disbelief at their luck in the situation.', cond: 'unlucky' } } },
      { label: 'Find the owner by the trade mark', need: 'Merchant + Seneo', out: { text: '{t} and {u} piece together the mark stitched on the pack. Its owner pays a proper finder\'s fee, and throws in a pillow from the load.', reefs: 4, item: 'Pillow' } }
    ]
  },
  river_crossing: {
    title: 'River Crossing', rarity: 'common',
    text: 'The Haven River loops back on itself. A crossing here would cut off a long bend.',
    choices: [
      { label: 'Take the long way', out: { text: 'The team follows the bend, dry and unhurried.' } },
      { label: 'Wade across',
        risk: { tier: 'hard', mods: [{ need: 'Anphian', add: 0.3, note: 'is at home in the water' }],
          ok:  { text: 'The water never rises above the waist. With the bend cut off, there is time to see more.', extra: true },
          bad: { text: '{a} slips midstream, and the current takes something from their pack.', loseItem: true, reefs: -2 } } },
      { label: 'Fish on the way across', need: 'Fishing Net', out: { text: 'The team strings the net across the shallows as they cross, and comes out the far side with a meal to spare and a few oddly shaped shells.', item: 'Fish', ing: 5 } }
    ]
  },
  abandoned_boat: {
    title: 'Abandoned Boat', rarity: 'uncommon',
    text: 'The Haven River bends ahead, wide and slow. A small boat made of reed, with a canvas draped overhead for shade, lies half-pulled onto the bank, with nobody in sight. A few crates of goods can be seen on the boat.',
    choices: [
      { label: 'Leave the boat alone', out: { text: 'The team follows the bank and leaves the boat alone. Nothing gained, nothing lost.' } },
      { label: 'Search the crates',
        risk: { tier: 'difficult', mods: [],
          ok:  { text: 'Within the crates are valuable trade goods: rations, clothing, and herbs. They will trade decently.', reefs: 2, ing: 5 },
          bad: { text: 'The merchant who was sailing the boat returns from collecting berries and catches {a} looting their goods. {a} feels ashamed and flees the scene.', cond: 'ashamed' } } },
      { label: 'Pole the boat downriver', need: 'Highest Stamina 5+ + Average Charisma 5+', out: { text: '{t} leans into the pole and does not tire. The boat glides miles down the Haven River, crates and all, to the nearest settlement. The team attracts a crowd and is able to sell the goods.', reefs: 3 } }
    ]
  },
  farming_village: {
    title: 'Farming Village', rarity: 'common',
    text: 'A small village sprawls along the river, boasting vast fields of crops. It could be a chance to earn a few Reefs, if time permits.',
    choices: [
      { label: 'Walk on through', out: { text: 'The villagers wave from the fields. The team walks on.' } },
      { label: 'Lend a hand with the harvest',
        risk: { tier: 'hard', mods: [{ need: 'Solian Human', add: 0.15, note: 'a burst of energy helps' }],
          ok:  { text: 'A few hours of work, and the villagers press a Reef into everyone\'s hands.', reefs: 1, perChar: true },
          bad: { text: 'Long hours in the sun, and nobody has much to show for it. {a} is exhausted by the work.', cond: 'tired' } } },
      { label: 'Stay a while and swap stories', need: 'Average Charisma 4+', out: { text: 'The team settles in for a meal, and between them the stories keep the whole table laughing. A few of the villagers share tales that may hold some truth.', item: 'Lore Fragment' } }
    ]
  },
  jackalope_meadow: {
    title: 'Flowery Meadow', rarity: 'common',
    text: 'Ahead, a large green space flourishes with colorful wildflowers, blooming cacti, and buzzing insects. There is a blur as some creature darts behind a stalky tree.',
    choices: [
      { label: 'Enjoy the moment', out: { text: 'The team takes in the moment of peace and beauty before continuing onward.' } },
      { label: 'Investigate the animal',
        risk: { tier: 'hard', mods: [],
          ok:  { text: 'Upon closer inspection, the animal is revealed to be a jackalope, an antler-bearing rabbit that is not too uncommon in these parts. The team takes the chance to rest blissfully in the meadow, and picks a ripe cactus fruit on the way out.', item: 'Cactus Fruit', cond: 'energetic', who: 'all' },
          bad: { text: 'Something slipped out of {a}\'s pack while they crept into the meadow. It is long gone now.', loseItem: true, reefs: -2 } } },
      { label: 'Slay the animal', need: 'Highest Combat 4+', out: { text: 'The creature is a jackalope, and its paws are rumored to hold good luck. With a carefully planned ambush, {t} quickly captures and slays the beast.', item: 'Rabbit\'s Foot' } }
    ]
  },
  desert_rose: {
    title: 'Desert Rose', rarity: 'rare',
    text: 'A strange plant is spotted. It vaguely resembles a native desert rose plant from Seneo, but has a strange crystalline structure near its base.',
    choices: [
      { label: 'Acknowledge and move on', out: { text: 'While a cool sight, the plant is not the purpose of this adventure, and the team moves on.' } },
      { label: 'Harvest the plant',
        risk: { tier: 'hard', mods: [{ need: 'Herbalist', add: 0.3, note: 'can separate the crystals from the plant' }],
          ok:  { text: 'The harvested crystalline mineral may be valuable as alchemical material.', ing: 5 },
          bad: { text: 'There is debate on whether to harvest the mineral or the plant material. Attempting to do both yields nothing of value.' } } },
      { label: 'Identify the plant', need: 'Johr', out: { text: 'An expert on local plants, {t} identifies the plant as a rare mutation. Perhaps a wealthy family in Seneo will pay well for it, wanting to claim exclusive growing rights.', item: 'Mutated Desert Rose' } }
    ]
  },
  village_alchemist: {
    title: 'Village Alchemist', rarity: 'rare',
    text: 'A small village rests on the bank of the Haven River. Behind one of the farmhouses, oddly colored smoke curls from a shed. The villagers say a farmer there dabbles in alchemy.',
    choices: [
      { label: 'Pass through the village', out: { text: 'The team nods to the villagers and follows the river onward.' } },
      { label: 'Help clear the irrigation channels',
        risk: { tier: 'hard', mods: [{ need: 'Highest Stamina 5+', add: 0.15, note: 'can haul out the thick silt' }, { need: 'Herbalist', add: 0.2, note: 'knows which weeds are choking the water' }],
          ok:  { text: 'The water runs freely again, and the grateful villagers pay the team for the work.', reefs: 3 },
          bad: { text: 'The silt bank gives way and floods a seed store, and the team pays for the damage.', reefs: -4 } } },
      { label: 'Recruit the alchemist', out: { text: 'The farmer introduces himself as Ronan. He has spent many cycles tending other people\'s fields, and the chance to hunt and experiment again is more than he can turn down. He packs his things to join the team.', recruit: 'ronan' } }
    ],
    after: {
      who: 'ronan',
      text: 'A small village rests on the bank of the Haven River. Behind one of the farmhouses stands an abandoned alchemy workshop.',
      special: { label: 'Explore the abandoned workshop', out: { text: 'Under a loose floorboard sits a forgotten store of dried monster parts and powders, still fit for alchemy.', ing: 8 } }
    }
  },
  olive_farm: {
    title: 'Olive Farm', rarity: 'common',
    text: 'Rows of low, silvery olive trees climb the slope above the river, where pickers fill baskets and a farmer sorts the harvest in the shade.',
    choices: [
      { label: 'Walk past the trees', out: { text: 'A picker waves from among the branches, and the team walks on.' } },
      { label: 'Help pick the olives',
        risk: { tier: 'hard', mods: [{ need: 'Highest Stamina 5+', add: 0.15, note: 'can keep picking long after others tire' }, { need: 'Herbalist', add: 0.2, note: 'can tell which olives are ready' }],
          ok:  { text: 'The baskets fill quickly, and the farmer sends the team off with a share of the harvest.', item: 'Olives' },
          bad: { text: '{a} spends ages stretching for the high branches and comes away with sore arms and little else.', cond: 'tired' } } },
      { label: 'Sell the harvest for the farmer', need: 'Merchant', out: { text: '{t} talks up the olives to a passing river trader and gets a far better price than the farmer hoped for. The farmer shares the profit and a jar of olives.', reefs: 4, item: 'Olives' } }
    ]
  },
  family_meal: {
    title: 'Riverside Meal', rarity: 'common',
    text: 'A family sits around a low table outside their home by the river, and calls the team over to share a meal.',
    choices: [
      { label: 'Thank them and walk on', out: { text: 'The team thanks the family and carries on along the river.' } },
      { label: 'Help catch the meal',
        risk: { tier: 'hard', mods: [{ need: 'Fishing Net', add: 0.25, note: 'can sweep the shallows' }, { need: 'Anphian', add: 0.2, note: 'is at home in the water' }],
          ok:  { text: 'The catch is plentiful. Everyone eats well, and the family wraps up a salted fish for the road.', item: 'Fish' },
          bad: { text: '{a} splashes about for ages and catches nothing but a chill.', cond: 'tired' } } },
      { label: 'Trade stories at the table', need: 'Average Charisma 6+', out: { text: 'The stories go around the table as freely as the food. When the team gets up to leave, the family presses a jar of olives on them.', item: 'Olives' } }
    ]
  },
  grateful_town: {
    title: 'Grateful Town', rarity: 'uncommon',
    text: 'A town on the river is celebrating. Their water had turned foul, and an alchemist has just set it right.',
    choices: [
      { label: 'Offer your good wishes and move on', out: { text: 'The team shares in the good news for a moment and walks on.' } },
      { label: 'Join the celebration',
        risk: { tier: 'hard', mods: [{ need: 'Average Charisma 4+', add: 0.2, note: 'fits right into the revelry' }],
          ok:  { text: 'The team is swept up in the music and dancing, and leaves grinning.', cond: 'cheered', who: 'all' },
          bad: { text: '{a} joins one dance too many and can barely keep up on the road.', cond: 'tired' } } },
      { label: 'Ask about the alchemist', need: 'Intelligence 5+', out: { text: '{t} asks around and learns that the alchemist farms near a village along the river. The team knows where to look.', lead: { id: 'village_alchemist', add: 0.4 } } }
    ],
    after: {
      who: 'ronan',
      text: 'A town on the river is celebrating. Their water had turned foul, and an alchemist has just set it right.',
      special: { label: 'Ask about the alchemist', need: 'Intelligence 5+', out: { text: '{t} asks around and learns that the alchemist learned the craft in a village along the river, where an old workshop still stands. The team knows where to look.', lead: { id: 'village_alchemist', add: 0.4 } } }
    }
  },
  // ---------- The Narrows (second Region). PLACEHOLDER text drafted by Claude, numbers adjusted by the owner ----------
  narrows_passage: {
    title: 'Twisting Passage', rarity: 'common',
    text: 'The canyon splits, then splits again. The walls climb so high that the sky is only a thin ribbon, and every fork looks like the last.',
    choices: [
      { label: 'Retrace your steps', out: { text: 'The team follows its own tracks back to a fork it knows. It is a long, grinding detour.' } },
      { label: 'Gamble on the narrow fork',
        risk: { tier: 'difficult', mods: [{ need: 'Cartographer', add: 0.25, note: 'keeps a count of every turn' }],
          ok:  { text: 'The fork cuts straight through the maze and opens onto an old camp, long abandoned, with Reefs still tucked beneath a stone.', reefs: 2, extra: true },
          bad: { text: '{a} rounds a bend a few steps ahead, and the canyon swallows every call that follows. They cannot be found.', cond: 'missing', soloText: '{a} takes one wrong turn after another, and only finds the way out long afterward.' } } },
      { label: 'Read the old water marks', need: 'Cartographer Intelligence 5+', out: { text: '{t} reads the lines the ancient rivers cut into the walls and follows the way the water once ran, straight to a forgotten cache.', reefs: 6 } }
    ]
  },
  narrows_skitterers: {
    title: 'The Seething Crack', rarity: 'common',
    text: 'The walls pinch close, and they move. Pale arthropods with far too many legs pour from the cracks, clicking as they come.',
    choices: [
      { label: 'Squeeze back the way you came', out: { text: 'The team scrambles back through the gap, and the swarm nips at the slowest of them.', cond: 'poisoned' } },
      { label: 'Cut through the swarm',
        risk: { tier: 'difficult', mods: [{ need: 'Combat 4+', add: 0.2, note: 'holds the front of the line' }],
          ok:  { text: 'The swarm breaks and flees into the stone, leaving a carpet of shells worth gathering.', ing: 5 },
          bad: { text: 'The swarm closes over {a}, and a dozen small bites begin to burn.', cond: 'itching' } } },
      { label: 'Crush the mother of the brood', need: 'Highest Combat 6+', out: { text: '{t} wades to the deepest crack and crushes the bloated mother inside. The swarm scatters, and her remains are rich with Chaos.', ing: 8 } }
    ]
  },
  narrows_ledge: {
    title: 'Crumbling Ledge', rarity: 'common',
    text: 'The only path is a lip of stone along a cliff face. Far below, on a shelf in the shadow, lies the pack of someone who did not make it across.',
    choices: [
      { label: 'Cross and leave the pack', out: { text: 'The team inches across with their backs to the wall, and does not look down for long.' } },
      { label: 'Climb down for the pack',
        risk: { tier: 'difficult', mods: [{ need: 'Highest Stamina 5+', add: 0.2, note: 'can manage the climb back up' }, { need: 'Dwarf', add: 0.2, note: 'is at ease on cliffs and ledges' }],
          ok:  { text: 'The pack holds a pouch of Reefs and the owner\'s sketch of the canyons.', reefs: 6, item: 'Crude Map' },
          bad: { text: 'The ledge breaks away, and {a} slams down onto the rocks. Reefs scatter into the gorge.', reefs: -2, cond: 'injured' } } },
      { label: 'Cut handholds into the face', need: 'Miner Stamina 4+', out: { text: '{t} cuts a safe way down, and finds a violet and white seam in the rock beside the pack.', item: 'Rare Mineral' } }
    ]
  },
  narrows_jackalopes: {
    title: 'Twisted Jackalopes', rarity: 'common',
    text: 'Hares the size of hounds block the gully, their antlers grown in crooked, branching tangles. Their huge eyes do not blink, and they do not run.',
    choices: [
      { label: 'Throw them your rations and back away', out: { text: 'The beasts fall on the food, and the team slips away. Replacing it will cost something.', reefs: -2 } },
      { label: 'Drive them off',
        risk: { tier: 'hard', mods: [{ need: 'Combat 4+', add: 0.1, note: 'meets the first charge' }, { need: 'Combat 6+', add: 0.2, note: 'brings down the largest one' }],
          ok:  { text: 'The pack breaks and bounds away up the walls. The shed and broken antlers fetch a good price.', reefs: 6 },
          bad: { text: 'A crooked antler rakes deep across {a}\'s side before the beasts lose interest.', cond: 'injured' } } },
      { label: 'Take down the pack leader', need: 'Highest Combat 7+', out: { text: '{t} meets the leader head on and fells it. The rest flee, and its paw is worth keeping.', reefs: 3, item: 'Rabbit\'s Foot' } }
    ]
  },
  narrows_screech: {
    title: 'The Screech', rarity: 'common',
    text: 'A screech tears down the canyon, high and wet, like no animal the team has heard. A second one answers it from somewhere much closer.',
    choices: [
      { label: 'Take cover and wait', out: { text: 'The team presses into a crevice and holds still until the calls move off.' } },
      { label: 'Track down the caller',
        risk: { tier: 'difficult', mods: [{ need: 'Combat 5+', add: 0.2, note: 'leads the way with a weapon drawn' }, { need: 'Highest Intelligence 5+', add: 0.15, note: 'works out where the echoes begin' }],
          ok:  { text: 'The caller is a scrawny thing with a throat far too large for it. It is quickly dealt with, and its parts are worth keeping.', reefs: 2, ing: 5 },
          bad: { text: 'The screech sounds right beside {a}, who bolts blindly into the dark and does not come back.', cond: 'missing', soloText: '{a} bolts blindly into the dark, and only finds the way back long after the screeching stops.' } } },
      { label: 'Listen through the echoes', need: 'Umbral Human', out: { text: '{t} hears what the others cannot and guides the team between the callers, straight past a cache that some hunter never returned for.', reefs: 4 } }
    ]
  },
  narrows_evergreen: {
    title: 'Highland Evergreen', rarity: 'common',
    text: 'A lone evergreen clings to the canyon wall, with rare highland berries at the tips of its branches. The ground beneath it is scratched and trampled.',
    choices: [
      { label: 'Leave the berries', out: { text: 'Whatever made those marks can keep its tree. The team walks on.' } },
      { label: 'Pick the berries',
        risk: { tier: 'hard', mods: [{ need: 'Herbalist', add: 0.25, note: 'knows which berries are ripe' }, { need: 'Highest Combat 6+', add: 0.15, note: 'keeps watch on the shadows' }],
          ok:  { text: '{a} fills a pouch with sweet berries, a rare treat that sells quickly.', reefs: 2, item: 'Highland Berries' },
          bad: { text: 'The tree\'s other visitor returns, a rodent grown huge with a second row of eyes, and it sinks its teeth into {a}.', cond: 'injured' } } },
      { label: 'Take cuttings along with the fruit', need: 'Herbalist Intelligence 5+', out: { text: '{t} wraps the cuttings with care, knowing a grower in a warmer place will pay to try raising them.', reefs: 5, item: 'Highland Berries' } }
    ]
  },
  narrows_pelts: {
    title: 'Stalled Pelt Sled', rarity: 'common',
    text: 'A hunter strains at a sled piled high with pelts and meat, its runner jammed in the rocks. The smell is already drawing things out of the dark.',
    choices: [
      { label: 'Leave the hunter to it', out: { text: 'The hunter grunts and goes back to heaving at the sled as the team walks on.' } },
      { label: 'Guard the load while it is freed',
        risk: { tier: 'hard', mods: [{ need: 'Combat 5+', add: 0.2, note: 'meets whatever comes sniffing' }, { need: 'Merchant', add: 0.15, note: 'knows which bundles are worth saving first' }],
          ok:  { text: 'The sled grinds free before the creatures grow bold, and the hunter pays the team for the watch.', reefs: 3 },
          bad: { text: 'A lean, many-eyed thing darts in for the meat and takes a bite out of {a} on the way.', cond: 'injured' } } },
      { label: 'Broker a sale for the hunter', need: 'Merchant', out: { text: '{t} knows what A\'Buradi hides fetch farther down the river, and strikes a deal with the hunter that leaves both of them richer.', reefs: 5 } }
    ]
  },
  narrows_bats: {
    title: 'Bloated Bats', rarity: 'uncommon',
    text: 'Under a black overhang hang bats as large as dogs, their wings knotted with extra joints. The floor beneath is heaped with bones.',
    choices: [
      { label: 'Creep past in silence', out: { text: 'Step by careful step, the team passes beneath them.' } },
      { label: 'Raid the bone heap',
        risk: { tier: 'difficult', mods: [{ need: 'Highest Combat 5+', add: 0.2, note: 'stands guard under the overhang' }, { need: 'Umbral Human', add: 0.25, note: 'sees them stir by their warmth' }],
          ok:  { text: '{a} fills a sack from the heap while the roost shifts overhead, and gets out before it wakes.', reefs: 1, ing: 10 },
          bad: { text: 'The roost drops shrieking, a sound that rattles around inside {a}\'s skull and will not leave.', cond: 'cursed' } } },
      { label: 'Hunt them in the dark', need: 'Umbral Human + Combat 5+', out: { text: '{t} calls out each bat by its warmth, and {u} cuts them down one by one before the roost knows what is happening.', ing: 15 } }
    ]
  },
  narrows_stalker: {
    title: 'The Wall Moves', rarity: 'uncommon',
    text: 'A patch of the canyon wall unpeels itself. A lizard longer than a cart, its hide the color of the stone and its jaw split three ways, drops into the path.',
    choices: [
      { label: 'Run for it', out: { text: 'The team runs, but the long tail lashes out through the narrow space.', cond: 'tired' } },
      { label: 'Fight the creature',
        risk: { tier: 'difficult', mods: [{ need: 'Combat 5+', add: 0.2, note: 'pins down the lashing tail' }],
          ok:  { text: 'The creature falls. Its last meal, a great shelled thing, spills a plate of carapace still worth taking.', reefs: 4, item: 'Arthropod Carapace', cond: 'energetic', who: 'tu' },
          bad: { text: 'The three-part jaw closes on {t}.', cond: 'injured', who: 't' } } },
      { label: 'Dissolve its hide', need: 'Alchemist holding Acidic Concoction (used up)', out: { text: '{t} shatters the flask against the stone-colored hide. The creature writhes, collapses, and does not rise.', item: 'Trophy' } }
    ]
  },
  narrows_voice: {
    title: 'A Voice in the Canyons', rarity: 'uncommon',
    text: 'A cry for help bounces from wall to wall. It could come from anywhere, and it says the same words, in exactly the same way, every time.',
    choices: [
      { label: 'Ignore it and keep moving', out: { text: 'The cry follows the team for a long way. Leaving it behind does not sit well.', cond: 'ashamed' } },
      { label: 'Follow the cry',
        risk: { tier: 'difficult', mods: [{ need: 'Umbral Human', add: 0.2, note: 'can tell an echo from its source' }, { need: 'Highest Combat 5+', add: 0.2, note: 'goes in with a weapon ready' }],
          ok:  { text: 'It is a lost scholar, too worn to say anything new. The team leads them out, and is paid with Reefs and a page of notes.', reefs: 5, item: 'Lore Fragment' },
          bad: { text: 'There is no traveler. Something has learned the words, and it is waiting behind the bend for {a}.', cond: 'injured' } } },
      { label: 'Wait and ambush the caller', need: 'Combat 5+ + Intelligence 5+', out: { text: '{t} and {u} lie in wait until the thing creeps out to call again, a long pale beast with a throat like a bellows. It never finishes the words.', reefs: 5, ing: 10 } }
    ]
  },
  narrows_hollow: {
    title: 'Warped Hollow', rarity: 'uncommon',
    text: 'In a deep pocket of the canyon, nothing grows as it should. Cacti coil like rope, lichen gives off a faint glow, and a beetle with two heads wanders by.',
    choices: [
      { label: 'Give it a wide berth', out: { text: 'The team climbs over the rocks to avoid the hollow, a hard and tiring way round.' } },
      { label: 'Harvest the strange growths',
        risk: { tier: 'difficult', mods: [{ need: 'Alchemist', add: 0.25, note: 'knows how to handle unstable Chaos' }, { need: 'Herbalist', add: 0.2, note: 'can tell the growths apart' }],
          ok:  { text: '{a} comes away with jars of growths that hum with Chaos.', ing: 12 },
          bad: { text: 'A glowing pod bursts in {a}\'s hands, and something of the hollow clings to them.', cond: 'cursed' } } },
      { label: 'Dig to the root of it', need: 'Alchemist Intelligence 6+', out: { text: '{t} traces the warping to its thickest point and lifts out a violet and white stone. A vein may run below, though nobody can say.', ing: 5, item: 'Rare Mineral' } }
    ]
  },
  narrows_hunters: {
    title: 'Hunting Party', rarity: 'uncommon',
    text: 'A band of A\'Buradi hunters crouches at the mouth of a side canyon. Their quarry has six legs and is faster than they expected, and they could use more hands.',
    choices: [
      { label: 'Wish them luck and move on', out: { text: 'The hunters nod without taking their eyes off the canyon, and the team walks on.' } },
      { label: 'Join the hunt',
        risk: { tier: 'difficult', mods: [{ need: 'Combat 6+', add: 0.25, note: 'holds the line with the hunters' }, { need: 'Spear', add: 0.1, note: 'keeps the beast at a distance' }],
          ok:  { text: 'The beast is brought down, and the hunters share the price of its hide and meat.', reefs: 5, cond: 'energetic' },
          bad: { text: '{a} chases the beast down a side canyon and outruns everyone. The hunters search, but find only tracks.', cond: 'missing', soloText: '{a} chases the beast down a side canyon, and is long in finding the hunters again.' } } },
      { label: 'Lead the final strike', need: 'Highest Combat 8+', out: { text: '{t} meets the beast mid-leap and ends the hunt in one blow. The hunters give up the best cuts without argument.', reefs: 5, ing: 5 } }
    ]
  },
  narrows_mammoth: {
    title: 'Mammoth in the Gorge', rarity: 'uncommon',
    text: 'A woolly mammoth stands wedged in a narrow gorge, bellowing, while lean creatures with too many eyes circle its legs.',
    choices: [
      { label: 'Keep well clear', out: { text: 'The bellowing fades behind the team as they find another way.' } },
      { label: 'Drive off the circling creatures',
        risk: { tier: 'difficult', mods: [{ need: 'Cartographer Combat 5+', add: 0.25, note: 'knows the beast\'s territory and how they move within it' }],
          ok:  { text: 'The creatures scatter, and the mammoth heaves itself free, leaving thick tufts of wool snagged on the rock.', reefs: 2, ing: 6 },
          bad: { text: 'The mammoth swings its head in panic and flings {a} against the gorge wall.', cond: 'injured' } } },
      { label: 'Clear the rocks that pin it', need: 'Miner', out: { text: '{t} knocks out the one stone that holds everything. The mammoth walks free, trampling its tormentors, and the team gathers what is left.', reefs: 3 } }
    ]
  },
  narrows_chasm: {
    title: 'Chasm Burrow', rarity: 'uncommon',
    text: 'A burrow gapes in the floor of a deep chasm. Old kills lie around its mouth, and several pairs of eyes open in the dark below.',
    choices: [
      { label: 'Back away from the edge', out: { text: 'The eyes follow the team until the chasm is out of sight.' } },
      { label: 'Pick over the old kills',
        risk: { tier: 'difficult', mods: [{ need: 'Alchemist', add: 0.2, note: 'knows which remains still hold Chaos' }, { need: 'Combat 5+', add: 0.2, note: 'watches the mouth of the burrow' }],
          ok:  { text: '{a} fills a sack with horns, teeth and stranger parts, and gets clear before the eyes come any closer.', ing: 6 },
          bad: { text: 'A barbed limb lashes out of the burrow and catches {a} before they can pull away.', cond: 'poisoned' } } },
      { label: 'Hunt it the Rasmali way', need: 'Ronan', out: { text: '{t} grew up in chasms like this one. A strip of meat on a line, a long wait, one clean strike, and the creature is dead before it is fully out of its hole. {t} takes it apart with practiced hands.', reefs: 2, ing: 12, item: 'Arthropod Carapace' } }
    ]
  },
  narrows_flood: {
    title: 'Flash Flood', rarity: 'rare',
    text: 'A rare storm breaks somewhere up the canyons. The dry riverbed begins to tremble, and a roar is coming down it.',
    choices: [
      { label: 'Scramble for high ground', out: { text: 'The team claws up the rocks and watches the brown water tear past below.' } },
      { label: 'Race for the far side',
        risk: { tier: 'difficult', mods: [{ need: 'Average Stamina 5+', add: 0.2, note: 'can keep everyone running' }],
          ok:  { text: 'The team makes it across with the water at their heels. The flood has torn a violet and white stone out of the bank.', item: 'Rare Mineral' },
          bad: { text: 'The water takes {a} off their feet and batters them against the rocks.', reefs: -6, cond: 'injured', loseItem: true } } },
      { label: 'Read the flood lines', need: 'Cartographer Intelligence 6+', out: { text: '{t} reads how high the water has ever reached, waits it out on the right shelf, and leads the team to the goods the flood leaves behind.', reefs: 10 } }
    ]
  },
  narrows_den: {
    title: 'Den in the Shadows', rarity: 'rare',
    text: 'A cleft in the cliff opens into freezing dark, strewn with torn packs and gnawed bones. Deep inside, something with a wolf\'s ribs and a mantis\'s arms is folded up, breathing.',
    choices: [
      { label: 'Take the cliff path instead', out: { text: 'Nobody argues. The way over the top is steep, exposed and very long.', cond: 'tired', who: 'all' } },
      { label: 'Strike while it rests',
        risk: { tier: 'extreme', mods: [{ need: 'Combat 6+', add: 0.2, note: 'blocks the mouth of the den' }, { need: 'Combat 8+', add: 0.3, note: 'strikes the first blow where the hide is thin' }],
          ok:  { text: 'The lurker never fully rises. Among the torn packs lies the pay of many unlucky travelers.', reefs: 5, item: 'Trophy' },
          bad: { text: 'The lurker is awake before the first step lands. The team flees bleeding, dropping Reefs behind them.', reefs: -8, cond: 'injured', who: 'all', times: 2 } } },
      { label: 'Bring down the den mouth', need: 'Alchemist holding Blasting Brew (used up)', out: { text: '{t} gathers up what lies near the entrance, then throws the Blasting Brew. The cliff folds over the den, and the lurker with it.', reefs: 5 } }
    ]
  },
  narrows_barge: {
    title: 'The Torn Barge', rarity: 'rare',
    text: 'An imperial barge in cream and emerald drifts against the bank of the cold Haven River. Its deck is gouged by claws, its crew is gone, and one hold is still sealed.',
    choices: [
      { label: 'Leave it to the Empire', out: { text: 'Rumors say the Empire hauls strange things out of these canyons. The team decides not to learn which.' } },
      { label: 'Break into the hold',
        risk: { tier: 'difficult', mods: [{ need: 'Highest Intelligence 7+', add: 0.15, note: 'finds the weak point in the seal' }, { need: 'Combat 6+', add: 0.2, note: 'stands guard over the water' }],
          ok:  { text: 'The hold yields a bundle of the crew\'s notes and their unclaimed pay.', reefs: 3, item: 'Lore Fragment' },
          bad: { text: 'Something long and pale rises beside the barge. The deck lurches, and {a} is swept off downriver.', cond: 'missing', soloText: '{a} is swept off downriver, and drags ashore far from the barge.' } } },
      { label: 'Examine the sealed cargo', need: 'Alchemist Intelligence 5+', out: { text: '{t} opens the seal without disturbing what is inside: a crate of violet and white stone, packed with great care. One piece will not be missed.', item: 'Rare Mineral' } }
    ]
  }
};

// ---- Dialogue ----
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
    [['ashala', 'I want to see how far the Veiled Desert goes before it stops being the Veiled Desert.'], ['johr', 'Before the food runs out, I hope.'], ['ashala', 'Ask me again when we find the edge.']]
  ],
  // conversations for the other pairs. A team of three uses the conversations of two of its members.
  // Ronan is gritty and awkward after many cycles alone, and now and then tells of the things he has hunted.
  pairs: {
    // Coreek speaks with care, with clicks between her words; she does not joke much but likes company. (PLACEHOLDER lines)
    'johr+coreek': [
      [['johr', 'How are you finding Seneo?'], ['coreek', 'Warm. Tk. Very warm.'], ['johr', 'This is a cool spell.'], ['coreek', 'Tk-tk. Then I will melt.']],
      [['coreek', 'That plant. Tk. Is it food?'], ['johr', 'Only if you are very patient with the spines.'], ['coreek', 'On the ice we were patient with everything.']],
      [['johr', 'I could tell you a joke, if you like.'], ['coreek', 'Tell it. I will listen. I may not laugh.'], ['johr', 'That is the most honest audience I have had.']]
    ],
    'ashala+coreek': [
      [['ashala', 'Nobody I know has charted the Umbral Side. What is out there?'], ['coreek', 'Ice. Wind. Tk. Voices, if you know how to hear.'], ['ashala', 'Teach me to hear them.'], ['coreek', 'Be quiet first. That is the hard part, for you.']],
      [['coreek', 'This walking. Tk. It is like when I was small.'], ['ashala', 'Did your family keep maps?'], ['coreek', 'We kept each other. That was the map.']],
      [['ashala', 'Do you mind the cold wind as much as I do?'], ['coreek', 'There has been no cold wind here. Not once.'], ['ashala', 'We are going to disagree about this for a very long time.']]
    ],
    'yann+coreek': [
      [['yann', 'A miner! I was a miner. We are practically family.'], ['coreek', 'Tk. Did they pay you?'], ['yann', 'In platinum and complaints.'], ['coreek', 'Then you were paid better than me.']],
      [['yann', 'Smile, my friend! The road is lovely.'], ['coreek', 'I am glad. Tk. This is my glad face.'], ['yann', 'A magnificent face. I will learn to read every inch of it.']],
      [['coreek', 'Your arms. Tk. The stone clicks when you walk.'], ['yann', 'Does it? What does it say?'], ['coreek', 'That you talk too much.'], ['yann', 'Marvelous! It knows me.']]
    ],
    'ronan+coreek': [
      [['coreek', 'Something follows the ridge. Tk. Four feet.'], ['ronan', 'Heard it a while back.'], ['coreek', 'Good. It is nice, not to be the only one listening.']],
      [['ronan', 'You see all right out here?'], ['coreek', 'Poorly. The sun is loud.'], ['ronan', 'Walk behind me. I make decent shade.']],
      [['ronan', 'Cycles on my own. You?'], ['coreek', 'Long enough. Tk. I did not care for it.'], ['ronan', '...Nor did I.']]
    ],
    'lukas+coreek': [
      [['lukas', 'Coreek! What is the best thing you have ever eaten?'], ['coreek', 'Tk. Anything, after three days of nothing.'], ['lukas', 'Then you will love my pockets.']],
      [['lukas', 'Can you do the clicking again? I want to learn it.'], ['coreek', 'Tk. Tk-tk.'], ['lukas', 'Tk-tk-tk!'], ['coreek', 'You have just asked for my boots.']],
      [['coreek', 'You are damp.'], ['lukas', 'Not nearly enough!'], ['coreek', 'On the ice, that would end you. Tk. Be glad of this warm place.']]
    ],
    // Ulnora is a bit stuck-up and wants attention, but knows she has to stay hidden; not mean, not kind. (PLACEHOLDER lines)
    'johr+ulnora': [
      [['ulnora', 'You are burnt.'], ['johr', 'I am sun-kissed.'], ['ulnora', 'It kissed you far too hard. Stand over there, people will look.']],
      [['johr', 'Would you like to see a very good leaf?'], ['ulnora', 'I have seen gardens you could not imagine.'], ['johr', 'Did any of them have this leaf?'], ['ulnora', '...Show me.']]
    ],
    'ashala+ulnora': [
      [['ashala', 'Tell me about the Kingdom of Chol.'], ['ulnora', 'Keep your voice down.'], ['ashala', 'There is nobody here.'], ['ulnora', 'Then keep it down for practice.']],
      [['ulnora', 'You may put me on your map, if you like. Something tasteful.'], ['ashala', 'I thought you were in hiding.'], ['ulnora', '...A small symbol, then.']]
    ],
    'yann+ulnora': [
      [['yann', 'Those amber spheres! What would you take for one?'], ['ulnora', 'More than you have ever held.'], ['yann', 'I have held a great deal, my dear. Mostly my own beard.']],
      [['ulnora', 'People in Seneo do not seem to notice me.'], ['yann', 'Wonderful! You wanted to hide.'], ['ulnora', 'I wanted them to notice that I was hiding.']]
    ],
    'ronan+ulnora': [
      [['ulnora', 'An alchemist, are you? Who trained you?'], ['ronan', 'Hunger. Teeth. A few bad castings.'], ['ulnora', 'I had the finest teachers in Chol.'], ['ronan', 'Did they teach you to run?'], ['ulnora', '...I taught myself that.']],
      [['ronan', 'Your casting. Ever had one go wrong?'], ['ulnora', 'Certainly not.'], ['ronan', 'Good. Keep it that way.']]
    ],
    'lukas+ulnora': [
      [['lukas', 'Your headband is so shiny! I love it.'], ['ulnora', 'Naturally. You may admire it a little longer.']],
      [['lukas', 'Are you hungry? I saved you half.'], ['ulnora', 'I do not eat from pouches.'], ['lukas', 'It is a very clean pouch.'], ['ulnora', '...Do not tell anyone.']]
    ],
    'coreek+ulnora': [
      [['coreek', 'Amber. Tk. I know that color.'], ['ulnora', 'It is very fine amber.'], ['coreek', 'Someone dug it, in the dark, for little pay.'], ['ulnora', '...I never asked who.']],
      [['ulnora', 'You will not tell anyone from Chol about me.'], ['coreek', 'Tk. I do not wish to meet anyone from Chol.'], ['ulnora', 'You have met me.'], ['coreek', 'You ran too.']]
    ],
    'johr+ronan': [
      [['johr', 'So, what did you farm all those cycles?'], ['ronan', 'Whatever paid.'], ['johr', 'And what did you enjoy farming?'], ['ronan', '...Nobody has asked me that. Onions. They keep quiet.']],
      [['ronan', 'Once dug a thing out of a chasm wall. Thought it was a root.'], ['johr', 'Was it a root?'], ['ronan', 'Roots do not bite.'], ['johr', 'You have not met some of my cuttings.']],
      [['johr', 'You look like you could use a joke.'], ['ronan', 'Do I.'], ['johr', 'Why did the gardener plant a lantern? To grow a light bulb.'], ['ronan', '...I will think about it.'], ['johr', 'Take all the thyme you need.']],
      [['ronan', 'Your herbs. Any of them hide a scent?'], ['johr', 'A few. Why?'], ['ronan', 'Some things hunt by smell. I used to rub myself in crushed leaves and lie still for a day.'], ['johr', 'Mostly I make tea with them.']]
    ],
    'ashala+ronan': [
      [['ashala', 'What is the strangest thing you ever hunted?'], ['ronan', 'Something with no eyes. It followed the sound of my breathing.'], ['ashala', 'How big? How many legs? Did you draw it?'], ['ronan', '...I was busy.']],
      [['ashala', 'I would love to map the chasms of Rasmali.'], ['ronan', 'No. You would not.'], ['ashala', 'That sounds exactly like a place I would.'], ['ronan', 'Then bring more lanterns than you think. And do not sing.']],
      [['ronan', 'You talk a lot.'], ['ashala', 'You do not talk at all.'], ['ronan', 'Had nobody to. A goat, one cycle. It left.']],
      [['ashala', 'When your casting went wrong, what did you see?'], ['ronan', 'Too much.'], ['ashala', 'Sorry. I push.'], ['ronan', 'You do. ...Ask me about the burrowers instead. That one I can tell.']]
    ],
    'yann+ronan': [
      [['yann', 'Ronan, my friend! You have not smiled since we set out.'], ['ronan', 'I was not smiling then either.'], ['yann', 'Then you are further behind than I thought! Catch up.']],
      [['yann', 'You are an alchemist! Tell me everything. What does the Chaos feel like?'], ['ronan', 'Like holding something that wants to leave.'], ['yann', 'Marvelous. That describes most of my customers.']],
      [['ronan', 'Killed a crawler once as long as a market stall. Kept coming without its head.'], ['yann', 'I have haggled with merchants like that!'], ['ronan', '...Did you kill them?'], ['yann', 'I gave them a discount. Far more shocking.']],
      [['yann', 'People stare at the two of us.'], ['ronan', 'Let them. Or I can stare back.'], ['yann', 'Oh, please do. You are much better at it than I am.']]
    ],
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
    ],
    // Lukas is cheerful, loves new people and new food, is used to rain, and keeps souvenirs in his packs
    'johr+lukas': [
      [['lukas', 'Johr! Is this one tasty?'], ['johr', 'It is a cactus.'], ['lukas', 'That is not a no.'], ['johr', 'It is a very pointed no.']],
      [['johr', 'What is in the third pouch on the left?'], ['lukas', 'Seeds! A kind stranger gave me some. I have forgotten which stranger. And which seeds.'], ['johr', 'May I plant one? I love a mystery with roots.']],
      [['lukas', 'In Drinn it rains so much that the plants wear wax, like little raincoats.'], ['johr', 'Jungle plants? Tell me everything. Slowly. I want to savor it.'], ['lukas', 'Slowly is the only way I know!']],
      [['lukas', 'My gills are so dry. Is the whole desert like this?'], ['johr', 'All of it.'], ['lukas', 'Amazing. A whole country that never needs to wring out its socks.']]
    ],
    'ashala+lukas': [
      [['ashala', 'You have been to Umaer. Nobody has charted half of its rivers.'], ['lukas', 'The rivers keep moving! One was in a different place when I walked home.'], ['ashala', 'I need to see that immediately.']],
      [['lukas', 'I drew a map once. It mostly shows where I ate.'], ['ashala', 'Show me.'], ['lukas', 'This circle is soup.'], ['ashala', '...That is honestly a useful landmark.']],
      [['ashala', 'What is that rattling in your pack?'], ['lukas', 'A shell from the coast, a very good spoon, and a button from a man who liked me.'], ['ashala', 'Where on the coast? Mark it for me.']],
      [['lukas', 'The fog came in and I felt right at home. Almost rain!'], ['ashala', 'It is hiding the whole ridge.'], ['lukas', 'Then there is a surprise behind it. Those are my favorite.']]
    ],
    'yann+lukas': [
      [['yann', 'Lukas, my boy, what a pack! What do you want for the lot?'], ['lukas', 'Oh, none of it is for sale. Every piece is a friend.'], ['yann', 'A man who cannot be haggled with! Marvelous. Terrible. Marvelous.']],
      [['lukas', 'Yann, what do they cook in Rel\'kalar?'], ['yann', 'Mushroom stew, hot enough to melt the spoon!'], ['lukas', 'May I keep the melted spoon?'], ['yann', 'I will send for two.']],
      [['yann', 'People stare at your whiskers, you know.'], ['lukas', 'They do! I wave them. People like that.'], ['yann', 'I do the very same with my arms. We are artists.']],
      [['lukas', 'Do you never get tired of walking?'], ['yann', 'At my age I am tired before I start. It saves time.'], ['lukas', 'I slow down to rest. You may slow down with me.'], ['yann', 'Friend, I have been practicing for decades.']]
    ],
    'ronan+lukas': [
      [['lukas', 'Ronan, have you ever eaten one of the things you hunted?'], ['ronan', 'When I had to.'], ['lukas', 'How was it?'], ['ronan', '...Needed salt.'], ['lukas', 'I have salt! Three kinds!']],
      [['lukas', 'I brought you a present. It is a very round pebble.'], ['ronan', 'What does it do?'], ['lukas', 'It is round.'], ['ronan', '...I will keep it.']],
      [['ronan', 'That pack makes noise. Things hear noise.'], ['lukas', 'Then they will know that friends are coming!'], ['ronan', 'That is what worries me.']],
      [['lukas', 'No rain at all out here. How do you know when to feel cozy?'], ['ronan', 'You do not.'], ['lukas', 'Then I will hum you some rain.'], ['ronan', 'Please do not. ...Quietly, then.']]
    ]
  },
  solo: {
    coreek: [   // PLACEHOLDER lines
      [['coreek', 'Warm. Tk. Even the stones here are warm.']],
      [['coreek', 'Walking again. Tk-tk. My family walked like this.']],
      [['coreek', 'Hush. Something small, under that rock. I hear it. Tk.']],
      [['coreek', 'Seneo is very warm. People say the fog is cool. Tk. It is not.']],
      [['coreek', 'As a child I counted steps on the ice. Tk. Here I count them on stone.']]
    ],
    ulnora: [   // PLACEHOLDER lines
      [['ulnora', 'I used to be carried over ground like this. Carried.']],
      [['ulnora', 'Nobody is watching. Which is good. Obviously. It is just very dull.']],
      [['ulnora', 'My amber is the finest you will ever see. Not that I should be showing it.']],
      [['ulnora', 'Is this dust? On my sleeve? Intolerable.']],
      [['ulnora', 'If anyone asks, you have never seen me. If anyone asks nicely, I was wonderful.']]
    ],
    lukas: [   // about the desert (there is no other place yet)
      [['lukas', 'No rain yet. Not a drop. I am starting to take it personally.']],
      [['lukas', 'A new pebble! It can live in the blue pouch with the other pebbles.']],
      [['lukas', 'Fog! Hello, old friend. You are the closest thing to home out here.']],
      [['lukas', 'I wonder what people out here eat. I hope someone offers.']],
      [['lukas', 'The ground is so dry it does not even squelch. How do people know they are walking?']],
      [['lukas', 'This pouch has a button from Seneo, a fish hook and half a sweet. The sweet is for emergencies.']],
      [['lukas', 'A lizard with dew on its back. Clever. I just carry a flask. Four flasks.']]
    ],
    ronan: [
      [['ronan', 'Something with too many legs passed through here. Not long ago, either.']],
      [['ronan', 'Open sky. Still not used to it.']],
      [['ronan', 'That shell would grind into a fine powder. Pity there is no one still wearing it.']],
      [['ronan', 'Farming taught me patience. Hunting taught me when to stop being patient.']],
      [['ronan', 'Hunted something in Rasmali that copied voices. Used mine, once. Did not care for it.']],
      [['ronan', 'Tracked a nest for six days. Found it under where I had been sleeping.']],
      [['ronan', 'Talking to myself again. Cycles of that. Hard habit to bury.']]
    ],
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
  // short lines said around the hall while waiting
  hall: {
    coreek: ['Tk. So warm in here.', 'It is good, to hear others in the room.', 'I opened the window. It became warmer. Tk.', 'Ask me to go out. I like the walking.'],   // PLACEHOLDER lines
    ulnora: ['This will do. For now.', 'Was that someone at the door? I am not here.', 'Is nobody going to ask about my headband?', 'I have slept in finer rooms. I have also slept in worse, lately.'],   // PLACEHOLDER lines
    lukas: ['Does anyone want a snack? I have eleven.', 'I found the nicest spoon today. Look at it!', 'So dry in here. Lovely people, though.', 'New friends! New food! What a good start.', 'If you need anything at all, it is in one of my pouches. Probably.'],
    ronan: ['Do not touch that jar. Or that one.', 'Too bright in here. I will manage.', 'It has been a while since I had a proper workbench.', 'Is this where people... chat? Fine. Nice floor.', 'Kept a beast\'s tooth once, long as my forearm. Made a good doorstop.', 'You can stop looking. I washed.'],
    johr: ['Tree melon rind and dried yarrow. Someone take a sniff.', 'Remind me to water the windowsill. And myself.', 'Let us branch out today!', 'Where to? I am rooting for somewhere green.'],
    yann: ['Hello, everyone! Who needs a smile? I have plenty.', 'Do not mind the staring. I do not. It keeps me spry at my age.', 'Anyone here tinkering with magick? Tell me everything!', 'I have been alive so long, my wrinkles have wrinkles.'],    ashala: ['This stretch of coast is wrong. I will fix it.', 'Do not lean on the table. The ink is wet.', 'A blank space on the map. That is practically an invitation.', 'I could sleep. Or I could go somewhere nobody has been.']
  }
};

// ---- The Great Hall Library: research ----
// The player spends Lore Fragments from storage on research. A node needs the one in `needs` first.
const LIBRARY_TEXT = [
  'Situated near the center of Seneo, the Great Hall Library contains the largest collection of books and knowledge in the Syana Empire. Filled over the last millennium, the library contains a vast collection of information on numerous topics, all collected from scholars during the various ages of the empire. The building is very old, but has been well maintained over the years. Many additions and renovations reveal the various time periods in which they occurred. A vast underground basement holds an ancient and well protected archive.',
  'The library is a popular place for scholars to gather information. Texts are rarely allowed to leave the building, so study occurs inside, with dedicated rooms for those who wish to transcribe texts for their personal use. The library even attracts non-imperial interest, with settlements and kingdoms elsewhere sending scholars to study the great works.'
];
// Research nodes in the Great Hall Library. x, y = where the node sits on the picture (320x180). needs = a node that must be researched first.
// gives = items put into storage when it is researched. joins = a character who joins the group. needs can be a list (all of them).
// The picture can be taller than 180 (the Library scrolls, see LIB_H). Keep a node straight below the one it grows from where possible.
// of = a node that is only shown once that character is in the group (one for each second ability, added after the list).
const TECH = [
  { id: 'study', name: 'Study', cost: 0, needs: null, x: 76, y: 22, effect: 'Gain 1 Lore Fragment.', gives: ['Lore Fragment'],
    text: 'The library is a place to gather knowledge and piece together rumors and facts.' },
  { id: 'advance', name: 'Advance', cost: 2, needs: 'study', x: 28, y: 67, effect: 'Tier I upgrades.',
    text: 'Studying the ways of other people unlocks new potential for the Wayfarers.' },
  { id: 'packs', name: 'Bigger Packs', cost: 1, needs: 'study', x: 124, y: 67, effect: 'Full Account expedition length.',
    text: 'Larger bags means further distance. Simple math.' },
  { id: 'narrows', name: 'The Narrows', cost: 4, needs: 'packs', x: 124, y: 156, effect: 'The Narrows region of the Veiled Desert.',
    text: 'With greater experience and knowledge, the Wayfarers are ready to take on a new region for exploration, The Narrows.' },
  { id: 'cuisine', name: 'Narrow Cuisine', cost: 2, needs: 'narrows', x: 124, y: 201, effect: 'The Shop can now sell Banjo Squash, Ghost Pepper, Pico Berries, and Potatoes.',
    text: 'Time spent in the Narrows has taught which foods are good to eat and which merchants sell them.' },
  { id: 'armor', name: 'Armor Up', cost: 2, needs: 'narrows', x: 76, y: 201, effect: 'Padded Armor.',
    text: 'As the Wayfarers travel further from home, more dangers arise. Knowing the right people, the group can have a suit of padded armor made, available for any adventure.' },
  { id: 'yann', name: 'New Recruit', cost: 3, needs: null, x: 220, y: 22, effect: 'Yann joins the Wayfarers.', joins: 'yann',
    text: "Among the expeditions, rumors of a great merchant from the neighboring nation of Skor'mezen. With enough sources, he can be located and recruited." },
  { id: 'store', name: 'Learned Storage', cost: 2, needs: 'yann', x: 172, y: 67, effect: 'Storage holds 1 more item.',
    text: 'Other settlements must learn to store their goods differently. The base could benefit from these practices.' },
  { id: 'mine', name: 'Crimson Connections', cost: 3, needs: 'yann', x: 268, y: 67, effect: 'The Cinnabar Mine (new tab).',
    text: "The connection with Yann has opened relationships with one of the mines of Rel'kalar. Yann has offered to help out the Wayfarers with its profits." },
  { id: 'brew', name: 'Blasting Brew', cost: 1, needs: 'mine', x: 268, y: 112, effect: 'The Blasting Brew recipe.',
    text: 'Combining explosive ingredients with rare materials, alchemists can channel streams of violent and explosive Chaos.' },
  { id: 'lukas', name: 'Pack Carrier', cost: 3, needs: ['packs', 'store'], x: 148, y: 112, effect: 'Lukas joins the Wayfarers.', joins: 'lukas',
    text: 'Rumors spread of a traveler from the distant continent of Umaer. Perhaps this individual would care to join the ranks of the Wayfarers.' },
  { id: 'transmute', name: 'Transmute', cost: 1, needs: 'brew', x: 268, y: 156, effect: '20 Alchemical Ingredients and 1 Rare Mineral can be made into 1 Lore Fragment in the Alchemy Lab. It vanishes after 36 hr.',
    text: 'Advancing alchemical knowledge grants the ability to turn one material into another. While the alchemists of the lab only have a basic grasp of this capability, it can be used to some effect.' },
  { id: 'rare', name: 'Rare Extraction', cost: 4, needs: ['store', 'mine'], x: 220, y: 112, effect: 'The Cinnabar Mine also gives 1 Rare Mineral, every 48 hr.',
    text: 'New advancements in mining can be researched to increase the effectiveness of the Cinnabar Mine.' },
  { id: 'deepminer', name: 'Deep Miner', cost: 3, needs: 'rare', x: 220, y: 156, effect: 'Coreek joins the Wayfarers.', joins: 'coreek',
    text: 'Rumors of someone who used to work the exclusive amber mine of Chol are circulating around. Piecing together the rumors may uncover this individual.' },
  { id: 'contract', name: 'Trade Contract', cost: 1, needs: 'yann', x: 220, y: 67, effect: 'Each day, the Shop asks for one item and pays triple for it.',
    text: 'Word of the Wayfarers has brought in requests from those seeking items from out in the world.' },
  { id: 'tier2', name: 'Advance Further', cost: 8, needs: 'advance', x: 28, y: 112, effect: 'Tier II upgrades.',
    text: 'The group has learned even more through their adventures, allowing even greater benefits.' },
  { id: 'tier3', name: 'Advance Even Further', cost: 15, needs: 'tier2', x: 28, y: 156, effect: 'Tier III upgrades.',
    text: 'The stories and legends of the world have given the Wayfarers even greater knowledge, and they intend to use it.' },
  { id: 'record', name: 'Recorded Discovery', cost: 1, needs: 'study', x: 76, y: 67, effect: 'Scholar\'s Journal is available in the Shop.',
    text: 'Any good scholar needs a place to write down their research and knowledge.' },
  { id: 'growth', name: 'Character Growth', cost: 1, needs: null, x: 160, y: 250, effect: 'Research for each character\'s second ability.',
    text: 'Characters can learn more about themselves and enhance their abilities.' }
];
// one node under Character Growth for each character's second ability (CHARACTERS[x].ability2).
// Each node's story text is the owner's; its "Unlock:" line says what the ability does.
const GROWTH_TEXT = {
  johr: 'His connections with alchemists has inspired Johr to grow materials used in magick.',
  ashala: 'Using her biology to her advantage, Ashala is her best self when she\'s well rested.',
  yann: 'Yann always keeps an eye out for rare goods. His travels have made him even better at spotting valuables.',
  lukas: 'Always wanting to see what\'s over the next hill, or tasting what\'s in the next shop, Lukas has learned to follow his gut, or his stomach.',
  coreek: 'Having traveled alone for so long, Coreek has learned much from her time with the Wayfarers and plans to use that experience for quick missions.',
  ronan: 'Not always having much, Ronan excels at using the parts of animals and plants around him for his castings.',
  ulnora: 'Her magick is rarely contested, and with further study she has learned how to ward the group from the worst the world can throw at them.'
};
for (const id of Object.keys(GROWTH_TEXT)) {
  const A = CHARACTERS[id].ability2;
  TECH.push({ id: A.tech, name: A.name, cost: A.cost, needs: 'growth', of: id, x: 160, y: 295, effect: CHARACTERS[id].short + '\'s second ability. ' + A.text, text: GROWTH_TEXT[id] });
}
