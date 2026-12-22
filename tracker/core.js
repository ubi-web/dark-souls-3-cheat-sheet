/*
 * The tracker's rules, with no page code: the game format, saved progress and
 * how progress is worked out. Runs in the browser and in Node (for the tests).
 */
(function (root) {
  'use strict';

  const GRADES = ['platinum', 'gold', 'silver', 'bronze'];
  const games = new Map(); // games that ship with the tracker

  const slug = s => String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';

  // Gives each name its own id, adding -2, -3 to repeats.
  function idMaker() {
    const used = new Set();
    return name => {
      const base = slug(name);
      let id = base;
      for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
      used.add(id);
      return id;
    };
  }

  // "10x Relic" is a count to reach. Anything else is one thing to tick.
  function parseNeed(text) {
    const m = /^(\d{1,6})\s*[x×]\s+(.+)$/i.exec(text.trim());
    return m && +m[1] > 0 ? { text: m[2].trim(), n: +m[1] } : { text: text.trim() };
  }

  /*
   * Trophy lists as text:
   *   silver | Treasure Hunter | Find every relic
   *   > How to get it
   *   ! What makes it missable
   *   - 10x Relic          (a count)
   *   - Talk to the curator (a tick)
   */
  function parseTrophies(source) {
    const trophies = [], errors = [], newId = idMaker();
    let trophy = null, needId = null;
    String(source).split(/\r?\n/).forEach((raw, i) => {
      const line = raw.trim();
      if (!line || line.startsWith('#')) return;
      const mark = /^([-*>!])\s*(.*)$/.exec(line);
      if (mark) {
        const [, sign, text] = mark;
        if (!text) return;
        if (!trophy) return void errors.push({ line: i + 1, text: 'This line needs a trophy above it.' });
        if (sign === '>') trophy.how = trophy.how ? `${trophy.how} ${text}` : text;
        else if (sign === '!') trophy.missable = trophy.missable ? `${trophy.missable} ${text}` : text;
        else {
          const need = parseNeed(text);
          (trophy.steps = trophy.steps || []).push({ id: `${trophy.id}/${needId(need.text)}`, ...need });
        }
        return;
      }
      const [grade, name, ...rest] = line.split('|').map(s => s.trim());
      if (!GRADES.includes(grade.toLowerCase()) || !name) {
        trophy = null;
        return void errors.push({ line: i + 1, text: 'Start a trophy with its grade, such as: bronze | First Blood | Win a fight' });
      }
      trophy = { id: newId(name), grade: grade.toLowerCase(), name, desc: rest.join(' | ') };
      needId = idMaker();
      trophies.push(trophy);
    });
    return { trophies, errors };
  }

  // Fills in what a game may leave out, so the rest of the code can rely on it.
  function buildGame(def) {
    const game = { id: slug(def.name), lists: [], walkthrough: [], ...def };
    if (typeof def.trophies === 'string') game.trophies = parseTrophies(def.trophies).trophies;
    game.listById = new Map(game.lists.map(l => [l.id, { ...l, items: l.groups.flatMap(g => g.items) }]));
    game.trophyById = new Map(game.trophies.map(t => [t.id, t]));
    for (const t of game.trophies) {
      for (const id of t.lists || []) {
        if (!game.listById.has(id)) throw new Error(`${game.name}: trophy "${t.name}" uses unknown list "${id}"`);
      }
    }
    return game;
  }

  function addGame(def) {
    const game = buildGame(def);
    if (games.has(game.id)) throw new Error(`Two games use the id "${game.id}"`);
    games.set(game.id, game);
    return game;
  }

  /* Saved progress for one game:
   *   have    item id -> how many (1 for a ticked item)
   *   earned  trophy id -> { on: 'YYYY-MM-DD', auto: true } or { off: true }
   *   extra   trophy id -> things the player chose to track
   *   notes   trophy id -> text
   */
  const emptySave = () => ({ have: {}, earned: {}, extra: {}, notes: {} });

  const today = (d = new Date()) =>
    [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');

  const target = item => item.n || 1;
  const owned = (save, item) => Math.min(save.have[item.id] || 0, target(item));

  function sum(save, items) {
    let have = 0, need = 0;
    for (const item of items) { have += owned(save, item); need += target(item); }
    return { have, need };
  }

  // Everything that must be done before a trophy counts as finished.
  const needs = (game, save, trophy) => [
    ...(trophy.steps || []),
    ...(trophy.lists || []).flatMap(id => game.listById.get(id).items),
    ...(save.extra[trophy.id] || []),
  ];

  const trophyProgress = (game, save, trophy) => sum(save, needs(game, save, trophy));
  const isEarned = (save, id) => Boolean(save.earned[id] && save.earned[id].on);

  // Earns a trophy when its last item is in, and takes that back if one is
  // removed. Trophies the player ticked by hand are never changed.
  function settle(game, save, day = today()) {
    const news = [];
    const update = (t, done) => {
      const mark = save.earned[t.id];
      if (done && !mark) { save.earned[t.id] = { on: day, auto: true }; news.push(t); }
      if (!done && mark && (mark.auto || mark.off)) delete save.earned[t.id];
    };
    const rest = game.trophies.filter(t => t.grade !== 'platinum');
    for (const t of rest) {
      const p = trophyProgress(game, save, t);
      update(t, p.need > 0 && p.have === p.need);
    }
    const all = rest.length > 0 && rest.every(t => isEarned(save, t.id));
    for (const t of game.trophies) if (t.grade === 'platinum') update(t, all);
    return news;
  }

  function toggleEarned(game, save, id, day = today()) {
    const mark = save.earned[id];
    // "off" remembers that the player said no, so settle() leaves it alone.
    if (mark && mark.on) { if (mark.auto) save.earned[id] = { off: true }; else delete save.earned[id]; }
    else save.earned[id] = { on: day };
    return settle(game, save, day);
  }

  function setHave(save, id, count) {
    const n = Math.max(0, Math.min(999999, Math.floor(Number(count) || 0)));
    if (n) save.have[id] = n; else delete save.have[id];
  }

  // A new playthrough clears the walkthrough, but nothing a trophy counts on.
  function nextPlaythrough(game, save) {
    const kept = new Set(game.lists.flatMap(l => l.groups.flatMap(g => g.items.map(i => i.id))));
    for (const zone of game.walkthrough) for (const i of zone.items) if (!kept.has(i.id)) delete save.have[i.id];
    save.run = Math.min((save.run || 1) + 1, 3);
  }

  // Brings in a profile exported from the original Dark Souls 3 cheat sheet.
  function importCheatSheet(game, save, data) {
    const profile = (data.darksouls3_profiles || {})[data.current];
    if (!profile || !profile.checklistData) throw new Error('No profile found in that cheat sheet file.');
    const ids = new Set([
      ...game.lists.flatMap(l => l.groups.flatMap(g => g.items)),
      ...game.walkthrough.flatMap(z => z.items)].map(i => i.id));
    let count = 0;
    for (const [id, done] of Object.entries(profile.checklistData)) {
      if (!done) continue;
      const trophy = game.trophies.find(t => t.was === id);
      if (trophy) { if (!isEarned(save, trophy.id)) save.earned[trophy.id] = { on: today() }; count++; }
      else if (ids.has(id)) { save.have[id] = 1; count++; }
    }
    settle(game, save);
    return count;
  }

  const isObject = v => Boolean(v) && typeof v === 'object' && !Array.isArray(v);

  // Accepts only the shape this app writes, so a bad file can't break it.
  function cleanSave(raw) {
    const save = emptySave();
    if (!isObject(raw)) return save;
    for (const [id, n] of Object.entries(raw.have || {})) setHave(save, id, n);
    for (const [id, m] of Object.entries(raw.earned || {})) {
      if (!isObject(m)) continue;
      if (m.off === true) save.earned[id] = { off: true };
      else if (/^\d{4}-\d\d-\d\d$/.test(m.on)) save.earned[id] = m.auto === true ? { on: m.on, auto: true } : { on: m.on };
    }
    for (const [id, list] of Object.entries(raw.extra || {})) {
      if (!Array.isArray(list)) continue;
      const good = list.filter(x => isObject(x) && typeof x.id === 'string' && typeof x.text === 'string')
        .map(x => (Number.isInteger(x.n) && x.n > 0 ? { id: x.id, text: x.text, n: x.n } : { id: x.id, text: x.text }));
      if (good.length) save.extra[id] = good;
    }
    for (const [id, text] of Object.entries(raw.notes || {})) if (typeof text === 'string' && text) save.notes[id] = text;
    if ([2, 3].includes(raw.run)) save.run = raw.run;
    return save;
  }

  function cleanData(raw) {
    const data = { version: 1, saves: {}, custom: {} };
    if (!isObject(raw)) return data;
    for (const [id, save] of Object.entries(raw.saves || {})) data.saves[id] = cleanSave(save);
    for (const [id, g] of Object.entries(raw.custom || {})) {
      if (/^my-[a-z0-9-]+$/.test(id) && isObject(g) && typeof g.name === 'string' && typeof g.trophies === 'string') {
        data.custom[id] = { name: g.name, platform: typeof g.platform === 'string' ? g.platform : 'PS5', trophies: g.trophies };
      }
    }
    return data;
  }

  const api = {
    GRADES, games, slug, parseNeed, parseTrophies, buildGame, addGame, emptySave, today, target, owned, sum,
    needs, trophyProgress, isEarned, settle, toggleEarned, setHave, nextPlaythrough, importCheatSheet, cleanData,
  };
  if (typeof module !== 'undefined') module.exports = api;
  root.Tracker = api;
})(typeof window !== 'undefined' ? window : globalThis);
