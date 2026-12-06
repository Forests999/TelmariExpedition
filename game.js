// ---------- game: rules, timers, saving, and all the screens ----------
// Dev mode: open the game with ?dev at the end of the address. It uses its own save, so the real save is never touched (see dev.js).
const DEV = new URLSearchParams(location.search).has('dev');
const SAVE_KEY = 'telmari-expedition-v2' + (DEV ? '-dev' : '');
const LINE_GAP = 3200;        // ms between lines of a conversation
const LOC_ID = 'veiled_edge';
const MAX_TEAM = 3;           // most characters on one expedition
const STORE_BASE = 5;         // items the storage holds; the research "Learned Storage" and the upgrade "Extra Shelf" add 1 each
const has = id => !!(S.up || {})[id];   // has this upgrade been bought
// ---- storage room. The Bookshelf holds 1 Lore Fragment outside storage (the Wider Shelf upgrade adds 2 more): they stay in S.store but take no room ----
const TRANS = 'Transmuted Lore Fragment', SHELF_BASE = 1, SHELF_WIDER = 2, FADE_MS = 36 * 3600 * 1000;
const isLore = n => n === 'Lore Fragment' || n === TRANS;
const shelfMax = () => SHELF_BASE + (has('bookshelf') ? SHELF_WIDER : 0);   // the upgrade id stays 'bookshelf' so old saves keep it (it is now named Wider Shelf)
const shelved = list => Math.min(shelfMax(), list.filter(isLore).length);
const used = (list = S.store) => list.length - shelved(list);
const fits = (name, list = S.store) => used(list.concat(name)) <= storeMax();
// which places in S.store sit on the Bookshelf (the ones that vanish go there last, so they are easy to see)
function shelfSpots() { return S.store.map((n, i) => i).filter(i => isLore(S.store[i])).sort((a, b) => (S.store[a] === TRANS) - (S.store[b] === TRANS)).slice(0, shelved(S.store)); }
function mainSpots() { const on = shelfSpots(); return S.store.map((n, i) => i).filter(i => !on.includes(i)); }
function storeMax() { return STORE_BASE + ((S.tech || {}).store ? 1 : 0) + (has('shelf') ? 1 : 0); }
const START_ITEMS = ['Crude Map', 'Lore Fragment'];   // a new game starts with these (the Crude Map is PLACEHOLDER, until the owner decides where Crude Maps come from)
const SPEAR_COMBAT = 2;       // Spear in a character's slot: +2 Combat (up to 10) for the trip
const LUTE_CHARISMA = 1;      // Lute in a character's slot: +1 Charisma (up to 10) for the trip
const JOURNAL_INT = 2;        // Scholar's Journal in a character's slot: +2 Intelligence (up to 10) for the trip
// ---- second abilities (CHARACTERS[x].ability2): each is learned with its own Library research ----
const HERB_CUT = 3;           // Herb Grower: Alchemical Ingredients off the first craft of the day
const BURST_TIRED = 2;        // Burst of Energy: most Tired stacks Ashala can have and still be Energetic
const EYE_CHANCE = 0.15;      // Merchant's Eye: Yann brings back a Rare Mineral
const EXPLORER_CHANCE = 0.2;  // Explorer: an expedition with Lukas has one more event
const CONSERVE_CHANCE = 0.5;  // Conservation: an item Ronan holds is not used up or lost
const WARD_COST = 15;         // Ward: Alchemical Ingredients to cancel a failed event
const learned = tech => !!(S.tech || {})[tech];
const soloist = team => learned('soloist') && team.length === 1 && team[0] === 'coreek';
const CHARM = 'Mystic Charm', CHARM_ODDS = 0.06, CHARM_LOSS = 3;   // held: better odds on the risky option, less Charisma
const COMPASS = 'Sun Compass';          // held: cannot go Missing
const TBAG = "Trader's Bag", TBAG_PER = 2;   // anywhere on the team: 1 Reef per this many events, once per expedition
const ARMOR = 'Padded Armor', ARMOR_COMBAT = 3, ARMOR_SLOW = 0.1;   // research gear: never in storage, never sold or lost
// there is one suit: it is unavailable while the character who wore it is Missing (S.armorLost)
const armorFree = () => learned('armor') && !(S.armorLost && conds(S.armorLost).missing);
const armorFactor = carry => Object.values(carry || {}).includes(ARMOR) ? 1 + ARMOR_SLOW : 1;
const BREW_COMBAT = 3;        // Blasting Brew in an Alchemist's slot: +3 Combat (up to 10) for the trip
const CART_CUT = 5 * 60000;   // Expanded Cartography: time off the first expedition of the day
const CAMP_CUT = 5 * 60000;   // Campsite: time off a Chronicle
const PADDING_CHANCE = 0.05;  // Leather Padding: chance to avoid Injured
const INK_CHANCE = 0.5;       // Extra Ink: chance a Full Account brings back a Lore Fragment
const MAP_STAT = 1;           // Ashala's Map Enthusiast: +1 to all stats (up to 10) while she carries a Crude Map
const BERRY_CUT = 0.1;         // Highland Berries: time off an expedition
const PEPPER_COMBAT = 2;       // Ghost Pepper in a character's slot: +2 Combat (up to 10); eaten at the end, which leaves Itching
const SQUASH_STAMINA = 1;      // Banjo Squash in a character's slot: +1 Stamina (up to 10)
const SQUASH_CHANCE = 0.5;     // Banjo Squash: chance to ignore Injured
const PICO_INT = 1;            // Pico Berry in a character's slot: +1 Intelligence (up to 10)
const POTATO_COMBAT = 5;       // Potato used during an event: +5 Combat (up to 10) for that event
const EATEN = ['Ghost Pepper', 'Banjo Squash', 'Pico Berry'];   // foods a character eats from their own slot over a trip
const WINE_ODDS = 0.10;       // Bottle of Red Wine opened during an event: added to the risky option
const PEAR_PAY = 3;           // Blue Pear: Reefs for trading it away when the third option is chosen
const RESTOCK_COST = 5;       // Restock upgrade: what a restock of the Shop costs
const HARVEST_PER = 10;       // Ronan's Harvester: 1 Alchemical Ingredient per this many Reefs an expedition pays (rounded down)
const NET_USES = 2;           // Fishing Net: fish you can catch at the base per day
const DAY_FREE_BATH = 1;      // Bath House: free soaks per day
const BATH_PRICE = 5;         // Reefs for the first paid soak of a day; each one after costs 1 more

// ---- small helpers ----
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function now() { return Date.now(); }
function $(id) { return document.getElementById(id); }
function esc(s) { return String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }
function fmt(ms) { ms = Math.max(0, Math.ceil(ms / 1000)); const h = Math.floor(ms / 3600), m = Math.floor(ms / 60) % 60, s = ms % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); }
// how long a trip really takes: its length, made longer by Tired stacks and shorter by Energetic characters on the team.
// Expanded Cartography then takes time off the first one of the day, which can make it instant.
const cartReady = () => has('cartography') && S.firstTrip !== todayKey();
// Expanded Cartography, All-terrain Boots and Campsite take fixed time off after that
function cutTrip(len, ms) {
  const cut = (cartReady() ? CART_CUT : 0) + (has('boots') && len.id === 'short' ? 20000 : 0) + (has('campsite') && len.id === 'long' ? CAMP_CUT : 0);
  return cut ? Math.max(1, ms - cut) : ms;   // 1 ms = instant (0 would break the progress bar)
}
const soloCut = (team, ms) => soloist(team) ? Math.max(1, Math.round(ms / 2)) : ms;
function tripMs(len, team, carry) { return soloCut(team, cutTrip(len, Math.round(len.min * 60000 * timeFactor(team) * berryFactor(team, carry) * armorFactor(carry)))); }
// Highland Berries anywhere on the trip make it shorter (once, however many are carried). A Cursed character's top item has no effect
function berriesWork(team, carry) {
  const n = Object.values(carry || {}).filter(x => x === 'Highland Berries').length;
  return n > team.filter(id => conds(id).cursed && heldBy(carry, id)[0] === 'Highland Berries').length;
}
const berryFactor = (team, carry) => berriesWork(team, carry) ? 1 - BERRY_CUT : 1;
// how many events a trip of this length can have for this team: [fewest, most]
// Merchant Tales: one more event on a Campaign (added after Soloist has halved the number)
const taleEvents = len => has('tales') && len.id === 'mid' ? 1 : 0;
const eventRange = (len, team) => len.events.map(n => (soloist(team) ? Math.ceil(n / 2) : n) + taleEvents(len));
// base pay = length x difficulty, plus the travel upgrades
function basePay(len, dif, solo) {
  const n = Math.ceil(len.reefs * dif.reefs) + (len.id === 'long' && has('travel') ? 5 : 0) + (len.id === 'full' && has('advtravel') ? 15 : 0);
  return solo ? Math.floor(n / 2) : n;
}
function durText(ms) {
  if (ms < 1000) return 'Instant';
  const s = Math.round(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, sec = s % 60;
  return h ? h + ' hr' + (m ? ' ' + m + ' min' : '') + (sec ? ' ' + sec + ' s' : '') : m ? m + ' min' + (sec ? ' ' + sec + ' s' : '') : sec + ' s';
}
function names(team) { return team.map(id => CHARACTERS[id].short).join(' & '); }

// ---- save / load ----
// diff[loc] = the highest Difficulty unlocked at that location (only Difficulty 1 exists so far)
// cond[id] = when each condition ends (see CONDS). rest is no longer used.
// store = the items in storage (a list of names, at most storeMax()). pend = items waiting for room in storage.
function fresh() { return { v: 3, reefs: 0, rest: {}, cond: {}, store: START_ITEMS.slice(), pend: [], exp: null, trips: 0, last: null, diff: { [LOC_ID]: 1 }, bath: { day: '', n: 0 }, net: { day: '', n: 0 }, shop: { day: '', stock: [], sold: [] }, daily: '', boost: {}, tech: {}, up: {}, hardy: {}, mine: { last: 0 }, lib: { last: 0 }, ing: 0, lab: { last: 0 }, tonic: {}, rumor: 0, finds: { day: '', n: 0 }, fade: [], contract: { day: '', item: '', done: false }, restock: '', cnames: 1, visit: { day: todayKey(), who: null } }; }   // visit: nobody comes to the door the day a save is started
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && (s.v === 2 || s.v === 3)) {
      if (s.v === 2) {   // an older save: items were counted by name, and a trip in progress was laid out the old way (it is dropped)
        const store = []; for (const k in (s.items || {})) for (let i = 0; i < s.items[k]; i++) store.push(k);
        s.store = store.concat('Crude Map').slice(0, STORE_BASE); s.pend = []; delete s.items; s.exp = null; s.v = 3;
      }
      if (!s.cnames) renameEnergetic(s);
      renameLucky(s);
      if ((s.up || {}).packs) { s.tech = Object.assign({}, s.tech, { packs: true }); delete s.up.packs; }   // Bigger Packs was an upgrade before it moved to the Library
      const out = Object.assign(fresh(), s, { cnames: 1 }), ren = n => n === 'Map Fragment' ? 'Crude Map' : n;   // Map Fragment was renamed Crude Map
      out.store = out.store.map(ren); out.pend = out.pend.map(ren);
      if (out.exp) {   // a trip in progress that uses events which no longer exist is dropped
        const ids = [out.exp.live].concat(out.exp.end).filter(Boolean).reduce((a, ev) => a.concat([ev.id], ev.opts || []), []);
        if (ids.some(id => !EVENTS[id])) out.exp = null;
        else for (const k in (out.exp.carry || {})) out.exp.carry[k] = ren(out.exp.carry[k]);
      }
      return out;
    }
  } catch (e) { }
  return fresh();
}
// v0.30 renamed the Inspired condition to Energetic (Inspired now means something else), so older saves are converted
function renameEnergetic(s) {
  for (const id in (s.cond || {})) { const c = s.cond[id]; if (c.inspired) { c.energetic = c.inspired; delete c.inspired; } }
  for (const ev of ((s.exp || {}).end || [])) if (ev.res && ev.res.cond === 'inspired') ev.res.cond = 'energetic';
  for (const c of ((s.last || {}).conds || [])) if (c.cond === 'inspired') c.cond = 'energetic';
}
// Inspired became Lucky (stacking odds that last until a new day), so older saves are converted
function renameLucky(s) {
  for (const id in (s.cond || {})) { const c = s.cond[id]; if (c.inspired) { c.lucky = nextMidnight(); c.n = Object.assign(c.n || {}, { lucky: 1 }); delete c.inspired; } }
  for (const ev of ((s.exp || {}).end || [])) if (ev.res && ev.res.cond === 'inspired') ev.res.cond = 'lucky';
  for (const c of ((s.last || {}).conds || [])) if (c.cond === 'inspired') c.cond = 'lucky';
}
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
let S = load();
for (const t of TECH) if (t.joins && (S.tech || {})[t.id] && !CHAR_ORDER.includes(t.joins)) CHAR_ORDER.push(t.joins);   // Yann and Lukas stay in the group once researched
for (const id in (S.crew || {})) if (CHARACTERS[id] && !CHAR_ORDER.includes(id)) CHAR_ORDER.push(id);   // and so does anyone recruited by an event (S.crew)
// a character joins through an event
function recruit(id) { S.crew = S.crew || {}; S.crew[id] = true; if (!CHAR_ORDER.includes(id)) { CHAR_ORDER.push(id); initHW(id); } }
// ---- visitors: a character with `visits` may turn up at the front door each day (S.visit). Tapping them lets them in ----
const visitor = () => (S.visit && S.visit.who && !CHAR_ORDER.includes(S.visit.who) ? S.visit.who : null);
function ensureVisitor() {
  if (S.visit && S.visit.day === todayKey()) return;
  const who = Object.keys(CHARACTERS).find(id => CHARACTERS[id].visits && !CHAR_ORDER.includes(id) && Math.random() < CHARACTERS[id].visits);
  S.visit = { day: todayKey(), who: who || null }; save();
}
function welcomeVisitor() {
  const id = visitor(); if (!id) return;
  recruit(id); S.visit.who = null; save(); render(); showProfile(id);
  toast(CHARACTERS[id].short + ' has joined ' + GROUP + '!');
}
// An event as this trip sees it: one with `after` changes once that character is in the group. ev.met fixes the answer when the choice is made.
function eventOf(ev) {
  const E = EVENTS[ev.id], A = E.after;
  if (!A || !(ev.met != null ? ev.met : CHAR_ORDER.includes(A.who))) return E;
  return Object.assign({}, E, { text: A.text, choices: [E.choices[0], E.choices[1], A.special] });
}
// a Region with `tech` opens with that Library research; the others open up to S.diff
function unlockedDiffs(locId) { const top = (S.diff && S.diff[locId]) || 1; return LOCATIONS[locId].difficulties.filter(d => d.tech ? learned(d.tech) : d.level <= top); }
// put items into storage; whatever does not fit waits in S.pend until the player chooses what to throw away
function addItems(list) { for (const n of list) { if (fits(n)) S.store.push(n); else S.pend.push(n); } }

