#!/usr/bin/env node
/*
 * Reads the Dark Souls 3 cheat sheet (index.html) and writes its lists in the
 * tracker's format. Run it again after the cheat sheet changes:
 *
 *   node tools/import-cheat-sheet.js
 *
 * Item ids are kept as they are, so saved progress survives a re-import.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
const WIKI = /^https?:\/\/darksouls3\.wiki\.fextralife\.com\//;

const entities = { amp: '&', nbsp: ' ', quot: '"', lt: '<', gt: '>', '#39': "'" };
const decode = s => s.replace(/&(#?\w+);/g, (all, name) => entities[name] || all);

// Links become [text](wiki:Page), which the app turns back into real links.
function toText(fragment) {
  return decode(fragment
    .replace(/<a [^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (all, url, label) => {
      const text = label.replace(/<[^>]+>/g, '');
      return WIKI.test(url) ? `[${text}](wiki:${url.replace(WIKI, '').replace(/ /g, '+')})` : text;
    })
    .replace(/<[^>]+>/g, ''))
    .replace(/\s+/g, ' ').trim();
}
const plain = s => s.replace(/\[([^\]]*)\]\(wiki:[^\s]*?\)(?=[^)]|$)/g, '$1');

// Everything between one <h3 id> and the next, inside the page's own order.
function section(id) {
  const start = html.indexOf(`<h3 id="${id}"`);
  if (start < 0) throw new Error(`Section "${id}" is not in index.html`);
  const rest = html.slice(start);
  const end = rest.slice(4).search(/<h3|<div class="tab-pane"/);
  return end < 0 ? rest : rest.slice(0, end + 4);
}

function items(fragment) {
  const found = [];
  const re = /<li data-id="([^"]+)"(?: class="([^"]*)")?[^>]*>([\s\S]*?)(?=<li[ >]|<\/li>|<\/?ul)/g;
  for (let m; (m = re.exec(fragment));) {
    const item = { id: m[1], text: toText(m[3]) };
    const classes = (m[2] || '').split(/\s+/).filter(Boolean);
    const tags = classes.filter(c => c.startsWith('f_') && c !== 'f_none').map(c => c.slice(2));
    if (tags.length) item.tags = tags;
    if (classes.includes('h_ng+')) item.until = 1;
    if (classes.includes('s_ng+')) item.from = 2;
    if (classes.includes('s_ng++')) item.from = 3;
    found.push(item);
  }
  return found;
}

// Splits a section on its <h4> headings; one unnamed group if it has none.
function groups(fragment) {
  const parts = fragment.split(/<h4[^>]*>/);
  if (parts.length === 1) return [{ items: items(fragment) }];
  return parts.slice(1).map(part => {
    const cut = part.indexOf('</h4>');
    return { name: plain(toText(part.slice(0, cut))), items: items(part.slice(cut)) };
  });
}

const list = (id, name, sectionId, extra) => ({ id, name, ...extra, groups: groups(section(sectionId)) });

const lists = [
  list('gestures', 'Gestures', 'Master_of_Expression'),
  list('sorceries', 'Sorceries', 'Master_of_Sorceries'),
  list('pyromancies', 'Pyromancies', 'Master_of_Pyromancies'),
  list('miracles', 'Miracles', 'Master_of_Miracles'),
  list('rings', 'Rings', 'Master_of_Rings'),
  list('infusions', 'Infusions', 'Master_of_Infusion'),
  list('weapons', 'Weapons', 'Weapons'),
  list('shields', 'Shields', 'Shields'),
  {
    id: 'armor', name: 'Armor',
    groups: [['Head', 'Helms'], ['Chest', 'Chests'], ['Hands', 'Gauntlets'], ['Legs', 'Leggings']]
      .map(([name, id]) => ({ name, items: items(section(id)) })),
  },
  list('dlc-spells', 'DLC spells', 'DLC_Spells'),
  list('dlc-rings', 'DLC rings', 'DLC_Rings'),
  list('crow', 'Crow trades', 'Pickle_Pee_Pump-a-Rum_Crow'),
];

// The walkthrough, in the order of the cheat sheet's own table of contents.
const from = html.indexOf('id="tabPlaythrough"');
const play = html.slice(from, html.indexOf('id="tabChecklists"'));
const zones = [...play.matchAll(/<li><a href="#([^"]+)">([^<]+)<\/a>\s*(?:\(([^)]*)\))?/g)].map(([, id, name, note]) => {
  const zone = { name: decode(name), items: items(section(id)) };
  if (note) zone.note = note;
  if (/DLC/.test(note || '')) zone.dlc = true;
  return zone;
});

// The shards live in the walkthrough. Same ids, so ticking one place ticks both.
const step = new Map(zones.flatMap(z => z.items.map(i => [i.id, { ...i, zone: z.name }])));
const SHARDS = {
  'estus-shards': ['Estus Shards', '1_10 2_30 3_10 4_21 5_7 6_4 14_19 8_10 16_17 10_4 18_43'],
  'bone-shards': ['Undead Bone Shards', '3_41 5_16 6_34 7_12 14_7 14_14 15_21 9_1 13_13 18_37'],
};
for (const [id, [name, ids]] of Object.entries(SHARDS)) {
  lists.push({
    id, name,
    groups: [{
      items: ids.split(' ').map(n => {
        const s = step.get(`playthrough_${n}`);
        if (!s) throw new Error(`Shard step playthrough_${n} is missing`);
        return { id: s.id, text: `**${s.zone}**: ${s.text}` };
      }),
    }],
  });
}

const all = [...lists.flatMap(l => l.groups.flatMap(g => g.items)), ...zones.flatMap(z => z.items)];
const blank = all.filter(i => !i.text);
if (blank.length) throw new Error(`Items with no text: ${blank.map(i => i.id).join(', ')}`);

const rows = value => JSON.stringify(value).replace(/\{"id":/g, '\n{"id":');
fs.writeFileSync(path.join(root, 'tracker/games/dark-souls-3.lists.js'),
  '// Generated by tools/import-cheat-sheet.js from index.html. Edit that page, not this file.\n' +
  `window.DS3 = {"lists":${rows(lists)},\n"walkthrough":${rows(zones)}};\n`);

for (const l of lists) console.log(l.name.padEnd(20), l.groups.reduce((n, g) => n + g.items.length, 0));
console.log('Walkthrough'.padEnd(20), zones.reduce((n, z) => n + z.items.length, 0), `in ${zones.length} areas`);
