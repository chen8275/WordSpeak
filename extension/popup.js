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
