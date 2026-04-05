# WordSpeak 划词翻译 + 朗读

轻量级浏览器插件，划词后弹出翻译面板，支持一键翻译和 TTS 朗读原文/译文。

## 功能

- **划词翻译**：鼠标选中网页文本 → 弹出翻译面板 → 点击翻译
- **TTS 朗读**：朗读原文 / 朗读译文
- **快捷键**：`Ctrl+Shift+T` 快速触发翻译面板
- **语种识别**：自动检测源语言，译文固定简体中文
- **无依赖**：纯原生 JS，无任何外部库

## 安装

1. Chrome 地址栏输入 `chrome://extensions/`
2. 右上角开启 **「开发者模式」**
3. 点击 **「加载已解压的扩展程序」**
4. 选择本文件夹 `extension`
5. 在扩展页面点击插件图标，填写 Azure Key 和 Region，保存

## 配置

需要 Azure Translator 资源：

1. [Azure 门户](https://portal.azure.com) → 创建 Translator 资源
2. 获取 **Key** 和 **区域**（如 `eastus`）
3. 点击插件图标 → 填入 Key 和 Region → 保存

 Translator 有免费额度（50 万字/月）。

## 使用

- **划词**：在任意网页选中文字，150ms 后出现翻译面板
- **翻译**：点击「翻译」按钮获取译文
- **朗读**：点击「朗读原文」或「朗读译文」
- **关闭**：点击面板外部、再次划词、或按 ESC
- **快捷键**：`Ctrl+Shift+T` 快速调出已选中文本的翻译面板

## 文件结构

```
extension/
├── manifest.json    # 插件配置
├── content.js      # 核心逻辑（划词、面板、翻译、TTS）
├── popup.html     # 设置页
├── popup.js       # 设置页逻辑
└── icons/        # 插件图标
```

## 技术

- **翻译 API**：Azure Translator REST API v3
- **TTS**：Web Speech API（`speechSynthesis`）
- **权限**：`activeTab`、`storage`（仅存 Key，无其他权限）
