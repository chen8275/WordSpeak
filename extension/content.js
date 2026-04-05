(function () {
  let panel = null;
  let debounceTimer = null;

  function createPanel(text, x, y) {
    if (panel) panel.remove();
    panel = document.createElement('div');
    panel.id = 'wordspeak-panel';
    panel.textContent = '选中文本: ' + text;
    panel.style.cssText = [
      'position:fixed', 'z-index:2147483647',
      'background:#fff', 'border-radius:8px',
      'box-shadow:0 2px 12px rgba(0,0,0,.15)',
      'padding:10px 14px', 'font-family:sans-serif',
      'font-size:13px', 'max-width:280px',
      'left:' + x + 'px', 'top:' + y + 'px'
    ].join(';');
    document.body.appendChild(panel);
  }

  function removePanel() {
    if (panel) { panel.remove(); panel = null; }
  }

  document.addEventListener('selectionchange', () => {
    clearTimeout(debounceTimer);
    const sel = window.getSelection().toString().trim();
    if (!sel) { removePanel(); return; }
    debounceTimer = setTimeout(() => {
      const range = window.getSelection().getRangeAt(0);
      const rect = range.getBoundingClientRect();
      createPanel(sel, rect.right + 10, rect.top);
    }, 150);
  });

  document.addEventListener('mousedown', (e) => {
    if (panel && !panel.contains(e.target)) removePanel();
  });
})();
