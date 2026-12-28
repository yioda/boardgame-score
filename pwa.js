if ('serviceWorker' in navigator && window.isSecureContext) {
  const root = new URL('./', document.currentScript.src);
  window.addEventListener('load', async () => {
    const status = document.getElementById('offline-status');
    try {
      await navigator.serviceWorker.register(new URL('sw.js', root), { scope: root.pathname });
      await navigator.serviceWorker.ready;
      if (status) status.textContent = '離線已準備完成。可用 Safari「分享 → 加入主畫面」安裝。';
    } catch (error) {
      if (status) status.textContent = '離線準備失敗，請連網後重新開啟。';
      console.error('Service worker registration failed:', error);
    }
  });
}
