(function () {
  // Keep the imported client's viewport-based artwork tied to the game width.
  const unit = /\b(\d+(?:\.\d+)?)vw\b/g;
  const convert = text => text.replace(unit, 'calc($1 * var(--hs-vw))');
  function adapt(element) {
    if (!element || element.nodeType !== 1) return;
    if (element.tagName === 'STYLE' && element.id !== 'hsResponsive') {
      const before = element.textContent;
      const after = convert(before);
      if (before !== after) element.textContent = after;
    }
    const before = element.getAttribute('style');
    if (before && /\dvw\b/.test(before)) element.setAttribute('style', convert(before));
  }
  function scan(node) {
    adapt(node);
    if (node.querySelectorAll) node.querySelectorAll('style,[style]').forEach(adapt);
  }
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'attributes') adapt(record.target);
      else if (record.type === 'characterData') adapt(record.target.parentElement);
      else {
        adapt(record.target);
        record.addedNodes.forEach(scan);
      }
    }
  });
  observer.observe(document.documentElement, {
    childList: true, subtree: true, characterData: true,
    attributes: true, attributeFilter: ['style']
  });
  scan(document.documentElement);
  function install() {
    const style = document.createElement('style');
    style.id = 'hsResponsive';
    style.textContent = `
      :root { --hs-vw: 1vw; --hs-surround: var(--bg); }
      html body #pgSt .stc:not(.closed) .str.bsr.ofr {
        display: grid !important; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px;
      }
      html body #pgSt .str.ofr .bsc { width: 100%; min-width: 0; padding: 6px 4px; }
      html body #pgSt .str.ofr .bsi { height: 76px; flex: none; }
      html body #pgSt .str.ofr .bsi img { max-height: 76px !important; }
      html body #pgSt .str.ofr .bsn { font-size: 12px; line-height: 1.4; }
      @media (min-width: 600px), (orientation: landscape) {
        :root { --hs-vw: min(1vw, max(3.2px, .56vh), 5px); --hs-vw: min(1vw, max(3.2px, .56dvh), 5px); }
        html { display: flex; justify-content: center; background: var(--hs-surround); }
        html body {
          position: relative; flex: none; width: calc(100 * var(--hs-vw));
          max-width: 100%; height: 100vh; height: 100dvh; margin: 0 auto;
          transform: translateZ(0); isolation: isolate;
        }
        body #stage.stage { width: 100% !important; max-width: 100% !important; }
      }
    `;
    document.head.append(style);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, {once:true});
  else install();
})();