// ---- characters ----
function status(id) {
  if (S.exp && S.exp.team.includes(id)) return 'away';
  const c = conds(id);
  if (c.missing) return 'missing';
  if (c.injured) return 'resting';   // an injured character rests in bed
  return 'ready';
}
function statusText(id) {
  const st = status(id);
  if (st === 'away') return S.exp.done ? 'Back, waiting to report' : 'On expedition';
  if (st === 'missing') return 'Missing';
  if (st === 'resting') return '';   // the Injured condition chip already shows this
  return 'Ready';
}
// ---- conditions ----
// S.cond[id] = { injured|poisoned: when it ends, tired|ashamed|cheered|cursed|unlucky|lucky: until midnight,
//                energetic|bonded|itching|missing: FOREVER until something removes it, n: { condition: stacks, for those in STACKING } }
// A condition (or a day-long potion) that a character has while on an expedition lasts until that expedition ends.
const FOREVER = 8e15;
for (const id in S.cond) if (S.cond[id].cursed >= FOREVER) S.cond[id].cursed = nextMidnight();   // curses used to last until removed
const INJURY_MS = 60 * 60000;  // Injured: cannot go on an expedition. Each stack adds this much recovery time
const injuryMs = () => INJURY_MS * (has('salves') ? 0.95 : 1);   // Herbal Salves: 5% sooner
const MAX_STACKS = 3;          // most stacks of Injured, Energetic, Lucky or Unlucky one character can have
const MAX_TIRED = 3;           // most stacks of Tired one character can have
const STACKING = ['tired', 'injured', 'energetic', 'unlucky', 'lucky'];
const TIRED_STEP = 0.05;       // each Tired stack (on anyone on the team) makes an expedition 5% longer
const ENERGY_STEP = 0.05;      // each Energetic stack on the team makes the next expedition 5% shorter
const LUCKY_ODDS = 0.03;       // each Lucky stack on the team adds this to the risky option
const BONDED_NEEDED = 2;       // Bonded characters needed on a team for a second wind (one retry of a failed risky option each expedition)
const CHEER_CHARISMA = 1;      // Cheerful: +1 Charisma (up to 10) until the day ends
const ITCH_LOSS = 1;           // Itching: lose this much Charisma (never below 1) until a soak in the Bath House
// conditions an event gives the moment the choice is made, so they count for the events still to come on that trip
const NOW_CONDS = ['lucky', 'bonded', 'cheered', 'poisoned', 'cursed', 'unlucky'];
const POISON_LOSS = 2;        // Poisoned: lose this much Combat (never below 1)
const UNLUCKY_ODDS = 0.03;    // each Unlucky stack on the team takes this off the risky option
const ASHAMED_LOSS = 2;       // Ashamed: lose this much Charisma (never below 1)
const ROSE_CHARISMA = 3;       // Mutated Desert Rose held by a Herbalist: +3 Charisma (up to 10)
const FOOT_BONUS = 0.05;       // Rabbit's Foot: a tag bonus for the holder is this much bigger
// a stat before anything temporary: the character's own number plus any permanent Trophy boosts (S.boost[id][stat]), up to 10
function baseStat(id, k) { return Math.min(10, CHARACTERS[id].stats[k] + (((S.boost || {})[id] || {})[k] || 0) + (id === 'lukas' && k === 'stamina' && has('snack') ? 1 : 0)); }
// the Hardiness potion: +2 Stamina and +1 Combat until the day ends. S.tonic[id] = the day it was taken, so it cannot stack.
const forToday = (day, id) => !!day && (day === todayKey() || (onTrip(id) && day === dayKey(S.exp.start)));   // it lasts the whole trip
const onTrip = id => !!(S.exp && S.exp.team.includes(id));
const hasTonic = id => forToday((S.tonic || {})[id], id);
// Fin Transmutation: the Anphian tag on top of the character's own race, until a new day. S.fin[id] = the day it was taken.
const hasFin = id => forToday((S.fin || {})[id], id);
function tempTags(id, kind) { return kind === 'race' && hasFin(id) ? ['Anphian'] : []; }
const tonicBonus = (id, k) => !hasTonic(id) ? 0 : k === 'stamina' ? TONIC_STAMINA : k === 'combat' ? TONIC_COMBAT : 0;
const poisonMs = id => Math.max(5, (10 - Math.min(10, baseStat(id, 'stamina') + tonicBonus(id, 'stamina'))) * 10) * 60000;   // Poisoned: (10 - Stamina) x 10 minutes, at least 5
function nextMidnight() { const d = new Date(); d.setHours(24, 0, 0, 0); return +d; }
const CONDS = {
  tired: { name: 'Tired', cls: 'c-tired' },
  injured: { name: 'Injured', cls: 'c-injured' },
  poisoned: { name: 'Poisoned', cls: 'c-poisoned' },
  ashamed: { name: 'Ashamed', cls: 'c-ashamed' },
  energetic: { name: 'Energetic', cls: 'c-energetic', good: true },
  lucky: { name: 'Lucky', cls: 'c-inspired', good: true },
  bonded: { name: 'Bonded', cls: 'c-inspired', good: true },
  cheered: { name: 'Cheerful', cls: 'c-energetic', good: true },   // PLACEHOLDER name
  itching: { name: 'Itching', cls: 'c-ashamed' },
  cursed: { name: 'Cursed', cls: 'c-cursed' },
  unlucky: { name: 'Unlucky', cls: 'c-unlucky' },
  missing: { name: 'Missing', cls: 'c-missing' },
};
const COND_ORDER = ['missing', 'injured', 'poisoned', 'cursed', 'unlucky', 'ashamed', 'itching', 'tired', 'energetic', 'lucky', 'bonded', 'cheered'];
function condDesc(id, k) {
  return {
    tired: `Each stack on anyone in the team makes an expedition ${Math.round(TIRED_STEP * 100)}% longer. Up to ${MAX_TIRED} stacks per character. Finishing an expedition (excluding Surveys) gives 1 stack. Ends at the start of a new day.`,
    injured: `Cannot go on an expedition. Each stack adds ${has('salves') ? '57 min' : '1 hr'} of recovery (up to ${MAX_STACKS} stacks).`,
    poisoned: `Loses ${POISON_LOSS} Combat (never below 1). Wears off after ${poisonMs(id) / 60000} min (based on Stamina).`,
    ashamed: `-${ASHAMED_LOSS} Charisma (never below 1). Does not stack. Ends at the start of a new day.`,
    energetic: `Each stack on anyone in the team makes the next expedition ${Math.round(ENERGY_STEP * 100)}% shorter. Up to ${MAX_STACKS} stacks per character. All stacks are used up when the expedition sets out.`,
    lucky: `Each stack on anyone in the team adds ${Math.round(LUCKY_ODDS * 100)}% to the risky option of events. Up to ${MAX_STACKS} stacks per character. Ends at the start of a new day.`,
    bonded: `With ${BONDED_NEEDED} or more Bonded characters on a team, the first failed risky option of the expedition is tried once more. Wears off when the expedition ends. Gained at the last event, it lasts through the next expedition.`,
    cheered: `+${CHEER_CHARISMA} Charisma (up to 10). Does not stack. Ends at the start of a new day.`,
    itching: `Loses ${ITCH_LOSS} Charisma (never below 1) until a soak in the Bath House.`,
    cursed: 'Tags give no benefit, and the top item carried has no effect. Some events also hurt the Cursed. Ends at the start of a new day.',
    unlucky: `Each stack on anyone in the team takes ${Math.round(UNLUCKY_ODDS * 100)}% off the risky option of events. Up to ${MAX_STACKS} stacks per character. Ends at the start of a new day.`,
    missing: `Lost somewhere out there. Rescued after the next Chronicle${(S.tech || {}).packs ? ' or Full Account' : ''} expedition.`,
  }[k];
}
// the conditions a character has right now, as { name: ms left (or FOREVER) }.
// On an expedition, one that was still going when the team set out stays until the expedition ends.
function conds(id) {
  const c = S.cond[id] || {}, out = {}, since = onTrip(id) ? Math.min(S.exp.start, now()) : now();
  for (const k of COND_ORDER) if ((c[k] || 0) > since) out[k] = c[k] >= FOREVER ? FOREVER : Math.max(1, c[k] - now());
  // Burst of Energy: Energetic for as long as Ashala is not very Tired (it is not stored, so setting out does not use it up)
  if (id === 'ashala' && learned('burst') && (out.tired ? (c.n || {}).tired || 1 : 0) <= BURST_TIRED) out.energetic = FOREVER;
  return out;
}
// how many stacks of a condition a character has (0 if none)
function stacks(id, k) {
  if (!conds(id)[k]) return 0;
  if (!STACKING.includes(k)) return 1;
  const c = S.cond[id] || {}, max = k === 'tired' ? MAX_TIRED : MAX_STACKS;
  let n = (c.n || {})[k] || 1;
  // Burst of Energy is one stack of its own, on top of any gained the usual way
  if (k === 'energetic' && hasBurst(id)) n = 1 + (c.energetic ? (c.n || {}).energetic || 1 : 0);
  return Math.min(max, n);
}
function hasBurst(id) { return id === 'ashala' && learned('burst') && stacks(id, 'tired') <= BURST_TIRED; }
// a stat as it counts right now (Ashamed lowers Charisma)
function effStat(id, k) {
  let v = Math.min(10, baseStat(id, k) + tonicBonus(id, k));
  const e = S.exp, on = onTrip(id), held = on ? activeHeld(e, id) : [];
  // Map Enthusiast: +1 to every stat while the character carries a Crude Map that is not used up
  if (on && held.includes('Crude Map') &&(CHARACTERS[id].ability || {}).name === 'Map Enthusiast' && usable(e, 'Crude Map') > 0) v = Math.min(10, v + MAP_STAT);
  // foods from The Narrows, eaten from the character's own slot
  if (k === 'combat' && held.includes('Ghost Pepper')) v = Math.min(10, v + PEPPER_COMBAT);
  if (k === 'stamina' && held.includes('Banjo Squash')) v = Math.min(10, v + SQUASH_STAMINA);
  if (k === 'intelligence' && held.includes('Pico Berry')) v = Math.min(10, v + PICO_INT);
  // a Potato used on the event the team is facing now
  if (k === 'combat' && on && (((e.end || []).find(x => x.c === null) || {}).potato || []).includes(id)) v = Math.min(10, v + POTATO_COMBAT);
  // a Spear in the slot gives +2 Combat (up to 10)
  if (k === 'combat' && held.includes('Spear')) v = Math.min(10, v + SPEAR_COMBAT);
  // a Mutated Desert Rose in a Herbalist's slot gives +3 Charisma (up to 10) on the trip
  if (k === 'charisma' && held.includes('Mutated Desert Rose') && !conds(id).cursed && tagHolder([id], 'Herbalist')) v = Math.min(10, v + ROSE_CHARISMA);
  // a Scholar's Journal in the slot gives +2 Intelligence (up to 10)
  if (k === 'intelligence' && held.includes('Scholar\'s Journal')) v = Math.min(10, v + JOURNAL_INT);
  // a Blasting Brew in an Alchemist's slot gives +3 Combat (up to 10)
  if (k === 'combat' && held.includes('Blasting Brew') && !conds(id).cursed && tagHolder([id], 'Alchemist')) v = Math.min(10, v + BREW_COMBAT);
  if (k === 'combat' && held.includes(ARMOR)) v = Math.min(10, v + ARMOR_COMBAT);
  // a Lute in the slot gives +1 Charisma (up to 10)
  if (k === 'charisma' && held.includes('Lute')) v = Math.min(10, v + LUTE_CHARISMA);
  const c = conds(id);
  if (k === 'combat' && c.poisoned) return Math.max(1, v - POISON_LOSS);
  if (k !== 'charisma') return v;
  if (c.cheered) v = Math.min(10, v + CHEER_CHARISMA);
  const loss = (c.ashamed ? ASHAMED_LOSS : 0) + (c.itching ? ITCH_LOSS : 0) + (held.includes(CHARM) ? CHARM_LOSS : 0);
  return loss ? Math.max(1, v - loss) : v;
}
function condTime(k, ms) { return ms >= FOREVER ? '' : ['tired', 'ashamed', 'cheered', 'cursed', 'unlucky', 'lucky'].includes(k) ? ' · until tomorrow' : ' · ' + fmt(ms); }
function condsHTML(id, brief) {
  const c = conds(id), awayNow = S.exp && S.exp.team.includes(id);
  return Object.keys(c).map(k => { const n = stacks(id, k); return `<i class="cond ${CONDS[k].cls}" tabindex="0" data-tip="${esc(condDesc(id, k) + (k === 'energetic' && id === 'ashala' && learned('burst') ? ' The stack from Burst of Energy is not used up.' : ''))}">${CONDS[k].name}${n > 1 ? ' ×' + n : ''}${awayNow || (brief && ['tired', 'ashamed', 'cheered', 'cursed', 'unlucky', 'lucky'].includes(k)) ? '' : condTime(k, c[k])}</i>`; }).join('')
    + (hasTonic(id) ? `<i class="cond c-energetic" tabindex="0" data-tip="${esc('+' + TONIC_STAMINA + ' Stamina and +' + TONIC_COMBAT + ' Combat (up to 10). Wears off at the start of a new day. Does not stack.')}">Hardiness${awayNow || brief ? '' : ' · until tomorrow'}</i>` : '')
    + (hasFin(id) ? `<i class="cond c-energetic" tabindex="0" data-tip="${esc('Has the Anphian tag as well as their own race. Wears off at the start of a new day.')}">Fin Transmutation${awayNow || brief ? '' : ' · until tomorrow'}</i>` : '');
}
function giveCond(id, kind) {
  const c = S.cond[id] = S.cond[id] || {}; c.n = c.n || {};
  // Lucky or Unlucky that is only still going because of an expedition counts too, so a new stack adds to it
  const active = (c[kind] || 0) > now() || ((kind === 'unlucky' || kind === 'lucky') && onTrip(id) && !!conds(id)[kind]);
  if (kind === 'tired') { c.n.tired = active ? Math.min(MAX_TIRED, (c.n.tired || 1) + 1) : 1; c.tired = nextMidnight(); }
  else if (kind === 'injured') { c.n.injured = active ? Math.min(MAX_STACKS, (c.n.injured || 1) + 1) : 1; c.injured = Math.min(now() + MAX_STACKS * injuryMs(), (active ? c.injured : now()) + injuryMs()); }
  else if (kind === 'poisoned') c.poisoned = now() + poisonMs(id);
  else if (kind === 'unlucky' || kind === 'lucky') { c.n[kind] = active ? Math.min(MAX_STACKS, (c.n[kind] || 1) + 1) : 1; c[kind] = nextMidnight(); }
  else if (kind === 'energetic') { c.n.energetic = active ? Math.min(MAX_STACKS, (c.n.energetic || 1) + 1) : 1; c.energetic = FOREVER; }
  else if (['ashamed', 'cheered', 'cursed'].includes(kind)) c[kind] = nextMidnight();
  else c[kind] = FOREVER;   // bonded, itching, missing
}
// how much longer (+) or shorter (-) a team makes a trip, as a fraction: Tired stacks add, Energetic characters subtract
function timeFactor(team) {
  const t = team.reduce((s, id) => s + stacks(id, 'tired'), 0), i = team.reduce((s, id) => s + stacks(id, 'energetic'), 0);
  return Math.max(0.5, 1 + TIRED_STEP * t - ENERGY_STEP * i);
}
function tagHTML(k, v, hover) { return `<i class="tag t-${k}"${hover && k === 'race' && RACE_DESC[v] ?` tabindex="0" data-tip="${esc(RACE_DESC[v])}"` : ''}>${esc(v)}</i>`; }
function tagsHTML(id) { return TAG_KINDS.map(k => tagList(id, k).map(v => tagHTML(k, v)).join('')).join(''); }
function statsHTML(id) {
  return `<div class="stats">${STAT_KEYS.map(k => { const base = baseStat(id, k), v = effStat(id, k), cls = v < base ? 'low' : v > base ? 'high' : '';
    return `<div class="stat"><small>${STAT_LABELS[k]}</small><span class="pips">${Array.from({ length: 10 }, (_, i) => `<i${i < v ? ' class="on"' : ''}></i>`).join('')}</span><b${cls ? ` class="${cls}"` : ''}>${v}${cls ? ' <em>(' + base + ')</em>' : ''}</b></div>`; }).join('')}</div>`;
}

