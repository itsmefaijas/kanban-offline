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
test('quick add parsing', () => {
  assert.deepEqual(B.parseQuick('Call Ali #red @tomorrow', '2026-12-27'), { title: 'Call Ali', label: 'red', due: '2026-12-28' });
  assert.equal(B.parseQuick('Pay rent @fri', '2026-12-27').due, '2027-01-01'); // Sunday -> next Friday
  assert.equal(B.parseQuick('X @mon', '2026-12-28').due, '2027-01-04'); // Monday -> next Monday
  assert.equal(B.parseQuick('X #waiting @5/1', '2026-12-27').due, '2027-01-05'); assert.equal(B.parseQuick('X #waiting', '2026-12-27').label, 'amber');
  assert.equal(B.parseQuick('Email #nope', '2026-12-27').title, 'Email #nope');
});
test('checklists, limits, duplicate, archive, filters, exports, templates', () => {
  const b = B.create(); const [todo, , done] = b.columns.map(c => c.id); const k = B.addCard(b, todo, { title: 'Launch', due: '2026-12-30', label: 'red' });
  B.addCheck(b, k, 'Write post'); B.addCheck(b, k, 'Send mail'); B.toggleCheck(b, k, 0); assert.deepEqual(B.checkProgress(b.cards[k]), { done: 1, total: 2 });
  B.setLimit(b, todo, 1); B.addCard(b, todo, { title: 'Two' }); assert.ok(B.overLimit(b.columns[0]));
  const d = B.duplicate(b, k); assert.equal(b.columns[0].cards[1], d); assert.equal(b.cards[d].checks[0].done, false);
  B.moveCard(b, k, done); assert.equal(B.archiveColumn(b, done, '2026-12-27'), 1); assert.ok(!b.cards[k]); assert.equal(b.archive[0].title, 'Launch');
  const back = B.restore(b, k, todo); assert.equal(b.cards[back].checks.length, 2); assert.equal(b.archive.length, 0);
  assert.ok(B.filterMatch(b.cards[back], 'week', '2026-12-27')); assert.ok(!B.filterMatch(b.cards[back], 'overdue', '2026-12-27')); assert.ok(B.filterMatch(b.cards[back], 'label:red', '2026-12-27'));
  const md = B.toMarkdown(b); assert.match(md, /## To do/); assert.match(md, /  - \[x\] Write post/);
  assert.match(B.toCSV(b), /^list,title/); assert.deepEqual(B.fromTemplate('Shop', 'orders').columns.map(c => c.name)[4], 'Delivered');
  const c2 = B.clean(JSON.parse(JSON.stringify(b))); assert.equal(c2.cards[back].checks.length, 2); assert.equal(c2.columns[0].limit, 1);
});
