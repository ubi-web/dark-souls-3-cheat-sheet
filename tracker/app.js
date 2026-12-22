/* The tracker's pages. The rules live in core.js, the games in games/. */
(function () {
  'use strict';

  const T = window.Tracker;
  const KEY = 'platinum-guider';
  const app = document.getElementById('app');
  const $ = (sel, from = document) => from.querySelector(sel);
  const $$ = (sel, from = document) => [...from.querySelectorAll(sel)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const plural = (n, word) => `${n} ${n === 1 ? word : word === 'trophy' ? 'trophies' : `${word}s`}`;
  const pct = p => (p.need ? Math.floor((p.have / p.need) * 100) : 0);

  /* ---------- saved data ---------- */

  let data = T.cleanData(null);
  let canSave = true;
  try {
    data = T.cleanData(JSON.parse(localStorage.getItem(KEY)));
  } catch (e) { canSave = false; }

  function store() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); canSave = true; } catch (e) {
      if (canSave) toast('This browser is not letting the page save. Download a backup before you leave.');
      canSave = false;
    }
  }
  // Another tab saved: take its version, so the two never overwrite each other.
  window.addEventListener('storage', e => {
    if (e.key !== KEY || !e.newValue) return;
    data = T.cleanData(JSON.parse(e.newValue));
    if (!$('#editor')) route();
  });

  const customGames = new Map();
  function gameFor(id) {
    if (T.games.has(id)) return T.games.get(id);
    const def = data.custom[id];
    if (!def) return null;
    const cached = customGames.get(id);
    if (cached && cached.source === def.trophies && cached.name === def.name && cached.platform === def.platform) return cached;
    const game = T.buildGame({ ...def, id });
    game.source = def.trophies;
    game.mine = true;
    customGames.set(id, game);
    return game;
  }
  const allGames = () => [...T.games.keys(), ...Object.keys(data.custom)].map(gameFor);
  const saveOf = game => data.saves[game.id] || (data.saves[game.id] = T.emptySave());

  /* ---------- small pieces ---------- */

  let toastTimer;
  function toast(text) {
    const el = $('#toast');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 5000);
  }

  const cup = grade => `<svg class="cup ${grade}" viewBox="0 0 32 32" aria-hidden="true"><path d="M9 4h14v3h5v4c0 4-2.6 6.5-6 6.9A7.5 7.5 0 0 1 18 20.700V24h4v4H10v-4h4v-3.300a7.5 7.5 0 0 1-4-2.800C6.600 17.500 4 15 4 11V7h5V4Zm0 6H7v1c0 1.700.8 3 2.200 3.600L9 13v-3Zm14 0v3l-.2 1.600C24.200 14 25 12.700 25 11v-1h-2Z"/></svg>`;

  // Guide text: **bold** and [label](wiki:Page) only. Everything else is escaped.
  function rich(text, game) {
    return esc(text)
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/\[([^\]]+)\]\(wiki:((?:[^()\s]|\([^()\s]*\))+)\)/g, (all, label, page) =>
        (game.wiki ? `<a href="${esc(game.wiki)}${page}" target="_blank" rel="noopener">${label}</a>` : label));
  }

  const bar = key => `<span class="bar"><i data-bar="${esc(key)}"></i></span>`;
  const count = key => `<span class="num" data-num="${esc(key)}"></span>`;

  function itemRow(item, game, more = '') {
    const id = esc(item.id);
    const marks = (item.marks || []).map(([n, what]) => `<span class="mark" data-mark="${id}" data-at="${n}">${n}: ${esc(what)}</span>`).join('');
    const body = `<span class="text">${rich(item.text, game)}${more}${marks ? `<span class="marks">${marks}</span>` : ''}</span>`;
    if (!item.n) return `<li><label class="item"><input type="checkbox" data-item="${id}">${body}</label></li>`;
    return `<li><div class="item count" data-count="${id}" data-target="${item.n}">
      <span class="stepper"><button type="button" data-step="-1" aria-label="One less">−</button><input type="number" inputmode="numeric" min="0" max="${item.n}" data-item="${id}" aria-label="How many you have"><button type="button" data-step="1" aria-label="One more">+</button></span>
      <span class="of">of ${item.n}</span>${body}</div></li>`;
  }

  /* ---------- progress on the page ---------- */

  let game = null; // the open game, or null on the other pages

  function progress(key) {
    const [kind, id] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)];
    if (kind === 'game') {
      const g = gameFor(id), s = saveOf(g);
      return { have: g.trophies.filter(t => T.isEarned(s, t.id)).length, need: g.trophies.length };
    }
    const save = saveOf(game);
    if (kind === 'trophy') return T.trophyProgress(game, save, game.trophyById.get(id));
    if (kind === 'list') return T.sum(save, game.listById.get(id).items);
    if (kind === 'group') { const [l, g] = id.split('/'); return T.sum(save, game.lists.find(x => x.id === l).groups[g].items); }
    if (kind === 'zone') return T.sum(save, zoneItems(game.walkthrough[id]));
    if (kind === 'grade') {
      const of = game.trophies.filter(t => t.grade === id);
      return { have: of.filter(t => T.isEarned(save, t.id)).length, need: of.length };
    }
    throw new Error(`Unknown progress "${key}"`);
  }

  // Updates numbers, bars and ticks in place, so nothing loses focus or closes.
  function refresh() {
    for (const el of $$('[data-num]')) { const p = progress(el.dataset.num); el.textContent = `${p.have}/${p.need}`; el.classList.toggle('full', p.need > 0 && p.have >= p.need); }
    for (const el of $$('[data-bar]')) el.style.width = `${pct(progress(el.dataset.bar))}%`;
    if (!game) return;
    const save = saveOf(game);
    for (const el of $$('input[data-item]')) {
      const n = save.have[el.dataset.item] || 0;
      if (el.type === 'checkbox') { el.checked = n > 0; el.closest('li').classList.toggle('done', n > 0); }
      else {
        if (el !== document.activeElement) el.value = n;
        el.closest('li').classList.toggle('done', n >= +el.closest('[data-target]').dataset.target);
      }
    }
    for (const el of $$('[data-mark]')) el.classList.toggle('hit', (save.have[el.dataset.mark] || 0) >= +el.dataset.at);
    for (const el of $$('[data-trophy]')) {
      const id = el.dataset.trophy, on = T.isEarned(save, id);
      el.classList.toggle('earned', on);
      const btn = $('[data-earn]', el);
      if (!btn) continue;
      btn.setAttribute('aria-pressed', on);
      const when = $('.when', el);
      when.textContent = on ? `Earned ${new Date(`${save.earned[id].on}T12:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}` : '';
    }
    const left = $('#left');
    if (left) {
      const p = progress(`game:${game.id}`);
      left.textContent = p.have === p.need && p.need ? 'Every trophy earned.' : `${plural(p.need - p.have, 'trophy')} left`;
    }
  }

  function changed() {
    const news = T.settle(game, saveOf(game));
    store();
    refresh();
    announce(news);
  }
  function announce(news) {
    if (!news.length) return;
    const top = news.find(t => t.grade === 'platinum');
    toast(top ? `Platinum earned: ${top.name}` : `Trophy earned: ${news.map(t => t.name).join(', ')}`);
  }

  /* ---------- home ---------- */

  function showHome() {
    game = null;
    document.title = 'Platinum Guider';
    const games = allGames();
    app.innerHTML = `
      <header class="top"><div class="wrap">
        <h1>Platinum Guider</h1>
        <p>Every trophy you have, what is left, and how to get it.</p>
      </div></header>
      <div class="wrap">
        <ul class="games">
          ${games.map(g => `<li><a class="card" href="#${esc(g.id)}" style="--band:${band(g)}">
            <span class="card-top">${cup('platinum')}<b>${pct(progress(`game:${g.id}`))}%</b></span>
            <strong>${esc(g.name)}</strong>
            <span class="muted">${esc(g.platform || '')}</span>
            ${bar(`game:${g.id}`)}
            <span>${count(`game:${g.id}`)} trophies</span></a></li>`).join('')}
          <li><a class="card add" href="#add-game"><strong>Add a game</strong><span>Type or paste its trophy list. Works for any PS5 game.</span></a></li>
        </ul>
        <section class="backup">
          <h2>Backup</h2>
          <p>Progress is saved in this browser only. Keep a backup, or use one to move to another device.</p>
          <div class="row">
            <button type="button" id="save-file">Download backup</button>
            <button type="button" id="copy-backup">Copy backup</button>
            <label class="button">Restore from file<input type="file" id="load-file" accept=".json,application/json" class="hidden-input"></label>
          </div>
          <details><summary>Restore from copied text</summary>
            <textarea id="backup-text" rows="4" aria-label="Backup text"></textarea>
            <button type="button" id="load-text">Restore</button></details>
          <div id="restore-ask"></div>
        </section>
      </div>`;
    refresh();
  }

  // Games without a colour of their own get one from their name.
  const BANDS = ['#234a52', '#4b2a55', '#6a3b16', '#2f3f73', '#6b2440', '#3b4a24'];
  const band = g => (/^#[0-9a-f]{6}$/i.test(g.color || '') ? g.color
    : BANDS[[...g.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % BANDS.length]);

  function restore(text) {
    let raw;
    try { raw = JSON.parse(text); } catch (e) { return toast('That is not a backup file.'); }
    if (raw && raw.darksouls3_profiles) {
      const ds3 = T.games.get('dark-souls-3');
      try {
        const n = T.importCheatSheet(ds3, saveOf(ds3), raw);
        store(); showHome();
        toast(`Added ${plural(n, 'item')} from your cheat sheet to ${ds3.name}.`);
      } catch (e) { toast(e.message); }
      return;
    }
    if (!raw || raw.version !== 1 || !raw.saves) return toast('That is not a backup from this tracker.');
    // Restoring replaces everything, so ask first, inside the page.
    $('#restore-ask').innerHTML = '<p>This replaces all progress and games in this browser.</p><button type="button" class="danger" id="restore-yes">Replace with backup</button> <button type="button" id="restore-no">Cancel</button>';
    $('#restore-yes').onclick = () => { data = T.cleanData(raw); store(); showHome(); toast('Backup restored.'); };
    $('#restore-no').onclick = () => { $('#restore-ask').innerHTML = ''; };
    $('#restore-yes').focus();
  }

  /* ---------- game ---------- */

  const TABS = { trophies: 'Trophies', collections: 'Collections', walkthrough: 'Walkthrough' };
  const view = { filter: 'left', sort: 'guide', q: '', tag: '', hide: false, open: new Set() };

  function showGame(g, tab) {
    if (!game || game.id !== g.id) Object.assign(view, { filter: 'left', sort: 'guide', q: '', tag: '', hide: false, open: new Set() });
    game = g;
    const tabs = Object.keys(TABS).filter(t => t === 'trophies' || (t === 'collections' ? g.lists.length : g.walkthrough.length));
    if (!tabs.includes(tab)) tab = 'trophies';
    document.title = `${g.name} | Platinum Guider`;
    app.innerHTML = `
      <header class="top game" style="--band:${band(g)}"><div class="wrap">
        <nav class="row"><a href="#home">All games</a>${g.mine ? `<a href="#edit-${esc(g.id)}">Edit game</a>` : ''}</nav>
        <h1>${esc(g.name)}</h1>
        <p id="left"></p>
        <div class="cabinet">${T.GRADES.map(grade => {
    const of = g.trophies.filter(t => t.grade === grade);
    return of.length ? `<div class="shelf"><span class="shelf-name">${grade[0].toUpperCase() + grade.slice(1)} ${count(`grade:${grade}`)}</span><span class="cups">${of.map(t =>
      `<button type="button" data-trophy="${esc(t.id)}" data-goto="${esc(t.id)}" title="${esc(t.name)}" aria-label="Show ${esc(t.name)}">${cup(grade)}</button>`).join('')}</span></div>` : '';
  }).join('')}</div>
        ${g.about ? `<p class="about">${esc(g.about)}</p>` : ''}
      </div></header>
      ${tabs.length > 1 ? `<nav class="tabs"><div class="wrap">${tabs.map(t => `<a href="#${esc(g.id)}${t === 'trophies' ? '' : `--${t}`}"${t === tab ? ' aria-current="page"' : ''}>${TABS[t]}</a>`).join('')}</div></nav>` : ''}
      <div class="wrap" id="tab"></div>
      ${g.credit ? `<footer class="wrap muted">${esc(g.credit)}</footer>` : ''}`;
    ({ trophies: trophiesTab, collections: collectionsTab, walkthrough: walkthroughTab })[tab]();
  }

  const option = (value, label, now) => `<option value="${esc(value)}"${value === now ? ' selected' : ''}>${esc(label)}</option>`;

  function trophiesTab() {
    $('#tab').innerHTML = `<div class="tools">
        <input type="search" id="q" placeholder="Search trophies" aria-label="Search trophies" value="${esc(view.q)}">
        <select id="filter" aria-label="Show">${[['left', 'Left to earn'], ['all', 'All trophies'], ['missable', 'Missable'], ['earned', 'Earned']].map(([v, l]) => option(v, l, view.filter)).join('')}</select>
        <select id="sort" aria-label="Order">${[['guide', 'Guide order'], ['close', 'Closest to done'], ['rare', 'Rarest first'], ['common', 'Most common first']].map(([v, l]) => option(v, l, view.sort)).join('')}</select>
      </div><ul class="trophies" id="results"></ul>`;
    const draw = () => { $('#results').innerHTML = pickTrophies().map(trophyRow).join('') || `<li class="empty">${view.q ? 'No trophies match that search.' : view.filter === 'left' ? 'Nothing left to earn.' : view.filter === 'earned' ? 'No trophies earned yet.' : 'No trophies here.'}</li>`; refresh(); };
    $('#q').oninput = e => { view.q = e.target.value; draw(); };
    $('#filter').onchange = e => { view.filter = e.target.value; draw(); };
    $('#sort').onchange = e => { view.sort = e.target.value; draw(); };
    draw();
  }

  function pickTrophies() {
    const save = saveOf(game), q = view.q.trim().toLowerCase();
    const rows = game.trophies.filter(t => {
      const on = T.isEarned(save, t.id);
      if (view.filter === 'left' && on) return false;
      if (view.filter === 'earned' && !on) return false;
      if (view.filter === 'missable' && !t.missable) return false;
      return !q || `${t.name} ${t.desc} ${t.how || ''} ${t.missable || ''}`.toLowerCase().includes(q);
    });
    const part = t => { const p = T.trophyProgress(game, save, t); return p.need ? p.have / p.need : 0; };
    const by = {
      close: (a, b) => part(b) - part(a),
      rare: (a, b) => (a.rarity ?? 101) - (b.rarity ?? 101),
      common: (a, b) => (b.rarity ?? -1) - (a.rarity ?? -1),
    }[view.sort];
    return by ? rows.sort(by) : rows;
  }

  function trophyRow(t) {
    const id = esc(t.id), save = saveOf(game), key = `trophy:${t.id}`;
    const tracked = T.needs(game, save, t).length > 0;
    return `<li class="trophy" data-trophy="${id}">
      <div class="head">
        <button type="button" class="earn" data-earn="${id}" aria-label="Earned: ${esc(t.name)}">${cup(t.grade)}</button>
        <button type="button" class="open" data-open="${id}" aria-expanded="${view.open.has(t.id)}">
          <span class="name">${esc(t.name)}${t.missable ? ' <em>Missable</em>' : ''}</span>
          <span class="desc">${esc(t.desc)}</span>
          <span class="when"></span>
          ${tracked ? `<span class="prog">${bar(key)}${count(key)}</span>` : ''}
        </button>
        ${t.rarity != null ? `<span class="rarity" title="PSN players who have it">${t.rarity}%</span>` : ''}
      </div>
      <div class="body">${view.open.has(t.id) ? trophyBody(t) : ''}</div></li>`;
  }

  function trophyBody(t) {
    const save = saveOf(game), id = esc(t.id);
    const rows = list => `<ul class="items">${list.map(i => itemRow(i, game)).join('')}</ul>`;
    const extra = save.extra[t.id] || [];
    return `
      ${t.missable ? `<p class="warn"><b>Do not miss it.</b> ${rich(t.missable, game)}</p>` : ''}
      ${t.how ? `<p>${rich(t.how, game)}</p>` : ''}
      ${t.steps ? `<h3>What you need</h3>${rows(t.steps)}` : ''}
      ${t.farm ? `<h3>Items to collect</h3>${rows(t.farm)}` : ''}
      ${(t.lists || []).map(l => { const list = game.listById.get(l); return `<h3>${esc(list.name)} ${count(`list:${l}`)}</h3>${list.groups.map(g => `${g.name ? `<h4>${esc(g.name)}</h4>` : ''}${rows(g.items)}`).join('')}`; }).join('')}
      ${extra.length ? `<h3>Added by you</h3><ul class="items">${extra.map(i => itemRow(i, game).replace(/<\/li>$/, `<button type="button" class="remove" data-remove="${esc(i.id)}" data-of="${id}" aria-label="Remove ${esc(i.text)}">Remove</button></li>`)).join('')}</ul>` : ''}
      <form class="extra" data-extra="${id}"><label>Track something else for this trophy
        <input name="need" placeholder="10x Relic, or Talk to the curator" maxlength="200" autocomplete="off"></label><button>Add</button></form>
      <label class="note">Your notes<textarea data-note="${id}" rows="2">${esc(save.notes[t.id] || '')}</textarea></label>`;
  }

  function redrawTrophy(id) {
    const el = $(`li.trophy[data-trophy="${CSS.escape(id)}"]`);
    if (el) el.outerHTML = trophyRow(game.trophyById.get(id));
    refresh();
  }

  // From the cabinet: show one trophy, whatever tab or filter is on.
  function goTo(id) {
    view.open.add(id);
    Object.assign(view, { q: '', filter: 'all', sort: 'guide' });
    if (location.hash === `#${game.id}`) trophiesTab();
    else { history.pushState(null, '', `#${game.id}`); showGame(game, 'trophies'); }
    const el = $(`li.trophy[data-trophy="${CSS.escape(id)}"]`);
    el.scrollIntoView({ block: 'start' });
    $('.open', el).focus({ preventScroll: true });
  }

  function collectionsTab() {
    const usedBy = new Map();
    for (const t of game.trophies) for (const l of t.lists || []) usedBy.set(l, t);
    $('#tab').innerHTML = `<div class="tools"><input type="search" id="q" placeholder="Search everything you can own" aria-label="Search collections">
        <label class="check"><input type="checkbox" id="hide"> Hide what I have</label></div>
      ${game.lists.map(l => `<details class="fold" data-fold><summary><strong>${esc(l.name)}</strong> ${count(`list:${l.id}`)}
        <span class="muted">${usedBy.has(l.id) ? `For ${esc(usedBy.get(l.id).name)}` : 'No trophy needs this'}</span>${bar(`list:${l.id}`)}</summary>
        ${l.groups.map((g, n) => `<div class="group">${g.name ? `<h3>${esc(g.name)} ${count(`group:${l.id}/${n}`)}</h3>` : ''}<ul class="items${g.items.some(i => i.text.length > 120) ? '' : ' short'}">${g.items.map(i => itemRow(i, game)).join('')}</ul></div>`).join('')}</details>`).join('')}
      <p class="empty" id="none" hidden>Nothing matches that search.</p>`;
    wireFolds();
  }

  const zoneItems = zone => { const run = saveOf(game).run || 1; return zone.items.filter(i => run >= (i.from || 1) && run <= (i.until || 9)); };

  function walkthroughTab() {
    const run = saveOf(game).run || 1, tags = game.tags || {};
    $('#tab').innerHTML = `<div class="tools"><input type="search" id="q" placeholder="Search steps" aria-label="Search steps">
        <select id="tag" aria-label="Show">${option('', 'Every step', view.tag)}${Object.entries(tags).map(([v, l]) => option(v, l, view.tag)).join('')}</select>
        ${game.runs ? `<select id="run" aria-label="Playthrough">${game.runs.map((r, i) => option(String(i + 1), r, String(run))).join('')}</select>` : ''}
        <label class="check"><input type="checkbox" id="hide"> Hide finished</label></div>
      ${game.walkthrough.map((z, n) => `<details class="fold" data-fold><summary><strong>${esc(z.name)}</strong> ${count(`zone:${n}`)}
        <span class="muted">${esc(z.note || '')}</span>${bar(`zone:${n}`)}</summary>
        <ul class="items">${zoneItems(z).map(i => itemRow(i, game, (i.tags || []).includes('miss') ? ' <em>Missable</em>' : '').replace('<li>', `<li data-tags="${esc((i.tags || []).join(' '))}">`)).join('')}</ul></details>`).join('')}
      <p class="empty" id="none" hidden>No steps match.</p>
      ${game.runs && run < game.runs.length ? `<p class="next-run"><button type="button" data-confirm="next-run">Start ${esc(game.runs[run])}</button> Clears the walkthrough ticks. Trophies, collections and counts stay.</p>` : ''}`;
    $('#tag').onchange = e => { view.tag = e.target.value; filterFolds(); };
    if ($('#run')) $('#run').onchange = e => { saveOf(game).run = +e.target.value; store(); walkthroughTab(); };
    wireFolds();
  }

  function wireFolds() {
    $('#q').value = view.q;
    $('#hide').checked = view.hide;
    $('#q').oninput = e => { view.q = e.target.value; filterFolds(); };
    $('#hide').onchange = e => { view.hide = e.target.checked; filterFolds(); };
    refresh();
    filterFolds(true);
  }

  function filterFolds(first) {
    const q = view.q.trim().toLowerCase(), tag = $('#tag') ? view.tag : '';
    let shown = 0;
    for (const fold of $$('[data-fold]')) {
      let any = 0;
      for (const li of $$('li', fold)) {
        const ok = (!q || li.textContent.toLowerCase().includes(q)) && (!tag || li.dataset.tags.split(' ').includes(tag)) && !(view.hide && li.classList.contains('done'));
        li.hidden = !ok;
        any += ok;
      }
      for (const g of $$('.group', fold)) g.hidden = !$('li:not([hidden])', g);
      fold.hidden = !any;
      shown += any;
      if (q || tag) fold.open = any > 0; else if (!first) fold.open = false;
    }
    $('#none').hidden = shown > 0;
    if (first && !q && !tag) { // open where the player is up to
      const next = $$('[data-fold]').find(f => $('li:not(.done)', f));
      if (next) next.open = true;
    }
  }

  /* ---------- add or edit a game ---------- */

  const EXAMPLE = `platinum | Master Explorer | Earn every other trophy

silver | Treasure Hunter | Find every relic
> Buy the map from the merchant in Act 2. It marks each one.
! You cannot go back after the final mission.
- 10x Relic
- Talk to the curator

bronze | Fully Armed | Own every sword
- Iron Sword
- Steel Sword

bronze | First Blood | Win your first fight`;

  function showEditor(id) {
    const old = id ? data.custom[id] : null;
    if (id && !old) return void (location.hash = '#home');
    game = null;
    document.title = `${old ? 'Edit game' : 'Add a game'} | Platinum Guider`;
    app.innerHTML = `
      <header class="top"><div class="wrap"><nav class="row"><a href="${old ? `#${esc(id)}` : '#home'}">${old ? 'Back to game' : 'All games'}</a></nav>
        <h1>${old ? `Edit ${esc(old.name)}` : 'Add a game'}</h1></div></header>
      <div class="wrap editor" id="editor">
        <div class="cols">
          <section>
            <div class="row fields"><label>Game name<input id="g-name" maxlength="120" value="${esc(old ? old.name : '')}"></label>
            <label>Platform<input id="g-platform" maxlength="40" value="${esc(old ? old.platform : 'PS5')}"></label></div>
            <form id="one">
              <h2>Add a trophy</h2>
              <div class="row fields"><label>Trophy name<input id="t-name" maxlength="200"></label>
              <label>Grade<select id="t-grade">${['bronze', 'silver', 'gold', 'platinum'].map(g => option(g, g[0].toUpperCase() + g.slice(1), 'bronze')).join('')}</select></label></div>
              <label>What it asks for<input id="t-desc" maxlength="500"></label>
              <label>How to get it<textarea id="t-how" rows="2"></textarea></label>
              <label>Missable? Say when<input id="t-miss" maxlength="500"></label>
              <label>Things to collect or do, one per line<textarea id="t-needs" rows="3" placeholder="10x Relic&#10;Iron Sword"></textarea></label>
              <button>Add trophy</button>
            </form>
          </section>
          <section>
            <h2>Trophy list</h2>
            <p>Or write the whole list here. Start each trophy with its grade.</p>
            <textarea id="g-text" rows="18" spellcheck="false" aria-label="Trophy list" placeholder="${esc(EXAMPLE)}">${esc(old ? old.trophies : '')}</textarea>
            <p class="key"><code>&gt;</code> how to get it <code>!</code> missable warning <code>-</code> thing to tick <code>- 10x</code> thing to count</p>
            <button type="button" id="example">Fill in an example</button>
            <div id="check" role="status"></div>
          </section>
        </div>
        <div class="row actions"><button type="button" class="primary" id="g-save">${old ? 'Save changes' : 'Save game'}</button>
          ${old ? '<button type="button" class="danger" data-confirm="delete-game">Delete game</button><span class="muted">Renaming a trophy or an item starts it from zero.</span>' : ''}</div>
      </div>`;
    const text = $('#g-text');
    const check = () => {
      const { trophies, errors } = T.parseTrophies(text.value);
      const things = trophies.reduce((n, t) => n + (t.steps || []).length, 0);
      $('#check').innerHTML = (trophies.length ? `<p>${plural(trophies.length, 'trophy')}, ${plural(things, 'thing')} to track.</p>` : '')
        + (errors.length ? `<ul class="errors">${errors.slice(0, 8).map(e => `<li>Line ${e.line}: ${esc(e.text)}</li>`).join('')}${errors.length > 8 ? `<li>And ${errors.length - 8} more.</li>` : ''}</ul>` : '');
      return { trophies, errors };
    };
    text.oninput = check;
    $('#example').onclick = () => { if (text.value.trim()) return toast('Clear the list first to see the example.'); text.value = EXAMPLE; check(); };
    $('#one').onsubmit = e => {
      e.preventDefault();
      const line = sel => $(sel).value.replace(/\s+/g, ' ').trim();
      const name = line('#t-name').replace(/\|/g, '/');
      if (!name) { $('#t-name').focus(); return toast('Give the trophy a name.'); }
      const needs = $('#t-needs').value.split(/\r?\n/).map(s => s.replace(/^\s*-\s*/, '').trim()).filter(Boolean);
      text.value = [text.value.trimEnd(), [
        `${$('#t-grade').value} | ${name} | ${line('#t-desc')}`,
        ...(line('#t-how') ? [`> ${line('#t-how')}`] : []),
        ...(line('#t-miss') ? [`! ${line('#t-miss')}`] : []),
        ...needs.map(n => `- ${n}`)].join('\n')].filter(Boolean).join('\n\n');
      e.target.reset();
      check();
      text.scrollTop = text.scrollHeight;
      $('#t-name').focus();
    };
    $('#g-save').onclick = () => {
      const name = $('#g-name').value.trim();
      if (!name) { $('#g-name').focus(); return toast('Give the game a name.'); }
      const { trophies, errors } = check();
      if (errors.length) { $('#check').scrollIntoView({ block: 'center' }); return toast(`Fix line ${errors[0].line} first.`); }
      if (!trophies.length) { text.focus(); return toast('Add at least one trophy.'); }
      let gid = id;
      if (!gid) {
        gid = `my-${T.slug(name)}`;
        for (let n = 2; data.custom[gid]; n++) gid = `my-${T.slug(name)}-${n}`;
      }
      data.custom[gid] = { name, platform: $('#g-platform').value.trim(), trophies: text.value };
      const g = gameFor(gid);
      T.settle(g, saveOf(g));
      store();
      location.hash = `#${gid}`;
    };
    if (old) check();
  }

  /* ---------- clicks and typing ---------- */

  // Steps that lose something need a second click.
  const CONFIRM = {
    'next-run': () => { T.nextPlaythrough(game, saveOf(game)); view.hide = false; store(); walkthroughTab(); window.scrollTo(0, 0); },
    'delete-game': () => {
      const id = location.hash.slice('#edit-'.length);
      delete data.custom[id]; delete data.saves[id]; customGames.delete(id);
      store(); location.hash = '#home'; toast('Game deleted.');
    },
  };

  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.earn) {
      const news = T.toggleEarned(game, saveOf(game), d.earn);
      store(); refresh(); announce(news);
    } else if (d.open) {
      const on = !view.open.has(d.open);
      if (on) view.open.add(d.open); else view.open.delete(d.open);
      b.setAttribute('aria-expanded', on);
      $('.body', b.closest('li.trophy')).innerHTML = on ? trophyBody(game.trophyById.get(d.open)) : '';
      refresh();
    } else if (d.goto) goTo(d.goto);
    else if (d.step) {
      const box = b.closest('[data-count]'), save = saveOf(game), now = save.have[box.dataset.count] || 0;
      T.setHave(save, box.dataset.count, Math.min(now + +d.step, Math.max(now, +box.dataset.target)));
      changed();
    } else if (d.remove) {
      const save = saveOf(game);
      save.extra[d.of] = save.extra[d.of].filter(x => x.id !== d.remove);
      if (!save.extra[d.of].length) delete save.extra[d.of];
      delete save.have[d.remove];
      changed(); redrawTrophy(d.of);
    } else if (d.confirm) {
      if (b.classList.contains('sure')) return CONFIRM[d.confirm]();
      const label = b.textContent;
      b.classList.add('sure');
      b.textContent = 'Click again to confirm';
      setTimeout(() => { b.classList.remove('sure'); b.textContent = label; }, 4000);
    } else if (b.id === 'save-file') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
      a.download = `platinum-guider-${T.today()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } else if (b.id === 'copy-backup') {
      const text = JSON.stringify(data);
      const byHand = () => { const box = $('#backup-text'); box.closest('details').open = true; box.value = text; box.select(); toast('Copy the selected text.'); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => toast('Backup copied.'), byHand); else byHand();
    } else if (b.id === 'load-text') restore($('#backup-text').value);
  });

  document.addEventListener('change', e => {
    const el = e.target;
    if (el.id === 'load-file') {
      if (el.files[0]) el.files[0].text().then(restore, () => toast('That file could not be read.'));
      el.value = '';
    } else if (el.matches('input[type=checkbox][data-item]')) { T.setHave(saveOf(game), el.dataset.item, el.checked ? 1 : 0); changed(); }
  });
  document.addEventListener('input', e => {
    const el = e.target;
    if (el.matches('input[type=number][data-item]')) { T.setHave(saveOf(game), el.dataset.item, Math.min(+el.value, +el.max)); changed(); }
    if (el.dataset.note) {
      const save = saveOf(game);
      if (el.value) save.notes[el.dataset.note] = el.value; else delete save.notes[el.dataset.note];
      store();
    }
  });
  document.addEventListener('focusout', e => { if (e.target.matches('input[type=number][data-item]')) setTimeout(refresh); });
  document.addEventListener('submit', e => {
    const id = e.target.dataset.extra;
    if (!id) return;
    e.preventDefault();
    const text = e.target.need.value.trim();
    if (!text) return;
    const save = saveOf(game), list = save.extra[id] || (save.extra[id] = []);
    let n = 1;
    while (list.some(x => x.id === `extra/${id}/${n}`)) n++;
    list.push({ id: `extra/${id}/${n}`, ...T.parseNeed(text) });
    changed(); redrawTrophy(id);
    $(`form[data-extra="${CSS.escape(id)}"] input`).focus();
  });

  /* ---------- addresses: #home, #add-game, #edit-<game>, #<game>, #<game>--<tab> ---------- */

  function route() {
    const hash = decodeURIComponent(location.hash.slice(1));
    if (hash === 'add-game') return showEditor();
    if (hash.startsWith('edit-')) return showEditor(hash.slice(5));
    const [id, tab] = hash.split('--');
    const g = id && gameFor(id);
    if (g) showGame(g, tab || 'trophies'); else showHome();
  }
  window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });
  window.addEventListener('popstate', route);
  route();
})();
