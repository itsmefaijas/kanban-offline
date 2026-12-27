(function () {
  'use strict';
  var B = window.Board, $ = function (id) { return document.getElementById(id); }, KEY = 'kanban-offline', st = load(), editing = null, dragId = null;
  function load() { try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.boards && s.boards.length) return s; } catch (e) {} var b = B.create('My board'); B.addCard(b, b.columns[0].id, { title: 'Drag me to Doing', label: 'blue' }); return { boards: [b], current: 0 }; }
  var undoStack = [], last = JSON.stringify(st);
  function save() { var now = JSON.stringify(st); if (now !== last) { undoStack.push(last); if (undoStack.length > 30) undoStack.shift(); last = now; } try { localStorage.setItem(KEY, now); } catch (e) {} var u = document.getElementById('undo'); if (u) u.disabled = !undoStack.length; }
  function undo() { if (!undoStack.length) return; last = undoStack.pop(); st = JSON.parse(last); try { localStorage.setItem(KEY, last); } catch (e) {} $('undo').disabled = !undoStack.length; if (!$('editor').hidden) { $('editor').hidden = true; editing = null; } render(); $('bmsg').textContent = 'Undone.'; }
  function board() { return st.boards[st.current]; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function btn(text, label, fn) { var b = el('button', '', text); b.type = 'button'; if (label) b.setAttribute('aria-label', label); b.onclick = fn; return b; }
  Object.keys(B.LABELS).forEach(function (k) { var o = el('option', '', k === 'none' ? 'No label' : k[0].toUpperCase() + k.slice(1) + ' · ' + B.LABELS[k]); o.value = k; $('eLabel').appendChild(o); });
  function render(focusId) {
    var b = board(), q = $('q').value, fl = $('flt').value, td = today(), box = $('cols'); box.textContent = '';
    var fv = $('flt').value; $('flt').length = 5; Object.keys(B.LABELS).forEach(function (k) { if (k === 'none') return; var o = el('option', '', 'Label: ' + B.LABELS[k]); o.value = 'label:' + k; $('flt').appendChild(o); }); $('flt').value = fv;
    $('boards').textContent = ''; st.boards.forEach(function (x, i) { var o = el('option', '', x.name); o.value = i; o.selected = i === st.current; $('boards').appendChild(o); });
    b.columns.forEach(function (c, ci) {
      var sec = el('section', 'col' + (B.overLimit(c) ? ' overl' : '') + (c.collapsed ? ' shut' : '')), h = el('h2'); sec.dataset.col = c.id;
      h.appendChild(el('span', '', c.name + ' (' + c.cards.length + (c.limit ? '/' + c.limit : '') + ')'));
      h.appendChild(btn(c.collapsed ? '▸' : '▾', c.collapsed ? 'Open list' : 'Fold list', function () { c.collapsed = !c.collapsed; save(); render(); }));
      h.appendChild(btn('⚑', 'Set a card limit for this list', function () { var n = window.prompt('Most cards allowed in "' + c.name + '" (0 = no limit)', c.limit || 0); if (n != null) { B.setLimit(b, c.id, n); save(); render(); } }));
      h.appendChild(btn('◀', 'Move list left', function () { B.moveColumn(b, c.id, -1); save(); render(); }));
      h.appendChild(btn('▶', 'Move list right', function () { B.moveColumn(b, c.id, 1); save(); render(); }));
      h.appendChild(btn('✎', 'Rename list', function () { var n = window.prompt('List name', c.name); if (n) { B.renameColumn(b, c.id, n.trim()); save(); render(); } }));
      if (b.columns.length > 1) h.appendChild(btn('✕', 'Delete list', function () { if (window.confirm('Delete "' + c.name + '"? Its cards move to the first list.')) { B.deleteColumn(b, c.id); save(); render(); } }));
      sec.appendChild(h); var ul = el('ul');
      c.cards.forEach(function (id) {
        var k = b.cards[id], li = el('li', 'kcard l-' + k.label + (B.matches(k, q) && B.filterMatch(k, fl, td) ? '' : ' hide')); li.tabIndex = 0; li.draggable = true; li.dataset.id = id;
        li.appendChild(el('strong', '', k.title)); if (k.desc) li.appendChild(el('small', '', k.desc.length > 90 ? k.desc.slice(0, 90) + '…' : k.desc));
        var meta = [], pg = B.checkProgress(k); if (k.label !== 'none') meta.push(B.LABELS[k.label]); if (pg.total) meta.push('☑ ' + pg.done + '/' + pg.total); if (meta.length) li.appendChild(el('small', '', meta.join(' · ')));
        if (k.due) { var ds = B.dueState(k, td); li.appendChild(el('small', 'due ' + ds, (ds === 'overdue' ? 'Overdue: ' : ds === 'today' ? 'Due today: ' : 'Due ') + k.due)); }
        li.addEventListener('dblclick', function () { edit(id); });
        li.addEventListener('dragstart', function (e) { dragId = id; li.classList.add('drag'); try { e.dataTransfer.setData('text/plain', id); } catch (x) {} });
        li.addEventListener('dragend', function () { li.classList.remove('drag'); dragId = null; });
        li.addEventListener('keydown', function (e) {
          var dx = 0, dy = 0; if (e.altKey && e.key === 'ArrowLeft') dx = -1; else if (e.altKey && e.key === 'ArrowRight') dx = 1; else if (e.altKey && e.key === 'ArrowUp') dy = -1; else if (e.altKey && e.key === 'ArrowDown') dy = 1;
          if (dx || dy) { e.preventDefault(); B.nudge(b, id, dx, dy); save(); render(id); } else if (e.key === 'Enter') { e.preventDefault(); edit(id); } else if (e.key === 'Delete') { e.preventDefault(); B.deleteCard(b, id); save(); render(); }
        });
        ul.appendChild(li);
      });
      sec.addEventListener('dragover', function (e) { e.preventDefault(); sec.classList.add('over'); });
      sec.addEventListener('dragleave', function () { sec.classList.remove('over'); });
      sec.addEventListener('drop', function (e) {
        e.preventDefault(); sec.classList.remove('over'); var id = dragId; if (!id) return;
        var items = Array.prototype.filter.call(ul.children, function (x) { return x.dataset.id !== id; }), idx = items.length;
        for (var i = 0; i < items.length; i++) { var r = items[i].getBoundingClientRect(); if (e.clientY < r.top + r.height / 2) { idx = i; break; } }
        B.moveCard(b, id, c.id, idx); save(); render(id);
      });
      sec.appendChild(ul);
      if (B.overLimit(c)) sec.appendChild(el('p', 'warn', 'Over the limit of ' + c.limit + '. Finish something first.'));
      sec.appendChild(Object.assign(btn('+ Add card', null, function () { var id = B.addCard(b, c.id, { title: 'New card' }); save(); render(id); edit(id); }), { className: 'addc' }));
      if (ci === b.columns.length - 1 && c.cards.length) sec.appendChild(Object.assign(btn('Archive all ' + c.cards.length, 'Archive every card in ' + c.name, function () { var n = B.archiveColumn(b, c.id, td); save(); render(); $('bmsg').textContent = n + ' cards archived.'; }), { className: 'addc' }));
      box.appendChild(sec);
    });
    var all = Object.keys(b.cards).length, od = Object.keys(b.cards).filter(function (k) { return B.dueState(b.cards[k], td) === 'overdue'; }).length;
    $('stat').textContent = all + ' card' + (all === 1 ? '' : 's') + (od ? ' · ' + od + ' overdue' : '') + (q ? ' · showing matches for "' + q + '"' : '');
    var al = $('arch'); al.textContent = ''; (b.archive || []).slice().reverse().slice(0, 50).forEach(function (a) { var li = el('li'); li.appendChild(el('span', '', a.title + (a.at ? ' · archived ' + a.at : ''))); li.appendChild(btn('Restore', 'Restore ' + a.title, function () { B.restore(b, a.id, b.columns[0].id); save(); render(); })); al.appendChild(li); });
    $('archNote').textContent = (b.archive || []).length ? (b.archive.length + ' archived cards. Restoring puts a card back in the first list.') : 'Use "Archive all" on the last list to clear finished cards. They are kept here.';
    if (focusId) { var f = box.querySelector('[data-id="' + focusId + '"]'); if (f) f.focus(); }
  }
  function edit(id) { var b = board(), k = b.cards[id]; editing = id; $('eTitle').value = k.title; $('eDesc').value = k.desc; $('eLabel').value = k.label; $('eDue').value = k.due;
    $('eCol').textContent = ''; b.columns.forEach(function (c) { var o = el('option', '', c.name); o.value = c.id; $('eCol').appendChild(o); }); $('eCol').value = b.columns[B.where(b, id).col].id; renderChecks(); $('editor').hidden = false; try { $('eTitle').focus(); } catch (e) {} }
  function renderChecks() { var b = board(), k = b.cards[editing], ul = $('cList'); ul.textContent = ''; if (!k) return; (k.checks || []).forEach(function (x, i) { var li = el('li'), lab = el('label'), cb = el('input'); cb.type = 'checkbox'; cb.checked = x.done; cb.onchange = function () { B.toggleCheck(b, editing, i); save(); renderChecks(); }; lab.appendChild(cb); lab.appendChild(document.createTextNode(' ' + x.t)); li.appendChild(lab); li.appendChild(btn('✕', 'Remove step', function () { B.removeCheck(b, editing, i); save(); renderChecks(); })); ul.appendChild(li); }); var p = B.checkProgress(k); $('cProg').textContent = p.total ? p.done + ' of ' + p.total + ' done' : ''; }
  $('cAdd').onclick = function () { B.addCheck(board(), editing, $('cNew').value); $('cNew').value = ''; save(); renderChecks(); $('cNew').focus(); };
  $('cNew').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('cAdd').click(); } });
  $('eDup').onclick = function () { var b = board(); B.updateCard(b, editing, { title: $('eTitle').value.trim() || 'Untitled', desc: $('eDesc').value, label: $('eLabel').value, due: $('eDue').value }); var nid = B.duplicate(b, editing); save(); $('editor').hidden = true; editing = null; render(nid); };
  function closeEd() { $('editor').hidden = true; var id = editing; editing = null; render(id); }
  $('ef').onsubmit = function (e) { e.preventDefault(); B.updateCard(board(), editing, { title: $('eTitle').value.trim() || 'Untitled', desc: $('eDesc').value, label: $('eLabel').value, due: $('eDue').value }); var b = board(), w = B.where(b, editing); if (b.columns[w.col].id !== $('eCol').value) B.moveCard(b, editing, $('eCol').value); save(); closeEd(); };
  $('eCancel').onclick = closeEd; $('eDel').onclick = function () { B.deleteCard(board(), editing); editing = null; save(); $('editor').hidden = true; render(); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('editor').hidden) closeEd(); if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !/INPUT|TEXTAREA/.test(e.target.tagName)) { e.preventDefault(); undo(); } });
  $('undo').onclick = undo; $('flt').onchange = function () { render(); };
  $('qf').onsubmit = function (e) { e.preventDefault(); var p = B.parseQuick($('quick').value, today()); if (!p.title) return; var b = board(), id = B.addCard(b, b.columns[0].id, p); $('quick').value = ''; save(); render(); $('bmsg').textContent = 'Added "' + p.title + '"' + (p.due ? ', due ' + p.due : '') + '.'; };
  $('tpl').onchange = function () { var k = $('tpl').value; if (!k) return; var n = window.prompt('Board name', $('tpl').options[$('tpl').selectedIndex].text); $('tpl').value = ''; if (!n) return; st.boards.push(B.fromTemplate(n.trim().slice(0, 60), k)); st.current = st.boards.length - 1; save(); render(); };
  $('md').onclick = function () { var t = B.toMarkdown(board()), ok = function () { $('bmsg').textContent = 'Board copied as Markdown.'; }; if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, function () { window.prompt('Copy this', t); }); else window.prompt('Copy this', t); };
  $('csv').onclick = function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([B.toCSV(board())], { type: 'text/csv' })); a.download = board().name.replace(/[^\w-]+/g, '-').toLowerCase() + '.csv'; document.body.appendChild(a); a.click(); a.remove(); };
  $('prt').onclick = function () { window.print(); };
  $('q').oninput = function () { render(); };
  $('boards').onchange = function () { st.current = +$('boards').value; save(); render(); };
  $('newBoard').onclick = function () { var n = window.prompt('Board name', 'New board'); if (!n) return; st.boards.push(B.create(n.trim().slice(0, 60))); st.current = st.boards.length - 1; save(); render(); };
  $('renBoard').onclick = function () { var n = window.prompt('Board name', board().name); if (n) { board().name = n.trim().slice(0, 60); save(); render(); } };
  $('delBoard').onclick = function () { if (st.boards.length < 2) { $('bmsg').textContent = 'You need at least one board.'; return; } if (window.confirm('Delete the board "' + board().name + '" and all its cards?')) { st.boards.splice(st.current, 1); st.current = 0; save(); render(); } };
  $('addCol').onclick = function () { var n = window.prompt('List name', 'New list'); if (n) { B.addColumn(board(), n.trim()); save(); render(); } };
  $('exp').onclick = function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(board(), null, 1)], { type: 'application/json' })); a.download = board().name.replace(/[^\w-]+/g, '-').toLowerCase() + '.json'; document.body.appendChild(a); a.click(); a.remove(); };
  $('imp').onchange = function () { var f = this.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { try { var b = B.clean(JSON.parse(r.result)); st.boards.push(b); st.current = st.boards.length - 1; save(); render(); $('bmsg').textContent = 'Imported "' + b.name + '" with ' + Object.keys(b.cards).length + ' cards.'; } catch (e) { $('bmsg').textContent = 'That file is not a board backup.'; } }; r.readAsText(f); };
  render();
})();
