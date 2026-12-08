/* Names (briefing skill, reference/names.md). A brief's source lists the labels it uses — seed 7, arm K, C12,
   run-b7 — in a JSON script island with the id brief-names, each with what it points to. This marks every mention
   in the page's prose with a dotted underline and gives it a hover card saying what the name is: a wiki one level deep,
   so a reader who has switched in from twenty other panes never has to rebuild a label from three sections up.
   The card itself is data-figures' hover card (one #tip for the page); this only writes the marks and the cards' bodies.
   Runs before notes.js and reading.js, so their panels are not there to be marked; the notes bar and dialogs are skipped. */
(function () {
  var island = document.getElementById('brief-names'); if (!island) return;
  var list; try { list = JSON.parse(island.textContent); } catch (e) { return; }
  if (list && !Array.isArray(list)) list = list.names;
  if (!Array.isArray(list) || !list.length) return;
  var store = document.createElement('div'); store.id = 'brief-name-cards'; store.hidden = true; document.body.appendChild(store);
  var ids = {}, forms = [];
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  list.forEach(function (n, i) {
    if (!n || !n.name) return;
    var id = 'nm-' + i, t = document.createElement('template'); t.id = id;
    var head = el('div', 'tp-h'); head.appendChild(el('b', null, n.name));
    if (n.kind) head.appendChild(el('span', 'tp-pill info', n.kind));
    t.content.appendChild(head);
    /* unknown is not zero: an entry nobody described says so on its face, never an empty card */
    t.content.appendChild(n.is ? el('p', 'nm-is', n.is) : el('p', 'nm-is nm-unk', 'Not described yet.'));
    if (n.also && n.also.length) t.content.appendChild(el('p', 'nm-also', 'Also written ' + n.also.join(', ')));
    store.appendChild(t);
    [n.name].concat(n.also || []).forEach(function (f) { f = String(f).trim(); var k = f.replace(/\s+/g, ' ').toLowerCase(); if (f && !ids[k]) { ids[k] = id; forms.push(f); } });
  });
  if (!forms.length) return;
  forms.sort(function (a, b) { return b.length - a.length; });   /* "seed 7 after" before "seed 7" */
  /* a name ending in a letter also matches its plural: "update" marks "34 updates" */
  var esc = forms.map(function (f) { return f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+') + (/[a-z]$/i.test(f) ? '(?:e?s)?' : ''); });
  function idOf(word) { var k = word.replace(/\s+/g, ' ').toLowerCase(); return ids[k] || ids[k.slice(0, -1)] || ids[k.slice(0, -2)]; }
  var rx = new RegExp('(?<![\\w-])(?:' + esc.join('|') + ')(?![\\w-])', 'gi');
  var SKIP = 'script,style,code,pre,kbd,samp,textarea,input,select,button,a,svg,dialog,#notebar,#brief-name-cards,[data-no-names],.nm,.tip';
  var walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: function (t) {
      if (!t.nodeValue.trim() || !t.parentElement || t.parentElement.closest(SKIP)) return NodeFilter.FILTER_REJECT;
      rx.lastIndex = 0; return rx.test(t.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    }
  });
  var hits = []; while (walk.nextNode()) hits.push(walk.currentNode);
  var focused = new Set();   /* one tab stop per name per section, so the keyboard reaches every card without a stop per mention */
  hits.forEach(function (t) {
    var s = t.nodeValue, frag = document.createDocumentFragment(), at = 0, m;
    var section = t.parentElement.closest('[data-brief-anchor],section') || document.body;
    rx.lastIndex = 0;
    while ((m = rx.exec(s))) {
      if (m.index > at) frag.appendChild(document.createTextNode(s.slice(at, m.index)));
      var id = idOf(m[0]);
      var span = el('span', 'nm', m[0]); span.dataset.tipRef = id;
      var key = id + '|' + (section.getAttribute('data-brief-anchor') || section.id || '');
      if (!focused.has(key)) { focused.add(key); span.tabIndex = 0; }
      frag.appendChild(span); at = m.index + m[0].length;
    }
    if (at < s.length) frag.appendChild(document.createTextNode(s.slice(at)));
    t.parentNode.replaceChild(frag, t);
  });
})();
