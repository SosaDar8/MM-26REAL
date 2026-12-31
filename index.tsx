import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';

const showBootFallback = (message: string) => {
  const rootEl = document.getElementById('root');
  if (!rootEl || rootEl.childElementCount > 0) return;

  const wrap = document.createElement('div');
  wrap.style.cssText =
    'position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#0a0a0c;color:#f8fafc;font-family:monospace;padding:24px;text-align:center;gap:14px;';

  const title = document.createElement('div');
  title.textContent = "MARCH MADNESS '26 — RECOVERY MODE";
  title.style.cssText = 'color:#facc15;font-weight:bold;font-size:18px;letter-spacing:0.08em;';

  const detail = document.createElement('div');
  detail.textContent = message || 'A startup error prevented the game screen from loading.';
  detail.style.cssText =
    'color:#cbd5e1;font-size:12px;max-width:520px;background:#111827;border:1px solid #ef4444;padding:10px 14px;word-break:break-word;';

  const btn = document.createElement('button');
  btn.textContent = 'RELOAD GAME';
  btn.style.cssText =
    'background:#facc15;color:#09090b;font-weight:bold;padding:10px 20px;border:none;cursor:pointer;font-family:monospace;font-size:13px;';
  btn.addEventListener('click', () => window.location.reload());

  wrap.appendChild(title);
  wrap.appendChild(detail);
  wrap.appendChild(btn);
  rootEl.appendChild(wrap);
};

window.addEventListener('error', (event) => {
  showBootFallback(event.error?.message || event.message);
});

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

try {
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <React.StrictMode>
      <ErrorBoundary>
          <App />
      </ErrorBoundary>
    </React.StrictMode>
  );
} catch (err) {
  showBootFallback(err instanceof Error ? err.message : String(err));
}