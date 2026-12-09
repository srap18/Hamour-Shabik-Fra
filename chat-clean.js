(function () {
  const KEY = 'hs_chat_clean_id';
  // The button is staff-only: same rule the server enforces for chat_public_clear (dev, or mod with mute).
  let staff = null, checking = false, lastTry = 0;
  const css = '#hsChatClean{position:absolute;top:6px;left:44px;z-index:5;background:#f28c14;color:#fff;border:0;border-radius:4px;padding:4px 10px;font:inherit;font-size:14px;font-weight:700;cursor:pointer}.hs-cm-hidden{display:none!important}';
  document.head.insertAdjacentHTML('beforeend', '<style>' + css + '</style>');
  const cut = () => Number(localStorage.getItem(KEY) || 0);
  function hideOld() {
    const c = cut(); if (!c) return;
    document.querySelectorAll('#chBody .cm[data-id]').forEach(m => m.classList.toggle('hs-cm-hidden', Number(m.dataset.id) <= c));
  }
  function pubActive() { const b = document.querySelector('#chOv .chtabs button.on'); return b && b.dataset.t === 'pub' && document.getElementById('chHead')?.hidden; }
  function maxId() { let m = 0; document.querySelectorAll('#chBody .cm[data-id]').forEach(x => { m = Math.max(m, Number(x.dataset.id)); }); return m; }
  function pop(html, btns) { if (window.gPop) return window.gPop(html, btns); if (confirm(html.replace(/<[^>]+>/g, ''))) btns[0][1](); }
  function localClean() { localStorage.setItem(KEY, String(maxId())); hideOld(); }
  function onClick() {
    const btns = [['تنظيف الشات عندي', localClean]];
    btns.push(['حذف جميع الرسائل للجميع', () => pop('هل أنت متأكد من حذف جميع رسائل الشات العام للجميع؟', [['تأكيد', () => window.__SRV.call('chat_public_clear', {}).then(() => { localStorage.removeItem(KEY); document.querySelectorAll('#chBody .cm').forEach(m => m.remove()); }, e => alert(window.__SRV.msg(e)))], ['إلغاء']])]);
    btns.push(['إلغاء']);
    pop('تنظيف الشات', btns);
  }
  function detect() {
    if (staff !== null || checking || !window.__SRV || document.getElementById('hsLogin')) return;
    const now = Date.now(); if (now - lastTry < 5000) return; lastTry = now;
    checking = true;
    window.__SRV.call('staff_me', {}).then(i => {
      staff = !!(i && (i.role === 'dev' || (i.permissions || []).includes('mute')));
      checking = false;
    }, () => { checking = false; });
  }
  function tick() {
    const box = document.querySelector('#chOv .chbox'); if (!box) return;
    detect();
    const current = document.getElementById('hsChatClean');
    if (staff !== true) { current?.remove(); return; }
    let b = current;
    if (!b) { b = document.createElement('button'); b.id = 'hsChatClean'; b.type = 'button'; b.textContent = 'تنظيف الشات'; b.onclick = onClick; box.style.position = box.style.position || 'relative'; box.append(b); }
    b.style.display = pubActive() ? '' : 'none';
    hideOld();
  }
  new MutationObserver(tick).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
})();