// =====================================================================
// EXPEDITIONS
// Everything is rolled when the team sets out (from a seed), and the clock is just "start time + elapsed".
// So the trip plays out the same whether the player watches, leaves, or closes the game.
// Events only happen at the end: they wait for the player (e.end; how many depends on the trip length), whether they watched the trip or not.
// What a choice leads to is worked out once, when it is made, and kept on the event (ev.res).
// =====================================================================
function lengthOf(e) { return LOCATIONS[e.loc].lengths.find(l => l.id === e.len); }
function diffOf(e) { return LOCATIONS[e.loc].difficulties.find(d => d.level === e.diff) || LOCATIONS[e.loc].difficulties[0]; }
function carriedNames(e) { return Object.values(e.carry || {}).filter(Boolean); }
// Carry slots: 'satchel', one per character (its id), and a second one ('<id>:2') for Pack Man
const slotsOf = id => (CHARACTERS[id].ability || {}).name === 'Pack Man' ? [id, id + ':2'] : [id];
const slotOwner = key => key.split(':')[0];
const heldBy = (carry, id) => slotsOf(id).map(k => (carry || {})[k]).filter(Boolean);   // what one character carries
// what a character carries that works: a Cursed character's top item has no effect.
// Research gear (ITEMS[x].gear, such as the Padded Armor) is never changed or taken by events, a curse included.
const isGear = n => !!(ITEMS[n] || {}).gear;
const activeHeld = (e, id) => heldBy(e.carry, id).filter((n, i) => i > 0 || isGear(n) || !conds(id).cursed);
// items of one kind the team can still use: what is left, minus any that a curse has switched off
const usable = (e, name) => Math.max(0, itemsLeft(e, name) - e.team.filter(id => conds(id).cursed && heldBy(e.carry, id)[0] === name).length);
// draw n different events from a list, rarer ones less often
function pickEvents(pool, n, r) {
  const left = pool.slice(), out = [], w = id => RARITY[EVENTS[id].rarity || 'common'].w;
  while (out.length < n && left.length) {
    let x = r() * left.reduce((s, id) => s + w(id), 0), i = 0;
    for (; i < left.length - 1; i++) { x -= w(left[i]); if (x < 0) break; }
    out.push(left.splice(i, 1)[0]);
  }
  return out;
}
function makeExp(team, lenId, diffLevel, carry, locId, test) {
  const loc = locId || LOC_ID, L = LOCATIONS[loc],len = L.lengths.find(l => l.id === lenId);
  const seed = (Math.random() * 4294967296) >>> 0, r = rng(seed);
  team = CHAR_ORDER.filter(id => team.includes(id));
  // conditions the team carries out: Tired stacks make the trip longer, Energetic characters make it shorter (and are used up)
  const factor = timeFactor(team);
  for (const id of team) if (S.cond[id]) { delete S.cond[id].energetic; if (S.cond[id].n) delete S.cond[id].n.energetic; }
  // the same number the Set out button showed (Energetic is used up above, so the factor from before is used)
  const berry = berriesWork(team, carry);
  const solo = soloist(team), dur = soloCut(team, cutTrip(len, Math.round(len.min * 60000 * factor * (berry ? 1 - BERRY_CUT : 1) * armorFactor(carry))));
  // events: the general ones for the location plus the ones for the chosen difficulty
  const dif = L.difficulties.find(d => d.level === (diffLevel || 1)) || L.difficulties[0];
  const pool = L.events.concat(dif.events || []);
  let nEnd = len.events[0] + Math.floor(r() * (len.events[1] - len.events[0] + 1));   // each trip length has its own range of events
  if (solo) nEnd = Math.ceil(nEnd / 2);   // Soloist
  nEnd += taleEvents(len);   // Merchant Tales
  const explored = !test && learned('explorer') && team.includes('lukas') && r() < EXPLORER_CHANCE;
  if (explored) nEnd++;
  const picks = pickEvents(pool, nEnd, r);
  // a lead (Grateful Town) gives one event an extra chance to turn up on this expedition, then it is gone
  if (S.lead && !test) {
    const want = S.lead.id;
    if (pool.includes(want) && !picks.includes(want) && r() < S.lead.add) picks[Math.floor(r() * picks.length)] = want;
    delete S.lead;
  }
  const mk = id => ({ id, roll: r(), a: team[Math.floor(r() * team.length)], c: null });
  const end = picks.map(mk);
  // one character talks to themselves; two have their own conversations; a team of three uses the conversations of two of them
  let set = team[0];
  if (team.length > 1) {
    const prs = []; for (let i = 0; i < team.length; i++) for (let j = i + 1; j < team.length; j++) prs.push(team[i] + '+' + team[j]);
    set = prs[Math.floor(r() * prs.length)];
    if (set === 'johr+ashala') set = 'pair';
  }
  const pl = convoList(set);
  const order = pickOrder(pl.length, r);
  const talk = [];
  for (let j = 0; j < len.talks && j < order.length; j++) {
    const span = pl[order[j]].length * LINE_GAP;
    const t = Math.round(6000 + (dur - 6000) * j / len.talks + r() * 4000);
    if (t + span < dur - 2000 && !talk.some(k => Math.abs(k.t - t) < span + 2000)) talk.push({ t, set, i: order[j] });
  }
  const e = { loc, len: lenId, diff: diffLevel || 1, team, start: now(), dur, seed, end, talk, carry: carry || {}, done: false, factor, solo, explored, berry };
  // spare events: a Merchant-Caravan style result adds one of these right after itself
  e.bonus = pickEvents(pool.filter(x => !picks.includes(x)), 2, r).map(mk);
  return e;
}
function pickOrder(n, r) { const a = Array.from({ length: n }, (_, i) => i); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function elapsed(e) { return Math.min(now() - e.start, e.dur); }
// ---- requirements ----
// A requirement is text like "Herbalist + Highest Stamina 5+" (the same notation as the planner sheet). Parts are joined with " + " and all must be met.
//   tag:                 "Herbalist"                    someone on the team has the tag (Cursed characters' tags do not count)
//   highest stat:        "Highest Stamina 5+"           the team member with the most of that stat has at least 5
//   average stat:        "Average Charisma 4+"          the team's average of that stat is at least 4
//   a tagged one's stat: "Cartographer Intelligence 5+" the character with that tag has at least 5
//   one with two stats:  "Intelligence 5+ and Stamina 4+"  a single character has both
//   item:                "Crude Map" or "Crude Map (used up)"   the team carries it (and it is spent if "used up")
const STAT_WORDS = STAT_KEYS.map(k => STAT_LABELS[k]).join('|');
function parseReq(text) {
  return String(text || '').split(' + ').map(s => s.trim()).filter(Boolean).map(s => {
    let m;
    if ((m = s.match(/^(.+?)\s*\(used up\)$/i)) && ITEMS[m[1].trim()]) return { kind: 'item', item: m[1].trim(), used: true, text: s };
    if (ITEMS[s]) return { kind: 'item', item: s, used: false, text: s };
    // "Alchemist holding Acidic Concoction": the character with the tag carries the item in their own slot ("(used up)" spends it)
    if ((m = s.match(/^(.+?)\s+holding\s+(?:an?\s+)?(.+?)(\s*\(used up\))?$/i)) && ITEMS[m[2].trim()]) return { kind: 'holding', tag: m[1].trim(), item: m[2].trim(), used: !!m[3], text: s };
    // "Intelligence 5+ and Stamina 4+": one character on the team has all of them
    const one = new RegExp('^(' + STAT_WORDS + ')\\s+(\\d+)\\+$', 'i'), both = s.split(' and ').map(x => x.trim().match(one));
    if (both.length > 1 && both.every(Boolean)) return { kind: 'stats', all: both.map(x => ({ stat: x[1].toLowerCase(), min: +x[2] })), text: s };
    // "Combat 3+": a character on the team with at least that much of the stat
    if ((m = s.match(new RegExp('^(' + STAT_WORDS + ')\\s+(\\d+)\\+$', 'i')))) return { kind: 'stat', stat: m[1].toLowerCase(), min: +m[2], text: s };
    if ((m = s.match(new RegExp('^(Highest|Average)\\s+(' + STAT_WORDS + ')\\s+(\\d+)\\+$', 'i')))) return { kind: m[1].toLowerCase() === 'highest' ? 'high' : 'avg', stat: m[2].toLowerCase(), min: +m[3], text: s };
    if ((m = s.match(new RegExp('^(.+?)\\s+(' + STAT_WORDS + ')\\s+(\\d+)\\+$', 'i')))) return { kind: 'tagstat', tag: m[1].trim(), stat: m[2].toLowerCase(), min: +m[3], text: s };
    return { kind: 'tag', tag: s, text: s };
  });
}
// items of one kind the team still has: carried, minus ones used up by requirements or lost, minus Crude Maps spent on rerolls
function itemsLeft(e, name) {
  let n = carriedNames(e).filter(x => x === name).length;
  for (const ev of e.end || []) {
    n += (ev.saved || []).filter(x => x === name).length;   // Conservation: spent below, but kept after all
    if (name === 'Crude Map' && ev.rerolled && !ev.byJournal) n--;
    if (name === 'Bottle of Red Wine' && ev.wine) n--;
    if (name === 'Potato') n -= (ev.potato || []).length;
    if (ev.c === null) continue;
    if (ev.res && ev.res.lost === name) n--;   // an event made the team lose one of these
    if (name === 'Blue Pear' && ev.res && ev.res.pear) n--;
    const ch = eventOf(ev).choices[ev.c];
    if (ch.need) for (const p of parseReq(ch.need)) if ((p.kind === 'item' || p.kind === 'holding') && p.used && p.item === name) n--;
  }
  return n;
}
// Conservation: when an item Ronan holds is about to be used up or lost, he may keep it after all
const conserves = (e, name) => learned('conserve') && e.team.includes('ronan') && heldBy(e.carry, 'ronan').includes(name) && Math.random() < CONSERVE_CHANCE;
const savedText = n => 'Conservation: Ronan keeps the ' + n + '.';
// Does the team meet every part? Returns the characters that met the tag-like parts (for {t} and {u}), or null if something is not met.
// `team` is the team whose tags count (Cursed characters left out). Stats and held items are checked on the whole trip team, e.team.
function needHolders(team, need, e, tagged, ex) {
  ex = ex || [];   // characters already claimed by another odds bonus of a stat kind
  e = e || S.exp || { team, carry: {} };
  // who could fill one part (null = the part needs no particular character and is met; [] = not met)
  const fits = p => {
    if (p.kind === 'tag') return team.filter(id => tagHolder([id], p.tag));
    if (p.kind === 'tagstat') return team.filter(id => tagHolder([id], p.tag) && effStat(id, p.stat) >= p.min);
    if (p.kind === 'stat') return e.team.filter(id => !ex.includes(id) && effStat(id, p.stat) >= p.min);
    if (p.kind === 'stats') return e.team.filter(id => !ex.includes(id) && p.all.every(x => effStat(id, x.stat) >= x.min));
    if (p.kind === 'holding') return (p.tag === 'Character' ? e.team : team).filter(id => (p.tag === 'Character' || tagHolder([id], p.tag)) && activeHeld(e, id).includes(p.item) && usable(e, p.item) > 0);
    if (p.kind === 'avg') return e.team.reduce((s, id) => s + effStat(id, p.stat), 0) / e.team.length >= p.min ? null : [];
    if (p.kind === 'item') return usable(e, p.item) > 0 ? null : [];
    return null;
  };
  const parts = parseReq(need);
  // Give each part its own character, trying others if the first choice leaves a later part with nobody
  const fill = (n, used, own) => {
    if (n === parts.length) return { used, own };
    const p = parts[n];
    if (p.kind === 'high') {
      const best = e.team.slice().sort((a, b) => effStat(b, p.stat) - effStat(a, p.stat))[0];
      return best && effStat(best, p.stat) >= p.min ? fill(n + 1, used.concat(best), own) : null;
    }
    const list = fits(p);
    if (list === null) return fill(n + 1, used, own);
    for (const h of list) {
      if (used.includes(h)) continue;
      const found = fill(n + 1, used.concat(h), own.concat(h));
      if (found) return found;
    }
    return null;
  };
  const found = fill(0, [], []);
  if (!found) return null;
  if (tagged) tagged.push(...found.own);
  return found.used;
}
// Cursed characters get nothing from their tags. This is the team whose tags count right now
// (a curse from an event applies the moment that choice is made).
function tagTeam(e) { return e.team.filter(id => !conds(id).cursed); }
function choicesFor(ev, team) { return eventOf(ev).choices.map((ch, i) => ({ i, ch, locked: !!ch.need && !needHolders(team, ch.need) })); }
// chance of success of a risky option: the tier's chance plus every bonus that applies
function riskInfo(ch, team, e, ev) {
  const tier = RISK_TIERS[ch.risk.tier]; let chance = tier.chance; const active = [];
  // bonuses like "Combat 3+" and "Combat 5+" each need a different fighter: the strictest is given its character first
  const claim = new Map(), taken = [];
  const isStat = m => parseReq(m.need).some(p => p.kind === 'stat');
  for (const m of (ch.risk.mods || []).filter(isStat).sort((a, b) => Math.max(...parseReq(b.need).map(p => p.min || 0)) - Math.max(...parseReq(a.need).map(p => p.min || 0)))) {
    const tg = []; if (needHolders(team, m.need, e || S.exp, tg, taken)) { claim.set(m, tg); taken.push(...tg); }
  }
  const tags = [];
  for (const m of ch.risk.mods || []) {
    const tagged = [];
    if (isStat(m)) { if (!claim.has(m)) continue; tagged.push(...claim.get(m)); }
    else if (!needHolders(team, m.need, e || S.exp, tagged)) continue;
    for (const id of tagged) if (!tags.includes(id)) tags.push(id);
    chance += m.add; active.push(m);
    // a Rabbit's Foot in the slot of the character whose tag gives the bonus makes the bonus 5% bigger
    const lucky = tagged.find(id => activeHeld(e || S.exp, id).includes("Rabbit's Foot"));
    if (lucky) { chance += FOOT_BONUS; active.push({ add: FOOT_BONUS, need: "Rabbit's Foot", note: CHARACTERS[lucky].short + "'s lucky charm" }); }
  }
  // each character holding a Mystic Charm adds to the odds
  for (const id of (e || S.exp).team) if (activeHeld(e || S.exp, id).includes(CHARM)) { chance += CHARM_ODDS; active.push({ add: CHARM_ODDS, need: CHARM, note: 'alters ' + CHARACTERS[id].short + "'s luck" }); }
  // each Lucky stack adds some. It is not a tag, so the whole trip team counts (Cursed or not).
  for (const id of (e || S.exp).team) { const n = stacks(id, 'lucky'); if (n) { chance += LUCKY_ODDS * n; active.push({ add: LUCKY_ODDS * n, need: n > 1 ? 'Lucky ×' + n : 'Lucky', note: CHARACTERS[id].short + ' has fortune on their side' }); } }
  // each Unlucky character takes some off
  for (const id of (e || S.exp).team) { const n = stacks(id, 'unlucky'); if (n) { chance -= UNLUCKY_ODDS * n; active.push({ add: -UNLUCKY_ODDS * n, need: n > 1 ? 'Unlucky ×' + n : 'Unlucky', note: CHARACTERS[id].short + ' is having no luck' }); } }
  // Lucky Charm: Lukas helps with the first event of the expedition
  const E = e || S.exp;
  if (has('charm') && E.team.includes('lukas') && E.end && E.end.every(x => x.c === null)) { chance += 0.05; active.push({ add: 0.05, need: 'Lucky Charm', note: 'Lukas brought his charm' }); }
  if (ev && ev.wine) { chance += WINE_ODDS; active.push({ add: WINE_ODDS, need: 'Bottle of Red Wine', note: 'a moment of triumph' }); }
  if (ev && ev.amber) { chance += AMBER_ODDS; active.push({ add: AMBER_ODDS, need: 'Amber Mage', note: 'Ulnora draws on her amber' }); }
  return { chance: Math.min(0.95, Math.max(0.05, chance)), base: tier.chance, active, tier, tags };
}
// what a character loses to an event: what they carry, or else what is in the satchel (null if there is nothing left to lose)
function lostItem(e, ev) { return heldBy(e.carry, ev.a).concat((e.carry || {}).satchel, (e.carry || {}).rations).find(n => n && !isGear(n) && itemsLeft(e, n) > 0) || null; }
// ---- Coreek's Resilient Traveler: a 50% chance to ignore any negative condition she would gain ----
const resists = (id, cond) => !!CONDS[cond] && !CONDS[cond].good && (CHARACTERS[id].ability || {}).name === 'Resilient Traveler' && Math.random() < 0.5;
// ---- Ulnora's Amber Mage: Alchemical Ingredients spent on an event add to its risky option (once per event) ----
const AMBER_COST = 5, AMBER_ODDS = 0.10;
const amberHere = e => e.team.some(id => (CHARACTERS[id].ability || {}).name === 'Amber Mage');
// ---- Bonded: a second wind, once each expedition ----
const windReady = e => !e.winded && e.team.filter(id => conds(id).bonded).length >= BONDED_NEEDED;
// Work out what choice i leads to. Called once, before the choice is recorded (so an item it uses up still counts),
// and the answer is stored on the event: nothing that changes later can alter it.
//   {t} and {u} = the characters that met the requirement, or (risky) the ones who earned its active bonuses; the rest fall back to {a}, then the others
//   targets = who gets the condition: everyone ('all'), the first two named ('tu'), the first named ('t'), or {a}
function resolve(e, ev, i) {
  const team = tagTeam(e), ch = eventOf(ev).choices[i];
  let o, hs = [], wind = false;
  if (ch.risk) {
    const ri = riskInfo(ch, team, e, ev);
    let ok = ev.roll < ri.chance;
    // a Bonded team tries a failed risky option once more (ev.roll2 is only set by dev mode's forced rolls)
    if (!ok && windReady(e)) { wind = true; ok = (ev.roll2 !== undefined ? ev.roll2 : Math.random()) < ri.chance; }
    o = Object.assign({ ok }, ok ? ch.risk.ok : ch.risk.bad); hs = ri.tags;
  } else {
    o = Object.assign({ ok: true }, ch.out);
    if (ch.need) hs = needHolders(team, ch.need, e) || [];
  }
  // a character traveling alone cannot go missing
  if (o.cond === 'missing' && e.team.length === 1) { delete o.cond; o.text = o.soloText || o.text; }
  if (o.perChar && o.reefs) o.reefs *= e.team.length;   // paid once for every character on the trip
  if (o.loseItem) { const lost = lostItem(e, ev); if (lost) { o.lost = lost; delete o.reefs; } }   // the reefs only apply when there is nothing to lose

  const a = CHARACTERS[ev.a].short, other = e.team.find(id => id !== ev.a), b = other ? CHARACTERS[other].short : a;
  const name = n => hs[n] ? CHARACTERS[hs[n]].short : (ch.risk && n === 1 ? b : a);
  const fill = s => (s || '').replace(/\{a\}/g, a).replace(/\{b\}/g, b).replace(/\{t\}/g, name(0)).replace(/\{u\}/g, name(1));
  let text = fill(o.text);

  const order = hs.concat([ev.a], e.team.filter(id => id !== ev.a)).filter((id, n, arr) => arr.indexOf(id) === n);
  const shrugged = [];   // negative conditions ignored by Resilient Traveler
  const shrugs = (id, cond) => cond === 'missing' && activeHeld(e, id).includes(COMPASS) ? (shrugged.push({ id, cond, by: COMPASS }), true)
    : resists(id, cond) ? (shrugged.push({ id, cond }), true)
    : cond === 'injured' && activeHeld(e, id).includes('Banjo Squash') && Math.random() < SQUASH_CHANCE ? (shrugged.push({ id, cond, by: 'Banjo Squash' }), true)
    : cond === 'injured' && has('padding') && Math.random() < PADDING_CHANCE ? (shrugged.push({ id, cond, by: 'Leather Padding' }), true) : false;
  const targets = (!o.cond ? [] : o.who === 'all' ? e.team.slice() : o.who === 'tu' ? order.slice(0, 2) : o.who === 't' ? [order[0]] : [ev.a]).filter(id => !shrugs(id, o.cond));
  // nobody ends up Missing (a Sun Compass): tell it the way a lone traveler's story goes, which ends with them back
  if (o.cond === 'missing' && !targets.length && o.soloText) text = fill(o.soloText);
  if (wind) text = 'At first it goes wrong, but the team pulls together and tries again. ' + text;
  // some events hurt anyone who is Cursed (including a curse picked up earlier on this expedition)
  let hurt = [], more = '';
  const CH = eventOf(ev).cursedHurt;
  if (CH && CH.choices.includes(i)) {
    hurt = e.team.filter(id => conds(id).cursed).filter(id => !shrugs(id, 'injured'));
    if (hurt.length) more = ' ' + CH.text.replace(/\{c\}/g, names(hurt));
  }
  // a Blue Pear is traded away when the third option is chosen
  const pear = i === 2 && usable(e, 'Blue Pear') > 0;
  if (pear) o.reefs = (o.reefs || 0) + PEAR_PAY;
  return { wind, times: o.times, pear, hurt, shrugged, amber: i === 1 && ev.amber ? AMBER_COST : 0,lead: o.lead, ok: o.ok, text: text + more, reefs: o.reefs, ing: o.ing, item: o.item, cond: o.cond, targets, extra: o.extra, noTired: o.noTired, lost: o.lost, recruit: o.recruit };
}
function chooseEvent(ev, i) {
  const e = S.exp; if (!e || ev.c !== null) return;
  if (EVENTS[ev.id].after) ev.met = CHAR_ORDER.includes(EVENTS[ev.id].after.who);
  // the Alchemical Ingredients set aside for Amber Mage are only spent if the risky option is taken
  if (ev.amber) ev.amber = i === 1 && S.ing >= AMBER_COST;
  ev.res = resolve(e, ev, i);
  if (ev.res.wind) e.winded = true;
  // Conservation: anything this choice uses up or takes may stay with Ronan
  const spent = [], need = eventOf(ev).choices[i].need;
  if (need) for (const p of parseReq(need)) if (p.used && (p.kind === 'item' || p.kind === 'holding')) spent.push(p.item);
  if (ev.res.pear) spent.push('Blue Pear');
  const kept = spent.filter(n => conserves(e, n));
  if (ev.res.lost && ev.a === 'ronan' && conserves(e, ev.res.lost)) { kept.push(ev.res.lost); delete ev.res.lost; }
  ev.c = i;
  if (kept.length) { ev.saved = (ev.saved || []).concat(kept.filter(n => spent.includes(n))); ev.res.kept = kept; }
  S.ing -= ev.res.amber;
  // some conditions count at once, for the events after this one
  if (NOW_CONDS.includes(ev.res.cond)) {
    ev.res.before = {};   // how they were, in case Ulnora's Ward cancels this
    for (const id of ev.res.targets) { ev.res.before[id] = JSON.parse(JSON.stringify(S.cond[id] || {})); giveCond(id, ev.res.cond); }
  }
  // a result can add one more event right after this one
  if (ev.res.extra) {
    const k = (e.bonus || []).findIndex(b => !e.end.some(x => x.id === b.id));   // a reroll may already have brought a spare onto the trip
    if (k >= 0) e.end.splice(e.end.indexOf(ev) + 1, 0, e.bonus.splice(k, 1)[0]);
  }
  save();
}
// A Bottle of Red Wine adds to the odds of one event, and one random character gains Tired
function openWine(ev) {
  const e = S.exp; if (!e || ev.c !== null || ev.wine || usable(e, 'Bottle of Red Wine') < 1) return false;
  ev.wine = true;
  if (conserves(e, 'Bottle of Red Wine')) { ev.saved = (ev.saved || []).concat('Bottle of Red Wine'); toast(savedText('Bottle of Red Wine')); }
  ev.tipsy = e.team[Math.floor(Math.random() * e.team.length)];
  ev.steady = resists(ev.tipsy, 'tired');
  if (!ev.steady) giveCond(ev.tipsy, 'tired');
  save(); renderLive(true);
  return true;
}
// A Potato: whoever holds it in their own slot can use it for +5 Combat on one event. It is used up (Conservation may keep it)
function potatoReady(e, id) {
  const used = e.end.reduce((n, x) => n + ((x.potato || []).includes(id) && !(x.potatoKept || []).includes(id) ? 1 : 0), 0);
  return activeHeld(e, id).filter(n => n === 'Potato').length > used && usable(e, 'Potato') > 0;
}
function usePotato(ev, id) {
  const e = S.exp; if (!e || ev.c !== null || (ev.potato || []).includes(id) || !potatoReady(e, id)) return false;
  const keep = id === 'ronan' && conserves(e, 'Potato');
  ev.potato = (ev.potato || []).concat(id);
  if (keep) { ev.potatoKept = (ev.potatoKept || []).concat(id); ev.saved = (ev.saved || []).concat('Potato'); toast(savedText('Potato')); }
  save(); renderLive(true);
  return true;
}
// A Crude Map swaps the event the team is facing for a different one (once per event). The map is used up.
// The Expedition Journal upgrade does the same without a map, once each expedition.
const journalReady = e => has('journal') && !e.journalUsed;
function rerollEvent(ev, byJournal) {
  const e = S.exp; if (!e || ev.c !== null || ev.rerolled || (byJournal ? !journalReady(e) : usable(e, 'Crude Map') < 1)) return false;
  const pool = LOCATIONS[e.loc].events.concat(diffOf(e).events || []);
  // prefer an event this trip has not used; if there is none left, one that is not already in the list
  const seen = e.end.concat(e.bonus || []).reduce((l, x) => l.concat(x.id, x.was || []), []);
  let left = pool.filter(id => !seen.includes(id));
  if (!left.length) left = pool.filter(id => !e.end.some(x => x.id === id));
  if (!left.length) left = pool.filter(id => id !== ev.id);
  const id = pickEvents(left, 1, rng((e.seed + 7919 * (e.end.indexOf(ev) + 1)) >>> 0))[0];
  if (!id) return false;
  ev.was = ev.id; ev.id = id; ev.rerolled = true;
  if (byJournal) { ev.byJournal = true; e.journalUsed = true; }
  else if (conserves(e, 'Crude Map')) { ev.saved = (ev.saved || []).concat('Crude Map'); toast(savedText('Crude Map')); }
  save();
  return true;
}
// A trip saved by v0.23 or earlier can hold a mid-trip event, and decided events with no stored result
function upgradeTrip() {
  const e = S.exp; if (!e) return;
  if (e.live && e.live.c !== null && !e.live.missed) e.end.unshift(e.live);
  delete e.live;
  for (const ev of e.end) if (ev.two) { ev.rerolled = true; delete ev.two; }
  const old = e.end.filter(ev => ev.c !== null && !ev.res).map(ev => [ev, ev.c]);
  for (const [ev] of old) ev.c = null;
  for (const [ev, i] of old) { ev.res = resolve(e, ev, i); ev.c = i; }
  save();
}
// Ward: Ulnora cancels a failed event, once each expedition
const harmful = o => !o.ok && !o.warded && !!((o.cond && !CONDS[o.cond].good && (o.targets || []).length) || o.reefs < 0 || o.ing < 0 || o.lost || (o.hurt || []).length);
const wardHere = (e, o) => learned('ward') && e.team.includes('ulnora') && !e.warded && harmful(o);
function useWard(ev) {
  const e = S.exp, o = ev.res; if (!e || !wardHere(e, o) || S.ing < WARD_COST) return;
  S.ing -= WARD_COST; e.warded = true; o.warded = true;
  if (o.cond && !CONDS[o.cond].good) {
    for (const id in (o.before || {})) S.cond[id] = o.before[id];   // conditions given at once are taken back
    delete o.cond; o.targets = [];
  }
  if (o.reefs < 0) delete o.reefs;
  if (o.ing < 0) delete o.ing;
  delete o.lost; o.hurt = [];
  save();
}
function lootText(o) {
  const bits = [];
  if (o.reefs) bits.push(`${icon('reefs')}${o.reefs > 0 ? '+' : '-'}${Math.abs(o.reefs)} ${Math.abs(o.reefs) === 1 ? 'Reef' : 'Reefs'}`);
  if (o.ing) bits.push(`${icon('ingredients')}+${o.ing} Alchemical Ingredients`);
  if (o.item) bits.push(`${icon(o.item)}+1 ${o.item}`);
  if (o.lost) bits.push(`${icon(o.lost)}-1 ${o.lost}`);
  if (o.pear) bits.push(`${icon('Blue Pear')}-1 Blue Pear (traded)`);
  if (o.cond && (!o.targets || o.targets.length)) bits.push(`${icon('rest')}${CONDS[o.cond].name}${o.times > 1 ? ' ×' + o.times : ''}`);
  if (o.wind) bits.push(`${icon('rest')}Second wind (Bonded): tried once more`);
  for (const s of o.shrugged || []) bits.push(`${icon('rest')}${CHARACTERS[s.id].short} ignored ${CONDS[s.cond].name} (${s.by || 'Resilient Traveler'})`);
  if (o.amber) bits.push(`${icon('ingredients')}-${o.amber} Alchemical Ingredients (Amber Mage)`);
  if (o.hurt && o.hurt.length) bits.push(`${icon('rest')}Injured (Cursed): ${names(o.hurt)}`);
  if (o.lead) bits.push(`${EVENTS[o.lead.id].title} is more likely on the next expedition`);
  if (o.extra) bits.push('One more event ahead');
  if (o.noTired) bits.push('No one will be Tired after this expedition');
  if (o.recruit) bits.push(CHARACTERS[o.recruit].short + ' will join ' + GROUP);
  for (const n of o.kept || []) bits.push(`${icon(n)}${savedText(n)}`);
  if (o.warded) bits.push(`${icon('ingredients')}-${WARD_COST} Alchemical Ingredients: Ulnora's Ward cancels the failure`);
  return bits.join(' · ');
}
// everything gained from the events decided so far on this trip
function tally(e) {
  const T = { reefs: 0, ing: 0, conds: [], items: {}, noTired: false };
  for (const ev of e.end) {
    if (ev.c === null) continue;
    const o = ev.res;
    T.reefs += o.reefs || 0;
    T.ing += o.ing || 0;
    if (o.item) T.items[o.item] = (T.items[o.item] || 0) + 1;
    if (o.noTired) T.noTired = true;
    const from = e.end.indexOf(ev);
    if (o.cond) for (const id of o.targets) for (let n = 0; n < (o.times || 1); n++) T.conds.push({ id, cond: o.cond, from });
    for (const id of o.hurt || []) T.conds.push({ id, cond: 'injured', from });
  }
  return T;
}
// the conversations for a set of speakers. A pair with none written uses each one's solo lines; a character with no lines at all just stays quiet.
function convoList(set) {
  if (set === 'pair') return DIALOGUE.pair;
  // the two names can come in either order, depending on who joined first
  return DIALOGUE.pairs[set] || DIALOGUE.pairs[set.split('+').reverse().join('+')] || set.split('+').reduce((l, id) => l.concat(DIALOGUE.solo[id] || []), []);
}
// (the remainder keeps a trip that set out before new lines were written from asking for one that is not there)
function convo(k) { const l = convoList(k.set); return l[k.i % l.length] || []; }
// The story log up to a moment in the trip. The events at the end only appear once they have been decided.
function buildLog(e, upTo) {
  const L = LOCATIONS[e.loc], out = [];
  out.push({ t: 0, kind: 'note', text: `${names(e.team)} set${e.team.length > 1 ? '' : 's'} out from Seneo, heading for the ${L.name}.` });
  for (const k of e.talk) convo(k).forEach(([who, text], n) => out.push({ t: k.t + n * LINE_GAP, kind: 'say', who, text }));
  if (upTo >= e.dur) out.push({ t: e.dur, kind: 'note', text: 'The team turns for home.' });
  e.end.forEach((ev, i) => {
    if (ev.c === null) return;
    const E = eventOf(ev), o = ev.res;
    out.push({ t: e.dur + 1 + i * 2, kind: 'event', title: E.title, text: E.text });
    out.push({ t: e.dur + 2 + i * 2, kind: 'result', choice: E.choices[ev.c].label, text: o.text, loot: lootText(o), bad: !o.ok });
  });
  return out.filter(x => x.t <= upTo).sort((a, b) => a.t - b.t);
}
function logHTML(list) {
  return list.map(x => {
    const ts = `<span class="ts">${fmt(Math.min(x.t, 1e9))}</span>`;
    if (x.kind === 'say') return `<p class="l-say">${ts}<b class="who-${x.who}">${CHARACTERS[x.who].short}:</b> ${esc(x.text)}</p>`;
    if (x.kind === 'event') return `<p class="l-event">${ts}<b>${esc(x.title)}.</b> ${esc(x.text)}</p>`;
    if (x.kind === 'result') return `<p class="l-result${x.bad ? ' bad' : ''}">${ts}<i>${esc(x.choice)}.</i> ${esc(x.text)}${x.loot ? `<span class="loot">${x.loot}</span>` : ''}</p>`;
    return `<p class="l-note">${ts}${esc(x.text)}</p>`;
  }).join('');
}

// The events at the end, one after another
function nextEnd() {
  const e = S.exp; if (!e) return;
  const i = e.end.findIndex(ev => ev.c === null);
  if (i < 0) { finishTrip(); return; }
  openEvent(e.end[i], i);
}
// Bring the team home: pay out, then show the report
function finishTrip() {
  const e = S.exp; if (!e) return;
  const len = lengthOf(e), dif = diffOf(e), T = tally(e);
  // Yann's Hardy: the first time each day he would be Injured, he is not
  // (every stack from that one event is shrugged off)
  const hardy = [], spared = {};
  T.conds = T.conds.filter(c => {
    if (c.cond !== 'injured' || (CHARACTERS[c.id].ability || {}).name !== 'Hardy') return true;
    if (spared[c.id] === c.from) return false;
    if (S.hardy[c.id] === todayKey()) return true;
    S.hardy[c.id] = todayKey(); spared[c.id] = c.from; hardy.push(c.id); return false;
  });

  // base pay = what the team earns if nobody ever chooses (see basePay); choices add or remove whole reefs, so it can be lost too
  const base = basePay(len, dif, e.solo);
  // Trader's Bag: Reefs for the events faced. Only one bag counts, however many are carried
  const trader = usable(e, TBAG) > 0 ? Math.floor(e.end.length / TBAG_PER) : 0;
  const total = Math.max(0, base + T.reefs) + trader;
  // carried items come home with the team, except the ones that were used up (a Crude Map that gave a choice of two events, or was used by an event)
  const spentNames = {};
  for (const n of new Set(carriedNames(e))) spentNames[n] = carriedNames(e).filter(x => x === n).length - itemsLeft(e, n);
  const back = [];
  for (const n of carriedNames(e)) { if (n === ARMOR) continue; if (spentNames[n] > 0) { spentNames[n]--; continue; } back.push(n); }
  // who comes home Tired. A Pillow in a character's slot takes the Tired away and is used up.
  const missing = id => T.conds.some(c => c.id === id && c.cond === 'missing'), tired = [], pillowed = [], steady = [];
  // everything Resilient Traveler ignored on this trip, for the report
  const shrugged = e.end.reduce((l, ev) => l.concat((ev.res && ev.res.shrugged) || [], ev.wine && ev.steady ? [{ id: ev.tipsy, cond: 'tired' }] : []), []);
  // Olives: Syana Empire characters may resist Tired. One portion is eaten either way.
  const olives = usable(e, 'Olives') > 0 ? back.indexOf('Olives') : -1, resisted = [];
  const kept = [];   // items Conservation saved at the very end
  if (olives >= 0) { if (conserves(e, 'Olives')) kept.push('Olives'); else back.splice(olives, 1); }
  // Highland Berries are eaten if they shortened the trip
  const berries = e.berry ? back.indexOf('Highland Berries') : -1;
  if (berries >= 0) { if (conserves(e, 'Highland Berries')) kept.push('Highland Berries'); else back.splice(berries, 1); }
  // foods in a character's own slot are eaten over the trip; a Ghost Pepper leaves them Itching
  const itching = [];
  for (const id of e.team) for (const n of EATEN) {
    const p = activeHeld(e, id).includes(n) ? back.indexOf(n) : -1; if (p < 0) continue;
    if (id === 'ronan' && conserves(e, n)) kept.push(n); else back.splice(p, 1);
    if (n === 'Ghost Pepper' && !missing(id)) { if (resists(id, 'itching')) shrugged.push({ id, cond: 'itching' }); else itching.push(id); }
  }
  if (!T.noTired && !len.tireless) for (const id of e.team) {
    if (missing(id)) continue;
    if (olives >= 0 && !conds(id).cursed && tagList(id, 'origin').includes('Syana Empire') && Math.random() < 0.5) { resisted.push(id); continue; }
    if (resists(id, 'tired')) { steady.push(id); continue; }
    const p = activeHeld(e, id).includes('Pillow') && stacks(id, 'tired') < MAX_TIRED ? back.indexOf('Pillow') : -1;
    if (p >= 0) { if (id === 'ronan' && conserves(e, 'Pillow')) kept.push('Pillow'); else back.splice(p, 1); pillowed.push(id); } else tired.push(id);
  }
  // Harvester: 1 Alchemical Ingredient for every 10 Reefs the expedition paid, rounded down (not if that character went missing)
  const harvesters = e.team.filter(id => (CHARACTERS[id].ability || {}).name === 'Harvester' && !missing(id)), harvest = harvesters.length * Math.floor(total / HARVEST_PER);
  const rep = { trader, harvest, harvesters, ing: T.ing + harvest, pillowed, loc: e.loc, len: e.len, diff: e.diff, team: e.team, base, evReefs: T.reefs, reefs: total, conds: T.conds, items: T.items, log: buildLog(e, 1e9), hardy };
  rep.shrugged = shrugged.concat(steady.map(id => ({ id, cond: 'tired' })));
  rep.kept = e.end.reduce((l, ev) => l.concat(ev.saved || [], ((ev.res && ev.res.kept) || []).filter(n => !(ev.saved || []).includes(n))), []).concat(kept);
  rep.wards = e.end.filter(ev => ev.res && ev.res.warded).length;
  rep.explored = !!e.explored; rep.solo = !!e.solo;
  // Merchant's Eye: Yann may bring a Rare Mineral home with him
  if (!len.tireless && learned('eye') && e.team.includes('yann') && !missing('yann') && Math.random() < EYE_CHANCE) { rep.eye = true; T.items['Rare Mineral'] = (T.items['Rare Mineral'] || 0) + 1; }
  // Extra Ink: a Full Account may bring back a Lore Fragment
  if (len.id === 'full' && has('ink') && Math.random() < INK_CHANCE) { rep.ink = true; T.items['Lore Fragment'] = (T.items['Lore Fragment'] || 0) + 1; }
  rep.amber = e.end.reduce((s, ev) => s + ((ev.res && ev.res.amber) || 0), 0);
  rep.spent = {}; for (const n of new Set(carriedNames(e).filter(x => x !== ARMOR))) { const k = carriedNames(e).filter(x => x === n).length - back.filter(x => x === n).length; if (k > 0) rep.spent[n] = k; }
  if (e.devTest) { back.length = 0; rep.spent = {}; }   // dev mode event test: its items were never taken from storage, so they do not come home
  // items an event made the team lose are not "used up": list them as lost
  rep.lost = {};
  for (const ev of e.end) { const n = ev.res && ev.res.lost; if (!n) continue; rep.lost[n] = (rep.lost[n] || 0) + 1; if (rep.spent[n]) { rep.spent[n]--; if (!rep.spent[n]) delete rep.spent[n]; } }
  S.reefs += rep.reefs;
  S.ing += rep.ing;
  addItems(back);
  const found = []; for (const k in T.items) for (let i = 0; i < T.items[k]; i++) found.push(k);
  addItems(found);
  // Bonded lasts for one whole expedition, so it ends now. Gained at the very last event, it is kept for the next one.
  const last = (e.end[e.end.length - 1] || {}).res || {}, keeps = last.cond === 'bonded' ? last.targets : [];
  for (const id of e.team) if (S.cond[id] && !keeps.includes(id)) delete S.cond[id].bonded;
  // finishing an expedition makes everyone tired until the next day (unless an event says otherwise); a character who went missing is not tired
  for (const id of tired) giveCond(id, 'tired');
  for (const c of T.conds) if (!NOW_CONDS.includes(c.cond)) giveCond(c.id, c.cond);   // the others were already given when the choice was made
  rep.conds = T.conds.filter(c => !NOW_CONDS.includes(c.cond) || conds(c.id)[c.cond]);   // one that a later event used up is not listed
  // the armor goes missing with whoever was wearing it
  const wearer = e.team.find(id => heldBy(e.carry, id).includes(ARMOR));
  if (wearer && !e.devTest && conds(wearer).missing) { S.armorLost = wearer; rep.armorLost = wearer; }
  // a Chronicle or a Full Account finds anyone who is missing
  const rescued = len.rescues ? CHAR_ORDER.filter(id => conds(id).missing && !e.team.includes(id)) : [];
  for (const id of rescued) delete S.cond[id].missing;
  rep.rescued = rescued;
  // Sketched Map: after a Campaign, someone missing may find their own way back
  rep.wandered = has('sketch') && len.id === 'mid' ? CHAR_ORDER.filter(id => conds(id).missing && !e.team.includes(id) && Math.random() < 0.15) : [];
  for (const id of rep.wandered) delete S.cond[id].missing;
  if (rescued.concat(rep.wandered).includes(S.armorLost)) delete S.armorLost;
  rep.olives = resisted;
  // the Tired from an opened Bottle of Red Wine was given at the time; it is listed here
  for (const ev of e.end) if (ev.wine && ev.tipsy && !ev.steady) rep.conds.push({ id: ev.tipsy, cond: 'tired' });
  for (const id of itching) { giveCond(id, 'itching'); rep.conds.push({ id, cond: 'itching' }); }   // from a Ghost Pepper
  // anyone an event recruited joins now that the team is home
  rep.joined = [];
  for (const ev of e.end) { const id = ev.res && ev.res.recruit; if (id && !CHAR_ORDER.includes(id)) { recruit(id); rep.joined.push(id); } }
  for (const ev of e.end) if (ev.res && ev.res.lead) S.lead = Object.assign({}, ev.res.lead);   // used by the next expedition to set out
  S.last = rep; S.exp = null; S.trips++;
  save();
  screen = 'hall'; render();
  showReport(rep);
}

// =====================================================================
// MODALS (event choices, reports, profiles, menu)
// =====================================================================
let modalKind = null, modalLock = false;
function openModal(html, kind, lock) { const m = $('modal'); m.innerHTML = `<div class="sheet ${kind}">${html}</div>`; m.hidden = false; modalKind = kind; modalLock = !!lock; }
function closeModal() { $('modal').hidden = true; $('modal').innerHTML = ''; modalKind = null; modalLock = false; }
// closing by tapping outside or pressing Escape: after a report, still ask about items that did not fit in storage
function dismissModal() { const report = modalKind === 'report'; closeModal(); if (report) checkPending(); }
function rarityChip(id) { const r = EVENTS[id].rarity || 'common'; return `<span class="rar r-${r}">${RARITY[r].name}</span>`; }
// one of the events waiting at the end (no hurry)
function openEvent(ev, idx) {
  const e = S.exp, E = eventOf(ev);
  const tt = tagTeam(e), cursedNow = e.team.filter(id => !tt.includes(id));
  const maps = usable(e, 'Crude Map'), wine = usable(e, 'Bottle of Red Wine');
  const btns = choicesFor(ev, tt).map(({ i, ch, locked }) => {
    let chips = '', note = '';
    if (ch.risk) {
      const ri = riskInfo(ch, tt, e, ev);
      chips = `<span class="chip risky">${Math.round(ri.chance * 100)}%</span>`;
      // one line each: the base, then every bonus the event has (faint when the team does not meet it), then anything else that applies
      const line = (m, off) => `<em${off ? ' class="off"' : ''}>${esc(`${m.add > 0 ? '+' : ''}${Math.round(m.add * 100)}% ${m.need}: ${m.note}`)}</em>`;
      const lines = (ch.risk.mods || []).map(m => line(m, !ri.active.includes(m)))
        .concat(ri.active.filter(m => !(ch.risk.mods || []).includes(m)).map(m => line(m)));
      if (lines.length) note = `<em>${Math.round(ri.base * 100)}% base</em>` + lines.join('');
    }
    if (ch.need && !locked) chips = `<span class="chip tag-chip">${esc(ch.need)}</span>`;
    // a special option nobody can use yet is hidden behind ???, so it does not give away what it needs
    if (ch.need && locked && DEV) return `<button class="choice locked" data-i="${i}" disabled><span>${esc(ch.label)}</span><span class="chip tag-chip">${esc(ch.need)}</span><small class="note">Dev mode: shown, but nobody on the team meets it</small></button>`;
    if (ch.need && locked) return `<button class="choice locked" data-i="${i}" disabled><span>???</span></button>`;
    return `<button class="choice" data-i="${i}"><span>${esc(ch.label)}</span>${chips}${note ? `<small class="note">${note}</small>` : ''}</button>`;
  }).join('');
  // Amber Mage: one button to set the Alchemical Ingredients aside, or take them back (no use once the odds are at the 95% cap)
  let amber = '';
  const risky = E.choices[1];
  if (amberHere(e) && risky.risk) {
    const set = !!ev.amber; ev.amber = false;
    const can = S.ing >= AMBER_COST && riskInfo(risky, tt, e, ev).chance < 0.95;
    ev.amber = set && can;
    amber = `<div class="amber"><span>Amber Mage: spend ${AMBER_COST} Alchemical Ingredients for +${Math.round(AMBER_ODDS * 100)}% on the risky option (you have ${S.ing})</span>
      <button class="small" id="amberBtn"${can ? '' : ' disabled'}>${ev.amber ? 'Take back' : 'Spend ' + AMBER_COST}</button></div>`;
  }
  // Potatoes: one button for each character who still has one, and a note for those used on this event
  const spuds = e.team.map(id => (ev.potato || []).includes(id) ? `<p class="hint">${CHARACTERS[id].short} used a Potato: +${POTATO_COMBAT} Combat for this event.</p>`
    : potatoReady(e, id) ? `<button class="ghost reroll" data-potato="${id}">${icon('Potato')}${CHARACTERS[id].short} uses a Potato: +${POTATO_COMBAT} Combat for this event</button>` : '').join('');
  // the extras that are not one of the 3 options (Amber Mage, wine, Potatoes, Journal, Crude Map): set apart under a line
  const extras = `${amber}
    ${ev.wine ? `<p class="hint">The Bottle of Red Wine is open. ${CHARACTERS[ev.tipsy].short} ${ev.steady ? 'ignored Tired (Resilient Traveler)' : 'gained Tired'}.</p>`
      : wine > 0 ? `<button class="ghost reroll" id="wineBtn">${icon('Bottle of Red Wine')}Open a Bottle of Red Wine: +10% on this event, and someone gains Tired</button>` : ''}
    ${spuds}
    ${ev.rerolled ? `<p class="hint">${ev.byJournal ? 'The Expedition Journal' : 'A Crude Map'} led the team here.</p>`
      : (journalReady(e) ? '<button class="ghost reroll" id="journalBtn">Use the Expedition Journal to find a different event (once each expedition)</button>' : '')
        + (maps > 0 ? `<button class="ghost reroll" id="rerollBtn">${icon('Crude Map')}Use a Crude Map to find a different event (${maps} left)</button>` : '')}`.trim();
  openModal(`<p class="kicker">Something on the road ${rarityChip(ev.id)}</p><h2>${esc(E.title)}</h2>
    <p class="sub">Event ${idx + 1} of ${e.end.length}</p>
    <p class="story">${esc(E.text)}</p>
    <div class="choices">${btns}</div>
    ${cursedNow.length ? `<p class="hint bad">${names(cursedNow)} ${cursedNow.length > 1 ? 'are' : 'is'} Cursed: no benefit from tags, and the top item carried has no effect.</p>` : ''}
    ${windReady(e) && risky.risk ? '<p class="hint good">Second wind: if the risky option fails, the Bonded team tries once more.</p>' : ''}
    ${extras ? `<div class="extras">${extras}</div>` : ''}`, 'event', true);
  for (const b of document.querySelectorAll('.choice:not(:disabled)')) b.onclick = () => { chooseEvent(ev, +b.dataset.i); showResult(ev); };
  if ($('amberBtn')) $('amberBtn').onclick = () => { ev.amber = !ev.amber; save(); openEvent(ev, idx); };
  if ($('wineBtn')) $('wineBtn').onclick = () => { if (openWine(ev)) openEvent(ev, idx); };
  for (const b of document.querySelectorAll('#modal [data-potato]')) b.onclick = () => { if (usePotato(ev, b.dataset.potato)) openEvent(ev, idx); };
  if ($('rerollBtn')) $('rerollBtn').onclick = () => { if (rerollEvent(ev)) openEvent(ev, idx); };
  if ($('journalBtn')) $('journalBtn').onclick = () => { if (rerollEvent(ev, true)) openEvent(ev, idx); };
}
function showResult(ev) {
  const e = S.exp, o = ev.res, ch = eventOf(ev).choices[ev.c];
  openModal(`<p class="kicker">You chose</p><h2>${esc(ch.label)}</h2>
    <p class="story${o.ok ? '' : ' bad'}">${esc(o.text)}</p>
    ${lootText(o) ? `<p class="loot">${lootText(o)}</p>` : ''}
    ${wardHere(e, o) ? `<button class="ghost reroll" id="wardBtn"${S.ing < WARD_COST ? ' disabled' : ''}>Ward: spend ${WARD_COST} Alchemical Ingredients to cancel the failure (you have ${S.ing})</button>` : ''}
    <button class="big" id="okBtn">${e.end.some(x => x.c === null) ? 'Next' : 'See the report'}</button>`, 'result', true);
  $('okBtn').onclick = nextEnd;
  if ($('wardBtn')) $('wardBtn').onclick = () => { useWard(ev); showResult(ev); };
  renderLive(true);
}
function showReport(rep) {
  const L = LOCATIONS[rep.loc], len = L.lengths.find(l => l.id === rep.len);
  const rows = [`<li>${icon('reefs')}<b>+${rep.reefs} ${rep.reefs === 1 ? 'Reef' : 'Reefs'}</b> <small>${rep.base} base pay${rep.evReefs ? `, ${rep.evReefs > 0 ? '+' : '-'}${Math.abs(rep.evReefs)} from choices` : ''}</small></li>`];
  if (rep.ing) rows.push(`<li>${icon('ingredients')}<b>+${rep.ing} Alchemical Ingredients</b>${rep.harvest ? ` <small>${rep.harvest} from ${names(rep.harvesters)}'s Harvester</small>` : ''}</li>`);
  for (const id of rep.joined || []) rows.push(`<li>${icon('rest')}<b>${CHARACTERS[id].short} has joined ${GROUP}!</b> <small>Ready at the home base.</small></li>`);
  // one line for each character and condition, with a count when there is more than one stack
  const listed = {};
  for (const c of rep.conds) { const k = c.id + ':' + c.cond; listed[k] = listed[k] || { id: c.id, cond: c.cond, n: 0 }; listed[k].n++; }
  for (const c of Object.values(listed)) rows.push(`<li${CONDS[c.cond].good ? '' : ' class="bad"'}>${icon('rest')}<b>${CHARACTERS[c.id].short} is ${CONDS[c.cond].name}${c.n > 1 ? ' ×' + c.n : ''}</b> <small>${esc(condDesc(c.id, c.cond))}</small></li>`);
  for (const s of rep.shrugged || []) rows.push(`<li>${icon('rest')}<b>${CHARACTERS[s.id].short} ignored ${CONDS[s.cond].name}</b> <small>${s.by || 'Resilient Traveler'}</small></li>`);
  if (rep.amber) rows.push(`<li>${icon('ingredients')}<b>${ingText(rep.amber)} spent</b> <small>Amber Mage</small></li>`);
  for (const id of rep.hardy || []) rows.push(`<li>${icon('rest')}<b>${CHARACTERS[id].short} shrugged off an injury</b> <small>Hardy: the first injury each day does not stick.</small></li>`);
  for (const id of rep.pillowed || []) rows.push(`<li>${icon('Pillow')}<b>${CHARACTERS[id].short} slept well</b> <small>The Pillow kept ${CHARACTERS[id].short} from getting Tired.</small></li>`);
  for (const id of rep.wandered || []) rows.push(`<li>${icon('rest')}<b>${CHARACTERS[id].short} found the way back!</b> <small>Sketched Map: back at the base.</small></li>`);
  for (const id of rep.olives || []) rows.push(`<li>${icon('Olives')}<b>${CHARACTERS[id].short} resisted Tired</b> <small>The Olives kept ${CHARACTERS[id].short} going.</small></li>`);
  for (const id of rep.rescued || []) rows.push(`<li>${icon('rest')}<b>${CHARACTERS[id].short} was rescued!</b> <small>Found on the way, and back at the base.</small></li>`);
  if (rep.trader) rows.push(`<li>${icon(TBAG)}<b>+${reefText(rep.trader)} from trading</b> <small>${TBAG}</small></li>`);
  if (rep.armorLost) rows.push(`<li class="bad">${icon(ARMOR)}<b>The ${ARMOR} is missing too</b> <small>It returns when ${CHARACTERS[rep.armorLost].short} does.</small></li>`);
  if (rep.eye) rows.push(`<li>${icon('Rare Mineral')}<b>Yann spotted a Rare Mineral</b> <small>Merchant's Eye</small></li>`);
  if (rep.ink) rows.push(`<li>${icon('Lore Fragment')}<b>The team wrote down a Lore Fragment</b> <small>Extra Ink</small></li>`);
  if (rep.explored) rows.push(`<li>${icon('rest')}<b>Lukas led the team to an extra event</b> <small>Explorer</small></li>`);
  for (const n of rep.kept || []) rows.push(`<li>${icon(n)}<b>Ronan kept the ${esc(n)}</b> <small>Conservation</small></li>`);
  if (rep.wards) rows.push(`<li>${icon('ingredients')}<b>${ingText(WARD_COST)} spent</b> <small>Ward</small></li>`);
  for (const k in rep.items) rows.push(`<li>${icon(k)}<b>+${rep.items[k]} ${esc(k)}</b> <small>item</small></li>`);
  for (const n in rep.spent || {}) rows.push(`<li>${icon(n)}<b>${rep.spent[n]} ${esc(n)} used up</b></li>`);
  for (const n in rep.lost || {}) rows.push(`<li class="bad">${icon(n)}<b>${rep.lost[n]} ${esc(n)} lost</b></li>`);
  openModal(`<p class="kicker">Field report · ${esc(diffOf(rep).name)} · ${esc(len.name)}</p><h2>Home from the ${esc(L.name)}</h2>
    <p class="sub">${names(rep.team)}</p>
    <ul class="rewards">${rows.join('')}</ul>
    <details><summary>Read the full field log</summary><div class="log">${logHTML(rep.log)}</div></details>
    <button class="big" id="okBtn">Done</button>`, 'report');
  $('okBtn').onclick = dismissModal;
}
// Storage is full: the player chooses what to throw away
function checkPending() { if (S.pend.length && modalKind === null) openTrash(); }
function canSell(n) { return !!ITEMS[n] && ITEMS[n].sell != null; }
function reefText(n) { return n + (n === 1 ? ' Reef' : ' Reefs'); }
// what the Shop pays for an item right now: Haggler adds 2 Reefs to the first sale of the day
// Trade Contract: one item a day pays triple, once
function ensureContract() {
  if (!(S.tech || {}).contract || (S.contract && S.contract.day === todayKey())) return;
  const locked = SHOP_STOCK.filter(s => s.tech && !learned(s.tech)).map(s => s.name);
  const pool = Object.keys(ITEMS).filter(n => ITEMS[n].sell != null && n !== TRANS && !locked.includes(n) && (!ITEMS[n].tech || learned(ITEMS[n].tech)) && n !== (S.contract || {}).item);
  S.contract = { day: todayKey(), item: pool[Math.floor(Math.random() * pool.length)], done: false }; save();
}
const wanted = n => !!(S.tech || {}).contract && !!S.contract && S.contract.day === todayKey() && S.contract.item === n && !S.contract.done;
const haggleBonus = () => has('haggler') && S.haggle !== todayKey() ? 2 : 0;
const sellPrice = n => ITEMS[n].sell * (wanted(n) ? 3 : 1) + haggleBonus();
// sell one of an item (the caller takes it out of storage); returns what to tell the player
function paySale(n) {
  const base = n === 'Fish' && has('luckycatch') && Math.random() < 0.5 ? 2 : ITEMS[n].sell;
  const pay = base * (wanted(n) ? 3 : 1) + haggleBonus();
  if (wanted(n)) S.contract.done = true;
  S.reefs += pay; S.haggle = todayKey();
  const ing = n === 'Fish' && has('rarecatch') && Math.random() < 0.25 ? 5 : 0;
  S.ing += ing;
  return `Sold ${n} for ${reefText(pay)}.` + (ing ? ` It also gave ${ingText(ing)}.` : '');
}
// What happens to the item waiting for room: the player can sell or throw away something in storage, or sell or throw away the new item
function openTrash() {
  while (S.pend.length && fits(S.pend[0])) S.store.push(S.pend.shift());   // room may have opened up
  if (!S.pend.length) { save(); render(); return; }
  const nw = S.pend[0];
  const row = (n, i, tag) => `<div class="trashrow">${icon(n)}<span>${esc(n)}${tag ? ' <small>(' + tag + ')</small>' : ''}</span>
    ${canSell(n) ? `<button class="small" data-msell="${i}">Sell · ${reefText(sellPrice(n))}</button>` : '<span class="chip">Cannot be sold</span>'}<button class="ghost small danger" data-trash="${i}">Throw away</button></div>`;
  // only list things whose removal would actually make room (a Lore Fragment on the Bookshelf frees none)
  const frees = i => { const left = S.store.slice(); left.splice(i, 1); return fits(nw, left); };
  const cells = S.store.map((n, i) => frees(i) ? row(n, i) : '').join('') + row(nw, 'new', 'the new one');
  openModal(`<p class="kicker">Storage is full</p><h2>Make room for ${esc(nw)}</h2>
    <p class="story">Storage holds ${storeMax()} items. Sell or throw away something in storage to keep the new ${esc(nw)}, or sell or throw away the new one.</p>
    <div class="trashlist">${cells}</div>
    ${S.pend.length > 1 ? `<p class="hint">${S.pend.length - 1} more waiting after this one.</p>` : ''}`, 'trash', true);
  const done = (i, sell) => {
    const nwItem = S.pend[0], gone = i === 'new' ? nwItem : S.store[i];
    if (sell) { if (!canSell(gone)) return; toast(paySale(gone)); }
    S.pend.shift();
    if (i !== 'new') S.store.splice(+i, 1, nwItem);
    save(); closeModal(); render();
    if (S.pend.length) openTrash();
  };
  for (const b of document.querySelectorAll('#modal [data-msell]')) b.onclick = () => done(b.dataset.msell, true);
  for (const b of document.querySelectorAll('#modal [data-trash]')) b.onclick = () => done(b.dataset.trash, false);
}
function showItem(i) {
  const name = S.store[i]; if (!name) return;
  const use = { 'Fishing Net': 'Cast the net (' + (NET_USES - netUses()) + ' left today)', 'Cactus Fruit': 'Eat it…', 'Herbal Remedy': 'Use it…', 'Hardiness': 'Use it…', 'Fermented Fungi': 'Use them…', 'Vigor': 'Use it…', 'Fin Transmutation': 'Use it…', 'Speckled Fish': 'Share it', 'Trophy': 'Give it to someone…' }[name];
  openModal(`<div class="prof"><span class="itemico">${icon(name)}</span><div><p class="kicker">Item · in storage</p><h2>${esc(name)}</h2>${(ITEMS[name] || {}).food ? '<span class="chip">Food</span>' : ''}</div></div>
    <p class="story">${esc((ITEMS[name] || {}).text || '')}</p>
    <p class="hint">${canSell(name) ? 'Sells for ' + reefText(sellPrice(name)) + ' at the Shop.' : 'Cannot be sold.'}</p>
    ${name === TRANS && (S.fade || []).length ? `<p class="hint bad">Vanishes in ${fmt(Math.min(...S.fade) - now())}.</p>` : ''}
    ${use ? `<button class="big" id="useBtn">${use}</button>` : ''}
    <div class="row"><button class="ghost danger" id="trashBtn">Throw away</button><button class="big" id="okBtn">Close</button></div>`, 'info');
  $('okBtn').onclick = closeModal;
  if ($('useBtn')) $('useBtn').onclick = () => ({ 'Fishing Net': useNet, 'Cactus Fruit': () => useFruit(i), 'Herbal Remedy': () => useRemedy(i), 'Hardiness': () => useTonic(i), 'Fermented Fungi': () => useFungi(i), 'Vigor': () => useVigor(i), 'Fin Transmutation': () => useFin(i), 'Speckled Fish': () => useFeast(i), 'Trophy': () => useTrophy(i) }[name])();
  let armed = 0;
  $('trashBtn').onclick = () => {
    if (now() - armed < 4000) { S.store.splice(i, 1); save(); closeModal(); render(); return; }
    armed = now(); $('trashBtn').textContent = 'Tap again to throw it away';
  };
}
// Cactus Fruit: remove one stack of Tired from a character who is not on an expedition
function useFruit(i) {
  const opts = CHAR_ORDER.filter(id => status(id) !== 'away' && conds(id).tired);
  openModal(`<p class="kicker">${icon('Cactus Fruit')}Cactus Fruit</p><h2>Who eats it?</h2>
    <p class="story">${opts.length ? 'It removes 1 stack of Tired from a character who is at the base.' : 'Nobody at the base is Tired right now.'}</p>
    <div class="choices">${opts.map(id => `<button class="choice" data-id="${id}"><span>${esc(CHARACTERS[id].name)}</span><span class="chip">Tired ×${stacks(id, 'tired')}</span></button>`).join('')}</div>
    <button class="ghost" id="okBtn">Cancel</button>`, 'info');
  $('okBtn').onclick = closeModal;
  for (const b of document.querySelectorAll('#modal .choice')) b.onclick = () => {
    if (S.store[i] !== 'Cactus Fruit' || !dropTired(b.dataset.id, 1)) return;
    S.store.splice(i, 1); save(); closeModal(); render();
    toast(CHARACTERS[b.dataset.id].short + ' feels a little less tired.');
  };
}
// Herbal Remedy: remove every stack of Injured from a character who is at the base
function dropInjured(id) {
  const c = S.cond[id]; if (!c || !conds(id).injured) return false;
  c.injured = 0; c.n = c.n || {}; c.n.injured = 0;
  return true;
}
function useRemedy(i) {
  const opts = CHAR_ORDER.filter(id => status(id) !== 'away' && conds(id).injured);
  openModal(`<p class="kicker">${icon('Herbal Remedy')}Herbal Remedy</p><h2>Who is it for?</h2>
    <p class="story">${opts.length ? 'It removes all stacks of Injured from a character who is at the base.' : 'Nobody at the base is Injured right now.'}</p>
    <div class="choices">${opts.map(id => `<button class="choice" data-id="${id}"><span>${esc(CHARACTERS[id].name)}</span><span class="chip">Injured ×${stacks(id, 'injured')}</span></button>`).join('')}</div>
    <button class="ghost" id="okBtn">Cancel</button>`, 'info');
  $('okBtn').onclick = closeModal;
  for (const b of document.querySelectorAll('#modal .choice')) b.onclick = () => {
    if (S.store[i] !== 'Herbal Remedy' || !dropInjured(b.dataset.id)) return;
    S.store.splice(i, 1); save(); closeModal(); render();
    toast(CHARACTERS[b.dataset.id].short + ' is back on their feet.');
  };
}
// Fermented Fungi: remove Poisoned and Cursed from a character who is at the base
function useFungi(i) {
  const opts = CHAR_ORDER.filter(id => status(id) !== 'away' && (conds(id).poisoned || conds(id).cursed));
  openModal(`<p class="kicker">${icon('Fermented Fungi')}Fermented Fungi</p><h2>Who eats them?</h2>
    <p class="story">${opts.length ? 'They remove Poisoned and Cursed from a character who is at the base.' : 'Nobody at the base is Poisoned or Cursed right now.'}</p>
    <div class="choices">${opts.map(id => `<button class="choice" data-id="${id}"><span>${esc(CHARACTERS[id].name)}</span></button>`).join('')}</div>
    <button class="ghost" id="okBtn">Cancel</button>`, 'info');
  $('okBtn').onclick = closeModal;
  for (const b of document.querySelectorAll('#modal .choice')) b.onclick = () => {
    const id = b.dataset.id;
    if (S.store[i] !== 'Fermented Fungi' || !S.cond[id]) return;
    delete S.cond[id].poisoned; delete S.cond[id].cursed;
    S.store.splice(i, 1); save(); closeModal(); render();
    toast(CHARACTERS[id].short + ' grimaces, then feels much better.');
  };
}
// Hardiness: +2 Stamina and +1 Combat for the rest of the day, for a character who is at the base and not already under it
function useTonic(i) {
  const opts = CHAR_ORDER.filter(id => status(id) !== 'away' && !hasTonic(id));
  openModal(`<p class="kicker">${icon('Hardiness')}Hardiness</p><h2>Who drinks it?</h2>
    <p class="story">${opts.length ? 'It gives +2 Stamina and +1 Combat (up to 10) until the end of the day to a character who is at the base.' : 'Nobody at the base can take it right now. It does not stack.'}</p>
    <div class="choices">${opts.map(id => `<button class="choice" data-id="${id}"><span>${esc(CHARACTERS[id].name)}</span></button>`).join('')}</div>
    <button class="ghost" id="okBtn">Cancel</button>`, 'info');
  $('okBtn').onclick = closeModal;
  for (const b of document.querySelectorAll('#modal .choice')) b.onclick = () => {
    const id = b.dataset.id;
    if (S.store[i] !== 'Hardiness' || hasTonic(id)) return;
    S.tonic = S.tonic || {}; S.tonic[id] = todayKey();
    S.store.splice(i, 1); save(); closeModal(); render();
    toast(CHARACTERS[id].short + ' feels hardier until the end of the day.');
  };
}
// an item used on one character at the base: pick who, then `apply` does it and returns the message
function useOn(i, name, title, story, none, opts, apply) {
  openModal(`<p class="kicker">${icon(name)}${esc(name)}</p><h2>${title}</h2>
    <p class="story">${opts.length ? story : none}</p>
    <div class="choices">${opts.map(id => `<button class="choice" data-id="${id}"><span>${esc(CHARACTERS[id].name)}</span></button>`).join('')}</div>
    <button class="ghost" id="okBtn">Cancel</button>`, 'info');
  $('okBtn').onclick = closeModal;
  for (const b of document.querySelectorAll('#modal .choice')) b.onclick = () => {
    const id = b.dataset.id;
    if (S.store[i] !== name || !opts.includes(id) || status(id) === 'away') return;
    const msg = apply(id);
    S.store.splice(i, 1); save(); closeModal(); render();
    toast(msg);
  };
}
// Vigor: a stack of Energetic and a stack of Unlucky together; not for someone whose Energetic is already full
function useVigor(i) {
  useOn(i, 'Vigor', 'Who drinks it?', 'It gives Energetic and Unlucky to a character who is at the base. Both stack up to ' + MAX_STACKS + ' times.', 'Everyone at the base already has ' + MAX_STACKS + ' stacks of Energetic.',
    CHAR_ORDER.filter(id => status(id) !== 'away' && stacks(id, 'energetic') < MAX_STACKS), id => {
      giveCond(id, 'energetic');
      if (resists(id, 'unlucky')) return CHARACTERS[id].short + ' is Energetic, and ignored Unlucky (Resilient Traveler).';
      giveCond(id, 'unlucky');
      return CHARACTERS[id].short + ' is Energetic and Unlucky.';
    });
}
// Fin Transmutation: adds the Anphian tag until a new day
function useFin(i) {
  useOn(i, 'Fin Transmutation', 'Who is it for?', 'It adds the Anphian tag to the race of a character who is at the base, until the start of a new day.', 'Everyone at the base already has the Anphian tag.',
    CHAR_ORDER.filter(id => status(id) !== 'away' && !tagList(id, 'race').includes('Anphian')), id => {
      S.fin = S.fin || {}; S.fin[id] = todayKey();
      return CHARACTERS[id].short + ' has the Anphian tag until a new day.';
    });
}
// Speckled Fish: shared at the base, everyone there gains Bonded
function useFeast(i) {
  const there = CHAR_ORDER.filter(id => status(id) !== 'away' && status(id) !== 'missing' && !conds(id).bonded);
  if (S.store[i] !== 'Speckled Fish') return;
  if (!there.length) { toast('Everyone at the base is already Bonded.'); return; }
  for (const id of there) giveCond(id, 'bonded');
  S.store.splice(i, 1); save(); closeModal(); render();
  toast(names(there) + (there.length > 1 ? ' share' : ' enjoys') + ' the Speckled Fish and ' + (there.length > 1 ? 'gain' : 'gains') + ' Bonded.');
}
// Trophy: pick a character, then the stat to raise by 1 for good (up to 10)
function useTrophy(i) {
  openModal(`<p class="kicker">${icon('Trophy')}Trophy</p><h2>Who gets it?</h2>
    <p class="story">The Trophy permanently raises one of a character's stats by 1 (up to 10). It cannot be taken back.</p>
    <div class="choices">${CHAR_ORDER.map(id => `<button class="choice" data-id="${id}"><span>${esc(CHARACTERS[id].name)}</span></button>`).join('')}</div>
    <button class="ghost" id="okBtn">Cancel</button>`, 'info');
  $('okBtn').onclick = closeModal;
  for (const b of document.querySelectorAll('#modal .choice')) b.onclick = () => pickTrophyStat(i, b.dataset.id);
}
function pickTrophyStat(i, id) {
  const open = STAT_KEYS.filter(k => baseStat(id, k) < 10);
  openModal(`<p class="kicker">${icon('Trophy')}Trophy · ${esc(CHARACTERS[id].name)}</p><h2>Which stat?</h2>
    <p class="story">${open.length ? 'Raise one stat by 1 for good.' : 'Every stat is already at 10.'}</p>
    <div class="choices">${open.map(k => `<button class="choice" data-k="${k}"><span>${STAT_LABELS[k]}</span><span class="chip">${baseStat(id, k)} → ${baseStat(id, k) + 1}</span></button>`).join('')}</div>
    <button class="ghost" id="okBtn">Back</button>`, 'info');
  $('okBtn').onclick = () => useTrophy(i);
  for (const b of document.querySelectorAll('#modal .choice')) b.onclick = () => {
    const k = b.dataset.k;
    if (S.store[i] !== 'Trophy' || baseStat(id, k) >= 10) return;
    S.boost = S.boost || {}; S.boost[id] = S.boost[id] || {}; S.boost[id][k] = (S.boost[id][k] || 0) + 1;
    S.store.splice(i, 1); save(); closeModal(); render();
    toast(`${CHARACTERS[id].short}'s ${STAT_LABELS[k]} rose to ${baseStat(id, k)}.`);
  };
}
function showProfile(id) {
  const C = CHARACTERS[id];
  openModal(`<h2>${esc(C.name)}</h2><p class="status s-${status(id)}" data-st="${id}">${statusText(id)}</p>
    <div class="prof"><span class="pf" data-id="${id}" data-s="4"></span>
    <div class="tags big-tags">${TAG_KINDS.map(k => `<span class="tagrow"><small>${TAG_LABELS[k]}</small><span class="tagvals">${tagList(id, k).map(v => tagHTML(k, v, true)).join('') || '<span class="hint">-</span>'}</span></span>`).join('')}</div></div>
    <h3>Stats</h3>${statsHTML(id)}
    ${C.ability ? `<h3>${C.ability2 && learned(C.ability2.tech) ? 'Abilities' : 'Ability'}</h3><div class="ability"><b>${esc(C.ability.name)}</b><p>${esc(C.ability.name === 'Plant Seller' ? 'At the start of each day, gain ' + reefText(plantPay()) + '.' : C.ability.text + (id === 'lukas' && has('charm') ? ' The first event of each expedition he is on has 5% better odds.' : ''))}</p></div>` : ''}
    ${C.ability2 && learned(C.ability2.tech) ? `<div class="ability"><b>${esc(C.ability2.name)}</b><p>${esc(C.ability2.text)}</p></div>` : ''}
    <h3>Conditions</h3><div class="tags" data-none="1" data-cond="${id}">${condsHTML(id) || '<span class="hint">None</span>'}</div>
    <h3>Bio</h3><p class="story">${esc(C.bio)}</p><button class="big" id="okBtn">Close</button>`, 'profile');
  fillPortraits(); $('okBtn').onclick = closeModal;
}
let resetArmed = 0;
// the Conditions page of the menu: every condition in plain words. The numbers come from the same constants the rules use.
// [condition, what it does, how it ends or is removed]
function conditionGuide() {
  const pct = n => Math.round(n * 100) + '%';
  const rescuers = learned('packs') ? 'Chronicle or Full Account' : 'Chronicle';
  return [
    ['Harmful', [
      ['tired', `Each stack on anyone in the team makes an expedition ${pct(TIRED_STEP)} longer. Up to ${MAX_TIRED} stacks per character. Finishing an expedition (excluding Surveys) gives 1 stack.`,
        'Ends at the start of a new day.'],
      ['injured', `Cannot go on an expedition. Up to ${MAX_STACKS} stacks.`,
        `Each stack takes ${has('salves') ? '57 min' : '1 hr'} to recover.`],
      ['poisoned', `-${POISON_LOSS} Combat (never below 1).`,
        'Lasts (10 - Stamina) x 10 min, and at least 5 min. For example, 4 Stamina means 60 min and 6 Stamina means 40 min.'],
      ['cursed', 'Tags give no benefit, and the top item the character carries has no effect. Some events also injure the Cursed.',
        'Ends at the start of a new day.'],
      ['unlucky', `Each stack on anyone in the team takes ${pct(UNLUCKY_ODDS)} off the risky option of events. Up to ${MAX_STACKS} stacks per character.`, 'Ends at the start of a new day.'],
      ['ashamed', `-${ASHAMED_LOSS} Charisma (never below 1). Does not stack.`, 'Ends at the start of a new day.'],
      ['itching', `-${ITCH_LOSS} Charisma (never below 1).`, 'Lasts until a Bath House soak.'],
      ['missing', 'Away and cannot be used. A character traveling alone never goes Missing.',
        `Comes back when another team finishes a ${rescuers} expedition. Surveys and Campaigns do not find anyone.${has('sketch') ? ' With your Sketched Map, each Missing character has a 15% chance to return after a Campaign.' : ''}`]
    ]],
    ['Helpful', [
      ['energetic', `Each stack on anyone in the team makes the next expedition ${pct(ENERGY_STEP)} shorter. Up to ${MAX_STACKS} stacks per character.`, 'All stacks are used up when the expedition sets out.'],
      ['lucky', `Each stack on anyone in the team adds ${pct(LUCKY_ODDS)} to the risky option of events. Up to ${MAX_STACKS} stacks per character.`, 'Ends at the start of a new day.'],
      ['bonded', `With ${BONDED_NEEDED} or more Bonded characters on a team, the first failed risky option of the expedition is tried once more. Does not stack.`, 'Ends when the expedition ends. If gained at the last event, it is kept for the next expedition.'],
      ['cheered', `+${CHEER_CHARISMA} Charisma (up to 10). Does not stack.`, 'Ends at the start of a new day.']
    ]]
  ];
}
function showConditions() {
  openModal(`<h2>Conditions</h2>
    <p class="story">A condition a character has when an expedition sets out stays until that expedition ends (Energetic is used up as it sets out). A new day starts at midnight where you are.</p>
    ${conditionGuide().map(([group, list]) => `<h3>${group}</h3><ul class="rewards guide">${list.map(([k, does, ends]) => `<li><i class="cond ${CONDS[k].cls}">${CONDS[k].name}</i><p>${esc(does)}</p><small>${esc(ends)}</small></li>`).join('')}</ul>`).join('')}
    <div class="row"><button class="ghost" id="backBtn">Back</button><button class="big" id="okBtn">Close</button></div>`, 'info');
  $('backBtn').onclick = showMenu;
  $('okBtn').onclick = closeModal;
}
function showMenu() {
  openModal(`<h2>Telmari Expedition</h2><p class="sub">Prototype · v0.66</p>
    <p class="story">Send members of ${GROUP} into the world. Expeditions run in real time, even with the game closed. Every expedition ends with a few events, which wait for you when the team is home (longer expeditions have more). Each event has three choices: a plain one, a risky one, and a special one that needs the right person or thing. Characters chat as they walk, and now and then something sparkles along the trail for you to tap.</p>
    <p class="hint">Progress saves in this browser automatically.</p>
    <button class="ghost wide" id="condBtn">Conditions and their effects</button>
    <div class="row"><button class="ghost danger" id="resetBtn">Reset save</button><button class="big" id="okBtn">Close</button></div>`, 'info');
  $('okBtn').onclick = closeModal;
  $('condBtn').onclick = showConditions;
  $('resetBtn').onclick = () => {
    if (now() - resetArmed < 4000) { resetGame(); return; }
    resetArmed = now(); $('resetBtn').textContent = 'Tap again to wipe everything';
  };
}
// wipe the save and reload the page, so nothing left in memory (such as unlocked characters) survives
function resetGame() { S = fresh(); save(); location.reload(); }
let toastT = 0;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200); }

