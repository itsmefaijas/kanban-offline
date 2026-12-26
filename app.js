(function () {
  'use strict';
  var B = window.Board, $ = function (id) { return document.getElementById(id); }, KEY = 'kanban-offline', st = load(), editing = null, dragId = null;
  function load() { try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.boards && s.boards.length) return s; } catch (e) {} var b = B.create('My board'); B.addCard(b, b.columns[0].id, { title: 'Drag me to Doing', label: 'blue' }); return { boards: [b], current: 0 }; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function board() { return st.boards[st.current]; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function btn(text, label, fn) { var b = el('button', '', text); b.type = 'button'; if (label) b.setAttribute('aria-label', label); b.onclick = fn; return b; }
  Object.keys(B.LABELS).forEach(function (k) { var o = el('option', '', k === 'none' ? 'No label' : k[0].toUpperCase() + k.slice(1) + ' · ' + B.LABELS[k]); o.value = k; $('eLabel').appendChild(o); });
  function render(focusId) {
    var b = board(), q = $('q').value, td = today(), box = $('cols'); box.textContent = '';
    $('boards').textContent = ''; st.boards.forEach(function (x, i) { var o = el('option', '', x.name); o.value = i; o.selected = i === st.current; $('boards').appendChild(o); });
    b.columns.forEach(function (c, ci) {
      var sec = el('section', 'col'), h = el('h2'); sec.dataset.col = c.id;
      h.appendChild(el('span', '', c.name + ' (' + c.cards.length + ')'));
      h.appendChild(btn('◀', 'Move list left', function () { B.moveColumn(b, c.id, -1); save(); render(); }));
      h.appendChild(btn('▶', 'Move list right', function () { B.moveColumn(b, c.id, 1); save(); render(); }));
      h.appendChild(btn('✎', 'Rename list', function () { var n = window.prompt('List name', c.name); if (n) { B.renameColumn(b, c.id, n.trim()); save(); render(); } }));
      if (b.columns.length > 1) h.appendChild(btn('✕', 'Delete list', function () { if (window.confirm('Delete "' + c.name + '"? Its cards move to the first list.')) { B.deleteColumn(b, c.id); save(); render(); } }));
      sec.appendChild(h); var ul = el('ul');
      c.cards.forEach(function (id) {
        var k = b.cards[id], li = el('li', 'kcard l-' + k.label + (B.matches(k, q) ? '' : ' hide')); li.tabIndex = 0; li.draggable = true; li.dataset.id = id;
        li.appendChild(el('strong', '', k.title)); if (k.desc) li.appendChild(el('small', '', k.desc.length > 90 ? k.desc.slice(0, 90) + '…' : k.desc));
        var meta = []; if (k.label !== 'none') meta.push(B.LABELS[k.label]); if (meta.length) li.appendChild(el('small', '', meta.join(' · ')));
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
      sec.appendChild(Object.assign(btn('+ Add card', null, function () { var id = B.addCard(b, c.id, { title: 'New card' }); save(); render(id); edit(id); }), { className: 'addc' }));
      box.appendChild(sec);
    });
    var all = Object.keys(b.cards).length, od = Object.keys(b.cards).filter(function (k) { return B.dueState(b.cards[k], td) === 'overdue'; }).length;
    $('stat').textContent = all + ' card' + (all === 1 ? '' : 's') + (od ? ' · ' + od + ' overdue' : '') + (q ? ' · showing matches for "' + q + '"' : '');
    if (focusId) { var f = box.querySelector('[data-id="' + focusId + '"]'); if (f) f.focus(); }
  }
  function edit(id) { var k = board().cards[id]; editing = id; $('eTitle').value = k.title; $('eDesc').value = k.desc; $('eLabel').value = k.label; $('eDue').value = k.due; $('editor').hidden = false; try { $('eTitle').focus(); } catch (e) {} }
  function closeEd() { $('editor').hidden = true; var id = editing; editing = null; render(id); }
  $('ef').onsubmit = function (e) { e.preventDefault(); B.updateCard(board(), editing, { title: $('eTitle').value.trim() || 'Untitled', desc: $('eDesc').value, label: $('eLabel').value, due: $('eDue').value }); save(); closeEd(); };
  $('eCancel').onclick = closeEd; $('eDel').onclick = function () { B.deleteCard(board(), editing); editing = null; save(); $('editor').hidden = true; render(); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('editor').hidden) closeEd(); });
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
