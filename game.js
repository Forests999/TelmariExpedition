// ---------- game: rules, timers, saving, and all the screens ----------
const SAVE_KEY = 'telmari-expedition-v2';
const EVENT_TIMEOUT = 25000;  // ms to choose the live event before the team decides on its own
const LINE_GAP = 3200;        // ms between lines of a conversation
const LOC_ID = 'veiled_edge';
const PROP_AHEAD = 178;       // how far ahead of the scroll an event's prop appears (screen x)
const MAX_TEAM = 3;           // most characters on one expedition
const STORE_MAX = 5;          // items the storage holds (upgrades will raise this later)
const START_ITEMS = ['Crude Map', 'Crude Map'];   // PLACEHOLDER: a new game starts with these, until the owner decides where Crude Maps come from
const END_EVENTS = [2, 4];    // every trip has this many events (a random number from 2 to 4) waiting at the end

// ---- small helpers ----
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function now() { return Date.now(); }
function $(id) { return document.getElementById(id); }
function esc(s) { return String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }
function fmt(ms) { ms = Math.max(0, Math.ceil(ms / 1000)); const h = Math.floor(ms / 3600), m = Math.floor(ms / 60) % 60, s = ms % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); }
function names(team) { return team.map(id => CHARACTERS[id].short).join(' & '); }

// ---- save / load ----
// diff[loc] = the highest Difficulty unlocked at that location (only Difficulty 1 exists so far)
// cond[id] = when each condition ends (see CONDS). rest is no longer used.
// store = the items in storage (a list of names, at most STORE_MAX). pend = items waiting for room in storage.
function fresh() { return { v: 3, reefs: 0, rest: {}, cond: {}, store: START_ITEMS.slice(), pend: [], exp: null, trips: 0, last: null, diff: { [LOC_ID]: 1 } }; }
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && (s.v === 2 || s.v === 3)) {
      if (s.v === 2) {   // an older save: items were counted by name, and a trip in progress was laid out the old way (it is dropped)
        const store = []; for (const k in (s.items || {})) for (let i = 0; i < s.items[k]; i++) store.push(k);
        s.store = store.concat(START_ITEMS).slice(0, STORE_MAX); s.pend = []; delete s.items; s.exp = null; s.v = 3;
      }
      const out = Object.assign(fresh(), s), ren = n => n === 'Map Fragment' ? 'Crude Map' : n;   // Map Fragment was renamed Crude Map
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
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
let S = load();
function unlockedDiffs(locId) { const top = (S.diff && S.diff[locId]) || 1; return LOCATIONS[locId].difficulties.filter(d => d.level <= top); }
// put items into storage; whatever does not fit waits in S.pend until the player chooses what to throw away
function addItems(list) { for (const n of list) { if (S.store.length < STORE_MAX) S.store.push(n); else S.pend.push(n); } }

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
  if (st === 'resting') return 'Injured · ' + fmt(conds(id).injured);
  return 'Ready';
}
// ---- conditions ----
// S.cond[id] = { injured|poisoned|tired|ashamed: when it ends, inspired|cursed|missing: FOREVER until something removes it,
//                n: { tired: stacks, injured: stacks } }
const FOREVER = 8e15;
const INJURY_MS = 60 * 60000;  // Injured: cannot go on an expedition. Each stack adds this much recovery time
const MAX_STACKS = 5;          // most stacks of Tired or Injured one character can have
const TIRED_STEP = 0.10;       // each Tired stack (on anyone on the team) makes an expedition 10% longer
const INSPIRED_STEP = 0.10;    // each Inspired character on the team makes the next expedition 10% shorter
const ASHAMED_LOSS = 2;        // Ashamed: lose this much Charisma (never below 1)
const poisonMs = id => Math.max(5, (10 - CHARACTERS[id].stats.stamina) * 10) * 60000;   // Poisoned: (10 - Stamina) x 10 minutes, at least 5
function nextMidnight() { const d = new Date(); d.setHours(24, 0, 0, 0); return +d; }
const CONDS = {
  tired: { name: 'Tired', cls: 'c-tired' },
  injured: { name: 'Injured', cls: 'c-injured' },
  poisoned: { name: 'Poisoned', cls: 'c-poisoned' },
  ashamed: { name: 'Ashamed', cls: 'c-ashamed' },
  inspired: { name: 'Inspired', cls: 'c-inspired', good: true },
  cursed: { name: 'Cursed', cls: 'c-cursed' },
  missing: { name: 'Missing', cls: 'c-missing' },
};
const COND_ORDER = ['missing', 'injured', 'poisoned', 'cursed', 'ashamed', 'tired', 'inspired'];
function condDesc(id, k) {
  return {
    tired: `Each completed expedition makes a character tired (up to ${MAX_STACKS} stacks). Every tired stack on the team makes an expedition ${Math.round(TIRED_STEP * 100)}% longer. Wears off at the start of a new day.`,
    injured: `Cannot go on an expedition. Each stack adds 1 hour of recovery (up to ${MAX_STACKS} stacks).`,
    poisoned: `Tags have no effect and are ignored for events. Wears off after ${poisonMs(id) / 60000} minutes (based on Stamina).`,
    ashamed: `Loses ${ASHAMED_LOSS} Charisma (never below 1). Wears off at the start of a new day.`,
    inspired: `The next expedition this character goes on takes ${Math.round(INSPIRED_STEP * 100)}% less time. Every inspired character on the team adds to this. Used up when the expedition sets out.`,
    cursed: 'Has certain effects and interactions with some events, items and character interactions.',
    missing: 'Lost somewhere out there. Is rescued after the next Chronicle expedition.',
  }[k];
}
// the conditions a character has right now, as { name: ms left (or FOREVER) }
function conds(id) {
  const c = S.cond[id] || {}, out = {};
  for (const k of COND_ORDER) if ((c[k] || 0) > now()) out[k] = c[k] >= FOREVER ? FOREVER : c[k] - now();
  return out;
}
// how many stacks of a condition a character has (0 if none)
function stacks(id, k) {
  if (!conds(id)[k]) return 0;
  return k === 'tired' || k === 'injured' ? Math.min(MAX_STACKS, ((S.cond[id].n || {})[k]) || 1) : 1;
}
// a stat as it counts right now (Ashamed lowers Charisma)
function effStat(id, k) {
  const base = CHARACTERS[id].stats[k];
  return k === 'charisma' && conds(id).ashamed ? Math.max(1, base - ASHAMED_LOSS) : base;
}
function condTime(k, ms) { return k === 'cursed' || k === 'missing' || k === 'inspired' ? '' : k === 'tired' || k === 'ashamed' ? ' · until tomorrow' : ' · ' + fmt(ms); }
function condsHTML(id) {
  const c = conds(id), awayNow = S.exp && S.exp.team.includes(id);
  return Object.keys(c).map(k => { const n = stacks(id, k); return `<i class="cond ${CONDS[k].cls}" tabindex="0" data-tip="${esc(condDesc(id, k))}">${CONDS[k].name}${n > 1 ? ' ×' + n : ''}${awayNow ? '' : condTime(k, c[k])}</i>`; }).join('');
}
function giveCond(id, kind) {
  const c = S.cond[id] = S.cond[id] || {}; c.n = c.n || {};
  const active = (c[kind] || 0) > now();
  if (kind === 'tired') { c.n.tired = active ? Math.min(MAX_STACKS, (c.n.tired || 1) + 1) : 1; c.tired = nextMidnight(); }
  else if (kind === 'injured') { c.n.injured = active ? Math.min(MAX_STACKS, (c.n.injured || 1) + 1) : 1; c.injured = Math.min(now() + MAX_STACKS * INJURY_MS, (active ? c.injured : now()) + INJURY_MS); }
  else if (kind === 'poisoned') c.poisoned = now() + poisonMs(id);
  else if (kind === 'ashamed') c.ashamed = nextMidnight();
  else c[kind] = FOREVER;   // inspired, cursed, missing
}
// how much longer (+) or shorter (-) a team makes a trip, as a fraction: Tired stacks add, Inspired characters subtract
function timeFactor(team) {
  const t = team.reduce((s, id) => s + stacks(id, 'tired'), 0), i = team.filter(id => conds(id).inspired).length;
  return Math.max(0.5, 1 + TIRED_STEP * t - INSPIRED_STEP * i);
}
function tagsHTML(id) { return TAG_KINDS.map(k => tagList(id, k).map(v => `<i class="tag t-${k}">${esc(v)}</i>`).join('')).join(''); }
function statsHTML(id) {
  return `<div class="stats">${STAT_KEYS.map(k => { const base = CHARACTERS[id].stats[k], v = effStat(id, k), low = v < base;
    return `<div class="stat"><small>${STAT_LABELS[k]}</small><span class="pips">${Array.from({ length: 10 }, (_, i) => `<i${i < v ? ' class="on"' : ''}></i>`).join('')}</span><b${low ? ' class="low"' : ''}>${v}${low ? ' <em>(' + base + ')</em>' : ''}</b></div>`; }).join('')}</div>`;
}