// =====================================================================
// SCREENS (the panel beside / under the picture). screen = 'hall' (Home Base), 'plan' (planning a trip, also Home Base), 'lab', 'bath', 'mine', 'library' or 'shop'.
// =====================================================================
let screen = 'hall';
const plan = { team: [], loc: LOC_ID, len: 'short', diff: 1, bag: {} };   // diff = the Region picked. bag: slot ('satchel', a character id, or '<id>:2') -> index into S.store
function fillPortraits() { for (const el of document.querySelectorAll('.pf')) if (!el.firstChild) el.appendChild(portrait(el.dataset.id, +(el.dataset.s || 2))); }
// the tile on the Home Base: picture, name and conditions. Tapping it opens the character sheet
function charCard(id) {
  const st = status(id), gone = st === 'away' || st === 'missing';
  return `<button class="char pick${gone ? ' off' : ''}" data-id="${id}">
    <span class="pf" data-id="${id}"></span><b>${esc(CHARACTERS[id].short)}</b>${st === 'away' ? '<small>Away</small>' : ''}
    <span class="tags" data-cond="${id}" data-brief="1">${condsHTML(id, true)}</span></button>`;
}
// the tile on the planning screen: picture, name and conditions, with the item slots under a chosen character.
// (Not `disabled`: a disabled button would not open the character sheet.)
function pickCard(id) {
  const st = status(id), on = plan.team.includes(id), why = st === 'ready' ? '' : st === 'resting' ? 'Injured' : st === 'missing' ? 'Missing' : 'Away';
  return `<div class="seat"><button class="pick${on ? ' on' : ''}${why ? ' off' : ''}" data-pick="${id}" aria-pressed="${on}"${why ? ' aria-disabled="true"' : ''}>
    <span class="pf" data-id="${id}"></span><b>${esc(CHARACTERS[id].short)}</b>${st === 'away' ? '<small>Away</small>' : ''}
    <span class="tags" data-cond="${id}" data-brief="1">${condsHTML(id, true)}</span></button>${on ? slotsOf(id).map(slotBox).join('') : ''}</div>`;
}
// right-click, or hold a finger still for half a second, to run `open` without also clicking the button
let holdTimer = 0, held = false;
function onHold(el, open) {
  let x = 0, y = 0;
  const stop = () => clearTimeout(holdTimer);
  el.oncontextmenu = e => { e.preventDefault(); stop(); if (modalKind !== 'profile') open(); };
  el.onpointerdown = e => {
    if (e.pointerType === 'mouse') return;
    x = e.clientX; y = e.clientY; stop();
    holdTimer = setTimeout(() => { held = true; open(); }, 500);
  };
  el.onpointermove = e => { if (Math.hypot(e.clientX - x, e.clientY - y) > 10) stop(); };
  el.onpointerup = el.onpointercancel = stop;
}
// lifting the finger after a hold must not click whatever is now under it
document.addEventListener('pointerdown', () => { held = false; }, true);
document.addEventListener('click', e => { if (held) { held = false; e.stopPropagation(); e.preventDefault(); } }, true);
function render() {
  const p = $('panel');
  if (screen === 'plan' && S.exp) screen = 'hall';
  if (screen === 'hall') p.innerHTML = hallHTML();
  else if (screen === 'plan') p.innerHTML = planHTML();
  else if (screen === 'bath') p.innerHTML = bathHTML();
  else if (screen === 'lab') p.innerHTML = labHTML();
  else if (screen === 'library') p.innerHTML = libraryHTML();
  else if (screen === 'mine' && S.tech.mine) p.innerHTML = mineHTML();
  else p.innerHTML = shopHTML();
  buildTabs();
  sceneUI(); fillPortraits(); wire(); renderLive(true);
}
function storageHTML() {
  const grid = (spots, size) => {
    const cells = [];
    for (let k = 0; k < size; k++) { const i = spots[k], n = i != null ? S.store[i] : null; cells.push(n ? `<button class="slot full" data-store="${i}">${icon(n)}<span>${esc(n)}</span></button>` : '<div class="slot empty"><span>Empty</span></div>'); }
    return cells.join('');
  };
  const main = mainSpots(), shelf = shelfSpots();
  return `<h3>Storage <span class="count">${main.length} / ${storeMax()}</span></h3><div class="slots" style="--n:${storeMax()}">${grid(main, storeMax())}</div>`
    + `<h3>Bookshelf <span class="count">${shelf.length} / ${shelfMax()}</span></h3><div class="slots" style="--n:5">${grid(shelf, shelfMax())}</div>`;
}
function hallHTML() {
  const e = S.exp;
  let expCard = '';
  if (e) {
    const len = lengthOf(e), started = e.end.some(ev => ev.c !== null);
    expCard = e.done
      ? `<div class="card exp done"><p><b>${names(e.team)}</b> ${e.team.length > 1 ? 'are' : 'is'} back from the ${LOCATIONS[e.loc].name}!</p><p class="hint">${e.end.length === 1 ? 'An event' : e.end.length + ' events'} waited for you on the way.</p><button class="big" id="homeBtn">${started ? 'Carry on with the report' : 'Hear their report'}</button></div>`
      : `<div class="card exp"><p class="kicker">On expedition · ${esc(diffOf(e).name)} · ${esc(len.name)}</p><p><b>${names(e.team)}</b> · ${LOCATIONS[e.loc].name}</p>
         <div class="bar"><i data-bar></i></div><div class="row"><span data-left></span><span class="hint" data-pct></span></div>
         <div class="expwrap"><canvas id="expCv" class="expcv" width="320" height="180"></canvas><div id="expBub" class="expbub"></div><div id="expFind" class="expfind"></div></div>
         <p class="hint">Tap anything that sparkles along the trail to collect it.</p><p class="hint" data-finds>${findText()}</p></div>`;
  }
  const anyReady = CHAR_ORDER.some(id => status(id) === 'ready');
  return `${S.trips === 0 && !e ? `<div class="card intro"><p class="story">Welcome to ${GROUP}. Two members are ready to go. Plan an expedition to the Veiled Desert. A Survey takes 3 min.</p></div>` : ''}
    ${expCard}
    <h3>${GROUP}</h3><div class="picks crew">${CHAR_ORDER.map(id => charCard(id)).join('')}</div>
    ${!e ? `<button class="big" id="planBtn" ${anyReady ? '' : 'disabled'}>Plan an expedition</button>` : ''}
    ${storageHTML()}
    ${S.last ? '<button class="link" id="lastBtn">Read the last field report</button>' : ''}`;
}
function shopHTML() {
  return `<div class="row head"><div><p class="kicker">Seneo market</p><h2>The Market Stall</h2></div></div>
    <p class="story">A little stall in the Seneo market, run by a local trader. The trader buys whatever you bring back from the road, and puts a few goods on the counter each day.</p>
    <p class="hint">Tap an item on the counter to buy it. Tap Sell, at the bottom right of the picture, to sell things from storage, or drag an item from storage onto the Sell button. The counter is restocked with a new mix every day.</p>
    ${storageHTML()}
    <p class="hint">Items carried on an expedition come home first, then they can be sold.</p>`;
}
// the Trade Contract banner, at the bottom left of the market picture
function contractBanner() {
  if (!S.tech.contract) return '';
  ensureContract();
  const n = S.contract.item;
  return `<div class="banner"><small>Trade Contract</small>${S.contract.done ? '<span>Filled for today</span>' : '<span>' + icon(n) + esc(n) + '</span><i>' + reefText(sellPrice(n)) + '</i>'}</div>`;
}
// where the goods sit: a counter with only 2 (after a restock) uses the two middle spots
const shopSpot = (i, n) => SHOP.slots[n === 2 ? i + 1 : i];
const restockReady = () => has('restock') && S.restock !== todayKey();
function askRestock() {
  if (!restockReady()) return;
  openModal(`<p class="kicker">Seneo market</p><h2>Restock the counter?</h2>
    <p class="story">The trader clears the counter and sets out 2 new goods. Once each day.</p>
    <p class="hint">${reefText(RESTOCK_COST)} · you have ${reefText(S.reefs)}${S.reefs < RESTOCK_COST ? ' (not enough)' : ''}.</p>
    <div class="row"><button class="ghost" id="noBtn">Not now</button><button class="big" id="yesBtn">Restock for ${reefText(RESTOCK_COST)}</button></div>`, 'info');
  $('noBtn').onclick = closeModal; $('yesBtn').onclick = restock;
}
function restock() {
  if (!restockReady()) return;
  if (S.reefs < RESTOCK_COST) { toast('A restock costs ' + reefText(RESTOCK_COST) + '. You do not have enough.'); return; }
  const sh = ensureShop(), pool = shopGoods().filter(n => !sh.stock.includes(n)), pick = [];
  while (pick.length < 2 && pool.length) pick.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  S.reefs -= RESTOCK_COST; S.restock = todayKey(); sh.stock = pick; sh.sold = [];
  save(); closeModal(); render();
  toast('The trader set out 2 new goods.');
}
// the buttons laid over the picture: goods on the shop counter and the Sell button (shop), or nothing
function sceneUI() {
  const box = $('sceneui'); if (!box) return;
  const lib = screen === 'library', top = box.classList.contains('lib') ? box.scrollTop : 0;
  box.classList.toggle('lib', lib);
  if (lib) { box.innerHTML = libNodesHTML(); box.scrollTop = top; for (const b of box.querySelectorAll('[data-node]')) b.onclick = () => openTech(b.dataset.node); return; }
  box.scrollTop = 0;
  if (screen === 'lab') { const known = CRAFTS.filter(craftOpen); const top = known.length > 4 ? Math.ceil(known.length / 2) : known.length; box.innerHTML = known.map((c, i) => { const low = i >= top, n = low ? known.length - top : top; return recipeHTML(c, 160 + ((low ? i - top : i) - (n - 1) / 2) * 72, known.length > top ? (low ? 108 : 48) : 62); }).join(''); for (const b of box.querySelectorAll('[data-recipe]')) b.onclick = () => openRecipe(b.dataset.recipe); return; }
  if (screen === 'hall') { box.innerHTML ='<button class="scenebtn left" id="upOpen">Upgrades</button>'; $('upOpen').onclick = openUpgrades; return; }
  if (screen !== 'shop') { box.innerHTML = ''; return; }
  const sh = ensureShop(), r = SHOP.burst + 1;
  box.innerHTML = sh.stock.map((n, i) => {
    const g = SHOP_STOCK.find(s => s.name === n), s = shopSpot(i, sh.stock.length); if (!g || !s || sh.sold.includes(n)) return '';
    return `<button class="good" data-good="${esc(n)}" style="left:${(s[0] - r) / W * 100}%;top:${(s[1] - r) / H * 100}%;width:${r * 2 / W * 100}%;height:${r * 2 / H * 100}%" aria-label="${esc(n)}, ${reefText(g.price)}"><span class="ptag"><b>${esc(n)}</b><i>${reefText(g.price)}</i></span></button>`;
  }).join('') + '<button class="scenebtn" id="sellOpen">Sell</button>' + contractBanner()
    + (restockReady() ? `<button class="scenebtn mid" id="restockOpen">Restock · ${reefText(RESTOCK_COST)}</button>` : '');
}
// tapping a good asks whether to buy it
function askBuy(name) {
  const g = SHOP_STOCK.find(s => s.name === name), sh = ensureShop(); if (!g || sh.sold.includes(name)) return;
  openModal(`<div class="prof"><span class="itemico">${icon(name)}</span><div><p class="kicker">Seneo market</p><h2>Buy the ${esc(name)}?</h2></div></div>
    <p class="story">${esc(ITEMS[name].text)}</p>
    <p class="hint">${reefText(g.price)} · you have ${reefText(S.reefs)}${S.reefs < g.price ? ' (not enough)' : ''}.</p>
    <div class="row"><button class="ghost" id="noBtn">Not now</button><button class="big" id="yesBtn">Buy for ${reefText(g.price)}</button></div>`, 'info');
  $('noBtn').onclick = closeModal; $('yesBtn').onclick = () => buyItem(name);
}
// the Sell button: pick what to sell from storage
function openSell() {
  const rows = S.store.map((n, i) => `<div class="trashrow">${icon(n)}<span>${esc(n)}</span>${canSell(n) ? `<button class="small" data-msell="${i}">Sell · ${reefText(sellPrice(n))}</button>` : '<span class="chip">Cannot be sold</span>'}</div>`).join('');
  openModal(`<p class="kicker">Seneo market</p><h2>Sell</h2>
    <p class="story">${rows ? 'The trader buys whatever you bring back from the road.' : 'Your storage is empty. Items you find on expeditions can be sold here.'}</p>
    ${rows ? `<div class="trashlist">${rows}</div>` : ''}<button class="big" id="okBtn">Done</button>`, 'info');
  $('okBtn').onclick = closeModal;
  for (const b of document.querySelectorAll('#modal [data-msell]')) b.onclick = () => { sellItem(+b.dataset.msell); openSell(); };
}
// sell the item in a storage slot
function sellItem(i) {
  const n = S.store[i]; if (!n || !canSell(n)) return;
  S.store.splice(i, 1); const msg = paySale(n); save(); render();
  toast(msg);
}
// ---- Upgrades: bought with Reefs, from the button at the bottom left of the Home Base picture ----
const tierOpen = t => t === 1 || !!S.tech[TIER_TECH[t]];   // Tier I is open from the start
const upgradeOpen = u => tierOpen(u.tier) && (!u.needs || !!S.tech[u.needs]) && (!u.needsUp || has(u.needsUp));
let upTier = 1;   // the tier tab that is showing
function openUpgrades() {
  // locked upgrades are not shown at all; bought ones stay listed
  const list = UPGRADES.filter(u => u.tier === upTier && (has(u.id) || upgradeOpen(u))).sort((a, b) => a.name.localeCompare(b.name));
  const row = u => {
    const side = has(u.id) ? '<span class="chip">Owned</span>' : `<button class="small" data-up="${u.id}">${reefText(u.cost)}</button>`;
    return `<div class="trashrow uprow"><span><b>${esc(u.name)}</b><small>${esc(u.text)}</small></span>${side}</div>`;
  };
  // under a header for each group that has something to show
  const groups = UPGRADE_GROUPS.map(([g, title]) => { const mine = list.filter(u => u.group === g); return mine.length ? '<h3>' + title + '</h3>' + mine.map(row).join('') : ''; }).join('');
  openModal(`<p class="kicker">Home Base · you have ${reefText(S.reefs)}</p><h2>Upgrades</h2>
    <div class="uptabs">${UPGRADE_TIERS.map((n, i) => `<button class="tab${i + 1 === upTier ? ' on' : ''}" data-tier="${i + 1}">Tier ${n}</button>`).join('')}</div>
    ${tierOpen(upTier) ? '' : `<p class="hint">Research ${TECH.find(t => t.id === TIER_TECH[upTier]).name} in the Library to buy Tier ${UPGRADE_TIERS[upTier - 1]} upgrades.</p>`}
    <div class="trashlist">${list.length ? groups : tierOpen(upTier) ? '<p class="hint">No upgrades here yet.</p>' : ''}</div>
    <button class="big" id="okBtn">Done</button>`, 'info');
  $('okBtn').onclick = closeModal;
  for (const b of document.querySelectorAll('#modal [data-tier]')) b.onclick = () => { upTier = +b.dataset.tier; openUpgrades(); };
  for (const b of document.querySelectorAll('#modal [data-up]')) b.onclick = () => buyUpgrade(b.dataset.up);
}
function buyUpgrade(id) {
  const u = UPGRADES.find(x => x.id === id); if (!u || has(id) || !upgradeOpen(u)) return;
  if (S.reefs < u.cost) { toast('That costs ' + reefText(u.cost) + '. You do not have enough.'); return; }
  const sh = id === 'stall' ? ensureShop() : null;
  S.reefs -= u.cost; S.up[id] = true;
  if (sh) {   // today's counter gets its extra good at once
    const rest = shopGoods().filter(n => !sh.stock.includes(n));
    if (rest.length && sh.stock.length < shopSlots()) sh.stock.push(rest[Math.floor(Math.random() * rest.length)]);
  }
  save(); render(); openUpgrades();
  toast(u.name + ' bought.');
}

