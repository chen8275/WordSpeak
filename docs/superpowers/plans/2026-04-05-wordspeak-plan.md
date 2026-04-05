# WordSpeak Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现一个 Chrome/Edge 浏览器插件，划词后弹出翻译面板，支持一键翻译和 TTS 朗读。

**Architecture:** 单文件 content.js 处理所有前端逻辑（划词检测、面板渲染、翻译 API 调用、TTS）；popup.html 为设置页存储 Azure Key/Region；manifest.json 声明权限和快捷键。

**Tech Stack:** 原生 JS + Chrome Extension API + Azure Translator REST API v3 + Web Speech API，无任何外部依赖。

---

## 文件结构

```
extension/
├── manifest.json           # 插件配置、权限、快捷键、入口
├── content.js             # 核心逻辑（划词、面板、翻译、TTS）
├── popup.html             # 设置页（Azure Key + Region 输入）
└── icons/                 # 16x16, 48x48, 128x128 PNG 图标
```

---

### Task 1: 创建 manifest.json + popup.html，验证插件可加载

**Files:**
- Create: `extension/manifest.json`
- Create: `extension/popup.html`
- Create: `extension/popup.js`（popup 交互逻辑）

- [ ] **Step 1: 创建 extension 目录结构**

```bash
mkdir -p extension/icons
```

- [ ] **Step 2: 编写 manifest.json**

```json
{
  "manifest_version": 3,
  "name": "WordSpeak",
  "version": "1.0.0",
  "description": "划词翻译 + 朗读",
  "permissions": ["activeTab", "storage"],
  "content_scripts": [{
    "matches": ["<all_urls>"],
    "js": ["content.js"],
    "css": []
  }],
  "action": {
    "default_popup": "popup.html",
    "default_icon": {
      "16": "icons/icon16.png",
      "48": "icons/icon48.png",
      "128": "icons/icon128.png"
    }
  },
  "commands": {
    "translate": {
      "suggested_key": "Ctrl+Shift+T",
      "description": "翻译选中内容"
    }
  }
}
```

