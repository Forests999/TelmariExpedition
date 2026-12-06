// ---------- dev mode: tools for testing (only when the address ends in ?dev) ----------
// Dev mode has its own save (SAVE_KEY ends in -dev, see game.js), so nothing here touches the real save.
// It adds a DEV button to the header that opens this panel. Locked special options also show what they need.
if (DEV) (function () {
  const dv = { ev: Object.keys(EVENTS)[0], force: 'random', team: CHAR_ORDER.slice(0, 2), carry: {}, item: Object.keys(ITEMS)[0], who: 'johr', cond: 'injured' };
  const allChars = () => Object.keys(CHARACTERS);
  const opt = (v, label, cur) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(label)}</option>`;

  // header button
  const btn = document.createElement('button');
  btn.id = 'devBtn'; btn.className = 'icon-btn devbtn'; btn.textContent = 'DEV'; btn.title = 'Dev tools';
  btn.onclick = openDev;
  $('menuBtn').before(btn);
  document.title += ' (dev)';

  function done(msg) { save(); closeModal(); render(); if (msg) toast(msg); }

  // ---- trip tools ----
  function finishNow() {
    const e = S.exp; if (!e) return;
    e.start = now() - e.dur - 1; closeModal(); tick();
  }

  // ---- trail finds: make one appear now (the daily limit and the most per trip are skipped) ----
  function findNow(look) {
    const e = S.exp; if (!e || e.done) return;
    updateFind();
    const k = FIND_KINDS.find(x => x.looks.includes(look));
    e.find.kind = k.kind; e.find.look = look; screen = 'hall'; done('A find is waiting: ' + FIND_NAMES[look] + '.');
  }

  // ---- event tester: a pretend trip with just the chosen event, ready at once ----
  function testEvent() {
    if (S.exp) { toast('Finish the current trip first.'); return; }
    const team = allChars().filter(id => dv.team.includes(id));
    if (!team.length) { toast('Pick at least one character.'); return; }
    const carry = {}; for (const k in dv.carry) if (dv.carry[k] && (isShared(k) || team.includes(slotOwner(k)))) carry[k] = dv.carry[k];
    const e = makeExp(team, 'short', 1, carry, undefined, true);
    const roll = dv.force === 'win' ? 0 : dv.force === 'lose' ? 0.9999 : Math.random();
    const ev = { id: dv.ev, roll, a: team[Math.floor(Math.random() * team.length)], c: null };
    if (dv.force !== 'random') ev.roll2 = roll;
    e.team = team;   // makeExp leaves out characters not yet unlocked; a test keeps them
    e.devTest = true; e.talk = []; e.bonus = e.bonus || [];
    e.end = [ev]; e.start = now() - e.dur - 1; e.done = true;
    S.exp = e; save(); closeModal(); screen = 'hall'; render();
    nextEnd();
  }

  // ---- unlocks ----
  function unlockAll() {
    for (const t of TECH) S.tech[t.id] = true;
    for (const t in TIER_TECH) S.tech[TIER_TECH[t]] = true;   // also opens the upgrade tiers nothing else can open yet
    for (const t of TECH) if (t.joins && !CHAR_ORDER.includes(t.joins)) { CHAR_ORDER.push(t.joins); initHW(t.joins); }
    S.mine = S.mine || { last: 0 };
    for (const loc in LOCATIONS) S.diff[loc] = Math.max(...LOCATIONS[loc].difficulties.map(d => d.level));
    done('Everything is researched and unlocked.');
  }
  function lockAll() {
    const joined = TECH.filter(t => t.joins).map(t => t.joins);
    if (S.exp && S.exp.team.some(id => joined.includes(id))) { toast('A researched character is on a trip. Finish it first.'); return; }
    S.tech = {}; for (const id of joined) { const i = CHAR_ORDER.indexOf(id); if (i >= 0) CHAR_ORDER.splice(i, 1); }
    if (screen === 'mine') screen = 'hall';
    done('All research is locked again.');
  }

  // ---- characters recruited by events ----
  function addRonan() { recruit('ronan'); done('Ronan has joined.'); }
  function removeRonan() {
    if (S.exp && S.exp.team.includes('ronan')) { toast('Ronan is on a trip. Finish it first.'); return; }
    if (S.crew) delete S.crew.ronan; const i = CHAR_ORDER.indexOf('ronan'); if (i >= 0) CHAR_ORDER.splice(i, 1);
    done('Ronan has left (recruit them again from the event).');
  }

  // ---- Ulnora, who turns up at the front door ----
  function doorUlnora() {
    if (CHAR_ORDER.includes('ulnora')) { toast('Ulnora has already joined.'); return; }
    S.visit = { day: todayKey(), who: 'ulnora' }; screen = 'hall'; done('Ulnora is at the front door.');
  }
  function removeUlnora() {
    if (S.exp && S.exp.team.includes('ulnora')) { toast('Ulnora is on a trip. Finish it first.'); return; }
    if (S.crew) delete S.crew.ulnora; const i = CHAR_ORDER.indexOf('ulnora'); if (i >= 0) CHAR_ORDER.splice(i, 1);
    S.visit = { day: todayKey(), who: null };
    done('Ulnora has left.');
  }

  // ---- days and timers ----
  function newDay() {
    S.daily = ''; S.shop = { day: '', stock: (S.shop && S.shop.stock) || [], sold: [] };
    S.bath = { day: '', n: 0 }; S.net = { day: '', n: 0 }; S.restock = ''; if (S.contract) S.contract.day = ''; S.hardy = {}; S.tonic = {}; S.fin = {}; S.haggle = ''; S.firstTrip = ''; S.herb = ''; S.finds = { day: '', n: 0 };
    for (const id in S.cond) { delete S.cond[id].tired; delete S.cond[id].ashamed; delete S.cond[id].cheered; delete S.cond[id].cursed; delete S.cond[id].unlucky; delete S.cond[id].lucky; if (S.cond[id].n) delete S.cond[id].n.tired; }
    S.visit = { day: '', who: null };
    dailyBonus(); ensureVisitor(); ensureShop();
    done('A new day: shop restocked, bath, net and Hardy reset, Tired, Ashamed, Cursed and Unlucky gone.');
  }

  function openDev() {
    const e = S.exp;
    const evOpts = Object.keys(EVENTS).sort((a, b) => EVENTS[a].title.localeCompare(EVENTS[b].title)).map(id => opt(id, EVENTS[id].title + ' (' + (EVENTS[id].rarity || 'common') + ')', dv.ev)).join('');
    const itemOpts = cur => opt('', '(nothing)', cur) + Object.keys(ITEMS).map(n => opt(n, n, cur)).join('');
    const team = allChars().map(id => `<label class="devchk"><input type="checkbox" data-dvteam="${id}"${dv.team.includes(id) ? ' checked' : ''}> ${esc(CHARACTERS[id].short)}</label>`).join('');
    const carry = ['satchel', 'rations'].concat(...allChars().map(slotsOf)).map(k => `<label class="devsel">${k === 'satchel' ? 'Satchel' : k === 'rations' ? 'Food slot' : esc(CHARACTERS[slotOwner(k)].short) + (k.includes(':') ? "'s second slot" : "'s slot")}<select data-dvcarry="${k}">${itemOpts(dv.carry[k] || '')}</select></label>`).join('');
    openModal(`<p class="kicker">Dev mode · separate save</p><h2>Dev tools</h2>
      <h3>Current trip</h3>
      ${e ? `<div class="devrow"><button class="ghost small" id="dvFinish"${e.done ? ' disabled' : ''}>Finish trip now</button></div>
        <p class="hint">Make a trail find appear:</p><div class="devrow">${Object.keys(FIND_NAMES).map(k => `<button class="ghost small" data-dvfind="${k}"${e.done ? ' disabled' : ''}>${k}</button>`).join('')}</div>`
        : '<p class="hint">No trip running. Plan one, then come back here to finish it at once.</p>'}
      <h3>Test an event</h3>
      <label class="devsel">Event <select id="dvEv">${evOpts}</select></label>
      <label class="devsel">Risky roll <select id="dvForce">${opt('random', 'random', dv.force)}${opt('win', 'always succeeds', dv.force)}${opt('lose', 'always fails', dv.force)}</select></label>
      <p class="hint">Team (any character, even locked ones):</p><div class="devrow">${team}</div>
      <p class="hint">Carried items (made up for the test, they do not come home):</p>${carry}
      <button class="big" id="dvTest"${e ? ' disabled' : ''}>Play this event</button>
      ${e ? '<p class="hint">Finish the current trip first.</p>' : '<p class="hint">Rewards, conditions and Reefs from the test are real (in the dev save).</p>'}
      <h3>Unlocks</h3>
      <div class="devrow"><button class="ghost small" id="dvUnlock">Research everything</button><button class="ghost small" id="dvLock">Lock all research</button><button class="ghost small" id="dvUps">Remove all upgrades</button></div>
      <div class="devrow"><button class="ghost small" id="dvAddRonan">Add Ronan</button><button class="ghost small" id="dvNoRonan">Remove Ronan</button></div>
      <div class="devrow"><button class="ghost small" id="dvDoor">Ulnora at the door</button><button class="ghost small" id="dvNoUlnora">Remove Ulnora</button></div>
      <h3>Reefs and items</h3>
      <div class="devrow"><button class="ghost small" data-dvreefs="10">+10 Reefs</button><button class="ghost small" data-dvreefs="100">+100 Reefs</button><button class="ghost small" id="dvZero">0 Reefs</button></div>
      <div class="devrow"><button class="ghost small" id="dvIng">+20 Ingredients</button><button class="ghost small" id="dvLab">Lab ready</button></div>
      <label class="devsel">Item <select id="dvItem">${Object.keys(ITEMS).filter(n => !ITEMS[n].gear).map(n => opt(n, n, dv.item)).join('')}</select></label>
      <div class="devrow"><button class="ghost small" id="dvAdd">Add to storage</button><button class="ghost small" id="dvEmpty">Empty storage</button></div>
      <h3>Conditions</h3>
      <label class="devsel">Character <select id="dvWho">${allChars().map(id => opt(id, CHARACTERS[id].short, dv.who)).join('')}</select></label>
      <label class="devsel">Condition <select id="dvCond">${COND_ORDER.map(k => opt(k, CONDS[k].name, dv.cond)).join('')}</select></label>
      <div class="devrow"><button class="ghost small" id="dvGive">Give</button><button class="ghost small" id="dvClear">Clear everyone's conditions</button></div>
      <h3>Days and timers</h3>
      <div class="devrow"><button class="ghost small" id="dvDay">Start a new day</button><button class="ghost small" id="dvLib">Library ready</button><button class="ghost small" id="dvMine">Mine ready</button></div>
      <h3>Dev save</h3>
      <div class="devrow"><button class="ghost small danger" id="dvReset">Reset dev save</button><a class="ghost small" href="${location.pathname}">Leave dev mode</a></div>
      <button class="big" id="okBtn">Close</button>`, 'info dev');
    const on = (id, f) => { const el = $(id); if (el) el.onclick = f; };
    const val = id => $(id).value;
    $('dvEv').onchange = () => { dv.ev = val('dvEv'); };
    $('dvForce').onchange = () => { dv.force = val('dvForce'); };
    $('dvItem').onchange = () => { dv.item = val('dvItem'); };
    $('dvWho').onchange = () => { dv.who = val('dvWho'); };
    $('dvCond').onchange = () => { dv.cond = val('dvCond'); };
    for (const c of document.querySelectorAll('[data-dvteam]')) c.onchange = () => {
      const id = c.dataset.dvteam;
      if (c.checked && dv.team.length >= MAX_TEAM) { c.checked = false; toast(`At most ${MAX_TEAM} characters.`); return; }
      dv.team = c.checked ? dv.team.concat(id) : dv.team.filter(x => x !== id);
    };
    for (const s of document.querySelectorAll('[data-dvcarry]')) s.onchange = () => { dv.carry[s.dataset.dvcarry] = s.value; };
    on('dvFinish', finishNow); on('dvTest', testEvent);
    for (const b of document.querySelectorAll('[data-dvfind]')) b.onclick = () => findNow(b.dataset.dvfind);
    on('dvUnlock', unlockAll); on('dvLock', lockAll);
    on('dvAddRonan', addRonan); on('dvNoRonan', removeRonan);
    on('dvDoor', doorUlnora); on('dvNoUlnora', removeUlnora);
    on('dvUps', () => done((S.up = {}, 'All upgrades removed.')));
    for (const b of document.querySelectorAll('[data-dvreefs]')) b.onclick = () => { S.reefs += +b.dataset.dvreefs; save(); renderLive(true); };
    on('dvZero', () => { S.reefs = 0; save(); renderLive(true); });
    on('dvIng', () => { S.ing += 20; save(); renderLive(true); });
    on('dvLab', () => done((S.lab = { last: 0 }, 'The lab has Ingredients ready.')));
    on('dvAdd', () => { addItems([dv.item]); done(); checkPending(); });
    on('dvEmpty', () => done((S.store = [], 'Storage emptied.')));
    on('dvGive', () => done((giveCond(dv.who, dv.cond), CHARACTERS[dv.who].short + ' is ' + CONDS[dv.cond].name + '.')));
    on('dvClear', () => done((S.cond = {}, 'All conditions cleared.')));
    on('dvDay', newDay);
    on('dvLib', () => done((S.lib = { last: 0 }, 'The library has a Lore Fragment ready.')));
    on('dvMine', () => done((S.mine = { last: 0 }, 'The mine has Reefs ready.')));
    on('dvReset', () => {
      if (!confirm('Wipe the dev save? (The real save is not touched.)')) return;
      resetGame();
    });
    on('okBtn', closeModal);
  }
})();
