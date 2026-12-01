window.addEventListener('error', (event) => {
  const detail = event.error?.stack || event.error?.message || '';
  if (!detail && (!event.message || event.message === 'Script error.')) {
    return;
  }
  document.body.innerHTML = `<pre style="padding:16px;color:#b91c1c;background:#fef2f2;white-space:pre-wrap;">Erreur JS : ${detail || event.message}\n${event.filename || ''}:${event.lineno || ''}</pre>`;
});

window.addEventListener('unhandledrejection', (event) => {
  const detail = event.reason?.stack || event.reason?.message || event.reason || '';
  if (!detail) return;
  document.body.innerHTML = `<pre style="padding:16px;color:#b91c1c;background:#fef2f2;white-space:pre-wrap;">Promise rejetée : ${detail}</pre>`;
});

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';


if (typeof window !== "undefined" && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").then(async (reg) => {
      try {
        if ("periodicSync" in reg) {
          const status = await navigator.permissions?.query?.({ name: "periodic-background-sync" }).catch(() => null);
          if (!status || status.state === "granted") {
            await reg.periodicSync.register("sera401-check-data", { minInterval: 15 * 60 * 1000 });
          }
        }
      } catch (_) {}
    }).catch(() => {});
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
