import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { STORAGE_KEY, parsePlannerData } from './data/planner';
import './styles.css';

const restoreLegacyDesktopData = async (): Promise<void> => {
  if (!window.coveDesktop || localStorage.getItem(STORAGE_KEY) !== null) return;
  const raw = await window.coveDesktop.readInitialData();
  if (raw) {
    parsePlannerData(raw); // Same schema guard as the existing local-storage loader.
    localStorage.setItem(STORAGE_KEY, raw);
  }
};

const start = async (): Promise<void> => {
  // Import before rendering, so React's first autosave cannot overwrite preserved data.
  await restoreLegacyDesktopData();
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode><App /></React.StrictMode>,
  );
};

void start().catch((error: unknown) => {
  // A missing export must not make an otherwise usable offline app inaccessible.
  console.warn('Cove could not read an earlier desktop export.', error);
  ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
});
