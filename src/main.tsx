import React from 'react';
import { createRoot } from 'react-dom/client';
// Be Vietnam Pro is bundled with the app (offline): drawn for Vietnamese, so stacked
// diacritics stay clear at small sizes. Only the weights the UI uses.
import '@fontsource/be-vietnam-pro/vietnamese-400.css';
import '@fontsource/be-vietnam-pro/latin-400.css';
import '@fontsource/be-vietnam-pro/vietnamese-500.css';
import '@fontsource/be-vietnam-pro/latin-500.css';
import '@fontsource/be-vietnam-pro/vietnamese-600.css';
import '@fontsource/be-vietnam-pro/latin-600.css';
import '@fontsource/be-vietnam-pro/vietnamese-700.css';
import '@fontsource/be-vietnam-pro/latin-700.css';
import App from './App';
import './styles.css';

// Lets the stylesheet make room for the macOS window buttons.
document.documentElement.dataset.platform = window.pad.platform;

const RECOVERY_KEY = 'pad-recoveries';

/**
 * An unexpected render error would otherwise leave the transparent pet window empty for
 * good. Reload the window instead, at most a few times a minute.
 */
class Recover extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error(error);
    const now = Date.now();
    const recent = (JSON.parse(sessionStorage.getItem(RECOVERY_KEY) ?? '[]') as number[]).filter(
      (time) => now - time < 60000,
    );
    if (recent.length >= 3) return;
    sessionStorage.setItem(RECOVERY_KEY, JSON.stringify([...recent, now]));
    setTimeout(() => location.reload(), 800);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Recover>
      <App />
    </Recover>
  </React.StrictMode>,
);