// ---- the Great Hall Library: spend Lore Fragments on research (the nodes sit over the picture, see sceneUI) ----
const loreCount = () => S.store.filter(isLore).length;
// take n Lore Fragments out of a list, the vanishing ones first
function spendLore(list, n) { for (let i = 0; i < n; i++) list.splice(list.includes(TRANS) ? list.indexOf(TRANS) : list.indexOf('Lore Fragment'), 1); return list; }
const techNeeds = t => [].concat(t.needs || []);   // a node can need one research, or several
const techOpen = t => techNeeds(t).every(id => !!S.tech[id]);
// the library gives 1 Lore Fragment every 24 hours, 22 with Well-studied (it does not pile up)
const LIB_EVERY = 24 * 3600 * 1000;
const libEvery = () => LIB_EVERY - (has('studied') ? 2 * 3600 * 1000 : 0);
const libWait = () => Math.max(0, ((S.lib && S.lib.last) || 0) + libEvery() - Date.now());
function collectLore() {
  if (libWait() > 0) return;
  if (!fits('Lore Fragment')) { toast('Storage is full. Make room first.'); return; }
  S.lib = S.lib || { last: 0 }; S.lib.last = Date.now(); S.store.push('Lore Fragment'); save(); render();
  toast('The scholars handed you a Lore Fragment.');
}
function libTimer() {
  if (screen !== 'library') return;
  const w = libWait(), b = $('libGo'), i = $('libInfo'); if (!b || !i) return;
  if (!w && b.disabled) { render(); return; }
  if (w) i.textContent = 'A new piece of lore will be available in ' + fmt(w) + '.';
}
function libraryHTML() {
  return `<div class="row head"><div><p class="kicker">Seneo</p><h2>The Great Hall Library</h2></div></div>
    ${LIBRARY_TEXT.map(x => `<p class="story">${esc(x)}</p>`).join('')}
    <button class="big" id="libGo"${libWait() ? ' disabled' : ''}>Collect · 1 Lore Fragment</button>
    <p class="hint" style="text-align:center">${rumorText()}. Rumors are picked up along the trail, and ${RUMOR_NEED} make a Lore Fragment.</p>
    <p class="hint" id="libInfo" style="text-align:center">${libWait() ? 'A new piece of lore will be available in ' + fmt(libWait()) + '.' : ''}</p>
    <p class="hint">Utilize the library's knowledge by researching pieces of lore picked up during expeditions. Select a node and spend Lore Fragments to unlock permanent characters, locations, upgrades, and more.</p>
    ${storageHTML()}`;
}
// a node: its name always, with a lock until it can be researched and a check once done
function techNodeHTML(t, H2) {
  const done = !!S.tech[t.id], open = techOpen(t), r = 12;
  const face = done ? '<span class="tick"></span>' : open ? '<span class="gem"></span>' : '<svg class="lockico" viewBox="0 0 10 12" shape-rendering="crispEdges" aria-hidden="true"><path d="M3 5V3.5a2 2 0 0 1 4 0V5" fill="none" stroke="currentColor" stroke-width="1.4"/><rect x="1" y="5" width="8" height="6" fill="currentColor"/><rect x="4.4" y="7" width="1.2" height="2.2" fill="#2a2018"/></svg>';
  return `<button class="node${done ? ' done' : ''}${open ? '' : ' locked'}" data-node="${t.id}" style="left:${(t.x - r) / W * 100}%;top:${(t.y - r) / H2 * 100}%;width:${r * 2 / W * 100}%;height:${r * 2 / H2 * 100}%" aria-label="${esc(t.name)}${open ? '' : ' (locked)'}">${face}<span class="nlabel">${esc(t.name)}</span></button>`;
}
// The nodes that are showing, where they sit. A character's node appears once they are in the group; those that
// are showing are spread evenly under Character Growth.
function libNodes() {
  const own = TECH.filter(t => t.of && CHAR_ORDER.includes(t.of)), gap = Math.min(72, 268 / Math.max(1, own.length - 1));
  return TECH.filter(t => !t.of).concat(own.map((t, i) => Object.assign({}, t, { x: Math.round(160 + (i - (own.length - 1) / 2) * gap) })));
}
// The paths and nodes as one layer taller than the picture, which scrolls up and down
function libNodesHTML() {
  const list = libNodes(), H2 = Math.max(H, Math.max(...list.map(t => t.y)) + 36);
  const paths = list.map(n => techNeeds(n).map(pid => {
    const par = list.find(x => x.id === pid); if (!par) return '';
    return `<line class="${S.tech[pid] ? 'lit' : ''}" x1="${par.x}" y1="${par.y}" x2="${n.x}" y2="${n.y}"/>`;
  }).join('')).join('');
  return `<div class="libwrap" style="height:${H2 / H * 100}%"><svg viewBox="0 0 ${W} ${H2}" preserveAspectRatio="none">${paths}</svg>${list.map(t => techNodeHTML(t, H2).replace('class="node', t.of ? 'class="node own' : 'class="node')).join('')}</div>`;
}
// tapping a node opens its card
function openTech(id) {
  const t = TECH.find(x => x.id === id); if (!t) return;
  // a locked node shows the same card, just without the Research button
  const done = !!S.tech[id], open = techOpen(t), enough = loreCount() >= t.cost;
  openModal(`<h2>${esc(t.name)} <small class="cost">(${t.cost} Lore Fragment${t.cost === 1 ? '' : 's'})</small></h2>
    <p class="story">${esc(t.text)}</p>
    <p class="hint"><b>Unlock:</b> ${esc(t.effect)}</p>
    ${done ? '<p class="hint">Researched.</p>' : ''}
    <div class="row"><button class="ghost" id="noBtn">Close</button>${done || !open ? '' : `<button class="big${enough ? '' : ' dim'}" id="yesBtn">Research</button>`}</div>`, 'info');
  $('noBtn').onclick = closeModal;
  if ($('yesBtn')) $('yesBtn').onclick = () => { closeModal(); research(id); };
}
function research(id) {
  const t = TECH.find(x => x.id === id); if (!t || S.tech[id]) return;
  if (!techOpen(t)) { toast('Research ' + techNeeds(t).filter(n => !S.tech[n]).map(n => TECH.find(x => x.id === n).name).join(' and ') + ' first.'); return; }
  if (loreCount() < t.cost) { toast('That needs ' + t.cost + ' Lore Fragments in storage. You have ' + loreCount() + '.'); return; }
  const gives = t.gives || [];
  const after = spendLore(S.store.slice(), t.cost).concat(gives);
  if (gives.length && used(after) > storeMax()) { toast('Your storage is full. Sell or throw something away first.'); return; }
  S.store = after;
  S.tech[id] = true;
  if (t.joins && !CHAR_ORDER.includes(t.joins)) { CHAR_ORDER.push(t.joins); initHW(t.joins); }
  if (id === 'mine') S.mine = S.mine || { last: 0 };
  save(); render();
  toast(t.joins ? CHARACTERS[t.joins].short + ' has joined the Wayfarers!' :id === 'store' ? 'Storage now holds ' + storeMax() + ' items.' : id === 'mine' ? 'The Cinnabar Mine tab is open.' : id === 'study' ? 'You gained 1 Lore Fragment.' : id === 'brew' ? 'The Alchemy Lab can now make Blasting Brew.' : id === 'packs' ? 'The Full Account expedition is open.' : id === 'tier2' ? 'Tier II upgrades are open.' : id === 'tier3' ? 'Tier III upgrades are open.' : id === 'record' ? 'The Scholar\'s Journal can now turn up in the Shop.' : id === 'narrows' ? 'The Narrows can now be explored.' : id === 'cuisine' ? 'New foods can now turn up in the Shop.' : id === 'armor' ? 'Padded Armor can now be worn on expeditions.' : id === 'growth' ? 'Characters now have a second ability slot.' : t.of ? CHARACTERS[t.of].short + ' learned ' + t.name + '.' : t.name + ' researched.');
}

