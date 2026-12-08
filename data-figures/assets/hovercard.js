/* Hover cards for data figures (data-figures skill; web-ux section 13). Paste inside a <script> at the end of the page.
   One card element for the whole page, filled from the <template> a mark names in data-tip-ref (or a plain data-tip
   string, or an adopted title attribute). Opens after a 300 ms rest, after 40 ms when moving between marks, at once on
   keyboard focus. Closes on leave, blur, scroll and Esc. Never takes the pointer. A line is placed at the pointer, a
   tall thin step column beside itself, anything else above its mark, flipping below when there is no room. */
(function () {
  var tip = document.createElement('div'); tip.className = 'tip'; tip.id = 'tip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip);
  var cur = null, wait = 0, shut = 0, px = null, py = null;
  function adopt(n) {   /* the browser's grey title line is taken over by the card */
    var t = n.getAttribute('title'); if (t == null) return; n.removeAttribute('title'); if (!t) return;
    if (!n.dataset.tip) n.dataset.tip = t;
    if (!n.hasAttribute('aria-label') && !n.hasAttribute('aria-description') && n.textContent.trim() !== t) n.setAttribute('aria-description', t);
  }
  function sweep() { document.querySelectorAll('[title]').forEach(function (n) { if (!(n instanceof SVGElement) && n !== document.documentElement) adopt(n); }); }
  sweep(); new MutationObserver(sweep).observe(document.body, { subtree: true, childList: true, attributeFilter: ['title'] });
  function body(n) {
    var ref = n.dataset.tipRef && document.getElementById(n.dataset.tipRef);
    if (ref && ref.content) return ref.content.cloneNode(true);
    var s = document.createElement('span'); s.className = 'tip-l'; s.textContent = n.dataset.tip; return s;
  }
  function place(n, atPointer) {
    var r = n.getBoundingClientRect();
    /* a line or a tall column is placed at the pointer, never against its whole box */
    var w = tip.offsetWidth, h = tip.offsetHeight, gap = 10;
    if (r.height > 120 && r.width < 60) {   /* a step column: beside it, at the pointer's height, so the column stays visible */
      var side = r.right + gap + w < innerWidth - 8 ? r.right + gap : r.left - gap - w;
      tip.style.left = Math.round(Math.max(8, side)) + 'px'; tip.style.top = Math.round(Math.max(8, Math.min((py != null ? py : r.top) - h / 2, innerHeight - h - 8))) + 'px';
      tip.dataset.side = 'beside'; return;
    }
    if (atPointer && px != null && n instanceof SVGPathElement) r = { left: px - 2, right: px + 2, top: py - 14, bottom: py + 14, width: 4 };
    var below = r.top - h - gap < 8, y = below ? r.bottom + gap : r.top - h - gap;
    var x = Math.min(innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2));
    tip.style.left = Math.round(x) + 'px'; tip.style.top = Math.round(Math.max(8, Math.min(y, innerHeight - h - 8))) + 'px';
    tip.dataset.side = below ? 'below' : 'above';
  }
  function open(n, atPointer) {
    cur = n; var host = n.closest('dialog[open]') || document.body; if (tip.parentNode !== host) host.appendChild(tip);
    tip.textContent = ''; tip.appendChild(body(n)); tip.classList.toggle('tip-rich', !!n.dataset.tipRef); tip.classList.remove('tip-on');
    place(n, atPointer); requestAnimationFrame(function () { if (cur === n) tip.classList.add('tip-on'); });
  }
  function close() { clearTimeout(wait); if (!cur) return; cur = null; tip.classList.remove('tip-on'); shut = Date.now(); }
  function find(t) { var n = t && t.closest && t.closest('[data-tip],[data-tip-ref],[title]'); if (n && n.hasAttribute('title') && !(n instanceof SVGElement)) adopt(n); return n && (n.dataset.tip || n.dataset.tipRef) ? n : null; }
  document.addEventListener('pointermove', function (e) { px = e.clientX; py = e.clientY; }, { passive: true });
  document.addEventListener('pointerover', function (e) {
    if (e.pointerType === 'touch') return;
    px = e.clientX; py = e.clientY;
    var n = find(e.target); if (n === cur) return; clearTimeout(wait);
    if (!n) { close(); return; }
    wait = setTimeout(function () { open(n, true); }, cur || Date.now() - shut < 500 ? 40 : 300);
  });
  document.addEventListener('pointerout', function (e) { if (!e.relatedTarget) close(); });
  document.addEventListener('focusin', function (e) { var n = find(e.target); if (n) { clearTimeout(wait); open(n, false); } else close(); });
  document.addEventListener('focusout', close);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && cur) close(); });
  addEventListener('scroll', close, { passive: true }); addEventListener('blur', close);
})();
