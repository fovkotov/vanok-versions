const statusLine = document.querySelector('#status');
const root = new URL('./', document.currentScript.src);

async function openVersion() {
  if (!('serviceWorker' in navigator)) {
    throw new Error('Включите поддержку service workers, чтобы открыть архивную версию.');
  }
  const scriptURL = new URL('viewer-sw.js', root).href;
  const reloadKey = 'vanok:archive-reload:' + location.pathname;
  if (sessionStorage.getItem(reloadKey)) {
    sessionStorage.removeItem(reloadKey);
    throw new Error('Архивная версия не загрузилась. Обновите страницу для повторной попытки.');
  }
  const controlled = new Promise((resolve) => {
    navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true });
  });
  await navigator.serviceWorker.register(scriptURL, { scope: root.pathname });
  if (navigator.serviceWorker.controller?.scriptURL !== scriptURL) await controlled;
  sessionStorage.setItem(reloadKey, '1');
  location.reload();
}

openVersion().catch((error) => {
  statusLine.textContent = error.message;
});
