const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../board.js');
test('add, move, nudge', () => {
  const b = B.create(); const [todo, doing, done] = b.columns.map(c => c.id);
  const a = B.addCard(b, todo, { title: 'A' }), c = B.addCard(b, todo, { title: 'C', label: 'red', due: '2026-12-25' });
  B.moveCard(b, c, todo, 0); assert.deepEqual(b.columns[0].cards, [c, a]);
  B.nudge(b, c, 1, 0); assert.deepEqual(b.columns[1].cards, [c]); B.nudge(b, c, 1, 0); B.nudge(b, c, 1, 0); assert.equal(B.where(b, c).col, 2);
  B.nudge(b, a, 0, -1); assert.deepEqual(b.columns[0].cards, [a]);
  B.moveCard(b, a, done, 99); assert.deepEqual(b.columns[2].cards, [c, a]);
  assert.equal(B.dueState(b.cards[c], '2026-12-26'), 'overdue'); assert.equal(B.dueState(b.cards[c], '2026-12-25'), 'today'); assert.equal(B.dueState(b.cards[a], '2026-12-25'), '');
});
test('columns', () => {
  const b = B.create(); const x = B.addCard(b, b.columns[2].id, { title: 'X' });
  const n = B.addColumn(b, 'Review'); assert.equal(b.columns.length, 4); B.moveColumn(b, n, -1); assert.equal(b.columns[2].name, 'Review');
  B.deleteColumn(b, b.columns[3].id); assert.deepEqual(b.columns[0].cards, [x]); assert.equal(b.columns.length, 3);
});
test('search, delete, clean import', () => {
  const b = B.create(); const k = B.addCard(b, b.columns[0].id, { title: 'Call supplier', desc: 'about invoice', label: 'amber' });
  assert.ok(B.matches(b.cards[k], 'INVOICE')); assert.ok(B.matches(b.cards[k], 'waiting')); assert.ok(!B.matches(b.cards[k], 'xyz'));
  const copy = B.clean(JSON.parse(JSON.stringify(b))); assert.equal(copy.cards[k].title, 'Call supplier');
  assert.throws(() => B.clean({ columns: 'x' }));
  const evil = B.clean({ columns: [{ name: 'L', cards: ['a', 'a', 'zz'] }], cards: { a: { title: 'T', label: 'bad', due: 'tomorrow' } } });
  assert.deepEqual(evil.columns[0].cards, ['a']); assert.equal(evil.cards.a.label, 'none'); assert.equal(evil.cards.a.due, '');
  B.deleteCard(b, k); assert.equal(b.columns[0].cards.length, 0); assert.ok(!b.cards[k]);
});
