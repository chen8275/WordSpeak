(function () {
  let panel = null;
  let debounceTimer = null;
  let currentText = '';
  let currentTranslation = '';

  const BTN_STYLE = 'display:inline-block;padding:4px 10px;margin-right:6px;border:1px solid #ddd;border-radius:4px;background:#f5f5f5;cursor:pointer;font-size:12px;';

  function clamp(val, min, max) {
    return Math.min(Math.max(val, min), max);
  }

  function adjustPosition() {
    const rect = panel.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pw = rect.width;
    const ph = rect.height;

    let left = parseInt(panel.style.left, 10);
    let top = parseInt(panel.style.top, 10);

    if (left + pw > vw - 10) left = clamp(vw - pw - 10, 10, vw);
    if (top + ph > vh - 10) top = clamp(vh - ph - 10, 10, vh);

    panel.style.left = left + 'px';
    panel.style.top = top + 'px';
  }

  function speak(text, lang) {
    if (!text) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang = lang;
    window.speechSynthesis.speak(utt);
  }

  async function translate(text) {
    const { azureKey, azureRegion } = await chrome.storage.local.get(['azureKey', 'azureRegion']);
    if (!azureKey || !azureRegion) {
      showError('请先在设置页配置 Azure Key');
      return null;
    }
    const url = 'https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&to=zh-Hans';
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': azureKey,
        'Ocp-Apim-Subscription-Region': azureRegion,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify([{ Text: text }])
    });
    if (!res.ok) { showError('翻译失败: ' + res.status); return null; }
    const data = await res.json();
    return {
      translation: data[0].translations[0].text,
      detectedLang: data[0].detectedLanguage?.language || 'unk'
    };
  }

  function showError(msg) {
    panel.querySelector('.ws-error')?.remove();
    const el = document.createElement('div');
    el.className = 'ws-error';
    el.style.cssText = 'color:#d00;font-size:12px;margin-top:6px;';
    el.textContent = msg;
    panel.appendChild(el);
  }

  function createPanel(text, x, y) {
    if (panel) panel.remove();
    currentText = text;
    currentTranslation = '';

    panel = document.createElement('div');
    panel.id = 'wordspeak-panel';
    panel.style.cssText = [
      'position:fixed', 'z-index:2147483647',
      'background:#fff', 'border-radius:8px',
      'box-shadow:0 2px 12px rgba(0,0,0,.15)',
      'padding:10px 14px', 'font-family:sans-serif',
      'font-size:13px', 'max-width:280px',
      'left:' + x + 'px', 'top:' + y + 'px',
      'border:1px solid #e0e0e0'
    ].join(';');

    const orig = document.createElement('div');
    orig.style.cssText = 'margin-bottom:8px;color:#333;word-break:break-all;';
    orig.textContent = text;

    const btnRow = document.createElement('div');

    const translateBtn = document.createElement('button');
    translateBtn.textContent = '翻译';
    translateBtn.style.cssText = BTN_STYLE;
    translateBtn.addEventListener('click', async () => {
      panel.querySelector('.ws-error')?.remove();
      const result = await translate(currentText);
      if (result) {
        currentTranslation = result.translation;
        transDiv.style.display = 'block';
        transDiv.textContent = currentTranslation;
        readTransBtn.style.display = 'inline-block';
      }
    });

    const readOrigBtn = document.createElement('button');
    readOrigBtn.textContent = '朗读原文';
    readOrigBtn.style.cssText = BTN_STYLE;
    readOrigBtn.addEventListener('click', () => speak(currentText, 'auto'));

    btnRow.append(translateBtn, readOrigBtn);

    const transDiv = document.createElement('div');
    transDiv.style.cssText = 'margin-top:8px;padding:6px 8px;background:#f0f7ff;border-radius:4px;color:#1a1a1a;word-break:break-all;display:none;';
    transDiv.textContent = '';

    const readTransBtn = document.createElement('button');
    readTransBtn.textContent = '朗读译文';
    readTransBtn.style.cssText = BTN_STYLE + 'display:none;';
    readTransBtn.addEventListener('click', () => speak(currentTranslation, 'zh-CN'));

    panel.append(orig, btnRow, transDiv, readTransBtn);

    adjustPosition();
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

  chrome.commands.onCommand.addListener((cmd) => {
    if (cmd === 'translate') {
      const sel = window.getSelection().toString().trim();
      if (sel) {
        clearTimeout(debounceTimer);
        const range = window.getSelection().getRangeAt(0);
        const rect = range.getBoundingClientRect();
        createPanel(sel, rect.right + 10, rect.top);
      }
    }
  });
})();
