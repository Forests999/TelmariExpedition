// ---------- game: rules, timers, saving, and all the screens ----------
const SAVE_KEY = 'telmari-expedition-v2';
const EVENT_TIMEOUT = 25000;  // ms to choose before the team decides on its own
const LINE_GAP = 3200;        // ms between lines of a conversation
const REST_MS = 5 * 60000;     // Tired: rest at the base after the trip
const POISON_MS = 10 * 60000;  // Poisoned: wears off after this long at the base (or at the end of the next trip)
const INJURY_MS = 60 * 60000;  // Injured: wears off after this long at the base
const INJURY_SLOW = 1.1;       // an injured team member makes the trip take 10% longer
const LOC_ID = 'veiled_edge';
const PROP_AHEAD = 178;       // how far ahead of the scroll an event's prop appears (screen x)

// ---- small helpers ----
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function now() { return Date.now(); }
function $(id) { return document.getElementById(id); }
function esc(s) { return String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }
function fmt(ms) { ms = Math.max(0, Math.ceil(ms / 1000)); const h = Math.floor(ms / 3600), m = Math.floor(ms / 60) % 60, s = ms % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); }
function names(team) { return team.map(id => CHARACTERS[id].short).join(' & '); }

// ---- save / load ----
// diff[loc] = the highest Difficulty unlocked at that location (only Difficulty 1 exists so far)
// rest[id] = when Tired ends. cond[id] = { poisoned: when it ends, injured: when it ends }. items[name] = how many.
function fresh() { return { v: 2, reefs: 0, rest: {}, cond: {}, items: {}, exp: null, trips: 0, last: null, diff: { [LOC_ID]: 1 } }; }
function load() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.v === 2) return Object.assign(fresh(), s); } catch (e) { } return fresh(); }
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
let S = load();
function unlockedDiffs(locId) { const top = (S.diff && S.diff[locId]) || 1; return LOCATIONS[locId].difficulties.filter(d => d.level <= top); }

// ---- characters ----
function status(id) {
  if (S.exp && S.exp.team.includes(id)) return 'away';
  if ((S.rest[id] || 0) > now()) return 'resting';
  return 'ready';
}
function statusText(id) {
  const st = status(id);
  if (st === 'away') return S.exp.done ? 'Back, waiting to report' : 'On expedition';
  if (st === 'resting') return 'Resting · ' + fmt(S.rest[id] - now());
  return 'Ready';
}
// Poisoned and Injured conditions that are still active, as { poisoned: ms left, injured: ms left }
function conds(id) {
  const c = S.cond[id] || {}, out = {};
  for (const k of ['poisoned', 'injured']) if ((c[k] || 0) > now()) out[k] = c[k] - now();
  return out;
}
function condsHTML(id) {
  const c = conds(id), awayNow = S.exp && S.exp.team.includes(id);
  const bits = Object.keys(c).map(k => `<i class="cond c-${k}">${k === 'poisoned' ? 'Poisoned' : 'Injured'}${awayNow ? '' : ' · ' + fmt(c[k])}</i>`);
  return bits.join('');
}
function giveCond(id, kind) {
  if (kind === 'tired') { S.rest[id] = now() + REST_MS; return; }
  S.cond[id] = S.cond[id] || {};
  S.cond[id][kind] = now() + (kind === 'poisoned' ? POISON_MS : INJURY_MS);
}
const CONDS = { tired: 'Tired', poisoned: 'Poisoned', injured: 'Injured' };
function tagsHTML(id) { const C = CHARACTERS[id]; return TAG_KINDS.map(k => `<i class="tag t-${k}">${esc(C.tags[k])}</i>`).join(''); }