// ---- the Cinnabar Mine (opened by the Mine Access research): every 4 hours, 2 Reefs can be collected; they do not pile up ----
const MINE_EVERY = 4 * 3600 * 1000;
const minePay = () => has('axes') ? 5 : 2;   // more with Platinum Tipped Axes
const mineWait = () => Math.max(0, ((S.mine && S.mine.last) || 0) + MINE_EVERY - Date.now());
// how many collections are waiting: 1, or 2 with Bigger Piles
const mineCap = () => has('piles') ? 2 : 1;
const mineReady = () => Math.max(0, Math.min(mineCap(), Math.floor((Date.now() - ((S.mine && S.mine.last) || 0)) / MINE_EVERY)));
// the wait until one more collection is added (0 = as full as it gets)
const mineNext = () => mineReady() >= mineCap() ? 0 : ((S.mine && S.mine.last) || 0) + (mineReady() + 1) * MINE_EVERY - Date.now();
function mineText() { const n = mineReady(), w = mineNext(); return !n ? 'The next share will be ready in ' + fmt(w) + '.' : (n > 1 ? n + ' shares of the profits are waiting.' : 'A share of the profits is waiting.') + (w ? ' Another will be ready in ' + fmt(w) + '.' : ''); }
// Rare Extraction: 1 Rare Mineral every 48 hr
const RARE_EVERY = 48 * 3600 * 1000;
const rareWait = () => Math.max(0, ((S.mine && S.mine.rare) || 0) + RARE_EVERY - Date.now());
const rareText = () => rareWait() ? 'The next Rare Mineral will be ready in ' + fmt(rareWait()) + '.' : 'A Rare Mineral is ready.';
function collectRare() {
  if (!S.tech.rare || rareWait() > 0) return;
  if (!fits('Rare Mineral')) { toast('Storage is full. Make room first.'); return; }
  S.mine = S.mine || { last: 0 }; S.mine.rare = Date.now(); S.store.push('Rare Mineral'); save(); render();
  toast('The miners handed over a Rare Mineral.');
}
function mineHTML() {
  const n = mineReady();
  return `<div class="row head"><div><p class="kicker">Rel'kalar</p><h2>The Cinnabar Mine</h2></div></div>
    <p class="story">Deep underground, Dwarves follow veins of red cinnabar through old lava tubes that now serve as tunnels. The ore is carried out and, in time, refined for its sulfur, which sells well. Yann arranged for the Wayfarers to receive a share of the profits.</p>
    <p class="hint" id="mineInfo">${mineText()}</p>
    <button class="big" id="mineGo" data-n="${n}"${n ? '' : ' disabled'}>Collect · ${reefText(Math.max(1, n) * minePay())}</button>
    <p class="hint">A share is ready every 4 hr. ${mineCap() > 1 ? 'Up to 2 shares can wait for you.' : 'It does not pile up while you are away.'}</p>
    ${S.tech.rare ? `<h3>Rare Extraction</h3><p class="hint" id="rareInfo">${rareText()}</p>
    <button class="big" id="rareGo"${rareWait() ? ' disabled' : ''}>Collect · 1 Rare Mineral</button>` : ''}
    ${storageHTML()}`;
}
function collectMine() {
  const n = mineReady(); if (!n) return;
  S.mine = S.mine || { last: 0 };
  S.mine.last = n >= mineCap() ? Date.now() : S.mine.last + n * MINE_EVERY;   // time already spent toward the next share is kept
  S.reefs += n * minePay(); save(); render();
  toast('The mine paid out ' + reefText(n * minePay()) + '.');
}
// keep the countdown on the mine page current, and show the button once the wait is over
function mineTimer() {
  if (screen !== 'mine') return;
  const b = $('mineGo'), i = $('mineInfo'); if (!b || !i) return;
  const r = $('rareGo');
  if (+b.dataset.n !== mineReady() || (r && r.disabled && !rareWait())) { render(); return; }
  i.textContent = mineText();
  if ($('rareInfo')) $('rareInfo').textContent = rareText();
}

