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
    raw.columns.forEach(function (c) { var nc = { id: String(c.id || uid('c')), name: String(c.name || 'List').slice(0, 60), cards: [] }; if (c.limit) nc.limit = Math.max(0, Math.min(99, Math.round(+c.limit) || 0)); (Array.isArray(c.cards) ? c.cards : []).forEach(function (k) { if (raw.cards[k] && !seen[k]) { seen[k] = 1; nc.cards.push(String(k)); b.cards[k] = { title: '', desc: '', label: 'none', due: '' }; updateCard(b, k, raw.cards[k]); var ch = raw.cards[k].checks; if (Array.isArray(ch)) b.cards[k].checks = ch.slice(0, 50).map(function (x) { return { t: String(x && x.t || '').slice(0, 200), done: !!(x && x.done) }; }).filter(function (x) { return x.t; }); } }); b.columns.push(nc); });
    if (Array.isArray(raw.archive)) b.archive = raw.archive.slice(-500).map(function (a) { var x = { id: String(a.id || uid('k')), at: String(a.at || '').slice(0, 10), from: String(a.from || '').slice(0, 60), title: String(a.title || 'Untitled').slice(0, 200), desc: String(a.desc || '').slice(0, 2000), label: LABELS.hasOwnProperty(a.label) ? a.label : 'none', due: /^\d{4}-\d\d-\d\d$/.test(a.due || '') ? a.due : '' }; return x; });
    return b;
  }
  function counts(b) { return b.columns.map(function (c) { return { name: c.name, count: c.cards.length }; }); }
  function addD(d, k) { var t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + k); return t.toISOString().slice(0, 10); }
  /** quick add: "Call Ali #red @tomorrow" → title, label, due. Dates: @today @tomorrow @mon..@sun @2026-12-30 @30/12 */
  function parseQuick(text, today) {
    var out = { title: '', label: 'none', due: '' }, words = String(text || '').trim().split(/\s+/), keep = [], DN = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
    words.forEach(function (w) {
      var m;
      if (/^#/.test(w)) { var t = w.slice(1).toLowerCase(), hit = Object.keys(LABELS).filter(function (k) { return k !== 'none' && (k === t || LABELS[k].toLowerCase() === t); })[0]; if (hit) { out.label = hit; return; } }
      if (/^@/.test(w)) { var v = w.slice(1).toLowerCase();
        if (v === 'today') { out.due = today; return; } if (v === 'tomorrow' || v === 'tmrw') { out.due = addD(today, 1); return; }
        var di = DN.indexOf(v.slice(0, 3)); if (di >= 0 && /^[a-z]+$/.test(v)) { var cur = (new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7, k = (di - cur + 7) % 7 || 7; out.due = addD(today, k); return; }
        if (/^\d{4}-\d\d-\d\d$/.test(v)) { out.due = v; return; }
        if ((m = /^(\d{1,2})\/(\d{1,2})$/.exec(v))) { var y = +today.slice(0, 4), d = y + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2); if (d < today) d = (y + 1) + d.slice(4); out.due = d; return; } }
      keep.push(w);
    });
    out.title = keep.join(' '); return out;
  }
  function addCheck(b, id, text) { var c = b.cards[id]; if (!c || !String(text || '').trim()) return b; c.checks = (c.checks || []).concat([{ t: String(text).trim().slice(0, 200), done: false }]).slice(0, 50); return b; }
  function toggleCheck(b, id, i) { var c = b.cards[id]; if (c && c.checks && c.checks[i]) c.checks[i].done = !c.checks[i].done; return b; }
  function removeCheck(b, id, i) { var c = b.cards[id]; if (c && c.checks) c.checks.splice(i, 1); return b; }
  function checkProgress(card) { var c = card.checks || []; return { done: c.filter(function (x) { return x.done; }).length, total: c.length }; }
  function setLimit(b, colId, n) { var c = col(b, colId); if (c) c.limit = Math.max(0, Math.min(99, Math.round(+n) || 0)); return b; }
  function overLimit(c) { return !!(c.limit && c.cards.length > c.limit); }
  function duplicate(b, id) { var c = b.cards[id], w = where(b, id); if (!c || !w) return null; var nid = addCard(b, b.columns[w.col].id, { title: c.title + ' (copy)', desc: c.desc, label: c.label, due: c.due }); b.cards[nid].checks = (c.checks || []).map(function (x) { return { t: x.t, done: false }; }); moveCard(b, nid, b.columns[w.col].id, w.index + 1); return nid; }
  /** move every card of a column into the board's archive (kept, not deleted) */
  function archiveColumn(b, colId, today) { var c = col(b, colId); if (!c) return 0; b.archive = b.archive || []; var n = c.cards.length; c.cards.forEach(function (k) { b.archive.push(Object.assign({ id: k, at: today, from: c.name }, b.cards[k])); delete b.cards[k]; }); c.cards = []; b.archive = b.archive.slice(-500); return n; }
  function restore(b, archId, colId) { var i = (b.archive || []).findIndex(function (a) { return a.id === archId; }); if (i < 0) return null; var a = b.archive.splice(i, 1)[0], nid = addCard(b, colId || b.columns[0].id, a); if (a.checks) b.cards[nid].checks = a.checks; return nid; }
  /** filter: '' | 'overdue' | 'today' | 'week' | 'nodate' | 'label:<key>' */
  function filterMatch(card, f, today) { if (!f) return true; if (f === 'overdue') return !!card.due && card.due < today; if (f === 'today') return card.due === today; if (f === 'week') return !!card.due && card.due >= today && card.due <= addD(today, 6); if (f === 'nodate') return !card.due; if (f.indexOf('label:') === 0) return card.label === f.slice(6); return true; }
  function toMarkdown(b) { var out = ['# ' + b.name, '']; b.columns.forEach(function (c) { out.push('## ' + c.name + ' (' + c.cards.length + ')', ''); c.cards.forEach(function (k) { var x = b.cards[k], p = checkProgress(x); out.push('- [' + (/done/i.test(c.name) ? 'x' : ' ') + '] ' + x.title + (x.label !== 'none' ? ' `' + LABELS[x.label] + '`' : '') + (x.due ? ' (due ' + x.due + ')' : '') + (p.total ? ' ' + p.done + '/' + p.total : '')); (x.checks || []).forEach(function (ch) { out.push('  - [' + (ch.done ? 'x' : ' ') + '] ' + ch.t); }); }); out.push(''); }); return out.join('\n'); }
  function toCSV(b) { var q = function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }; var rows = ['list,title,label,due,checklist,notes']; b.columns.forEach(function (c) { c.cards.forEach(function (k) { var x = b.cards[k], p = checkProgress(x); rows.push([c.name, x.title, LABELS[x.label], x.due, p.total ? p.done + '/' + p.total : '', x.desc].map(q).join(',')); }); }); return rows.join('\n'); }
  var TEMPLATES = { personal: ['To do', 'This week', 'Doing', 'Done'], sprint: ['Backlog', 'To do', 'In progress', 'Review', 'Done'], content: ['Ideas', 'Script', 'Shoot', 'Edit', 'Posted'], orders: ['New order', 'Confirmed', 'Packing', 'Out for delivery', 'Delivered'], hiring: ['Applied', 'Call', 'Interview', 'Offer', 'Hired'] };
  function fromTemplate(name, key) { var b = create(name); b.columns = (TEMPLATES[key] || TEMPLATES.personal).map(function (n) { return { id: uid('c'), name: n, cards: [] }; }); return b; }
  return { parseQuick: parseQuick, addCheck: addCheck, toggleCheck: toggleCheck, removeCheck: removeCheck, checkProgress: checkProgress, setLimit: setLimit, overLimit: overLimit, duplicate: duplicate, archiveColumn: archiveColumn, restore: restore, filterMatch: filterMatch, toMarkdown: toMarkdown, toCSV: toCSV, TEMPLATES: TEMPLATES, fromTemplate: fromTemplate, LABELS: LABELS, create: create, where: where, addCard: addCard, updateCard: updateCard, moveCard: moveCard, nudge: nudge, deleteCard: deleteCard, addColumn: addColumn, renameColumn: renameColumn, deleteColumn: deleteColumn, moveColumn: moveColumn, matches: matches, dueState: dueState, clean: clean, counts: counts };
});