// =====================================================================
// EXPEDITIONS
// Everything is rolled when the team sets out (from a seed), and the clock is just "start time + elapsed".
// So the trip plays out the same whether the player watches, leaves, or closes the game.
// Every trip has 2 to 4 events waiting at the end (e.end), the same for players who watch and players who are away.
// It also has one live event partway through (e.live): it only matters if the page is open when it happens.
// =====================================================================
function lengthOf(e) { return LOCATIONS[e.loc].lengths.find(l => l.id === e.len); }
function diffOf(e) { return LOCATIONS[e.loc].difficulties.find(d => d.level === e.diff) || LOCATIONS[e.loc].difficulties[0]; }
function allEvs(e) { return [e.live].concat(e.end).filter(Boolean); }
function carriedNames(e) { return Object.values(e.carry || {}).filter(Boolean); }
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
function makeExp(team, lenId, diffLevel, carry) {
  const L = LOCATIONS[LOC_ID], len = L.lengths.find(l => l.id === lenId);
  const seed = (Math.random() * 4294967296) >>> 0, r = rng(seed);
  team = CHAR_ORDER.filter(id => team.includes(id));
  // conditions the team carries out: Tired stacks make the trip longer, Inspired characters make it shorter (and are used up), Poisoned switches off tags for the trip
  const factor = timeFactor(team), poisoned = team.filter(id => conds(id).poisoned);
  for (const id of team) if (conds(id).inspired) delete S.cond[id].inspired;
  const dur = Math.round(len.min * 60000 * factor);
  // events: the general ones for the location plus the ones for the chosen difficulty
  const dif = L.difficulties.find(d => d.level === (diffLevel || 1)) || L.difficulties[0];
  const pool = L.events.concat(dif.events || []);
  const nEnd = END_EVENTS[0] + Math.floor(r() * (END_EVENTS[1] - END_EVENTS[0] + 1));
  const picks = pickEvents(pool, nEnd + 1, r);   // the first is the live event, the rest wait at the end
  const mk = (id, extra) => Object.assign({ id, roll: r(), a: team[Math.floor(r() * team.length)], c: null, auto: false, ct: 0 }, extra);
  let live = null;
  if (picks.length) {
    let t = Math.round(dur * (0.2 + r() * 0.55));
    live = mk(picks[0], { live: true, t: Math.round(Math.max(12000, Math.min(dur - EVENT_TIMEOUT - 4000, t))) });
  }
  const endIds = picks.slice(1);
  const end = endIds.map(id => {
    const ev = mk(id, { opts: [id], picked: false });
    // the second event a Crude Map lets the player choose instead
    const others = pool.filter(x => x !== id && x !== picks[0] && !endIds.includes(x));
    const alt = pickEvents(others.length ? others : pool.filter(x => x !== id), 1, r)[0];
    if (alt) ev.opts.push(alt);
    return ev;
  });
  const set = team.length > 1 ? 'pair' : team[0];
  const pl = set === 'pair' ? DIALOGUE.pair : DIALOGUE.solo[set];
  const order = pickOrder(pl.length, r);
  const talk = [];
  for (let j = 0; j < len.talks && j < order.length; j++) {
    const span = pl[order[j]].length * LINE_GAP;
    let t = Math.round(6000 + (dur - 6000) * j / len.talks + r() * 4000);
    // keep conversations out of the time when the live event is waiting for a choice
    if (live) for (let pass = 0; pass < 3; pass++) if (t + span > live.t - 2000 && t < live.t + EVENT_TIMEOUT + 3000) t = live.t + EVENT_TIMEOUT + 3000;
    if (t + span < dur - 2000 && !talk.some(k => Math.abs(k.t - t) < span + 2000)) talk.push({ t, set, i: order[j] });
  }
  const e = { loc: LOC_ID, len: lenId, diff: diffLevel || 1, team, start: now(), dur, seed, live, end, talk, carry: carry || {}, done: false, poisoned, factor };
  // spare events: a Merchant-Caravan style result adds one of these right after itself
  const taken = picks.concat(endIds);
  e.bonus = pickEvents(pool.filter(x => !taken.includes(x)), 2, r).map(id => mk(id, { opts: [id], picked: true }));
  return e;
}
function pickOrder(n, r) { const a = Array.from({ length: n }, (_, i) => i); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function elapsed(e) { return Math.min(now() - e.start, e.dur); }
// ---- requirements ----
// A requirement is text like "Herbalist + Highest Stamina 5+" (the same notation as the planner sheet). Parts are joined with " + " and all must be met.
//   tag:                 "Herbalist"                    someone on the team has the tag (poisoned characters' tags do not count)
//   highest stat:        "Highest Stamina 5+"           the team member with the most of that stat has at least 5
//   average stat:        "Average Charisma 4+"          the team's average of that stat is at least 4
//   a tagged one's stat: "Cartographer Intelligence 5+" the character with that tag has at least 5
//   item:                "Crude Map" or "Crude Map (used up)"   the team carries it (and it is spent if "used up")
const STAT_WORDS = STAT_KEYS.map(k => STAT_LABELS[k]).join('|');
function parseReq(text) {
  return String(text || '').split(' + ').map(s => s.trim()).filter(Boolean).map(s => {
    let m;
    if ((m = s.match(/^(.+?)\s*\(used up\)$/i)) && ITEMS[m[1].trim()]) return { kind: 'item', item: m[1].trim(), used: true, text: s };
    if (ITEMS[s]) return { kind: 'item', item: s, used: false, text: s };
    if ((m = s.match(new RegExp('^(Highest|Average)\\s+(' + STAT_WORDS + ')\\s+(\\d+)\\+$', 'i')))) return { kind: m[1].toLowerCase() === 'highest' ? 'high' : 'avg', stat: m[2].toLowerCase(), min: +m[3], text: s };
    if ((m = s.match(new RegExp('^(.+?)\\s+(' + STAT_WORDS + ')\\s+(\\d+)\\+$', 'i')))) return { kind: 'tagstat', tag: m[1].trim(), stat: m[2].toLowerCase(), min: +m[3], text: s };
    return { kind: 'tag', tag: s, text: s };
  });
}
// items of one kind the team still has to spend: carried, minus ones used up by requirements, minus Crude Maps spent on a choice of two events
function itemsLeft(e, name) {
  let n = carriedNames(e).filter(x => x === name).length;
  for (const ev of allEvs(e)) {
    if (name === 'Crude Map' && ev.two) n--;
    if (ev.c === null || ev.missed) continue;
    const ch = EVENTS[ev.id].choices[ev.c];
    if (ch.need) for (const p of parseReq(ch.need)) if (p.kind === 'item' && p.used && p.item === name) n--;
  }
  return n;
}
// Does the team meet every part? Returns the characters that met the tag-like parts (for {t} and {u}), or null if something is not met.
// `team` is the team whose tags count (poisoned characters left out); the whole trip team is e.team.
function needHolders(team, need, e) {
  e = e || S.exp || { team, carry: {} };
  const used = [];
  for (const p of parseReq(need)) {
    if (p.kind === 'tag') {
      const h = team.find(id => !used.includes(id) && tagHolder([id], p.tag));
      if (!h) return null; used.push(h);
    } else if (p.kind === 'tagstat') {
      const h = team.find(id => !used.includes(id) && tagHolder([id], p.tag) && effStat(id, p.stat) >= p.min);
      if (!h) return null; used.push(h);
    } else if (p.kind === 'high') {
      const best = e.team.slice().sort((a, b) => effStat(b, p.stat) - effStat(a, p.stat))[0];
      if (!best || effStat(best, p.stat) < p.min) return null; used.push(best);
    } else if (p.kind === 'avg') {
      if (e.team.reduce((s, id) => s + effStat(id, p.stat), 0) / e.team.length < p.min) return null;
    } else if (p.kind === 'item') {
      if (itemsLeft(e, p.item) < 1) return null;
    }
  }
  return used;
}
// Poisoned characters' tags do not count. This is the team whose tags count at the moment of an event.
function tagTeam(e, ev) {
  const bad = new Set(e.poisoned || []);
  for (const p of allEvs(e)) {
    if (p === ev) break;
    if (p.c !== null && !p.missed) { const tt = tagTeam(e, p), o = outcome(p, tt); if (o.cond === 'poisoned') bad.add(condTarget(p, o, tt)); }
  }
  return e.team.filter(id => !bad.has(id));
}
function choicesFor(ev, team) { return EVENTS[ev.id].choices.map((ch, i) => ({ i, ch, locked: !!ch.need && !needHolders(team, ch.need) })); }
function defIndex(ev) { return EVENTS[ev.id].choices.findIndex(ch => ch.def); }
// does a bonus on a risky option apply? Its `need` uses the same notation as a requirement
function modOn(m, team, e) { return !!needHolders(team, m.need, e || S.exp); }
// chance of success of a risky option: the tier's chance plus every bonus that applies
function riskInfo(ch, team, e) {
  const tier = RISK_TIERS[ch.risk.tier]; let chance = tier.chance; const active = [];
  for (const m of ch.risk.mods || []) if (modOn(m, team, e)) { chance += m.add; active.push(m); }
  return { chance: Math.min(0.95, Math.max(0.05, chance)), base: tier.chance, active, tier };
}
function outcome(ev, team) {
  const ch = EVENTS[ev.id].choices[ev.c];
  if (ch.risk) { const ok = ev.roll < riskInfo(ch, team, S.exp).chance; return Object.assign({ ok }, ok ? ch.risk.ok : ch.risk.bad); }
  return Object.assign({ ok: true }, ch.out);
}
// the character who gets the condition from an event result: {a}, or the {t} character if `who: 't'`
function condTarget(ev, o, team) {
  const ch = EVENTS[ev.id].choices[ev.c], hs = (o.who === 't' && ch.need && needHolders(team, ch.need)) || [];
  return hs[0] || ev.a;
}
function fill(text, ev, team) {
  const ch = EVENTS[ev.id].choices[ev.c], a = CHARACTERS[ev.a].short, other = team.find(id => id !== ev.a), b = other ? CHARACTERS[other].short : a;
  const hs = (ch && ch.need && needHolders(team, ch.need)) || [], nm = i => hs[i] ? CHARACTERS[hs[i]].short : a;
  return (text || '').replace(/\{a\}/g, a).replace(/\{b\}/g, b).replace(/\{t\}/g, nm(0)).replace(/\{u\}/g, nm(1));
}
function eventEnd(ev, el) { return ev.c !== null ? ev.ct : el; }
// time actually spent walking (the team stops while the live event waits for a choice)
function walkTime(e, el) {
  const ev = e.live;
  if (!ev || ev.t >= el) return el;
  return el - (Math.min(eventEnd(ev, el), el) - ev.t);
}
function chooseEvent(ev, i, auto) {
  const e = S.exp; if (!e || ev.c !== null) return;
  ev.c = i; ev.auto = !!auto;
  ev.ct = ev.live ? (auto ? Math.min(ev.t + EVENT_TIMEOUT, e.dur) : Math.max(ev.t, elapsed(e))) : e.dur;
  // a result can add one more event right after this one
  if (!ev.extraGiven && outcome(ev, tagTeam(e, ev)).extra) {
    ev.extraGiven = true;
    const more = (e.bonus || []).shift();
    if (more) { if (ev.live) e.end.unshift(more); else e.end.splice(e.end.indexOf(ev) + 1, 0, more); }
  }
  save();
}
function lootText(o) {
  const bits = [];
  if (o.reefs) bits.push(`${icon('reefs')}${o.reefs > 0 ? '+' : '-'}${Math.abs(o.reefs)} ${Math.abs(o.reefs) === 1 ? 'reef' : 'reefs'}`);
  if (o.item) bits.push(`${icon(o.item)}+1 ${o.item}`);
  if (o.cond) bits.push(`${icon('rest')}${CONDS[o.cond].name}`);
  if (o.extra) bits.push('One more event ahead');
  if (o.noTired) bits.push('No one will be Tired after this trip');
  return bits.join(' · ');
}
// everything gained from the events decided so far on this trip
function tally(e) {
  const T = { reefs: 0, conds: [], items: {}, noTired: false };
  for (const ev of allEvs(e)) {
    if (ev.c === null || ev.missed) continue;
    const tt = tagTeam(e, ev), o = outcome(ev, tt);
    T.reefs += o.reefs || 0;
    if (o.item) T.items[o.item] = (T.items[o.item] || 0) + 1;
    if (o.noTired) T.noTired = true;
    if (o.cond) T.conds.push({ id: condTarget(ev, o, tt), cond: o.cond });
  }
  return T;
}
function convo(k) { return (k.set === 'pair' ? DIALOGUE.pair : DIALOGUE.solo[k.set])[k.i]; }
// The story log up to a moment in the trip. The events at the end only appear once they have been decided.
function buildLog(e, upTo) {
  const L = LOCATIONS[e.loc], out = [];
  out.push({ t: 0, kind: 'note', text: `${names(e.team)} set${e.team.length > 1 ? '' : 's'} out from Seneo, heading for the ${L.name}.` });
  for (const k of e.talk) convo(k).forEach(([who, text], n) => out.push({ t: k.t + n * LINE_GAP, kind: 'say', who, text }));
  const add = (ev, t0, tr) => {
    const E = EVENTS[ev.id];
    out.push({ t: t0, kind: 'event', title: E.title, text: E.text });
    if (ev.c !== null) {
      const tt = tagTeam(e, ev), ch = E.choices[ev.c], o = outcome(ev, tt);
      out.push({ t: tr, kind: 'result', auto: ev.auto, choice: ch.label, text: fill(o.text, ev, tt), loot: lootText(o), bad: !o.ok });
    }
  };
  if (e.live && !e.live.missed) add(e.live, e.live.t, e.live.ct);
  if (upTo >= e.dur) out.push({ t: e.dur, kind: 'note', text: 'The team turns for home.' });
  e.end.forEach((ev, i) => { if (ev.c !== null) add(ev, e.dur + 1 + i * 2, e.dur + 2 + i * 2); });
  return out.filter(x => x.t <= upTo).sort((a, b) => a.t - b.t);
}
function logHTML(list) {
  return list.map(x => {
    const ts = `<span class="ts">${fmt(Math.min(x.t, 1e9))}</span>`;
    if (x.kind === 'say') return `<p class="l-say">${ts}<b class="who-${x.who}">${CHARACTERS[x.who].short}:</b> ${esc(x.text)}</p>`;
    if (x.kind === 'event') return `<p class="l-event">${ts}<b>${esc(x.title)}.</b> ${esc(x.text)}</p>`;
    if (x.kind === 'result') return `<p class="l-result${x.bad ? ' bad' : ''}">${ts}<i>${x.auto ? 'Nobody chose, so the team went with: ' : ''}${esc(x.choice)}.</i> ${esc(x.text)}${x.loot ? `<span class="loot">${x.loot}</span>` : ''}</p>`;
    return `<p class="l-note">${ts}${esc(x.text)}</p>`;
  }).join('');
}

// The events at the end, one after another (a Crude Map lets an event be a choice between two events)
function nextEnd() {
  const e = S.exp; if (!e) return;
  const i = e.end.findIndex(ev => ev.c === null);
  if (i < 0) { finishTrip(); return; }
  const ev = e.end[i];
  if (!ev.picked) {
    if (ev.opts.length > 1 && itemsLeft(e, 'Crude Map') > 0) { showPick(ev, i); return; }
    ev.picked = true; save();
  }
  openEvent(ev, i);
}
// Bring the team home: pay out, then show the report
function finishTrip() {
  const e = S.exp; if (!e) return;
  const len = lengthOf(e), dif = diffOf(e), T = tally(e);
  // base pay = what the team earns if nobody ever chooses (length x difficulty); choices add or remove whole reefs
  const base = Math.round(len.reefs * dif.reefs);
  // carried items come home with the team, except the ones that were used up (a Crude Map that gave a choice of two events, or was used by an event)
  const spentNames = {};
  for (const n of new Set(carriedNames(e))) spentNames[n] = carriedNames(e).filter(x => x === n).length - itemsLeft(e, n);
  const back = [];
  for (const n of carriedNames(e)) { if (spentNames[n] > 0) { spentNames[n]--; continue; } back.push(n); }
  const used = e.end.filter(ev => ev.two).length;
  const rep = { loc: e.loc, len: e.len, diff: e.diff, team: e.team, base, evReefs: T.reefs, reefs: Math.max(0, base + T.reefs), conds: T.conds, items: T.items, used, log: buildLog(e, 1e9) };
  rep.spent = {}; for (const n of new Set(carriedNames(e))) { const k = carriedNames(e).filter(x => x === n).length - back.filter(x => x === n).length; if (k > 0) rep.spent[n] = k; }
  S.reefs += rep.reefs;
  addItems(back);
  const found = []; for (const k in T.items) for (let i = 0; i < T.items[k]; i++) found.push(k);
  addItems(found);
  // finishing an expedition makes everyone tired until the next day (unless an event says otherwise); a character who went missing is not tired
  if (!T.noTired) for (const id of e.team) if (!T.conds.some(c => c.id === id && c.cond === 'missing')) giveCond(id, 'tired');
  for (const c of T.conds) giveCond(c.id, c.cond);
  // a Chronicle (the longest trip) finds anyone who is missing
  const rescued = e.len === "long" ? CHAR_ORDER.filter(id => conds(id).missing && !e.team.includes(id)) : [];
  for (const id of rescued) delete S.cond[id].missing;
  rep.rescued = rescued;
  S.last = rep; S.exp = null; S.trips++;
  save();
  screen = 'hall'; render();
  showReport(rep);
}

// =====================================================================
// MODALS (event choices, reports, profiles, menu)
// =====================================================================
let modalKind = null, modalEv = null, modalLock = false;
function openModal(html, kind, lock) { const m = $('modal'); m.innerHTML = `<div class="sheet ${kind}">${html}</div>`; m.hidden = false; modalKind = kind; modalLock = !!lock; }
function closeModal() { $('modal').hidden = true; $('modal').innerHTML = ''; modalKind = null; modalEv = null; modalLock = false; }
function rarityChip(id) { const r = EVENTS[id].rarity || 'common'; return `<span class="rar r-${r}">${RARITY[r].name}</span>`; }
// the live event (has a countdown) and the events at the end (no hurry)
function openEvent(ev, idx) {
  const e = S.exp, E = EVENTS[ev.id], def = defIndex(ev);
  const tt = tagTeam(e, ev), poisonedNow = e.team.filter(id => !tt.includes(id));
  const btns = choicesFor(ev, tt).map(({ i, ch, locked }) => {
    let chips = '', note = '';
    if (i === def) chips = '<span class="chip safe">Safe</span>';
    if (ch.risk) {
      const ri = riskInfo(ch, tt, e);
      chips = `<span class="chip risky">${ri.tier.name} · ${Math.round(ri.chance * 100)}%</span>`;
      const notes = ri.active.map(m => `${m.add > 0 ? '+' : ''}${Math.round(m.add * 100)}% ${m.need}: ${m.note}`);
      if (notes.length) notes.unshift(Math.round(ri.base * 100) + '% base');
      note = notes.join(' · ');
    }
    if (ch.need) chips = `<span class="chip tag-chip">${locked ? 'Needs ' : ''}${esc(ch.need)}</span>`;
    return `<button class="choice${locked ? ' locked' : ''}" data-i="${i}" ${locked ? 'disabled' : ''}><span>${esc(ch.label)}</span>${chips}${note ? `<small class="note">${esc(note)}</small>` : ''}</button>`;
  }).join('');
  const live = !!ev.live;
  openModal(`<p class="kicker">${live ? 'Something on the road · live' : 'Something on the road'} ${rarityChip(ev.id)}</p><h2>${esc(E.title)}</h2>
    ${live ? '' : `<p class="sub">Event ${idx + 1} of ${e.end.length}</p>`}
    <p class="story">${esc(E.text)}</p>
    <div class="choices">${btns}</div>
    ${poisonedNow.length ? `<p class="hint bad">${names(poisonedNow)} ${poisonedNow.length > 1 ? 'are' : 'is'} poisoned, so their tags do not count.</p>` : ''}
    ${live ? `<div class="timer"><i id="evBar"></i></div>
    <p class="hint">If nobody chooses in <b id="evLeft"></b>, the team will: <i>${esc(E.choices[def].label)}</i>.</p>` : ''}`, 'event', true);
  modalEv = live ? ev : null;
  for (const b of document.querySelectorAll('.choice:not(:disabled)')) b.onclick = () => { chooseEvent(ev, +b.dataset.i, false); showResult(ev); };
  updateEventTimer();
}
// With a Crude Map: pick which of two events the team meets
function showPick(ev, idx) {
  const e = S.exp;
  const cards = ev.opts.map((id, j) => `<button class="choice pickcard" data-j="${j}"><span><b>${esc(EVENTS[id].title)}</b></span>${rarityChip(id)}<small class="note">${esc(EVENTS[id].text)}</small></button>`).join('');
  openModal(`<p class="kicker">${icon('Crude Map')}Crude Map</p><h2>Two paths ahead</h2><p class="sub">Event ${idx + 1} of ${e.end.length}</p>
    <p class="story">The map shows two things the team could meet here. Which way do they go?</p>
    <div class="choices">${cards}</div><p class="hint">The Crude Map is used up.</p>`, 'event', true);
  for (const b of document.querySelectorAll('.pickcard')) b.onclick = () => { ev.id = ev.opts[+b.dataset.j]; ev.two = true; ev.picked = true; save(); openEvent(ev, idx); };
}
function showResult(ev) {
  const e = S.exp, E = EVENTS[ev.id], tt = tagTeam(e, ev), o = outcome(ev, tt), ch = E.choices[ev.c], live = !!ev.live;
  openModal(`<p class="kicker">${ev.auto ? 'Time ran out, so the team chose' : 'You chose'}</p><h2>${esc(ch.label)}</h2>
    <p class="story${o.ok ? '' : ' bad'}">${esc(fill(o.text, ev, tt))}</p>
    ${lootText(o) ? `<p class="loot">${lootText(o)}</p>` : ''}
    <button class="big" id="okBtn">${!live && e.end.some(x => x.c === null) ? 'Next' : (live ? 'Continue' : 'See the report')}</button>`, 'result', !live);
  modalEv = null;
  $('okBtn').onclick = () => { if (live) closeModal(); else nextEnd(); };
  renderLive(true);
}
function updateEventTimer() {
  if (modalKind !== 'event' || !modalEv || !S.exp) return;
  const left = modalEv.t + EVENT_TIMEOUT - elapsed(S.exp);
  const bar = $('evBar'); if (bar) bar.style.width = Math.max(0, left / EVENT_TIMEOUT * 100) + '%';
  const tx = $('evLeft'); if (tx) tx.textContent = Math.ceil(Math.max(0, left) / 1000) + 's';
}
function showReport(rep) {
  const L = LOCATIONS[rep.loc], len = L.lengths.find(l => l.id === rep.len);
  const rows = [`<li>${icon('reefs')}<b>+${rep.reefs} reefs</b> <small>${rep.base} base pay${rep.evReefs ? `, ${rep.evReefs > 0 ? '+' : '-'}${Math.abs(rep.evReefs)} from choices` : ''}</small></li>`];
  for (const c of rep.conds) rows.push(`<li class="bad">${icon('rest')}<b>${CHARACTERS[c.id].short} is ${CONDS[c.cond].name}</b> <small>${esc(condDesc(c.id, c.cond))}</small></li>`);
  for (const id of rep.rescued || []) rows.push(`<li>${icon('rest')}<b>${CHARACTERS[id].short} was rescued!</b> <small>Found on the way, and back at the base.</small></li>`);
  for (const k in rep.items) rows.push(`<li>${icon(k)}<b>+${rep.items[k]} ${esc(k)}</b> <small>item</small></li>`);
  for (const n in rep.spent || {}) rows.push(`<li>${icon(n)}<b>${rep.spent[n]} ${esc(n)} used up</b></li>`);
  openModal(`<p class="kicker">Field report · Difficulty ${rep.diff} · ${esc(len.name)}</p><h2>Home from the ${esc(L.name)}</h2>
    <p class="sub">${names(rep.team)}</p>
    <ul class="rewards">${rows.join('')}</ul>
    <details><summary>Read the full field log</summary><div class="log">${logHTML(rep.log)}</div></details>
    <button class="big" id="okBtn">Done</button>`, 'report');
  $('okBtn').onclick = () => { closeModal(); checkPending(); };
}
// Storage is full: the player chooses what to throw away
function checkPending() { if (S.pend.length && modalKind === null) openTrash(); }
function openTrash() {
  const nw = S.pend[0];
  const cells = S.store.map((n, i) => `<button class="choice" data-i="${i}">${icon(n)}<span>${esc(n)}</span><span class="chip risky">Throw away</span></button>`).join('');
  openModal(`<p class="kicker">Storage is full</p><h2>Make room for ${esc(nw)}</h2>
    <p class="story">Storage holds ${STORE_MAX} items. Throw one away to keep the new ${esc(nw)}, or throw away the new one.</p>
    <div class="choices">${cells}<button class="choice" data-i="new">${icon(nw)}<span>${esc(nw)} <small>(the new one)</small></span><span class="chip risky">Throw away</span></button></div>
    ${S.pend.length > 1 ? `<p class="hint">${S.pend.length - 1} more waiting after this one.</p>` : ''}`, 'trash', true);
  for (const b of document.querySelectorAll('#modal .choice')) b.onclick = () => {
    const nwItem = S.pend.shift();
    if (b.dataset.i !== 'new') S.store.splice(+b.dataset.i, 1, nwItem);
    save(); closeModal(); render();
    if (S.pend.length) openTrash();
  };
}
function showItem(i) {
  const name = S.store[i]; if (!name) return;
  openModal(`<div class="prof"><span class="itemico">${icon(name)}</span><div><p class="kicker">Item · in storage</p><h2>${esc(name)}</h2></div></div>
    <p class="story">${esc((ITEMS[name] || {}).text || '')}</p>
    <div class="row"><button class="ghost danger" id="trashBtn">Throw away</button><button class="big" id="okBtn">Close</button></div>`, 'info');
  $('okBtn').onclick = closeModal;
  let armed = 0;
  $('trashBtn').onclick = () => {
    if (now() - armed < 4000) { S.store.splice(i, 1); save(); closeModal(); render(); return; }
    armed = now(); $('trashBtn').textContent = 'Tap again to throw it away';
  };
}
function showProfile(id) {
  const C = CHARACTERS[id];
  openModal(`<div class="prof"><span class="pf" data-id="${id}" data-s="4"></span><div><p class="kicker">${esc(C.tags.occupation)}</p><h2>${esc(C.name)}</h2>
    <p class="status s-${status(id)}" data-st="${id}">${statusText(id)}</p></div></div>
    <div class="tags big-tags">${TAG_KINDS.map(k => `<span class="tagrow"><small>${TAG_LABELS[k]}</small>${tagList(id, k).map(v => `<i class="tag t-${k}">${esc(v)}</i>`).join("")}</span>`).join('')}</div>
    <h3>Stats</h3>${statsHTML(id)}
    <h3>Conditions</h3><div class="tags" data-none="1" data-cond="${id}">${condsHTML(id) || '<span class="hint">None</span>'}</div>
    <p class="story">${esc(C.bio)}</p><button class="big" id="okBtn">Close</button>`, 'profile');
  fillPortraits(); $('okBtn').onclick = closeModal;
}
let resetArmed = 0;
function showMenu() {
  openModal(`<h2>Telmari Expedition</h2><p class="sub">Prototype · v0.10</p>
    <p class="story">Send members of ${GROUP} into the world. Trips run in real time, even with the game closed. Every trip ends with 2 to 4 events, which wait for you at the end. If you are watching, one more can happen along the way. Each event has a safe option, a risky one, and sometimes a special one that needs the right person. Characters chat as they walk.</p>
    <p class="hint">Progress saves in this browser automatically.</p>
    <div class="row"><button class="ghost danger" id="resetBtn">Reset save</button><button class="big" id="okBtn">Close</button></div>`, 'info');
  $('okBtn').onclick = closeModal;
  $('resetBtn').onclick = () => {
    if (now() - resetArmed < 4000) { S = fresh(); save(); closeModal(); screen = 'hall'; render(); toast('Save reset.'); return; }
    resetArmed = now(); $('resetBtn').textContent = 'Tap again to wipe everything';
  };
}
let toastT = 0;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200); }

