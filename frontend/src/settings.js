import { useEffect, useState } from 'react';

// FoodStruct settings: ek hi jagah se saari preferences.
// DSA Mode ka default:
// - Local development (npm run dev) mein ON, taake viva/demo mein DSA dikhe.
// - Production/deploy build mein OFF, taake public website par DSA cheezein
//   show na hon. Deploy par ON karna ho to VITE_DSA_MODE=true set kar do.
// User ka button se kiya gaya ON/OFF hamesha default se upar rehta hai.
const KEY = 'foodstruct-settings';
const EVENT = 'foodstruct-settings-changed';

export function defaultDsaMode() {
  if (import.meta.env.VITE_DSA_MODE === 'true') return true;
  if (import.meta.env.VITE_DSA_MODE === 'false') return false;
  return !import.meta.env.PROD;
}

export function getSettings() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}

export function isDsaModeOn() {
  const saved = getSettings().dsaMode;
  return typeof saved === 'boolean' ? saved : defaultDsaMode();
}

export function setSetting(key, value) {
  const next = { ...getSettings(), [key]: value };
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent(EVENT, { detail: next }));
  return next;
}

export function toggleDsaMode() {
  return setSetting('dsaMode', !isDsaModeOn());
}

// React hook: DSA Mode ON/OFF live sunta hai, button dabate hi poori
// website (nav, badges, Engine Room) update ho jati hai.
export function useDsaMode() {
  const [on, setOn] = useState(isDsaModeOn);
  useEffect(() => {
    const handler = () => setOn(isDsaModeOn());
    window.addEventListener(EVENT, handler);
    window.addEventListener('storage', handler);
    return () => {
      window.removeEventListener(EVENT, handler);
      window.removeEventListener('storage', handler);
    };
  }, []);
  return on;
}