// =====================================================================
// EXPEDITIONS
// Everything is rolled when the team sets out (from a seed), and the clock is just "start time + elapsed".
// So the trip plays out the same whether the player watches, leaves, or closes the game.
// =====================================================================
function lengthOf(e) { return LOCATIONS[e.loc].lengths.find(l => l.id === e.len); }
function diffOf(e) { return LOCATIONS[e.loc].difficulties.find(d => d.level === e.diff) || LOCATIONS[e.loc].difficulties[0]; }
function makeExp(team, lenId, diffLevel) {
  const L = LOCATIONS[LOC_ID], len = L.lengths.find(l => l.id === lenId);
  const seed = (Math.random() * 4294967296) >>> 0, r = rng(seed);
  team = CHAR_ORDER.filter(id => team.includes(id));
  // conditions the team carries out: Injured makes the trip 10% longer, Poisoned switches off their tags for the trip
  const injured = team.filter(id => conds(id).injured), poisoned = team.filter(id => conds(id).poisoned);
  const dur = Math.round(len.min * 60000 * (injured.length ? INJURY_SLOW : 1));
  // events: the general ones for the location plus the ones for the chosen difficulty
  const dif = L.difficulties.find(d => d.level === (diffLevel || 1)) || L.difficulties[0];
  const ids = shuffle(L.events.concat(dif.events || []), r).slice(0, len.events);
  const evs = ids.map((id, i) => {
    let t = dur * (i + 0.5 + (r() - 0.5) * 0.3) / len.events;
    t = Math.round(Math.max(12000, Math.min(dur - EVENT_TIMEOUT - 5000, t)));
    return { id, t, roll: r(), a: team[Math.floor(r() * team.length)], c: null, auto: false, ct: 0 };
  });
  const set = team.length > 1 ? 'pair' : team[0];
  const pool = shuffle((set === 'pair' ? DIALOGUE.pair : DIALOGUE.solo[set]).map((_, i) => i), r);
  const talk = [];
  for (let j = 0; j < len.talks && j < pool.length; j++) {
    const lines = (set === 'pair' ? DIALOGUE.pair : DIALOGUE.solo[set])[pool[j]].length, span = lines * LINE_GAP;
    let t = Math.round(6000 + (dur - 6000) * j / len.talks + r() * 4000);
    // keep conversations out of the time when an event is waiting for a choice
    for (let pass = 0; pass < 3; pass++) for (const ev of evs) if (t + span > ev.t - 2000 && t < ev.t + EVENT_TIMEOUT + 3000) t = ev.t + EVENT_TIMEOUT + 3000;
    if (t + span < dur - 2000 && !talk.some(k => Math.abs(k.t - t) < span + 2000)) talk.push({ t, set, i: pool[j] });
  }
  // the time spent away does not count toward healing, so push those timers out by the trip's length
  for (const id of injured) S.cond[id].injured += dur;
  for (const id of poisoned) S.cond[id].poisoned = 0;   // their poison lasts until the end of this trip instead (e.poisoned)
  return { loc: LOC_ID, len: lenId, diff: diffLevel || 1, team, start: now(), dur, seed, evs, talk, done: false, poisoned, injured };
}
function elapsed(e) { return Math.min(now() - e.start, e.dur); }
// all 3 options; a special option is `locked` (shown grayed out) when nobody on the team meets its requirement
// who on the team meets a requirement (a tag value, or a list of them, each held by a different person); null if nobody does
function needHolders(team, need) {
  const used = [];
  for (const tag of [].concat(need)) {
    const h = team.find(id => !used.includes(id) && tagHolder([id], tag));
    if (!h) return null;
    used.push(h);
  }
  return used;
}
// Poisoned characters' tags do not count. This is the team whose tags count at the moment of an event.
function tagTeam(e, ev) {
  const bad = new Set(e.poisoned || []);
  for (const p of e.evs) {
    if (p === ev || p.t >= ev.t) break;
    if (p.c !== null && outcome(p, tagTeam(e, p)).cond === 'poisoned') bad.add(p.a);
  }
  return e.team.filter(id => !bad.has(id));
}
function choicesFor(ev, team) { return EVENTS[ev.id].choices.map((ch, i) => ({ i, ch, locked: !!ch.need && !needHolders(team, ch.need) })); }
function defIndex(ev) { return EVENTS[ev.id].choices.findIndex(ch => ch.def); }
// chance of success of a risky option: base chance plus every modifier whose tag someone on the team has
function riskInfo(ch, team) {
  let chance = ch.risk.chance; const active = [];
  for (const m of ch.risk.mods || []) if (tagHolder(team, m.tag)) { chance += m.add; active.push(m); }
  return { chance: Math.min(0.95, Math.max(0.05, chance)), active };
}
function outcome(ev, team) {
  const ch = EVENTS[ev.id].choices[ev.c];
  if (ch.risk) { const ok = ev.roll < riskInfo(ch, team).chance; return Object.assign({ ok }, ok ? ch.risk.ok : ch.risk.bad); }
  return Object.assign({ ok: true }, ch.out);
}
function fill(text, ev, team) {
  const ch = EVENTS[ev.id].choices[ev.c], a = CHARACTERS[ev.a].short, other = team.find(id => id !== ev.a), b = other ? CHARACTERS[other].short : a;
  const hs = (ch && ch.need && needHolders(team, ch.need)) || [], nm = i => hs[i] ? CHARACTERS[hs[i]].short : a;
  return (text || '').replace(/\{a\}/g, a).replace(/\{b\}/g, b).replace(/\{t\}/g, nm(0)).replace(/\{u\}/g, nm(1));
}
function eventEnd(ev, el) { return ev.c !== null ? ev.ct : el; }
// time actually spent walking (the team stops while an event waits for a choice)
function walkTime(e, el) {
  let paused = 0;
  for (const ev of e.evs) { if (ev.t >= el) continue; paused += Math.min(eventEnd(ev, el), el) - ev.t; }
  return el - paused;
}
function chooseEvent(ev, i, auto) {
  const e = S.exp; if (!e || ev.c !== null) return;
  ev.c = i; ev.auto = !!auto;
  ev.ct = auto ? Math.min(ev.t + EVENT_TIMEOUT, e.dur) : Math.max(ev.t, elapsed(e));
  save();
}
function lootText(o) {
  const bits = [];
  if (o.reefs) bits.push(`${icon('reefs')}${o.reefs > 0 ? '+' : '-'}${Math.abs(o.reefs)} ${Math.abs(o.reefs) === 1 ? 'reef' : 'reefs'}`);
  if (o.item) bits.push(`+1 ${o.item}`);
  if (o.cond) bits.push(`${icon('rest')}${CONDS[o.cond]}`);
  return bits.join(' · ');
}
// everything gained so far on this trip
function tally(e) {
  const T = { reefs: 0, conds: [], items: {} };
  for (const ev of e.evs) {
    if (ev.c === null) continue;
    const o = outcome(ev, tagTeam(e, ev));
    T.reefs += o.reefs || 0;
    if (o.item) T.items[o.item] = (T.items[o.item] || 0) + 1;
    if (o.cond && !T.conds.some(c => c.id === ev.a && c.cond === o.cond)) T.conds.push({ id: ev.a, cond: o.cond });
  }
  return T;
}
function convo(k) { return (k.set === 'pair' ? DIALOGUE.pair : DIALOGUE.solo[k.set])[k.i]; }
// The story log up to a moment in the trip
function buildLog(e, upTo) {
  const L = LOCATIONS[e.loc], out = [];
  out.push({ t: 0, kind: 'note', text: `${names(e.team)} set${e.team.length > 1 ? '' : 's'} out from Seneo, heading for the ${L.name}.` });
  for (const k of e.talk) convo(k).forEach(([who, text], n) => out.push({ t: k.t + n * LINE_GAP, kind: 'say', who, text }));
  for (const ev of e.evs) {
    const E = EVENTS[ev.id];
    out.push({ t: ev.t, kind: 'event', title: E.title, text: E.text });
    if (ev.c !== null) {
      const tt = tagTeam(e, ev), ch = E.choices[ev.c], o = outcome(ev, tt);
      out.push({ t: ev.ct, kind: 'result', auto: ev.auto, choice: ch.label, text: fill(o.text, ev, tt), loot: lootText(o), bad: !o.ok });
    }
  }
  if (upTo >= e.dur) out.push({ t: e.dur, kind: 'note', text: 'The team turns for home.' });
  return out.filter(x => x.t <= upTo).sort((a, b) => a.t - b.t);
}
function logHTML(list) {
  return list.map(x => {
    const ts = `<span class="ts">${fmt(x.t)}</span>`;
    if (x.kind === 'say') return `<p class="l-say">${ts}<b class="who-${x.who}">${CHARACTERS[x.who].short}:</b> ${esc(x.text)}</p>`;
    if (x.kind === 'event') return `<p class="l-event">${ts}<b>${esc(x.title)}.</b> ${esc(x.text)}</p>`;
    if (x.kind === 'result') return `<p class="l-result${x.bad ? ' bad' : ''}">${ts}<i>${x.auto ? 'Nobody chose, so the team went with: ' : ''}${esc(x.choice)}.</i> ${esc(x.text)}${x.loot ? `<span class="loot">${x.loot}</span>` : ''}</p>`;
    return `<p class="l-note">${ts}${esc(x.text)}</p>`;
  }).join('');
}

