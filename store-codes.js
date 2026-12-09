(function () {
  // Redeem gift codes from inside the store, using the game's own dialog, input and button styles.
  const BTN = 'hsCodeBtn';
  const errors = {
    code_invalid: 'الكود غير صالح أو متوقف أو منتهي',
    code_not_yours: 'هذا الكود مخصص لحساب آخر',
    code_used: 'سبق أن استخدمت هذا الكود',
    code_exhausted: 'انتهى عدد مرات استخدام الكود',
    bad_code: 'الكود من 8 إلى 64 حرفاً إنجليزياً أو رقماً',
    not_logged_in: 'سجل دخولك من جديد'
  };
  const inp = 'width:80%;box-sizing:border-box;margin-top:1vh;padding:13px;font:inherit;font-size:17px;text-align:center;background:#000;color:#e8c36a;border:2px solid #c9a24a;border-radius:0;outline:0;-webkit-appearance:none;appearance:none';
  const lab = 'align-self:stretch;text-align:right;padding:0 10%;margin-top:1vh;font-size:17px;color:#f1d79a;text-shadow:0 1px 2px #000;font-weight:700';
  const msg = e => errors[e && e.message] || (window.__SRV ? window.__SRV.msg(e) : 'حدث خطأ، حاول مرة أخرى');

  function open() {
    if (!window.gPop || !window.__SRV) return;
    let code = '';
    const html = '<div style="' + lab + '">كود الهدية :</div>'
      + '<input id="hsCodeIn" dir="ltr" maxlength="64" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="اكتب الكود" style="' + inp + '">';
    window.gPop(html, [
      ['استبدال', () => {
        const c = code.trim();
        if (c.length < 8) { window.gPop('الكود من 8 إلى 64 حرفاً إنجليزياً أو رقماً', [['حسنا']]); return; }
        window.__SRV.call('code_redeem', { p_code: c }).then(r => {
          const fmt = (r && r.items || []).map(x => ((window.HS_GIFT_CATALOG || {})[x.k] || x.k) + ' × ' + Number(x.q).toLocaleString('en-US')).join('، ');
          window.gPop('وصلت الهدية إلى صندوق الهدايا' + (fmt ? ' — ' + fmt : ''), [['حسنا']]);
          window.__SRV.call('get_state', {}).catch(() => {});
        }, e => window.gPop(msg(e), [['حسنا']]));
      }],
      ['إلغاء']
    ], true, true);
    const box = document.body.lastElementChild, field = box && box.querySelector('#hsCodeIn');
    if (field) { field.oninput = () => { code = field.value; }; setTimeout(() => field.focus(), 60); }
  }

  function ensure() {
    const page = document.getElementById('pgSt'), back = document.getElementById('pgStBack');
    if (!page || !back || document.getElementById(BTN)) return;
    const b = document.createElement('button');
    b.id = BTN; b.type = 'button'; b.className = 'tb'; b.textContent = 'استبدال كود هدية';
    b.addEventListener('click', open);
    page.insertBefore(b, back);
  }

  new MutationObserver(ensure).observe(document.documentElement, { childList: true, subtree: true });
  ensure();
})();
