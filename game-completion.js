(function () {
  let installed = false;
  const timer = setInterval(function () {
    const arena = window.AR;
    if (!arena || !arena.real || !arena.rpc || installed) return;
    installed = true; clearInterval(timer);
    const button = document.getElementById('arenaBtn');
    const open = button && button.onclick;
    let checking = false;
    if (button && open) button.onclick = function () {
      if (checking) return;
      if (arena.B && !arena.B.done) return open.apply(this, arguments);
      const self = this, args = arguments;
      checking = true;
      arena.rpc('ar_poll').then(async function (r) {
        if (r && r.active_match) {
          if (r.entry_required) await arena.rpc('ar_enter', { p_match: r.active_match });
          return arena.netEnterMatch(r.active_match);
        }
        return open.apply(self, args);
      }, function () { return open.apply(self, args); }).finally(function () { checking = false; });
    };
    const entry = arena.entry;
    arena.entry = function () {
      const value = entry.apply(this, arguments);
      const pictures = document.querySelectorAll('#arS > img.ab');
      pictures.forEach(function (image, index) {
        const label = index === 0 ? 'المنافسة' : index === 1 ? 'جوائز الحلبة' : '';
        if (!label) return;
        image.setAttribute('role', 'button'); image.setAttribute('aria-label', label); image.tabIndex = 0;
        image.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); image.click(); } };
      });
      return value;
    };
  }, 200);
})();