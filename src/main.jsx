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

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
