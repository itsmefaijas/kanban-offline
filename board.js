/* Kanban board model. Pure functions that return the same board object after changing it. Browser: window.Board. Node: require('./board.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Board = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var LABELS = { none: '', red: 'Urgent', amber: 'Waiting', green: 'Easy', blue: 'Idea', purple: 'Personal' };
  var n = 0; function uid(p) { n++; return p + Date.now().toString(36) + n.toString(36); }
  function create(name) { return { name: name || 'My board', columns: [{ id: uid('c'), name: 'To do', cards: [] }, { id: uid('c'), name: 'Doing', cards: [] }, { id: uid('c'), name: 'Done', cards: [] }], cards: {} }; }
  function col(b, id) { return b.columns.filter(function (c) { return c.id === id; })[0]; }
  function where(b, cardId) { for (var i = 0; i < b.columns.length; i++) { var k = b.columns[i].cards.indexOf(cardId); if (k >= 0) return { col: i, index: k }; } return null; }
  function addCard(b, colId, data) { var id = uid('k'); b.cards[id] = { title: String(data.title || 'Untitled').slice(0, 200), desc: String(data.desc || '').slice(0, 2000), label: LABELS.hasOwnProperty(data.label) ? data.label : 'none', due: /^\d{4}-\d\d-\d\d$/.test(data.due || '') ? data.due : '' }; col(b, colId).cards.push(id); return id; }
  function updateCard(b, id, data) { var c = b.cards[id]; if (!c) return b; ['title', 'desc'].forEach(function (k) { if (data[k] != null) c[k] = String(data[k]).slice(0, k === 'title' ? 200 : 2000); }); if (data.label != null && LABELS.hasOwnProperty(data.label)) c.label = data.label; if (data.due != null) c.due = /^\d{4}-\d\d-\d\d$/.test(data.due) ? data.due : ''; return b; }
  /** move a card to column colId at index (clamped) */
  function moveCard(b, id, colId, index) {
    var w = where(b, id), to = col(b, colId); if (!w || !to) return b;
    b.columns[w.col].cards.splice(w.index, 1); index = index == null ? to.cards.length : Math.max(0, Math.min(index, to.cards.length)); to.cards.splice(index, 0, id); return b;
  }
  /** keyboard style: dx -1/1 moves to neighbour column (end), dy -1/1 reorders */
  function nudge(b, id, dx, dy) {
    var w = where(b, id); if (!w) return b;
    if (dx) { var c = b.columns[w.col + dx]; if (c) moveCard(b, id, c.id, Math.min(w.index, c.cards.length)); }
    else if (dy) moveCard(b, id, b.columns[w.col].id, w.index + dy);
    return b;
  }
  function deleteCard(b, id) { var w = where(b, id); if (w) b.columns[w.col].cards.splice(w.index, 1); delete b.cards[id]; return b; }
  function addColumn(b, name) { var id = uid('c'); b.columns.push({ id: id, name: String(name || 'New list').slice(0, 60), cards: [] }); return id; }
  function renameColumn(b, id, name) { var c = col(b, id); if (c && name) c.name = String(name).slice(0, 60); return b; }
  /** delete a column; its cards move to the first remaining column */
  function deleteColumn(b, id) { if (b.columns.length < 2) return b; var i = b.columns.findIndex(function (c) { return c.id === id; }); if (i < 0) return b; var gone = b.columns.splice(i, 1)[0]; b.columns[0].cards = b.columns[0].cards.concat(gone.cards); return b; }
  function moveColumn(b, id, d) { var i = b.columns.findIndex(function (c) { return c.id === id; }), j = i + d; if (i < 0 || j < 0 || j >= b.columns.length) return b; var t = b.columns[i]; b.columns[i] = b.columns[j]; b.columns[j] = t; return b; }
  function matches(card, q) { q = (q || '').trim().toLowerCase(); if (!q) return true; return (card.title + ' ' + card.desc + ' ' + (LABELS[card.label] || '')).toLowerCase().indexOf(q) >= 0; }
  function dueState(card, today) { if (!card.due) return ''; return card.due < today ? 'overdue' : card.due === today ? 'today' : 'later'; }
  /** validate and clean an imported board; throws on bad shape */
  function clean(raw) {
    if (!raw || !Array.isArray(raw.columns) || typeof raw.cards !== 'object' || !raw.columns.length) throw new Error('Not a board file');
    var b = { name: String(raw.name || 'Imported board').slice(0, 60), columns: [], cards: {} }, seen = {};
    raw.columns.forEach(function (c) { var nc = { id: String(c.id || uid('c')), name: String(c.name || 'List').slice(0, 60), cards: [] }; (Array.isArray(c.cards) ? c.cards : []).forEach(function (k) { if (raw.cards[k] && !seen[k]) { seen[k] = 1; nc.cards.push(String(k)); b.cards[k] = { title: '', desc: '', label: 'none', due: '' }; updateCard(b, k, raw.cards[k]); } }); b.columns.push(nc); });
    return b;
  }
  function counts(b) { return b.columns.map(function (c) { return { name: c.name, count: c.cards.length }; }); }
  return { LABELS: LABELS, create: create, where: where, addCard: addCard, updateCard: updateCard, moveCard: moveCard, nudge: nudge, deleteCard: deleteCard, addColumn: addColumn, renameColumn: renameColumn, deleteColumn: deleteColumn, moveColumn: moveColumn, matches: matches, dueState: dueState, clean: clean, counts: counts };
});
