/* Run with: node --test tracker/test.js */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const T = require('./core.js');
globalThis.window = globalThis;
require('./games/dark-souls-3.lists.js');
require('./games/dark-souls-3.js');
const ds3 = T.games.get('dark-souls-3');

const small = T.buildGame({ name: 'Test', trophies: `
platinum | All | Everything
silver | Hunter | Find relics
> Buy the map.
! Gone after the end.
- 10x Relic
- Talk to the curator
bronze | Fight | Win` });

test('reads a trophy list written as text', () => {
  const hunter = small.trophies[1];
  assert.equal(small.trophies.length, 3);
  assert.equal(hunter.how, 'Buy the map.');
  assert.equal(hunter.missable, 'Gone after the end.');
  assert.deepEqual(hunter.steps, [
    { id: 'hunter/relic', text: 'Relic', n: 10 }, { id: 'hunter/talk-to-the-curator', text: 'Talk to the curator' }]);
});

test('reports lines it cannot read, by number', () => {
  const { errors } = T.parseTrophies('- 3x Orb\nbronze | Ok | Fine\nnot a trophy');
  assert.deepEqual(errors.map(e => e.line), [1, 3]);
});

test('repeated names get different ids', () => {
  assert.deepEqual(T.parseTrophies('bronze | A\nbronze | A').trophies.map(t => t.id), ['a', 'a-2']);
});

test('a trophy is earned at its last item and lost if one is taken back', () => {
  const s = T.emptySave();
  T.setHave(s, 'hunter/relic', 9); T.setHave(s, 'hunter/talk-to-the-curator', 1);
  assert.deepEqual(T.settle(small, s), []);
  T.setHave(s, 'hunter/relic', 10);
  assert.deepEqual(T.settle(small, s).map(t => t.id), ['hunter']);
  T.setHave(s, 'hunter/relic', 9); T.settle(small, s);
  assert.equal(T.isEarned(s, 'hunter'), false);
});

test('the platinum follows the other trophies', () => {
  const s = T.emptySave();
  T.toggleEarned(small, s, 'hunter');
  assert.deepEqual(T.toggleEarned(small, s, 'fight').map(t => t.id), ['all']);
  T.toggleEarned(small, s, 'fight');
  assert.equal(T.isEarned(s, 'all'), false);
});

test('unticking an automatic trophy sticks while its items are complete', () => {
  const s = T.emptySave();
  T.setHave(s, 'hunter/relic', 10); T.setHave(s, 'hunter/talk-to-the-curator', 1); T.settle(small, s);
  T.toggleEarned(small, s, 'hunter'); T.settle(small, s);
  assert.equal(T.isEarned(s, 'hunter'), false);
  T.toggleEarned(small, s, 'hunter');
  assert.equal(T.isEarned(s, 'hunter'), true);
});

test('Dark Souls III has the 43 trophies PSN lists', () => {
  const n = g => ds3.trophies.filter(t => t.grade === g).length;
  assert.deepEqual(T.GRADES.map(n), [1, 3, 13, 26]);
  assert.equal(new Set(ds3.trophies.map(t => t.id)).size, 43);
  assert.equal(ds3.listById.get('estus-shards').items.length, 11);
  assert.equal(ds3.listById.get('bone-shards').items.length, 10);
});

test('item ids are not shared by accident', () => {
  const seen = new Map();
  const add = (where, i) => { if (seen.has(i.id)) assert.equal(seen.get(i.id), where, i.id); seen.set(i.id, where); };
  for (const l of ds3.lists) if (!l.id.endsWith('-shards')) for (const g of l.groups) for (const i of g.items) { assert.ok(!seen.has(i.id), i.id); add(l.id, i); }
  for (const z of ds3.walkthrough) for (const i of z.items) { assert.ok(!seen.has(i.id), i.id); add('w', i); }
  for (const t of ds3.trophies) for (const i of t.steps || []) { assert.ok(!seen.has(i.id), i.id); add(t.id, i); }
});

test('a new playthrough keeps shards and clears other steps', () => {
  const s = T.emptySave();
  T.setHave(s, 'playthrough_1_10', 1); T.setHave(s, 'playthrough_1_1', 1);
  T.nextPlaythrough(ds3, s);
  assert.deepEqual([s.have, s.run], [{ playthrough_1_10: 1 }, 2]);
});

test('brings in progress from the original cheat sheet', () => {
  const s = T.emptySave();
  const n = T.importCheatSheet(ds3, s, { current: 'Me', darksouls3_profiles: { Me: { checklistData: { checklist_5_1: true, checklist_8_1: true, checklist_5_2: false, junk: true } } } });
  assert.equal(n, 2);
  assert.ok(s.have.checklist_5_1 && T.isEarned(s, 'iudex-gundyr') && !s.have.checklist_5_2);
});

test('damaged saves load as far as they can', () => {
  const d = T.cleanData({ saves: { x: { have: { a: -4, b: '7', c: 'no' }, earned: { t: { on: '<img>' } }, extra: { t: 'x' } } }, custom: { 'dark-souls-3': { name: 'x', trophies: '' } } });
  assert.deepEqual(d.saves.x, { have: { b: 7 }, earned: {}, extra: {}, notes: {} });
  assert.deepEqual(d.custom, {});
});