// =====================================================================
// SCREENS (the panel beside / under the picture). screen = 'hall' (Home Base), 'plan' (planning a trip, also Home Base) or 'shop'.
// =====================================================================
let screen = 'hall';
const plan = { team: [], len: 'short', diff: 1, bag: {} };   // bag: slot ('satchel' or a character id) -> index into S.store
function fillPortraits() { for (const el of document.querySelectorAll('.pf')) if (!el.firstChild) el.appendChild(portrait(el.dataset.id, +(el.dataset.s || 2))); }
function charCard(id, toggle) {
  const C = CHARACTERS[id], st = status(id), on = toggle && plan.team.includes(id);
  return `<button class="char${on ? ' on' : ''}${toggle && st !== 'ready' ? ' off' : ''}" data-id="${id}" ${toggle && st !== 'ready' ? 'disabled' : ''}>
    <span class="pf" data-id="${id}"></span><span class="ci"><b>${esc(C.name)}</b><span class="tags">${tagsHTML(id)}</span>
    ${condsHTML(id) ? `<span class="tags" data-cond="${id}">${condsHTML(id)}</span>` : ''}
    <span class="status s-${st}" data-st="${id}">${statusText(id)}</span></span>${toggle ? `<span class="tick">${on ? '✓' : ''}</span>` : ''}</button>`;
}
function render() {
  const p = $('panel');
  if (screen === 'plan' && S.exp) screen = 'hall';
  if (screen === 'hall') p.innerHTML = hallHTML();
  else if (screen === 'plan') p.innerHTML = planHTML();
  else p.innerHTML = shopHTML();
  for (const b of document.querySelectorAll('#tabs .tab')) b.classList.toggle('on', b.dataset.tab === (screen === 'shop' ? 'shop' : 'hall'));
  fillPortraits(); wire(); renderLive(true);
}
function storageHTML() {
  const cells = [];
  for (let i = 0; i < STORE_MAX; i++) { const n = S.store[i]; cells.push(n ? `<button class="slot full" data-store="${i}">${icon(n)}<span>${esc(n)}</span></button>` : '<div class="slot empty"><span>Empty</span></div>'); }
  return `<h3>Storage <span class="count">${S.store.length} / ${STORE_MAX}</span></h3><div class="slots">${cells.join('')}</div>`;
}
function hallHTML() {
  const e = S.exp;
  let expCard = '';
  if (e) {
    const len = lengthOf(e), started = e.end.some(ev => ev.c !== null);
    expCard = e.done
      ? `<div class="card exp done"><p><b>${names(e.team)}</b> ${e.team.length > 1 ? 'are' : 'is'} back from the ${LOCATIONS[e.loc].name}!</p><p class="hint">${e.end.length} event${e.end.length > 1 ? 's' : ''} waited for you on the way.</p><button class="big" id="homeBtn">${started ? 'Carry on with the report' : 'Hear their report'}</button></div>`
      : `<div class="card exp"><p class="kicker">On expedition · Difficulty ${e.diff} · ${esc(len.name)}</p><p><b>${names(e.team)}</b> · ${LOCATIONS[e.loc].name}</p>
         <div class="bar"><i data-bar></i></div><div class="row"><span data-left></span><span class="hint" data-pct></span></div>
         <canvas id="expCv" class="expcv" width="320" height="180"></canvas>
         <p class="hint">${e.end.length} event${e.end.length > 1 ? 's' : ''} will wait for you at the end.</p></div>`;
  }
  const anyReady = CHAR_ORDER.some(id => status(id) === 'ready');
  return `${S.trips === 0 && !e ? `<div class="card intro"><p class="story">Welcome to ${GROUP}. Two members are ready to go. Plan a trip to the Veiled Desert. A Survey takes 3 minutes.</p></div>` : ''}
    ${expCard}
    ${e && !e.done ? '<h3>Field log</h3><div class="log" id="log"></div>' : ''}
    <h3>${GROUP}</h3><div class="roster">${CHAR_ORDER.map(id => charCard(id, false)).join('')}</div>
    ${!e ? `<button class="big" id="planBtn" ${anyReady ? '' : 'disabled'}>Plan an expedition</button>` : ''}
    ${storageHTML()}
    ${S.last ? '<button class="link" id="lastBtn">Read the last field report</button>' : ''}`;
}
function shopHTML() {
  return `<div class="row head"><div><p class="kicker">Seneo market</p><h2>The Market Stall</h2></div></div>
    <p class="story">A little stall in the Seneo market, run by a local trader. The counter is bare for now. Later, goods will appear on it and you will be able to buy them with reefs.</p>
    <p class="hint">Nothing for sale yet.</p>`;
}
// make sure the satchel and slot choices still point at real, different items
function cleanBag() {
  const seen = new Set(), nb = {};
  for (const k of ['satchel'].concat(plan.team)) {
    const i = plan.bag[k], n = S.store[i];
    if (i != null && n && !seen.has(i) && (k === 'satchel' || !(ITEMS[n] || {}).only || ITEMS[n].only === k)) { nb[k] = i; seen.add(i); }
  }
  plan.bag = nb;
}
function bagHTML() {
  const rows = [['satchel', null]].concat(plan.team.map(id => [id, id]));
  return `<div class="bag">${rows.map(([k, id]) => {
    const i = plan.bag[k], n = i != null ? S.store[i] : null;
    const who = id ? `<span class="pf" data-id="${id}" data-s="3"></span><span class="bn">${esc(CHARACTERS[id].short)}</span>` : `<span class="satico">${icon('satchel')}</span><span class="bn">Satchel</span>`;
    return `<button class="bagrow" data-bag="${k}"><span class="bw">${who}</span><span class="bbox${n ? ' full' : ''}">${n ? icon(n) + '<span>' + esc(n) + '</span>' : ''}</span></button>`;
  }).join('')}</div>`;
}
function planHTML() {
  const L = LOCATIONS[LOC_ID], diffs = unlockedDiffs(LOC_ID);
  plan.team = plan.team.filter(id => status(id) === 'ready').slice(0, MAX_TEAM);
  cleanBag();
  if (!diffs.some(d => d.level === plan.diff)) plan.diff = diffs[0].level;
  const dif = diffs.find(d => d.level === plan.diff) || diffs[0];
  return `<div class="row head"><h2>Plan an expedition</h2><button class="small ghost" id="backBtn">Back</button></div>
    <h3>1 · Who goes <span class="count">${plan.team.length} / ${MAX_TEAM}</span></h3><div class="roster">${CHAR_ORDER.map(id => charCard(id, true)).join('')}</div>
    <h3>2 · Where</h3>
    <div class="card loc on"><p class="kicker">${esc(L.region)}</p><h4>${esc(L.name)}</h4><p class="story">${esc(L.blurb)}</p></div>
    <div class="card loc locked"><p class="hint">More places will open up as you play.</p></div>
    <h3>3 · Difficulty</h3>
    <div class="diffs">${diffs.map(d => `<button class="diff${plan.diff === d.level ? ' on' : ''}" data-diff="${d.level}">Difficulty ${d.level} · ${esc(d.name)}</button>`).join('')}</div>
    <p class="hint">${esc(dif.blurb)} Higher difficulties unlock through play.</p>
    <h3>4 · How long</h3>
    ${(() => { const f = timeFactor(plan.team); return f > 1 ? '<p class="hint bad">Tired team members make this trip ' + Math.round((f - 1) * 100) + '% longer.</p>' : f < 1 ? '<p class="hint good">Inspired team members make this trip ' + Math.round((1 - f) * 100) + '% shorter.</p>' : ''; })()}
    ${plan.team.some(id => conds(id).poisoned) ? '<p class="hint bad">A poisoned team member\'s tags will not count on this trip.</p>' : ''}
    <div class="lens">${L.lengths.map(l => `<button class="len${plan.len === l.id ? ' on' : ''}" data-len="${l.id}"><b>${l.name}</b><span>${l.min < 60 ? l.min + ' min' : (l.min / 60) + ' hr'}</span><small>${Math.round(l.reefs * dif.reefs)} base reefs</small></button>`).join('')}</div>
    <p class="hint">Every trip ends with 2 to 4 events. Pay is the base reefs plus what your choices earn.</p>
    <h3>5 · Bring along</h3>
    ${bagHTML()}
    <p class="hint">Items come out of storage and come back with the team. A Crude Map lets one of the end events be a choice between two.</p>
    <button class="big" id="goBtn" ${plan.team.length ? '' : 'disabled'}>${plan.team.length ? 'Set out' : 'Pick at least one adventurer'}</button>`;
}
// choose what goes in the satchel or a character's slot
function pickItem(key) {
  const taken = new Set(Object.entries(plan.bag).filter(([k]) => k !== key).map(([, i]) => i));
  const opts = S.store.map((n, i) => ({ n, i })).filter(({ n, i }) => !taken.has(i) && (key === 'satchel' || !(ITEMS[n] || {}).only || ITEMS[n].only === key));
  const label = key === 'satchel' ? 'the satchel' : CHARACTERS[key].short + '\'s slot';
  openModal(`<p class="kicker">Bring along</p><h2>${key === 'satchel' ? 'The satchel' : esc(CHARACTERS[key].short) + '\'s slot'}</h2>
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
    const carry = {}; for (const k in plan.bag) carry[k] = S.store[plan.bag[k]];
    Object.values(plan.bag).sort((a, b) => b - a).forEach(i => S.store.splice(i, 1));   // the carried items leave storage until the team is home
    S.exp = makeExp(plan.team, plan.len, plan.diff, carry); plan.bag = {}; save();
    screen = 'hall'; render();
  });
  for (const b of document.querySelectorAll('.char')) b.onclick = () => {
    const id = b.dataset.id;
    if (screen === 'plan') {
      if (status(id) !== 'ready') return;
      if (plan.team.includes(id)) plan.team = plan.team.filter(x => x !== id);
      else if (plan.team.length >= MAX_TEAM) { toast(`An expedition can have at most ${MAX_TEAM} characters.`); return; }
      else plan.team = plan.team.concat(id);
      render();
    } else showProfile(id);
  };
  for (const b of document.querySelectorAll('.len')) b.onclick = () => { plan.len = b.dataset.len; render(); };
  for (const b of document.querySelectorAll('.diff')) b.onclick = () => { plan.diff = +b.dataset.diff; render(); };
  for (const b of document.querySelectorAll('.bagrow')) b.onclick = () => pickItem(b.dataset.bag);
  for (const b of document.querySelectorAll('.slot.full')) b.onclick = () => showItem(+b.dataset.store);
}
// The parts of the panel that change every second
let lastLogN = -1;
function renderLive(force) {
  $('purse').innerHTML = `${icon('reefs')}<b>${S.reefs}</b>`;
  for (const el of document.querySelectorAll('[data-st]')) { const id = el.dataset.st; el.textContent = statusText(id); el.className = 'status s-' + status(id); }
  for (const el of document.querySelectorAll('[data-cond]')) { const h = condsHTML(el.dataset.cond) || (el.dataset.none ? '<span class="hint">None</span>' : ''); if (el._h !== h) { el.innerHTML = h; el._h = h; } }
  const e = S.exp;
  if (!e) return;
  const el = elapsed(e);
  for (const b of document.querySelectorAll('[data-bar]')) b.style.width = (el / e.dur * 100) + '%';
  for (const s of document.querySelectorAll('[data-left]')) s.textContent = e.done || el >= e.dur ? 'Arrived home' : fmt(e.dur - el) + ' left';
  for (const s of document.querySelectorAll('[data-pct]')) s.textContent = Math.floor(el / e.dur * 100) + '%';
  const log = $('log');
  if (log) {
    const list = buildLog(e, el);
    if (force || list.length !== lastLogN) { lastLogN = list.length; log.innerHTML = logHTML(list); log.scrollTop = log.scrollHeight; }
  }
}

// =====================================================================
// THE CLOCK: the live event, and the trip ending (4 times a second)
// =====================================================================
function tick() {
  const e = S.exp;
  if (e) {
    const el = now() - e.start, lv = e.live;
    if (lv && lv.c === null && el >= lv.t) {
      if (el >= lv.t + EVENT_TIMEOUT || el >= e.dur) {
        // the time to choose is over. If nobody was watching (page closed), the event simply passed by.
        const wasOpen = modalEv === lv;
        if (!wasOpen) lv.missed = true;
        chooseEvent(lv, defIndex(lv), true);
        if (wasOpen) showResult(lv);
      } else if (modalEv !== lv && modalKind !== 'event') openEvent(lv, 0);
    }
    if (el >= e.dur && !e.done) {
      e.done = true; save();
      toast(`${names(e.team)} ${e.team.length > 1 ? 'are' : 'is'} back in Seneo!`);
      render();
    }
    updateEventTimer();
  }
  renderLive(false);
}

// =====================================================================
// THE PICTURE: draws the hall, the shop, or the desert every frame
// =====================================================================
const cv = $('cv'), cx = cv.getContext('2d'); cx.imageSmoothingEnabled = false;
const HW = {};
for (const id of CHAR_ORDER) { const fl = HALL.floors[CHARACTERS[id].floor]; HW[id] = { x: fl.min + 20 + Math.random() * 40, tx: 0, wait: 1000 + Math.random() * 2000, face: 1, walkT: 0, say: null, sayT: 0 }; }
function updateHall(dt, t) {
  for (const id of CHAR_ORDER) {
    const h = HW[id], fl = HALL.floors[CHARACTERS[id].floor];
    if (status(id) !== 'ready') { h.say = null; continue; }
    if (h.say && t > h.sayT) h.say = null;
    if (h.wait > 0) { h.wait -= dt; if (h.wait <= 0) h.tx = fl.min + Math.random() * (fl.max - fl.min); continue; }
    const d = h.tx - h.x;
    if (Math.abs(d) < 1) {
      h.wait = 1500 + Math.random() * 4500; h.walkT = 0;
      if (Math.random() < 0.3 && !CHAR_ORDER.some(o => HW[o].say)) { const lines = DIALOGUE.hall[id]; h.say = lines[Math.floor(Math.random() * lines.length)]; h.sayT = t + 3500; }
    } else { h.face = Math.sign(d); h.x += Math.sign(d) * Math.min(Math.abs(d), dt * 0.025); h.walkT += dt; }
  }
}
const blinkOf = (id, t) => ((t + (id === 'johr' ? 0 : 1700)) % 3600) < 140;
let bubbles = [];   // [{x, y, text, who}] in canvas pixels, shown as HTML over the picture
function drawHall(t) {
  cx.drawImage(HALL_BG, 0, 0);
  drawHallLive(cx, t);
  bubbles = [];
  for (const id of CHAR_ORDER) {
    const st = status(id), h = HW[id], feet = HALL.floors[CHARACTERS[id].floor].feet;
    if (st === 'resting') { drawSleeper(cx, id, t); continue; }
    if (st === 'away' || st === 'missing') continue;
    const frame = h.walkT > 0 && h.wait <= 0 ? (Math.floor(h.walkT / 140) % 4) : 0;
    drawChar(cx, id, h.x, feet, { frame, face: h.face, blink: blinkOf(id, t), t, k: HALL.k });
    if (h.say) bubbles.push({ x: h.x, y: feet + HITBOX[id][1] * HALL.k - 3, text: h.say, who: id });
  }
}
function drawShopScene(t) {
  drawShop(cx, t);
  bubbles = [];
  const lines = DIALOGUE.shop, ph = t % 11000;
  if (ph < 3600) bubbles.push({ x: SHOP.x + 70, y: SHOP.counter - 55, text: lines[Math.floor(t / 11000) % lines.length], who: 'merchant' });
}
function expFX(e, el) {
  const dif = LOCATIONS[e.loc].difficulties.find(d => d.level === e.diff);
  const fx = { props: [], weather: null, k: 0, river: !!(dif && dif.river) };
  const ev = e.live;
  if (ev && ev.t <= el && !ev.missed) {
    const sc = EVENTS[ev.id].scene, at = walkTime(e, ev.t) * DES.speed;
    if (sc === 'veil' || sc === 'rain' || sc === 'desert fog') {
      const end = eventEnd(ev, el); let k = 0;
      if (el <= end) k = Math.min(1, (el - ev.t) / 2000); else k = Math.max(0, 1 - (el - end) / 5000);
      if (k > fx.k) { fx.k = k; fx.weather = sc === 'desert fog' ? 'fog' : sc; }
    } else if (sc) fx.props.push({ kind: sc, x: at + PROP_AHEAD });
  }
  return fx;
}
function teamXs(n) { return n > 2 ? [150, 126, 102] : n > 1 ? [150, 126] : [140]; }
// draws the walking expedition onto the given canvas context
function drawExpedition(c, t) {
  const e = S.exp, el = elapsed(e), wt = walkTime(e, el), scroll = wt * DES.speed;
  const fx = expFX(e, el);
  const waiting = (e.live && !e.live.missed && e.live.t <= el && eventEnd(e.live, el) >= el) || el >= e.dur;
const xs = teamXs(e.team.length);  const chars = e.team.map((id, n) => ({ y: DES.feet + n, fn: () => drawChar(c, id, xs[n], DES.feet + n, { frame: waiting ? 0 : (Math.floor(wt / 150) % 4), face: el >= e.dur ? -1 : 1, blink: blinkOf(id, t), t }) }));  drawDesert(c, t, scroll, fx, chars);
  drawDust(c, t);
  drawWeather(c, t, fx.weather, fx.k);
}
// draws the walking expedition into the canvas in the panel (under the progress bar), if it is on screen
function drawExpView(t) {
  const el = document.getElementById('expCv');
  if (!el || !S.exp || S.exp.done) return;
  if (!el._cx) { el._cx = el.getContext('2d'); el._cx.imageSmoothingEnabled = false; }
  drawExpedition(el._cx, t);
}
// A preview of the desert while planning: the chosen team walking
function drawPlanPreview(t) {
  const pd = LOCATIONS[LOC_ID].difficulties.find(d => d.level === plan.diff);
const xs = teamXs(plan.team.length);  const chars = CHAR_ORDER.filter(id => plan.team.includes(id)).map((id, n) => ({ y: DES.feet + n, fn: () => drawChar(cx, id, xs[n], DES.feet + n, { frame: Math.floor(t / 220) % 4, face: 1, blink: blinkOf(id, t), t }) }));  drawDesert(cx, t, t * 0.012, { props: [], river: !!(pd && pd.river) }, chars);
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
  else { updateHall(dt, t); drawHall(t); drawExpView(t); }
  drawOverlay();
  requestAnimationFrame(frame);
}
// Tap a character in the hall to see who they are
cv.addEventListener('click', ev => {
  if (screen !== 'hall') return;
  const r = cv.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * W, y = (ev.clientY - r.top) / r.height * H;
  for (const id of CHAR_ORDER) {
    const st = status(id), fl = HALL.floors[CHARACTERS[id].floor];
    if (st === 'away' || st === 'missing') continue;
    const [bx, by, bw, bh] = st === 'resting' ? [0, -14, 24, 14] : HITBOX[id].map(v => v * HALL.k);
    const ox = st === 'resting' ? HALL.beds[id] : HW[id].x, oy = st === 'resting' ? 106 : fl.feet;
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

// ---- start ----
buildIcons(); paintHallBG(); paintDesertBG(); paintShopBG();
$('menuBtn').onclick = showMenu;
for (const b of document.querySelectorAll('#tabs .tab')) b.onclick = () => { screen = b.dataset.tab === 'shop' ? 'shop' : 'hall'; render(); };
$('modal').addEventListener('click', ev => { if (ev.target.id === 'modal' && !modalLock) closeModal(); });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && modalKind && !modalLock) closeModal(); });
window.addEventListener('resize', fitView);
fitView(); render();
setInterval(tick, 250); tick();
requestAnimationFrame(frame);
checkPending();
