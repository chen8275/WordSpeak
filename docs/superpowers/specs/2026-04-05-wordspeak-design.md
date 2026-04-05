# WordSpeak — 划词翻译 + 朗读浏览器插件

## 概述

轻量级浏览器插件（Chrome/Edge），实现鼠标划选网页文本后弹出悬浮翻译面板，支持一键翻译和 TTS 朗读原文/译文。代码极简、无外部依赖、可直接打包运行。

## 核心功能

1. **划词检测**：监听 `mouseup` + `selectionchange`，当用户选中文字时触发
2. **悬浮翻译面板**：随选词出现，固定定位在选区附近，关闭后销毁不污染 DOM
3. **翻译**：调用 Azure Translator REST API v3（key/region 由用户在设置页配置）
4. **语种识别**：调用 Azure `/detect` 端点
5. **TTS 朗读**：Web Speech API（`speechSynthesis`），可朗读原文或译文
6. **快捷键**：`Ctrl+Shift+T` 在当前页触发翻译（使用 `activeTab` 权限）

## 文件结构

```
extension/
├── manifest.json           # 插件配置
├── content.js              # 核心逻辑（划词、面板、翻译、TTS）
├── popup.html              # 设置页（填入 Azure Key、Region）
└── icons/                  # 插件图标（16/48/128 PNG）
```

## 技术细节

### 翻译 API

**端点**：`https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&to=zh-Hans`

**请求**：
```
POST https://api.cognitive.microsofttranslator.com/translate?api-version=3.0
Ocp-Apim-Subscription-Key: <key>
Ocp-Apim-Subscription-Region: <region>
Content-Type: application/json

[{"Text": "hello"}]
```

**响应**：返回翻译结果和检测到的源语种。

### 面板交互流程

1. 用户划词 → `selectionchange` 检测到非空选区
2. 150ms 防抖后显示面板（避免短划词误触发）
3. 面板位置：选区右下角 + 偏移量（10px），检测边缘溢出则翻转到左侧/上方
4. 面板内两个按钮：**翻译**（必选）、**朗读原文**（TTS）
5. 翻译完成后，面板追加：**译文显示**、**朗读译文**按钮
6. 点击页面空白处、ESC、再次划词 → 关闭并销毁面板

### TTS 实现

- 使用 `window.speechSynthesis.speak()`
- 源语种非中文默认用英文 voice；译中文后朗读用 `zh-CN` voice
- 朗读中再次点击停止：`speechSynthesis.cancel()`

### 设置页（popup.html）

- 两个输入框：`Ocp-Apim-Subscription-Key`、`Ocp-Apim-Subscription-Region`
- 保存到 `chrome.storage.local`
- content.js 读取配置后再发起翻译请求

### 权限

```json
{
  "permissions": ["activeTab", "storage"],
  "content_scripts": [{ "matches": ["<all_urls>"], "js": ["content.js"] }]
}
```

## 实现顺序

1. `manifest.json` + `popup.html`（验证插件可加载）
2. `content.js` 基础骨架（划词 + 面板 DOM + 样式内联）
3. 翻译 fetch 调用 + 面板内容渲染
4. TTS 朗读 + 快捷键
5. 图标 + 打包

## 验收标准

- [ ] 划词后 200ms 内显示悬浮面板
- [ ] 面板位置不溢出视口
- [ ] 翻译请求返回译文并显示
- [ ] TTS 可正常朗读原文/译文
- [ ] 关闭面板后面板 DOM 从页面移除
- [ ] 设置页填入 key/region 后翻译可用
- [ ] `Ctrl+Shift+T` 快捷键触发翻译
- [ ] 无任何外部依赖