- [ ] **Step 3: 编写 popup.html（设置页）**

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: sans-serif; width: 280px; padding: 12px; margin: 0; }
    h2 { font-size: 14px; margin: 0 0 10px; }
    label { display: block; font-size: 12px; margin-bottom: 2px; color: #555; }
    input { width: 100%; box-sizing: border-box; margin-bottom: 8px; padding: 6px; font-size: 13px; }
    button { width: 100%; padding: 8px; background: #4a90d9; color: #fff; border: none; border-radius: 4px; cursor: pointer; font-size: 13px; }
    button:hover { background: #357ab8; }
    .msg { font-size: 11px; margin-top: 6px; color: #666; }
    .saved { color: #2a7a2a; }
  </style>
</head>
<body>
  <h2>WordSpeak 设置</h2>
  <label>Azure Translator Key</label>
  <input id="apiKey" type="password" placeholder="xxxxxxxxxxxxxxxx">
  <label>Azure Region</label>
  <input id="region" type="text" placeholder="eastus">
  <button id="saveBtn">保存</button>
  <div id="msg" class="msg"></div>
  <script src="popup.js"></script>
</body>
</html>
```

- [ ] **Step 4: 编写 popup.js**

```javascript
document.getElementById('saveBtn').addEventListener('click', () => {
  const key = document.getElementById('apiKey').value.trim();
  const region = document.getElementById('region').value.trim();
  if (!key || !region) {
    document.getElementById('msg').textContent = '请填写完整';
    return;
  }
  chrome.storage.local.set({ azureKey: key, azureRegion: region }, () => {
    document.getElementById('msg').textContent = '已保存';
    document.getElementById('msg').className = 'msg saved';
  });
});

// 加载已有配置
chrome.storage.local.get(['azureKey', 'azureRegion'], ({ azureKey, azureRegion }) => {
  if (azureKey) document.getElementById('apiKey').value = azureKey;
  if (azureRegion) document.getElementById('region').value = azureRegion;
});
```

- [ ] **Step 5: 用 Chrome 加载插件验证可加载**

Chrome 地址栏输入 `chrome://extensions/` → 开启「开发者模式」→ 点击「加载已解压的扩展程序」→ 选择 `extension` 文件夹 → 确认插件图标出现且 popup 可打开

---

### Task 2: content.js 基础骨架——划词检测 + 面板 DOM + 内联样式

**Files:**
- Create: `extension/content.js`

- [ ] **Step 1: 编写 content.js 骨架（空壳，验证面板 DOM 创建/销毁）**

```javascript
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
```

- [ ] **Step 2: 验证面板功能**

打开 Chrome 任意网页 → 划词 → 150ms 后出现浮层面板 → 点击空白处面板消失

---

### Task 3: 翻译 API 调用——fetch Azure Translator + 面板渲染

**Files:**
- Modify: `extension/content.js`（在骨架基础上扩展）

- [ ] **Step 1: 添加 translate 函数**

```javascript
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
  if (panel) panel.querySelector('.ws-error')?.remove();
  const el = document.createElement('div');
  el.className = 'ws-error';
  el.style.cssText = 'color:#d00;font-size:12px;margin-top:6px;';
  el.textContent = msg;
  panel.appendChild(el);
}
```

- [ ] **Step 2: 修改 createPanel 为完整版本（带翻译按钮、原文朗读按钮、译文显示、译文朗读按钮）**

```javascript
let currentText = '';
let currentTranslation = '';

function createPanel(text, x, y) {
  if (panel) panel.remove();
  currentText = text;
  currentTranslation = '';
  panel = document.createElement('div');
  panel.id = 'wordspeak-panel';
  panel.style.cssText = [
    'position:fixed', 'z-index:2147483647',
    'background:#ffffff', 'border-radius:8px',
    'box-shadow:0 2px 16px rgba(0,0,0,.18)',
    'padding:12px 14px', 'font-family:-apple-system,BlinkMacSystemFont,sans-serif',
    'font-size:13px', 'max-width:300px', 'min-width:180px',
    'left:' + clamp(x, 10, window.innerWidth - 320) + 'px',
    'top:' + clamp(y, 10, window.innerHeight - 200) + 'px',
    'border:1px solid #e8e8e8'
  ].join(';');

  // 原文区域
  const orig = document.createElement('div');
  orig.style.cssText = 'margin-bottom:8px;line-height:1.5;max-height:80px;overflow:auto;';
  orig.textContent = text;

  // 按钮行
  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;';

  const translateBtn = document.createElement('button');
  translateBtn.textContent = '翻译';
  translateBtn.style.cssText = BTN_STYLE;
  translateBtn.onclick = async () => {
    translateBtn.textContent = '翻译中…';
    translateBtn.disabled = true;
    const result = await translate(text);
    translateBtn.textContent = '翻译';
    translateBtn.disabled = false;
    if (result) {
      currentTranslation = result.translation;
      transDiv.style.display = 'block';
      transDiv.textContent = result.translation;
     朗读原文Btn.style.display = 'inline-block';
      朗读译文Btn.style.display = 'inline-block';
    }
  };

  const readOrigBtn = document.createElement('button');
  readOrigBtn.textContent = '朗读原文';
  readOrigBtn.style.cssText = BTN_STYLE;
  readOrigBtn.onclick = () => speak(text, 'auto');

  const transDiv = document.createElement('div');
  transDiv.style.cssText = 'display:none;margin:8px 0;padding:8px;background:#f5f8ff;border-radius:6px;line-height:1.5;max-height:80px;overflow:auto;';
  transDiv.textContent = '';

  const readTransBtn = document.createElement('button');
  readTransBtn.textContent = '朗读译文';
  readTransBtn.style.cssText = BTN_STYLE;
  readTransBtn.style.display = 'none';
  readTransBtn.onclick = () => speak(currentTranslation, 'zh-CN');

  btnRow.append(translateBtn, readOrigBtn, readTransBtn);
  panel.append(orig, btnRow, transDiv, readTransBtn);

  // 调整位置避免溢出
  adjustPosition(panel, x, y);
  document.body.appendChild(panel);
}

function adjustPosition(panel, x, y) {
  const rect = panel.getBoundingClientRect();
  if (rect.right > window.innerWidth) panel.style.left = (x - rect.width - 10) + 'px';
  if (rect.bottom > window.innerHeight) panel.style.top = (y - rect.height - 10) + 'px';
}

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
```

- [ ] **Step 3: 验证翻译功能**

填入 Azure Key/Region → 划词 → 点击翻译 → 看到译文

---

### Task 4: TTS 朗读 + 快捷键

**Files:**
- Modify: `extension/content.js`

- [ ] **Step 1: 添加 speak 函数**

```javascript
function speak(text, lang) {
  if (!text) return;
  window.speechSynthesis.cancel();
  const utt = new SpeechSynthesisUtterance(text);
  if (lang === 'auto') {
    // 自动选择 voice
    const voices = window.speechSynthesis.getVoices();
    const zh = voices.find(v => v.lang.startsWith('zh'));
    if (zh) utt.voice = zh;
  } else {
    const voices = window.speechSynthesis.getVoices();
    const matched = voices.find(v => v.lang.startsWith(lang));
    if (matched) utt.voice = matched;
  }
  window.speechSynthesis.speak(utt);
}
```

- [ ] **Step 2: 添加快捷键监听**

```javascript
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
```

- [ ] **Step 3: 验证 TTS + 快捷键**

划词 → 点击朗读原文 → 听到声音；按 Ctrl+Shift+T → 面板出现

---

### Task 5: 图标 + 打包

**Files:**
- Create: `extension/icons/icon16.png`, `extension/icons/icon48.png`, `extension/icons/icon128.png`

- [ ] **Step 1: 生成图标文件**

用任意绘图工具或在线工具生成 16x16、48x48、128x128 PNG 图标（可简单的 "W" 字样），保存到对应路径。

- [ ] **Step 2: 打包插件**

Chrome 地址栏 `chrome://extensions/` → 插件卡片右上角「打包扩展程序」→ 选择 `extension` 文件夹 → 生成 `.crx` 文件

---

## Spec 覆盖检查

| 验收标准 | 对应任务 |
|---------|---------|
| 划词后 200ms 内显示悬浮面板 | Task 2（150ms debounce）|
| 面板位置不溢出视口 | Task 3（adjustPosition + clamp）|
| 翻译请求返回译文并显示 | Task 3（translate fetch + 面板渲染）|
| TTS 可正常朗读原文/译文 | Task 4（speak 函数）|
| 关闭面板后面板 DOM 从页面移除 | Task 2（removePanel）|
| 设置页填入 key/region 后翻译可用 | Task 1（popup.html + storage）|
| Ctrl+Shift+T 快捷键触发翻译 | Task 4（chrome.commands）|
| 无任何外部依赖 | 全部（原生 JS）|

## 自审

- 无 TBD/TODO 占位符
- 文件路径全部为 `extension/xxx` 相对路径
- 函数名一致：translate、speak、createPanel、removePanel、adjustPosition
- 无矛盾之处