// Bring the team home: pay out, then show the report
function finishTrip() {
  const e = S.exp; if (!e) return;
  for (const ev of e.evs) if (ev.c === null) chooseEvent(ev, defIndex(ev), true);
  const len = lengthOf(e), dif = diffOf(e), T = tally(e);
  // base pay = what the team earns if nobody ever chooses (length x difficulty); choices on the road add or remove whole reefs
  const base = Math.round(len.reefs * dif.reefs);
  const rep = { loc: e.loc, len: e.len, diff: e.diff, team: e.team, base, evReefs: T.reefs, reefs: Math.max(0, base + T.reefs), conds: T.conds, items: T.items, log: buildLog(e, e.dur) };
  S.reefs += rep.reefs;
  for (const k in T.items) S.items[k] = (S.items[k] || 0) + T.items[k];
  for (const c of T.conds) giveCond(c.id, c.cond);   // Tired, Poisoned (10 min at base) or Injured (1 hr at base)
  S.last = rep; S.exp = null; S.trips++;
  save();
  screen = 'hall'; render();
  showReport(rep);
}

// =====================================================================
// MODALS (event choices, reports, profiles, menu)
// =====================================================================
let modalKind = null, modalEv = null;
function openModal(html, kind) { const m = $('modal'); m.innerHTML = `<div class="sheet ${kind}">${html}</div>`; m.hidden = false; modalKind = kind; }
function closeModal() { $('modal').hidden = true; $('modal').innerHTML = ''; modalKind = null; modalEv = null; }
function openEvent(ev) {
  const e = S.exp, E = EVENTS[ev.id], def = defIndex(ev);
  const tt = tagTeam(e, ev), poisonedNow = e.team.filter(id => !tt.includes(id));
  const btns = choicesFor(ev, tt).map(({ i, ch, locked }) => {
    let chips = '', note = '';
    if (i === def) chips = '<span class="chip safe">Safe</span>';
    if (ch.risk) {
      const ri = riskInfo(ch, tt);
      chips = `<span class="chip risky">Risky · ${Math.round(ri.chance * 100)}%</span>`;
      const notes = (ch.risk.mods || []).map(m => ri.active.includes(m) ? `${m.add > 0 ? '+' : ''}${Math.round(m.add * 100)}% ${m.note}` : '');
      note = notes.filter(Boolean).join(' · ');
    }
    if (ch.need) {
      chips = `<span class="chip tag-chip">${locked ? 'Needs ' : ''}${esc([].concat(ch.need).join(' + '))}</span>`;
      if (!locked && ch.out && ch.out.reefs) note = '';
    }
    return `<button class="choice${locked ? ' locked' : ''}" data-i="${i}" ${locked ? 'disabled' : ''}><span>${esc(ch.label)}</span>${chips}${note ? `<small class="note">${esc(note)}</small>` : ''}</button>`;
  }).join('');
  openModal(`<p class="kicker">Something on the road</p><h2>${esc(E.title)}</h2><p class="story">${esc(E.text)}</p>
    <div class="choices">${btns}</div>
    ${poisonedNow.length ? `<p class="hint bad">${names(poisonedNow)} ${poisonedNow.length > 1 ? 'are' : 'is'} poisoned, so ${poisonedNow.length > 1 ? 'their' : 'their'} tags do not count.</p>` : ''}
    <div class="timer"><i id="evBar"></i></div>
    <p class="hint">If nobody chooses in <b id="evLeft"></b>, the team will: <i>${esc(E.choices[def].label)}</i>.</p>`, 'event');
  modalEv = ev;
  for (const b of document.querySelectorAll('.choice:not(:disabled)')) b.onclick = () => { chooseEvent(ev, +b.dataset.i, false); showResult(ev); };
  updateEventTimer();
}
function showResult(ev) {
  const e = S.exp, E = EVENTS[ev.id], o = outcome(ev, tagTeam(e, ev)), ch = E.choices[ev.c];
  openModal(`<p class="kicker">${ev.auto ? 'Time ran out, so the team chose' : 'You chose'}</p><h2>${esc(ch.label)}</h2>
    <p class="story${o.ok ? '' : ' bad'}">${esc(fill(o.text, ev, tagTeam(e, ev)))}</p>
    ${lootText(o) ? `<p class="loot">${lootText(o)}</p>` : ''}
    <button class="big" id="okBtn">Continue</button>`, 'result');
  modalEv = null;
  $('okBtn').onclick = closeModal;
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
  const rows = [`<li>${icon('reefs')}<b>+${rep.reefs} reefs</b> <small>${rep.base} base pay${rep.evReefs ? `, ${rep.evReefs > 0 ? '+' : '-'}${Math.abs(rep.evReefs)} from choices on the road` : ''}</small></li>`];
  for (const c of rep.conds) rows.push(`<li class="bad">${icon('rest')}<b>${CHARACTERS[c.id].short} is ${CONDS[c.cond]}</b> <small>${{ tired: 'rests ' + REST_MS / 60000 + ' min at the base', poisoned: 'tags off until the next trip ends, or ' + POISON_MS / 60000 + ' min at the base', injured: 'next trip takes 10% longer, heals in ' + INJURY_MS / 60000 + ' min' }[c.cond]}</small></li>`);
  for (const k in rep.items) rows.push(`<li><b>+${rep.items[k]} ${esc(k)}</b> <small>item</small></li>`);
  openModal(`<p class="kicker">Field report · Difficulty ${rep.diff} · ${esc(len.name)}</p><h2>Home from the ${esc(L.name)}</h2>
    <p class="sub">${names(rep.team)}</p>
    <ul class="rewards">${rows.join('')}</ul>
    <details><summary>Read the full field log</summary><div class="log">${logHTML(rep.log)}</div></details>
    <button class="big" id="okBtn">Done</button>`, 'report');
  $('okBtn').onclick = closeModal;
}
function showProfile(id) {
  const C = CHARACTERS[id];
  openModal(`<div class="prof"><span class="pf" data-id="${id}" data-s="4"></span><div><p class="kicker">${esc(C.tags.occupation)}</p><h2>${esc(C.name)}</h2>
    <p class="status s-${status(id)}" data-st="${id}">${statusText(id)}</p></div></div>
    <div class="tags big-tags">${TAG_KINDS.map(k => `<span class="tagrow"><small>${TAG_LABELS[k]}</small><i class="tag t-${k}">${esc(C.tags[k])}</i></span>`).join('')}</div>
    <p class="story">${esc(C.bio)}</p><button class="big" id="okBtn">Close</button>`, 'profile');
  fillPortraits(); $('okBtn').onclick = closeModal;
}
let resetArmed = 0;
function showMenu() {
  openModal(`<h2>Telmari Expedition</h2><p class="sub">Prototype · v0.5</p>
    <p class="story">Send members of ${GROUP} into the world. Trips run in real time, even with the game closed. Along the way, choices pop up. Each one has a safe option, a risky one, and sometimes a special one that needs the right person. Ignore it and the team plays it safe. Characters chat as they walk.</p>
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
// SCREENS (the panel beside / under the picture)
// =====================================================================
let screen = S.exp ? 'exp' : 'hall';
const plan = { team: [], len: 'short', diff: 1 };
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
  if (screen === 'plan' && S.exp) screen = 'exp';
  if (screen === 'exp' && !S.exp) screen = 'hall';
  if (screen === 'hall') p.innerHTML = hallHTML();
  else if (screen === 'plan') p.innerHTML = planHTML();
  else p.innerHTML = expHTML();
  fillPortraits(); wire(); renderLive(true);
}
function hallHTML() {
  const e = S.exp;
  let expCard = '';
  if (e) {
    const len = lengthOf(e);
    expCard = e.done
      ? `<div class="card exp done"><p><b>${names(e.team)}</b> ${e.team.length > 1 ? 'are' : 'is'} back from the ${LOCATIONS[e.loc].name}!</p><button class="big" id="homeBtn">Hear their report</button></div>`
      : `<div class="card exp"><p class="kicker">On expedition · Difficulty ${e.diff} · ${esc(len.name)}</p><p><b>${names(e.team)}</b> · ${LOCATIONS[e.loc].name}</p>
         <div class="bar"><i data-bar></i></div><div class="row"><span data-left></span><button class="small" id="watchBtn">Watch</button></div></div>`;
  }
  const anyReady = CHAR_ORDER.some(id => status(id) === 'ready');
  return `${S.trips === 0 && !e ? `<div class="card intro"><p class="story">Welcome to ${GROUP}. Two members are ready to go. Plan a trip to the Veiled Desert. A Survey takes 3 minutes.</p></div>` : ''}
    ${expCard}
    <h3>${GROUP}</h3><div class="roster">${CHAR_ORDER.map(id => charCard(id, false)).join('')}</div>
    ${!e ? `<button class="big" id="planBtn" ${anyReady ? '' : 'disabled'}>Plan an expedition</button>` : ''}
    ${Object.keys(S.items).filter(k => S.items[k] > 0).length ? `<h3>Satchel</h3><div class="sofar">${Object.keys(S.items).filter(k => S.items[k] > 0).map(k => `<span>${S.items[k]} × ${esc(k)}</span>`).join('')}</div>` : ''}
    ${S.last ? '<button class="link" id="lastBtn">Read the last field report</button>' : ''}`;
}
function planHTML() {
  const L = LOCATIONS[LOC_ID], diffs = unlockedDiffs(LOC_ID);
  plan.team = plan.team.filter(id => status(id) === 'ready');
  if (!diffs.some(d => d.level === plan.diff)) plan.diff = diffs[0].level;
  return `<div class="row head"><h2>Plan an expedition</h2><button class="small ghost" id="backBtn">Back</button></div>
    <h3>1 · Who goes</h3><div class="roster">${CHAR_ORDER.map(id => charCard(id, true)).join('')}</div>
    <h3>2 · Where</h3>
    <div class="card loc on"><p class="kicker">${esc(L.region)}</p><h4>${esc(L.name)}</h4><p class="story">${esc(L.blurb)}</p></div>
    <div class="card loc locked"><p class="hint">More places will open up as you play.</p></div>
    <h3>3 · Difficulty</h3>
    <div class="diffs">${diffs.map(d => `<button class="diff${plan.diff === d.level ? ' on' : ''}" data-diff="${d.level}">Difficulty ${d.level} · ${esc(d.name)}</button>`).join('')}</div>
    <p class="hint">${esc((diffs.find(d => d.level === plan.diff) || diffs[0]).blurb)} Higher difficulties unlock through play.</p>
    <h3>4 · How long</h3>
    ${plan.team.some(id => conds(id).injured) ? '<p class="hint bad">An injured team member makes the trip take 10% longer.</p>' : ''}
    ${plan.team.some(id => conds(id).poisoned) ? '<p class="hint bad">A poisoned team member\'s tags will not count on this trip.</p>' : ''}
    <div class="lens">${L.lengths.map(l => `<button class="len${plan.len === l.id ? ' on' : ''}" data-len="${l.id}"><b>${l.name}</b><span>${l.min < 60 ? l.min + ' min' : (l.min / 60) + ' hr'}</span><small>${l.events ? l.events + ' events' : 'No events'} ·${Math.round(l.reefs * (diffs.find(d => d.level === plan.diff) || diffs[0]).reefs)} reefs</small></button>`).join('')}</div>
    <button class="big" id="goBtn" ${plan.team.length ? '' : 'disabled'}>${plan.team.length ? 'Set out' : 'Pick at least one adventurer'}</button>`;
}
function expHTML() {
  const e = S.exp, L = LOCATIONS[e.loc], len = lengthOf(e);
  return `<div class="row head"><div><p class="kicker">Difficulty ${e.diff} · ${esc(len.name)} · ${names(e.team)}</p><h2>${esc(L.name)}</h2></div><button class="small ghost" id="hallBtn">Hall</button></div>
    <div class="card"><div class="bar"><i data-bar></i></div><div class="row"><span data-left></span><span class="hint" data-pct></span></div></div>
    ${e.done ? '<button class="big" id="homeBtn">Welcome them home</button>' : ''}
    ${e.evs.length ? '<h3>Reefs from choices</h3><div id="sofar" class="sofar"></div>' : '<p class="hint">A Chronicle has no pop-up events. Leave it running and come back for the pay.</p>'}
    <h3>Field log</h3><div class="log" id="log"></div>`;
}
function wire() {
  const on = (id, f) => { const el = $(id); if (el) el.onclick = f; };
  on('planBtn', () => { plan.team = CHAR_ORDER.filter(id => status(id) === 'ready'); screen = 'plan'; render(); });
  on('backBtn', () => { screen = 'hall'; render(); });
  on('watchBtn', () => { screen = 'exp'; render(); });
  on('hallBtn', () => { screen = 'hall'; render(); });
  on('homeBtn', finishTrip);
  on('lastBtn', () => showReport(S.last));
  on('goBtn', () => {
    if (!plan.team.length || S.exp) return;
    S.exp = makeExp(plan.team, plan.len, plan.diff); save();
    screen = 'exp'; render();
  });
  for (const b of document.querySelectorAll('.char')) b.onclick = () => {
    const id = b.dataset.id;
    if (screen === 'plan') { if (status(id) !== 'ready') return; plan.team = plan.team.includes(id) ? plan.team.filter(x => x !== id) : plan.team.concat(id); render(); }
    else showProfile(id);
  };
  for (const b of document.querySelectorAll('.len')) b.onclick = () => { plan.len = b.dataset.len; render(); };
  for (const b of document.querySelectorAll('.diff')) b.onclick = () => { plan.diff = +b.dataset.diff; render(); };
}
// The parts of the panel that change every second
let lastLogN = -1, lastSofar = '';
function renderLive(force) {
  $('purse').innerHTML = `${icon('reefs')}<b>${S.reefs}</b>`;
  for (const el of document.querySelectorAll('[data-st]')) { const id = el.dataset.st; el.textContent = statusText(id); el.className = 'status s-' + status(id); }
  for (const el of document.querySelectorAll('[data-cond]')) el.innerHTML = condsHTML(el.dataset.cond);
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
  const so = $('sofar');
  if (so) {
    const T = tally(e), bits = [];
    if (T.reefs) bits.push(`${T.reefs > 0 ? '+' : '-'}${Math.abs(T.reefs)} ${Math.abs(T.reefs) === 1 ? 'reef' : 'reefs'}`);
    const html = bits.length ? bits.map(b => `<span>${b}</span>`).join('') : '<p class="hint">Nothing yet. Base pay comes on return.</p>';
    if (force || html !== lastSofar) { lastSofar = html; so.innerHTML = html; }
  }
}

// =====================================================================
// THE CLOCK: checks for events, auto-choices and the trip ending (4 times a second)
// =====================================================================
function tick() {
  const e = S.exp;
  if (e) {
    const el = now() - e.start;
    for (const ev of e.evs) {
      if (ev.c !== null || el < ev.t) continue;
      if (el >= ev.t + EVENT_TIMEOUT || el >= e.dur) {
        const wasOpen = modalEv === ev;
        chooseEvent(ev, defIndex(ev), true);
        if (wasOpen) showResult(ev);
      } else if (modalEv !== ev && modalKind !== 'event') openEvent(ev);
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
// THE PICTURE: draws the hall or the desert every frame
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
    if (st === 'away') continue;
    const frame = h.walkT > 0 && h.wait <= 0 ? (Math.floor(h.walkT / 140) % 4) : 0;
    drawChar(cx, id, h.x, feet, { frame, face: h.face, blink: blinkOf(id, t), t });
    if (h.say) bubbles.push({ x: h.x, y: feet + HITBOX[id][1] - 3, text: h.say, who: id });
  }
}
function expFX(e, el) {
  const dif = LOCATIONS[e.loc].difficulties.find(d => d.level === e.diff);
  const fx = { props: [], weather: null, k: 0, river: !!(dif && dif.river) };
  for (const ev of e.evs) {
    if (ev.t > el) continue;
    const sc = EVENTS[ev.id].scene, at = walkTime(e, ev.t) * DES.speed;
    if (sc === 'veil' || sc === 'rain') {
      const end = eventEnd(ev, el); let k = 0;
      if (el <= end) k = Math.min(1, (el - ev.t) / 2000); else k = Math.max(0, 1 - (el - end) / 5000);
      if (k > fx.k) { fx.k = k; fx.weather = sc; }
    } else if (sc) fx.props.push({ kind: sc, x: at + PROP_AHEAD });
  }
  return fx;
}
function drawExpedition(t) {
  const e = S.exp, el = elapsed(e), wt = walkTime(e, el), scroll = wt * DES.speed;
  const fx = expFX(e, el);
  const waiting = e.evs.some(ev => ev.t <= el && eventEnd(ev, el) >= el) || el >= e.dur;
  drawDesert(cx, t, scroll, fx);
  bubbles = [];
  const xs = e.team.length > 1 ? [150, 126] : [140];
  e.team.forEach((id, n) => {
    const x = xs[n], frame = waiting ? 0 : (Math.floor(wt / 150) % 4);
    drawChar(cx, id, x, DES.feet + n, { frame, face: el >= e.dur ? -1 : 1, blink: blinkOf(id, t), t });
  });
  drawDust(cx, t);
  drawWeather(cx, t, fx.weather, fx.k);
  // speech bubbles for the conversation happening right now
  for (const k of e.talk) convo(k).forEach(([who, text], n) => {
    const st = k.t + n * LINE_GAP;
    if (el >= st && el < st + LINE_GAP - 250) { const i = e.team.indexOf(who); if (i >= 0) bubbles.push({ x: xs[i], y: DES.feet + i + HITBOX[who][1] - 3, text, who }); }
  });
  if (el >= e.dur) bubbles.push({ x: xs[0], y: DES.feet + HITBOX[e.team[0]][1] - 3, text: 'Time to head home.', who: e.team[0] });
}
// A preview of the desert while planning: the chosen team walking
function drawPlanPreview(t) {
  const pd = LOCATIONS[LOC_ID].difficulties.find(d => d.level === plan.diff);
  drawDesert(cx, t, t * 0.012, { props: [], river: !!(pd && pd.river) });
  const xs = plan.team.length > 1 ? [150, 126] : [140];
  CHAR_ORDER.filter(id => plan.team.includes(id)).forEach((id, n) => drawChar(cx, id, xs[n], DES.feet + n, { frame: Math.floor(t / 220) % 4, face: 1, blink: blinkOf(id, t), t }));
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
  if (screen === 'exp' && S.exp) drawExpedition(t);
  else if (screen === 'plan') drawPlanPreview(t);
  else { updateHall(dt, t); drawHall(t); }
  drawOverlay();
  requestAnimationFrame(frame);
}
// Tap a character in the hall to see who they are
cv.addEventListener('click', ev => {
  if (screen !== 'hall') return;
  const r = cv.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * W, y = (ev.clientY - r.top) / r.height * H;
  for (const id of CHAR_ORDER) {
    const st = status(id), fl = HALL.floors[CHARACTERS[id].floor];
    if (st === 'away') continue;
    const [bx, by, bw, bh] = st === 'resting' ? [0, -14, 24, 14] : HITBOX[id];
    const ox = st === 'resting' ? HALL.beds[id] : HW[id].x, oy = st === 'resting' ? 106 : fl.feet;
    if (x >= ox + bx - 3 && x <= ox + bx + bw + 3 && y >= oy + by - 3 && y <= oy + by + bh + 3) { showProfile(id); return; }
  }
});
// Scale the picture by whole pixels so the pixel art stays crisp
function fitView() {
  const stage = $('stage'), view = $('view'), dpr = window.devicePixelRatio || 1;
  const wide = window.innerWidth >= 1000;
  const maxH = wide ? window.innerHeight - 120 : window.innerHeight * 0.55;
  const target = Math.min(stage.clientWidth, maxH * W / H);
  const s = Math.max(1 / dpr, Math.floor(target * dpr / W) / dpr);
  view.style.width = (W * s) + 'px'; view.style.height = (H * s) + 'px';
  view.style.setProperty('--s', s);
}

// ---- start ----
buildIcons(); paintHallBG(); paintDesertBG();
$('menuBtn').onclick = showMenu;
$('modal').addEventListener('click', ev => { if (ev.target.id === 'modal' && modalKind !== 'event') closeModal(); });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && modalKind && modalKind !== 'event') closeModal(); });
window.addEventListener('resize', fitView);
fitView(); render();
setInterval(tick, 250); tick();
requestAnimationFrame(frame);