// ---- the Alchemy Lab: spend Alchemical Ingredients (and sometimes Reefs) to craft items of the magick variety (more recipes will come later) ----
// every 4 hours the lab has Ingredients to collect; like the mine, they do not pile up
const LAB_EVERY = 4 * 3600 * 1000, LAB_YIELD = 2;
const labYield = () => LAB_YIELD + (has('excess') ? 2 : 0);   // more with Excess Materials
const labWait = () => Math.max(0, ((S.lab && S.lab.last) || 0) + LAB_EVERY - Date.now());
const ingText = n => n + (n === 1 ? ' Alchemical Ingredient' : ' Alchemical Ingredients');
// a recipe's items as [name, how many]
const craftItems = c => [...new Set(c.items || [])].map(n => [n, c.items.filter(x => x === n).length]);
const herbReady = () => learned('herbgrower') && S.herb !== todayKey();
const craftIng = c => Math.max(0, c.ing - (herbReady() ? HERB_CUT : 0));
const craftCost = c => [ingText(craftIng(c)), c.reefs ? reefText(c.reefs) : ''].concat(craftItems(c).map(([n, k]) => k + ' ' + n)).filter(Boolean).join(' + ');
const craftOpen = c => !c.tech || !!S.tech[c.tech];
// can the player pay for it: the Ingredients, the Reefs and any items from storage
const canPay = c => S.ing >= craftIng(c) && S.reefs >= (c.reefs || 0) && craftItems(c).every(([n, k]) => S.store.filter(x => x === n).length >= k);
// a recipe button on the lab picture: the item's icon with its name and cost (only unlocked recipes are drawn)
function recipeHTML(c, x, y) {
  const r = 17;
  const label = `<span class="nlabel"><b>${esc(c.name)}</b><i>${icon('ingredients')}${craftIng(c)}${c.reefs ? ' ' + icon('reefs') + c.reefs : ''}${craftItems(c).map(([n, k]) => ' ' + icon(n) + k).join('')}</i></span>`;
  return `<button class="node recipe" data-recipe="${esc(c.name)}" style="left:${(x - r) / W * 100}%;top:${(y - r) / H * 100}%;width:${r * 2 / W * 100}%;height:${r * 2 / H * 100}%" aria-label="${esc(c.name)}">${icon(c.name)}${label}</button>`;
}
// tapping a recipe opens its card
function openRecipe(name) {
  const c = CRAFTS.find(x => x.name === name); if (!c || !craftOpen(c)) return;
  openModal(`<div class="prof"><span class="itemico">${icon(name)}</span><div><p class="kicker">Alchemy Lab · recipe</p><h2>${esc(name)}</h2></div></div>
    <p class="story">${esc(ITEMS[name].text)}</p>
    <p class="hint"><b>Cost:</b> ${esc(craftCost(c))}</p>
    <div class="row"><button class="ghost" id="noBtn">Close</button><button class="big${canPay(c) ? '' : ' dim'}" id="yesBtn">Craft</button></div>`, 'info');
  $('noBtn').onclick = closeModal;
  $('yesBtn').onclick = () => { closeModal(); craft(name); };
}
function collectLab() {
  if (labWait() > 0) return;
  S.lab = { last: Date.now() }; S.ing += labYield(); save(); render();
  toast('Gathered ' + ingText(labYield()) + '.');
}
function labTimer() {
  if (screen !== 'lab') return;
  const w = labWait(), b = $('labGo'), i = $('labInfo'); if (!b || !i) return;
  if (!w && b.disabled) { render(); return; }
  if (w) i.textContent = 'More Alchemical Ingredients will be ready in ' + fmt(w) + '.';
}
function labHTML() {
  const w = labWait();
  return `<div class="row head"><div><p class="kicker">Somewhere in the Kimenzo Territory</p><h2>The Alchemy Lab</h2></div></div>
    <p class="story">Here the sun sits on the horizon and the sky stays golden and violet. Alchemy is the study of bringing order to the Chaos within things, and most of it is plain work: measuring, heating and mixing ingredients on a long table, among shelves of herbs, sulfur, ashes and powders.</p>
    <p class="hint" id="labInfo">${w ? 'More Alchemical Ingredients will be ready in ' + fmt(w) + '.' : 'Alchemical Ingredients are ready.'}</p>
    <button class="big" id="labGo"${w ? ' disabled' : ''}>Collect · ${ingText(labYield())}</button>
    <p class="hint">Alchemical Ingredients can be collected every 4 hr. They do not pile up while you are away.</p>
    ${herbReady() ? '<p class="hint good">Herb Grower: the first craft today costs ' + HERB_CUT + ' fewer Alchemical Ingredients.</p>' : ''}
    <p class="hint">Tap a recipe on the picture to craft it. Recipes use Alchemical Ingredients, and some also cost Reefs or items. Crafted items go into your storage.</p>
    ${storageHTML()}`;
}
function craft(name) {
  const c = CRAFTS.find(x => x.name === name); if (!c || !craftOpen(c)) return;
  if (!canPay(c)) { toast('That costs ' + craftCost(c) + '. You do not have enough.'); return; }
  const left = S.store.slice(); for (const n of c.items || []) left.splice(left.indexOf(n), 1);
  if (!fits(name, left)) { toast('Your storage is full. Sell or throw something away first.'); return; }
  S.ing -= craftIng(c); S.reefs -= c.reefs || 0;
  if (herbReady()) S.herb = todayKey();
  for (const n of c.items || []) S.store.splice(S.store.indexOf(n), 1);
  S.store.push(name);
  if (name === TRANS) S.fade = (S.fade || []).concat(Date.now() + FADE_MS);
  save(); render();
  toast('Crafted ' + name + '.');
}
// ---- Transmuted Lore Fragments vanish. S.fade = when each one goes. If there are fewer of them than times (one was spent,
// sold or thrown away), the soonest time is the one dropped.
function fadeLore() {
  const carried = S.exp ? S.exp.carry || {} : {};
  const count = S.store.concat(S.pend, Object.values(carried)).filter(n => n === TRANS).length;
  const times = (S.fade || []).slice().sort((a, b) => a - b), before = times.join();
  while (times.length > count) times.shift();
  while (times.length < count) times.push(Date.now() + FADE_MS);   // one that arrived another way (dev mode)
  let gone = 0;
  while (times.length && times[0] <= Date.now()) {
    times.shift(); gone++;
    if (S.store.includes(TRANS)) S.store.splice(S.store.indexOf(TRANS), 1);
    else if (S.pend.includes(TRANS)) S.pend.splice(S.pend.indexOf(TRANS), 1);
    else delete carried[Object.keys(carried).find(k => carried[k] === TRANS)];
  }
  if (times.join() === before && !gone) return;
  S.fade = times; save();
  if (gone) { plan.bag = {}; toast('A Transmuted Lore Fragment vanished.'); render(); }
}
// ---- daily things: Johr's Plant Seller Reef, the Shop's stock, and the Fishing Net ----
const plantPay = () => has('thumbs') ? 3 : 1;   // Plant Seller: more with Green Thumbs
function dailyBonus() {
  const k = todayKey(); if (S.daily === k) return;
  S.daily = k;
  const who = CHAR_ORDER.filter(id => (CHARACTERS[id].ability || {}).name === 'Plant Seller');
  const news = [];
  if (who.length) { const pay = who.length * plantPay(); S.reefs += pay; news.push(names(who) + ' sold some plants: +' + reefText(pay) + '.'); }
  // Shrine: one random Syana Empire character gains Lucky
  const faithful = has('shrine') ? CHAR_ORDER.filter(id => tagList(id, 'origin').includes('Syana Empire') && !conds(id).missing && stacks(id, 'lucky') < MAX_STACKS && !conds(id).cursed) : [];
  if (faithful.length) { const id = faithful[Math.floor(Math.random() * faithful.length)]; giveCond(id, 'lucky'); news.push(CHARACTERS[id].short + ' visited the Shrine and is Lucky.'); }
  if (news.length) toast(news.join(' '));
  save();
}
// what the Shop can put out right now
const shopGoods = () => SHOP_STOCK.filter(s => !s.tech || learned(s.tech)).map(s => s.name);
// the Shop puts SHOP_SLOTS different goods on the counter each day (1 more with Larger Stall)
const shopSlots = () => SHOP_SLOTS + (has('stall') ? 1 : 0);
function ensureShop() {
  const k = todayKey();
  if (!S.shop || S.shop.day !== k) {
    // a fresh random pick each day (one of each good), different from yesterday's counter
    const prev = (S.shop && S.shop.stock || []).join('|');
    let pick;
    for (let tries = 0; tries < 20; tries++) {
      const pool = shopGoods();
      for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const x = pool[i]; pool[i] = pool[j]; pool[j] = x; }
      pick = pool.slice(0, shopSlots());
      if (pick.join('|') !== prev) break;
    }
    S.shop = { day: k, stock: pick, sold: [] }; save();
  }
  return S.shop;
}
function buyItem(name) {
  const sh = ensureShop(), g = SHOP_STOCK.find(s => s.name === name);
  if (!g || !sh.stock.includes(name) || sh.sold.includes(name)) return;
  if (S.reefs < g.price) { toast('That costs ' + g.price + (g.price === 1 ? ' Reef.' : ' Reefs.') + ' You do not have enough.'); return; }
  if (!fits(name)) { toast('Your storage is full. Sell or throw something away first.'); return; }
  S.reefs -= g.price; S.store.push(name); sh.sold.push(name); save(); closeModal(); render();
  toast('Bought ' + name + ' for ' + g.price + (g.price === 1 ? ' Reef.' : ' Reefs.'));
}
function netUses() { return S.net && S.net.day === todayKey() ? S.net.n : 0; }
function useNet() {
  if (netUses() >= NET_USES) { toast('The shallows are quiet now. Try again tomorrow.'); return; }
  if (!fits('Fish')) { toast('Your storage is full, so there is no room for a fish.'); return; }
  S.net = { day: todayKey(), n: netUses() + 1 }; S.store.push('Fish'); save(); closeModal(); render();
  toast('Caught a Fish! ' + (NET_USES - netUses()) + (NET_USES - netUses() === 1 ? ' cast' : ' casts') + ' left today.');
}
// ---- the Bath House: once a day a soak removes every Tired stack from a character; more soaks cost Reefs ----
function dayKey(t) { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function todayKey() { return dayKey(Date.now()); }
function bathUses() { return S.bath && S.bath.day === todayKey() ? S.bath.n : 0; }
const freeBaths = () => DAY_FREE_BATH + (has('pass') ? 1 : 0);   // Membership Pass: 1 more free soak
function bathCost() { const paid = bathUses() - freeBaths(); return paid < 0 ? 0 : BATH_PRICE + paid; }   // the first paid soak of the day costs 5 Reefs, the next 6, ...
function costText(c) { return c === 0 ? 'Free' : c + ' ' + (c === 1 ? 'Reef' : 'Reefs'); }
// remove Tired stacks from a character (n = how many, or 'all')
function dropTired(id, n) {
  const c = S.cond[id]; if (!c || !conds(id).tired) return false;
  const left = n === 'all' ? 0 : stacks(id, 'tired') - n;
  c.n = c.n || {};
  if (left <= 0) { c.tired = 0; c.n.tired = 0; } else c.n.tired = left;
  return true;
}
function soak(id) {
  const cost = bathCost();
  if (status(id) === 'away' || !(conds(id).tired || conds(id).itching)) return;
  if (S.reefs < cost) { toast('A soak costs ' + costText(cost) + '. You do not have enough Reefs.'); return; }
  S.reefs -= cost; dropTired(id, 'all'); if (S.cond[id]) delete S.cond[id].itching; S.bath = { day: todayKey(), n: bathUses() + 1 }; save(); render();
  toast(CHARACTERS[id].short + ' soaks and comes out refreshed.');
}
function bathHTML() {
  const cost = bathCost();
  const rows = CHAR_ORDER.map(id => {
    const away = status(id) === 'away', tired = stacks(id, 'tired'), dirty = tired > 0 || !!conds(id).itching, can = !away && dirty;
    return `<div class="char"><span class="pf" data-id="${id}"></span><span class="ci"><b>${esc(CHARACTERS[id].name)}</b>
      <span class="tags" data-cond="${id}" data-none="1">${condsHTML(id) || '<span class="hint">None</span>'}</span>
      <span class="status s-${status(id)}" data-st="${id}">${statusText(id)}</span></span>
      <button class="small" data-soak="${id}" ${can ? '' : 'disabled'}>${away ? 'Away' : dirty ? 'Soak · ' + costText(cost) : 'No need'}</button></div>`;
  }).join('');
  return `<div class="row head"><div><p class="kicker">Seneo</p><h2>The Bath House</h2></div></div>
    <p class="story">Warm, still water under hanging vines and ferns, with flowers floating at the edges. Nobody here is in a hurry. A soak washes off every stack of Tired, and any Itching.</p>
    <p class="hint">${bathUses() < freeBaths() ? (freeBaths() - bathUses() === 1 ? 'You have 1 free soak left today.' : 'You have ' + (freeBaths() - bathUses()) + ' free soaks today.') : 'No free soaks are left today. More soaks cost Reefs, and each one costs 1 more than the last. It resets at the start of a new day.'}</p>
    <h3>Who soaks</h3><div class="roster">${rows}</div>`;
}
// the slots that belong to the whole team: the satchel, plus the food-only one from Pack Rations
const sharedSlots = () => has('rations') ? ['satchel', 'rations'] : ['satchel'];
const isShared = k => k === 'satchel' || k === 'rations';
const canCarry = (k, n) => k === 'rations' ? !!(ITEMS[n] || {}).food : k === 'satchel' || !(ITEMS[n] || {}).only || ITEMS[n].only === slotOwner(k);
const ARMOR_SPOT = -1;   // the place in plan.bag of the Padded Armor, which is not in storage
const bagName = i => i === ARMOR_SPOT ? ARMOR : S.store[i];
// make sure the satchel and slot choices still point at real, different items
function cleanBag() {
  const seen = new Set(), nb = {};
  for (const k of sharedSlots().concat(...plan.team.map(slotsOf))) {
    const i = plan.bag[k], n = bagName(i);
    if (i === ARMOR_SPOT && (isShared(k) || !armorFree())) continue;
    if (i != null && n && !seen.has(i) && canCarry(k, n)) { nb[k] = i; seen.add(i); }
  }
  plan.bag = nb;
}
// what each slot would carry, as { slot: item name }
const bagged = () => Object.fromEntries(Object.entries(plan.bag).map(([k, i]) => [k, bagName(i)]));
// one item slot under a character's tile (Pack Man gives Lukas two)
function slotBox(k) {
  const i = plan.bag[k], n = i != null ? bagName(i) : null;
  return `<button class="bbox${n ? ' full' : ''}" data-bag="${k}" aria-label="${esc(CHARACTERS[slotOwner(k)].short)}: ${n ? esc(n) : 'empty slot'}">${n ? icon(n) + '<span>' + esc(n) + '</span>' : '<em>+ Item</em>'}</button>`;
}
// the rows for what the whole team shares: the satchel, and the food slot
function bagHTML() {
  return `<div class="bag">${sharedSlots().map(k => {
    const i = plan.bag[k], n = i != null ? S.store[i] : null;
    return `<button class="bagrow" data-bag="${k}"><span class="bw"><span class="satico">${icon('satchel')}</span><span class="bn">${k === 'rations' ? 'Food' : 'Satchel'}</span></span><span class="bbox${n ? ' full' : ''}">${n ? icon(n) + '<span>' + esc(n) + '</span>' : ''}</span></button>`;
  }).join('')}</div>`;
}
const eventsText = ([a, b]) => a === b ? a + (a === 1 ? ' event' : ' events') : a + '-' + b + ' events';
function planHTML() {
  const L = LOCATIONS[plan.loc], diffs = unlockedDiffs(plan.loc);
  plan.team = plan.team.filter(id => status(id) === 'ready').slice(0, MAX_TEAM);
  cleanBag();
  if (!diffs.some(d => d.level === plan.diff)) plan.diff = diffs[0].level;
  const dif = diffs.find(d => d.level === plan.diff) || diffs[0];
  const lens = L.lengths.filter(l => !l.tech || S.tech[l.tech]);
  if (!lens.some(l => l.id === plan.len)) plan.len = lens[0].id;
  return `<div class="row head"><h2>Plan an expedition</h2><button class="small ghost" id="backBtn">Back</button></div>
    <h3>1 · Who goes <span class="count">${plan.team.length} / ${MAX_TEAM}</span></h3><p class="hint">${matchMedia('(pointer: coarse)').matches ? 'Hold' : 'Right-click'} a character to see their sheet. A chosen character has an item slot underneath.</p>
    <div class="picks crew">${CHAR_ORDER.map(pickCard).join('')}</div>
    <h3>2 · Team items</h3>
    ${bagHTML()}
    <p class="hint">Items come out of storage and come back with the team (if the item isn't expended).</p>
    <h3>3 · Where</h3>
    <select id="locSel" class="locsel" aria-label="Location">${Object.values(LOCATIONS).map(l => `<option value="${l.id}"${l.id === plan.loc ? ' selected' : ''}>${esc(l.name)}</option>`).join('')}</select>
    <div class="card loc on"><p class="kicker">${esc(L.continent)}</p><h4>${esc(L.name)}</h4><p class="story">${esc(L.blurb)}</p></div>
    <h3>4 · Region</h3>
    <div class="diffs">${diffs.map(d => `<button class="diff${plan.diff === d.level ? ' on' : ''}" data-diff="${d.level}">${esc(d.name)}</button>`).join('')}</div>
    <p class="hint">${esc(dif.blurb)}</p>
    <h3>5 · How long</h3>
    ${(() => { const f = timeFactor(plan.team); return f > 1 ? '<p class="hint bad">Tired team members make this expedition ' + Math.round((f - 1) * 100) + '% longer.</p>' : f < 1 ? '<p class="hint good">Energetic team members make this expedition ' + Math.round((1 - f) * 100) + '% shorter.</p>' : ''; })()}
    ${plan.team.some(id => conds(id).cursed) ? '<p class="hint bad">A Cursed team member gets no benefit from tags, and their top item has no effect.</p>' : ''}
    <div class="lens${lens.length > 3 ? ' four' : ''}">${lens.map(l => `<button class="len${plan.len === l.id ? ' on' : ''}" data-len="${l.id}"><b>${l.name}</b><span>${durText(tripMs(l, plan.team, bagged()))}</span><small>${basePay(l, dif, soloist(plan.team))} base ${basePay(l, dif, soloist(plan.team)) === 1 ? 'Reef' : 'Reefs'}<br>${eventsText(eventRange(l, plan.team))}</small></button>`).join('')}</div>
    ${armorFactor(bagged()) > 1 ? '<p class="hint bad">Padded Armor makes this expedition ' + Math.round(ARMOR_SLOW * 100) + '% longer.</p>' : ''}
    ${berriesWork(plan.team, bagged()) ? '<p class="hint good">Highland Berries make this expedition ' + Math.round(BERRY_CUT * 100) + '% shorter.</p>' : ''}
    ${soloist(plan.team) ? '<p class="hint good">Soloist: half the time, base Reefs and events.</p>' : ''}
    ${cartReady() ? '<p class="hint good">Expanded Cartography shortens the first expedition today.</p>' : ''}
    <button class="big" id="goBtn" ${plan.team.length ? '' : 'disabled'}>${plan.team.length ? 'Set out · ' + durText(tripMs(L.lengths.find(l => l.id === plan.len), plan.team, bagged())) : 'Pick at least one adventurer'}</button>`;
}
// choose what goes in the satchel or a character's slot
function pickItem(key) {
  const taken = new Set(Object.entries(plan.bag).filter(([k]) => k !== key).map(([, i]) => i));
  const opts = S.store.map((n, i) => ({ n, i })).filter(({ n, i }) => !taken.has(i) && canCarry(key, n));
  // the Padded Armor is offered to one character at a time, alongside what is in storage
  if (!isShared(key) && armorFree() && !taken.has(ARMOR_SPOT)) opts.push({ n: ARMOR, i: ARMOR_SPOT });
  const label = key === 'satchel' ? 'the satchel' : key === 'rations' ? 'the food slot' : CHARACTERS[slotOwner(key)].short + '\'s slot';
  openModal(`<p class="kicker">Bring along</p><h2>${key === 'satchel' ? 'The satchel' : key === 'rations' ? 'The food slot' : esc(label)}</h2>
    <p class="story">${opts.length ? 'Pick one item from storage for ' + label + '.' : 'Nothing in storage to bring.'}</p>
    <div class="choices">${opts.map(({ n, i }) => `<button class="choice" data-i="${i}">${icon(n)}<span>${esc(n)}<small class="note">${esc((ITEMS[n] || {}).text || '')}</small></span></button>`).join('')}
    ${plan.bag[key] != null ? '<button class="choice" data-i="none"><span>Leave it empty</span></button>' : ''}</div>
    <button class="ghost" id="okBtn">Cancel</button>`, 'info');
  $('okBtn').onclick = closeModal;
  for (const b of document.querySelectorAll('#modal .choice')) b.onclick = () => { if (b.dataset.i === 'none') delete plan.bag[key]; else plan.bag[key] = +b.dataset.i; closeModal(); render(); };
}
function wire() {
  const on = (id, f) => { const el = $(id); if (el) el.onclick = f; };
  on('planBtn', () => { plan.team = CHAR_ORDER.filter(id => status(id) === 'ready').slice(0, MAX_TEAM); plan.bag = {}; screen = 'plan'; render(); });
  on('backBtn', () => { screen = 'hall'; render(); });
  on('homeBtn', nextEnd);
  on('lastBtn', () => showReport(S.last));
  on('goBtn', () => {
    if (!plan.team.length || S.exp) return;
    cleanBag();
    const carry = {}; for (const k in plan.bag) carry[k] = bagName(plan.bag[k]);
    Object.values(plan.bag).filter(i => i !== ARMOR_SPOT).sort((a, b) => b - a).forEach(i => S.store.splice(i, 1));   // the carried items leave storage until the team is home
    S.exp = makeExp(plan.team, plan.len, plan.diff, carry, plan.loc); S.firstTrip = todayKey(); plan.bag = {}; save();
    screen = 'hall'; render();
  });
  for (const b of document.querySelectorAll('.char[data-id]')) b.onclick = () => showProfile(b.dataset.id);
  for (const b of document.querySelectorAll('[data-pick]')) {
    const id = b.dataset.pick;
    onHold(b, () => showProfile(id));
    b.onclick = () => {
      if (status(id) !== 'ready') return;
      if (plan.team.includes(id)) plan.team = plan.team.filter(x => x !== id);
      else if (plan.team.length >= MAX_TEAM) { toast(`An expedition can have at most ${MAX_TEAM} characters.`); return; }
      else plan.team = plan.team.concat(id);
      render();
    };
  }
  for (const b of document.querySelectorAll('.len')) b.onclick = () => { plan.len = b.dataset.len; render(); };
  for (const b of document.querySelectorAll('.diff')) b.onclick = () => { plan.diff = +b.dataset.diff; render(); };
  if ($('locSel')) $('locSel').onchange = () => { plan.loc = $('locSel').value; plan.diff = 1; render(); };
  for (const b of document.querySelectorAll('[data-bag]')) b.onclick = () => pickItem(b.dataset.bag);
  for (const b of document.querySelectorAll('.slot.full')) b.onclick = () => { if (!dragMoved) showItem(+b.dataset.store); };
  for (const b of document.querySelectorAll('[data-good]')) b.onclick = () => askBuy(b.dataset.good);
  on('mineGo', collectMine);
  on('rareGo', collectRare);
  on('labGo', collectLab);
  on('libGo', collectLore);
  on('sellOpen', openSell);
  on('restockOpen', askRestock);
  for (const b of document.querySelectorAll('[data-soak]')) b.onclick = () => soak(b.dataset.soak);
  if (screen === 'shop') setupSellDrag();
}
// In the shop, an item in storage can be dragged (mouse or finger) onto the Sell button to sell it
let dragMoved = false;
function setupSellDrag() {
  for (const b of document.querySelectorAll('.slot.full')) {
    b.style.touchAction = 'none'; b.style.userSelect = 'none'; b.ondragstart = e => e.preventDefault();
    b.addEventListener('pointerdown', ev => {
      if (ev.button > 0) return;
      ev.preventDefault();   // stops the browser's own drag or text selection from cancelling ours
      const i = +b.dataset.store, n = S.store[i], sx = ev.clientX, sy = ev.clientY;
      let ghost = null;
      const sell = () => $('sellOpen');
      const over = (x, y) => { const r = sell() && sell().getBoundingClientRect(); return !!r && x >= r.left - 30 && x <= r.right + 30 && y >= r.top - 30 && y <= r.bottom + 30; };
      const move = e2 => {
        if (!ghost && Math.hypot(e2.clientX - sx, e2.clientY - sy) < 8) return;
        if (!ghost) { ghost = document.createElement('div'); ghost.className = 'dragghost'; ghost.innerHTML = icon(n); document.body.appendChild(ghost); dragMoved = true; b.classList.add('lifted'); if (sell()) sell().classList.add('ready'); }
        ghost.style.left = e2.clientX + 'px'; ghost.style.top = e2.clientY + 'px';
        if (sell()) sell().classList.toggle('over', over(e2.clientX, e2.clientY));
      };
      const up = e2 => {
        document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
        if (!ghost) return;
        ghost.remove(); b.classList.remove('lifted');
        if (sell()) sell().classList.remove('ready', 'over');
        if (e2.type === 'pointerup' && over(e2.clientX, e2.clientY)) { if (canSell(n)) sellItem(i); else toast(n + ' cannot be sold.'); }
        setTimeout(() => { dragMoved = false; }, 0);
      };
      document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    });
  }
}
// The parts of the panel that change every second

function renderLive(force) {
  checkTip();
  $('purse').innerHTML = `${icon('reefs')}<b>${S.reefs}</b>`;
  $('ingPurse').innerHTML = `${icon('ingredients')}<b>${S.ing}</b>`;
  for (const el of document.querySelectorAll('[data-st]')) { const id = el.dataset.st; el.textContent = statusText(id); el.className = 'status s-' + status(id); }
  for (const el of document.querySelectorAll('[data-cond]')) { const h = condsHTML(el.dataset.cond, !!el.dataset.brief) || (el.dataset.none ? '<span class="hint">None</span>' : ''); if (el._h !== h) { el.innerHTML = h; el._h = h; } }
  for (const s of document.querySelectorAll('[data-finds]')) s.textContent = findText();
  const e = S.exp;
  if (!e) return;
  const el = elapsed(e);
  for (const b of document.querySelectorAll('[data-bar]')) b.style.width = (el / e.dur * 100) + '%';
  for (const s of document.querySelectorAll('[data-left]')) s.textContent = e.done || el >= e.dur ? 'Arrived home' : fmt(e.dur - el) + ' left';
  for (const s of document.querySelectorAll('[data-pct]')) s.textContent = Math.floor(el / e.dur * 100) + '%';
}

// =====================================================================
// TRAIL FINDS: while a team is out, something now and then turns up in the expedition picture, to be tapped.
// Only one waits at a time, and it is gone once the expedition is over. S.exp.find = { at: when the next may appear,
// kind, look (what is waiting), n: how many were collected this expedition }
// =====================================================================
// gap = seconds before a find appears (from setting out, then from each one collected), max = most per expedition
const FINDS = { short: { gap: [60, 120], max: 1 }, mid: { gap: [150, 210], max: 3 }, long: { gap: [480, 600], max: 6 }, full: { gap: [1800, 2700], max: 8 } };
const FIND_DAY = 15;      // most finds collected each day
const RUMOR_NEED = 10;    // Rumors that make 1 Lore Fragment
// what turns up: its chance, and the two ways it can look
const FIND_KINDS = [{ kind: 'ing', p: 0.4, looks: ['herb', 'mineral'] }, { kind: 'reefs', p: 0.4, looks: ['glint'] }, { kind: 'rumor', p: 0.2, looks: ['page', 'traveler'] }];
const FIND_NAMES = { herb: 'an herb', mineral: 'a mineral', glint: 'a glint', page: 'a torn page', traveler: 'a passing traveler' };
const findsToday = () => (S.finds && S.finds.day === todayKey() ? S.finds.n : 0);
const findGap = e => { const [a, b] = (FINDS[e.len] || FINDS.mid).gap; return (a + Math.random() * (b - a)) * 1000; };
const tripOver = e => e.done || now() - e.start >= e.dur;
function updateFind() {
  const e = S.exp; if (!e || e.devTest || tripOver(e)) return;
  if (!e.find) { e.find = { at: e.start + findGap(e), n: 0, kind: null }; save(); }
  const f = e.find;
  if (f.kind || f.n >= (FINDS[e.len] || FINDS.mid).max || findsToday() >= FIND_DAY || now() < f.at) return;
  let x = Math.random(), k = FIND_KINDS[0];
  for (const t of FIND_KINDS) { k = t; x -= t.p; if (x < 0) break; }
  f.kind = k.kind; f.look = k.looks[Math.floor(Math.random() * k.looks.length)];
  save();
}
function collectFind() {
  const e = S.exp; if (!e || tripOver(e) || !e.find || !e.find.kind) return;
  const f = e.find;
  let msg;
  if (f.kind === 'ing') { S.ing += 1; msg = '+1 Alchemical Ingredient'; }
  else if (f.kind === 'reefs') { const n = Math.random() < 0.5 ? 1 : 2; S.reefs += n; msg = '+' + reefText(n); }
  else { S.rumor = (S.rumor || 0) + 1; msg = '+1 Rumor'; }
  S.finds = { day: todayKey(), n: findsToday() + 1 };
  f.n++; f.kind = f.look = null; f.at = now() + findGap(e);
  save(); toast(msg); renderLive(false); convertRumors();
}
// 25 Rumors become a Lore Fragment as soon as storage has room for one
function convertRumors() {
  if ((S.rumor || 0) < RUMOR_NEED || !fits('Lore Fragment')) return;
  S.rumor -= RUMOR_NEED; S.store.push('Lore Fragment'); save(); render();
  toast(RUMOR_NEED + ' Rumors came together into a Lore Fragment.');
}
const rumorText = () => 'Rumors: ' + Math.min(S.rumor || 0, RUMOR_NEED) + ' / ' + RUMOR_NEED + ((S.rumor || 0) >= RUMOR_NEED ? ' (make room in storage)' : '');
const findText = () => 'Trail finds today: ' + findsToday() + ' / ' + FIND_DAY + ' · ' + rumorText();
// draws the waiting find into the expedition picture, and keeps a button over it
function drawFind(c, t) {
  const box = document.getElementById('expFind'); if (!box) return;
  const e = S.exp, f = e && e.find;
  if (!f || !f.kind || tripOver(e)) { if (box.firstChild) box.textContent = ''; return; }
  let x = 238, y = DES.feet - 4, h = 18;
  // a soft pulsing glow behind it, so it stands out from the plants and rocks
  const glow = (gx, gy) => { c.fillStyle = '#fff0b0'; for (const r of [13, 10, 7]) { c.globalAlpha = 0.12 + 0.06 * Math.sin(t / 300); c.beginPath(); c.arc(gx, gy, r, 0, Math.PI * 2); c.fill(); } c.globalAlpha = 1; };
  if (f.look === 'traveler') {   // strolls back and forth ahead of the team
    const ph = (t / 9000) % 2, face = ph < 1 ? 1 : -1;
    x = Math.round(200 + 80 * (ph < 1 ? ph : 2 - ph)); y = DES.feet + 4; h = 24;
    glow(x, y - 11);
    drawParts(c, LOOKS.caravaner(0, (t % 3000) < 150, t), x, y - (Math.floor(t / 220) % 2), face, 1, CHAR_INK);
  } else {
    y += Math.round(Math.sin(t / 350) * 2);
    glow(x, y);
    c.drawImage(ICON_CV['find ' + f.look], x - 9, y - 9, 18, 18);
    y += 9;
  }
  // a twinkle, so it catches the eye
  const s = Math.floor(t / 260) % 4, sx = x + [9, -10, 7, -8][s], sy = y - h + [2, 6, -3, 0][s];
  c.fillStyle = '#fff6c8'; c.fillRect(sx - 2, sy, 5, 1); c.fillRect(sx, sy - 2, 1, 5);
  let b = box.firstChild;
  if (!b) { b = document.createElement('button'); b.type = 'button'; b.onclick = collectFind; box.appendChild(b); }
  b.setAttribute('aria-label', 'Collect ' + FIND_NAMES[f.look]);
  b.style.left = (x / W * 100) + '%'; b.style.top = ((y - h / 2) / H * 100) + '%';
}

// =====================================================================
// THE CLOCK: daily things, countdowns, and the trip ending (4 times a second)
// =====================================================================
function tick() {
  dailyBonus();
  ensureVisitor();
  ensureContract();
  fadeLore();
  mineTimer(); libTimer(); labTimer();
  const e = S.exp;
  if (e && !e.done && now() - e.start >= e.dur) {
    e.done = true; save();
    toast(`${names(e.team)} ${e.team.length > 1 ? 'are' : 'is'} back in Seneo!`);
    render();
  }
  updateFind(); convertRumors();
  renderLive(false);
}

// =====================================================================
// THE PICTURE: draws the hall, the shop, or the desert every frame
// =====================================================================
const cv = $('cv'), cx = cv.getContext('2d'); cx.imageSmoothingEnabled = false;
const HW = {};
function initHW(id) { const fl = HALL.floors[CHARACTERS[id].floor]; HW[id] = { x: fl.min + 20 + Math.random() * 40, tx: 0, wait: 1000 + Math.random() * 2000, face: 1, walkT: 0, say: null, sayT: 0 }; }
for (const id of CHAR_ORDER) initHW(id);
function updateHall(dt, t) {
  for (const id of CHAR_ORDER) {
    const h = HW[id], fl = HALL.floors[CHARACTERS[id].floor];
    if (status(id) !== 'ready') { h.say = null; continue; }
    if (h.say && t > h.sayT) h.say = null;
    if (h.wait > 0) { h.wait -= dt; if (h.wait <= 0) h.tx = fl.min + Math.random() * (fl.max - fl.min); continue; }
    const d = h.tx - h.x;
    if (Math.abs(d) < 1) {
      h.wait = 1500 + Math.random() * 4500; h.walkT = 0;
      const lines = DIALOGUE.hall[id] || [];
      if (lines.length && Math.random() < 0.3 && !CHAR_ORDER.some(o => HW[o].say)) { h.say = lines[Math.floor(Math.random() * lines.length)]; h.sayT = t + 3500; }
    } else { h.face = Math.sign(d); h.x += Math.sign(d) * Math.min(Math.abs(d), dt * 0.025); h.walkT += dt; }
  }
}
const blinkOf = (id, t) => ((t + ({ johr: 0, ashala: 1700, yann: 900, ronan: 2600, lukas: 1300, coreek: 2100, ulnora: 500 }[id] || 0)) % 3600) < 140;
let bubbles = [];   // [{x, y, text, who}] in canvas pixels, shown as HTML over the picture
// Only one bed: the first injured character in the roster lies in it, the others are not shown
function bedder() { return CHAR_ORDER.find(i => status(i) === 'resting'); }
function drawHall(t) {
  cx.drawImage(HALL_BG, 0, 0);
  drawHallLive(cx, t);
  bubbles = [];
  for (const id of CHAR_ORDER) {
    const st = status(id), h = HW[id], feet = HALL.floors[CHARACTERS[id].floor].feet;
    if (st === 'resting') { if (id === bedder()) drawSleeper(cx, id, t); continue; }
    if (st === 'away' || st === 'missing') continue;
    const frame = h.walkT > 0 && h.wait <= 0 ? 1 + (Math.floor(h.walkT / 140) % 4) : 0;   // 0 = standing, 1-4 = walking
    drawChar(cx, id, h.x, feet, { frame, face: h.face, blink: blinkOf(id, t), t, k: HALL.k });
    if (h.say) bubbles.push({ x: h.x, y: feet + HITBOX[id][1] * HALL.k - 3, text: h.say, who: id });
  }
  const v = visitor();
  if (v) {   // waiting outside the front door, with a marker so the player notices
    const d = HALL.door;
    drawChar(cx, v, d.x, d.feet, { frame: 0, face: -1, blink: blinkOf(v, t), t });
    drawVisitorMark(cx, d.x, d.feet + HITBOX[v][1] - 4, t);
  }
}
function drawBathScene(t) {
  drawBath(cx, t);
  bubbles = [];
}
function drawShopScene(t) {
  drawShop(cx, t);
  bubbles = [];   // the shopkeeper says nothing (the owner removed the lines)
}
function teamXs(n) { return n > 2 ? [150, 126, 102] : n > 1 ? [150, 126] : [140]; }
// draws the walking expedition onto the given canvas context
function drawExpedition(c, t) {
  const e = S.exp, el = elapsed(e), scroll = el * DES.speed;
  const home = el >= e.dur;
  const xs = teamXs(e.team.length);
  const chars = e.team.map((id, n) => ({ x: xs[n], y: DES.feet + n, fn: () => drawChar(c, id, xs[n], DES.feet + n, { frame: home ? 0 : 1 + (Math.floor(el / 150) % 4), face: home ? -1 : 1, blink: blinkOf(id, t), t }) }));
  drawDesert(c, t, scroll, { props: [], river: !!diffOf(e).river, scene: diffOf(e).scene }, chars);
  drawDust(c, t);
}
// draws the walking expedition into the canvas in the panel (under the progress bar), if it is on screen
function drawExpView(t) {
  const el = document.getElementById('expCv');
  if (!el || !S.exp || S.exp.done) return;
  if (!el._cx) { el._cx = el.getContext('2d'); el._cx.imageSmoothingEnabled = false; }
  drawExpedition(el._cx, t);
  drawFind(el._cx, t);
  // whoever is talking right now gets a speech bubble over their head
  const box = document.getElementById('expBub'); if (!box) return;
  const e = S.exp, elp = elapsed(e); let say = null;
  if (elp < e.dur) for (const k of e.talk) {
    const lines = convo(k), n = Math.floor((elp - k.t) / LINE_GAP);
    if (elp >= k.t && n >= 0 && n < lines.length) say = { who: lines[n][0], text: lines[n][1] };
  }
  let b = box.firstChild;
  const idx = say ? e.team.indexOf(say.who) : -1;
  if (idx < 0) { if (b) b.style.display = 'none'; return; }
  if (!b) { b = document.createElement('div'); box.appendChild(b); }
  const x = teamXs(e.team.length)[idx], y = DES.feet + idx + HITBOX[say.who][1] - 3;
  b.style.display = ''; if (b.textContent !== say.text) b.textContent = say.text;
  b.className = 'bub who-' + say.who;
  b.style.left = Math.min(78, Math.max(22, x / W * 100)) + '%'; b.style.top = (y / H * 100) + '%';
}
// A preview of the desert while planning: the chosen team walking
function drawPlanPreview(t) {
  const pd = LOCATIONS[plan.loc].difficulties.find(d => d.level === plan.diff);
  const xs = teamXs(plan.team.length);
  const chars = CHAR_ORDER.filter(id => plan.team.includes(id)).map((id, n) => ({ x: xs[n], y: DES.feet + n, fn: () => drawChar(cx, id, xs[n], DES.feet + n, { frame: 1 + (Math.floor(t / 220) % 4), face: 1, blink: blinkOf(id, t), t }) }));  drawDesert(cx, t, t * 0.012, { props: [], river: !!(pd && pd.river), scene: pd && pd.scene }, chars);
  drawDust(cx, t);
  bubbles = [];
}
// speech bubbles as crisp HTML on top of the canvas
const overlay = $('overlay'), bubEls = [];
function drawOverlay() {
  while (bubEls.length < bubbles.length) { const d = document.createElement('div'); d.className = 'bub'; overlay.appendChild(d); bubEls.push(d); }
  bubEls.forEach((d, i) => {
    const b = bubbles[i];
    if (!b) { d.style.display = 'none'; return; }
    d.style.display = ''; if (d.textContent !== b.text) d.textContent = b.text;
    d.className = 'bub who-' + b.who;
    d.style.left = (b.x / W * 100) + '%'; d.style.top = (b.y / H * 100) + '%';
  });
}
let lastT = performance.now();
function frame(t) {
  const dt = Math.min(100, t - lastT); lastT = t;
  if (screen === 'plan') drawPlanPreview(t);
  else if (screen === 'shop') drawShopScene(t);
  else if (screen === 'bath') drawBathScene(t);
  else if (screen === 'lab') { drawLab(cx, t); bubbles = []; }
  else if (screen === 'library') { drawLib(cx, t); bubbles = []; }
  else if (screen === 'mine') { drawMine(cx, t); bubbles = []; }
  else { updateHall(dt, t); drawHall(t); drawExpView(t); }
  drawOverlay();
  requestAnimationFrame(frame);
}
// Tap a character in the hall to see who they are
cv.addEventListener('click', ev => {
  if (screen !== 'hall') return;
  const r = cv.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * W, y = (ev.clientY - r.top) / r.height * H;
  const v = visitor();
  if (v) { const [bx, by, bw, bh] = HITBOX[v], d = HALL.door; if (x >= d.x + bx - 5 && x <= d.x + bx + bw + 5 && y >= d.feet + by - 10 && y <= d.feet + by + bh + 4) { welcomeVisitor(); return; } }
  for (const id of CHAR_ORDER) {
    const st = status(id), fl = HALL.floors[CHARACTERS[id].floor];
    if (st === 'away' || st === 'missing' || (st === 'resting' && id !== bedder())) continue;
    const [bx, by, bw, bh] = st === 'resting' ? [0, -14, 24, 14] : HITBOX[id].map(v => v * HALL.k);
    const ox = st === 'resting' ? HALL.bed : HW[id].x, oy = st === 'resting' ? 106 : fl.feet;
    if (x >= ox + bx - 3 && x <= ox + bx + bw + 3 && y >= oy + by - 3 && y <= oy + by + bh + 3) { showProfile(id); return; }
  }
});
// Scale the picture by whole pixels so the pixel art stays crisp
function fitView() {
  const stage = $('stage'), view = $('view'), scene = $('scene'), dpr = window.devicePixelRatio || 1;
  const wide = window.innerWidth >= 1000;
  const maxH = wide ? window.innerHeight - 160 : window.innerHeight * 0.5;
  const target = Math.min(stage.clientWidth, maxH * W / H);
  const s = Math.max(1 / dpr, Math.floor(target * dpr / W) / dpr);
  scene.style.width = (W * s) + 'px'; scene.style.height = (H * s) + 'px';
  view.style.width = (W * s) + 'px';
  view.style.setProperty('--s', s);
}

// ---- hover popups (conditions, race tags): one floating box, kept inside the window it belongs to ----
const tipEl = document.createElement('div'); tipEl.id = 'tip'; tipEl.hidden = true; document.body.appendChild(tipEl);
let tipFor = null, tipText = '', tipHome = null;
let tipPinned = false;   // opened with a finger or pen: it stays until the player taps something else
function placeTip() {
  const r = tipFor.getBoundingClientRect(), box = tipFor.closest('.sheet, #panel') || document.body, b = box.getBoundingClientRect(), vw = document.documentElement.clientWidth;
  const left = Math.max(8, b.left + 6), right = Math.min(vw - 8, b.left + (box.clientWidth || b.width) - 6);
  tipEl.style.maxWidth = Math.min(240, right - left) + 'px';
  const w = tipEl.offsetWidth, h = tipEl.offsetHeight, below = r.bottom + 6;
  tipEl.style.left = Math.max(left, Math.min(r.left, right - w)) + 'px';
  tipEl.style.top = (below + h > window.innerHeight - 6 ? Math.max(6, r.top - h - 6) : below) + 'px';
}
function showTip(el) { tipFor = el; tipText = el.dataset.tip; tipHome = el.parentElement; tipEl.textContent = tipText; tipEl.hidden = false; placeTip(); }
function hideTip() { tipFor = null; tipPinned = false; tipEl.hidden = true; }
// the condition chips are rebuilt as their timers tick: stay on the new copy, or close if it is gone
function checkTip() {
  if (!tipFor || tipFor.isConnected) return;
  const again = tipHome && tipHome.isConnected && [...tipHome.querySelectorAll('[data-tip]')].find(x => x.dataset.tip.slice(0, 20) === tipText.slice(0, 20));
  if (again) showTip(again); else hideTip();
}
const tipTarget = ev => ev.target.closest && ev.target.closest('[data-tip]');
document.addEventListener('mouseover', ev => { const el = tipTarget(ev); if (el) showTip(el); });
document.addEventListener('mouseout', ev => { const el = tipTarget(ev); if (el && el === tipFor && el.isConnected && !tipPinned) hideTip(); });
document.addEventListener('focusin', ev => { const el = tipTarget(ev); if (el) showTip(el); });
document.addEventListener('focusout', ev => { if (!tipPinned && tipTarget(ev) === tipFor && tipFor && tipFor.isConnected) hideTip(); });
document.addEventListener('pointerdown', ev => {
  const el = tipTarget(ev);
  if (!el) { if (tipFor) hideTip(); return; }
  tipPinned = ev.pointerType !== 'mouse';
  if (tipPinned) showTip(el);
});
// tapping a condition on a roster tile only reads it; it does not also open the character sheet
document.addEventListener('click', ev => { if (tipPinned && tipTarget(ev) && ev.target.closest('.char, [data-pick]')) { ev.stopPropagation(); ev.preventDefault(); } }, true);
// a pinned popup follows its chip when the page moves (a phone resizes the page as its address bar hides)
const moveTip = () => { if (!tipFor || !tipFor.isConnected) return; if (tipPinned) placeTip(); else hideTip(); };
document.addEventListener('scroll', moveTip, true);
window.addEventListener('resize', moveTip);
// ---- start ----
buildIcons(); paintHallBG(); paintDesertBG(); paintShopBG(); paintBathBG(); paintLabBG(); paintLibBG(); paintMineBG(); paintStars();
$('menuBtn').onclick = showMenu;
// The tabs: Home Base first, then the rest in alphabetical order. The Cinnabar Mine appears once its research is done.
function buildTabs() {
  const list = [['lab', 'Alchemy Lab'], ['bath', 'Bath House'], ['library', 'Great Hall Library'], ['shop', 'Shop']];
  if (S.tech && S.tech.mine) list.push(['mine', 'Cinnabar Mine']);
  list.sort((a, b) => a[1].localeCompare(b[1]));
  list.unshift(['hall', 'Home Base']);
  const on = screen === 'plan' ? 'hall' : screen;
  $('tabs').innerHTML = list.map(([id, name]) => `<button class="tab${id === on ? ' on' : ''}" data-tab="${id}">${name}</button>`).join('');
  for (const b of document.querySelectorAll('#tabs .tab')) b.onclick = () => { screen = b.dataset.tab; render(); };
}
$('modal').addEventListener('click', ev => { if (ev.target.id === 'modal' && !modalLock) dismissModal(); });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && modalKind && !modalLock) dismissModal(); });
window.addEventListener('resize', fitView);
upgradeTrip();
fitView(); render();
setInterval(tick, 250); tick();
requestAnimationFrame(frame);
checkPending();
