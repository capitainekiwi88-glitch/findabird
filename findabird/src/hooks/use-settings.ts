import { useState } from 'react';

import type { Settings } from '@/lib/data/types';
import { getSettings, saveSettings } from '@/lib/data/user-data';

// Donne les réglages à un écran, et une fonction pour en changer un ou plusieurs.
export function useSettings() {
  const [settings, setSettings] = useState(getSettings);

  function update(changes: Partial<Settings>) {
    const next = { ...settings, ...changes };
    setSettings(next); // l'écran se redessine tout de suite
    saveSettings(next); // enregistrement local, puis envoi quand il y a du réseau
  }

  return { settings, update };
}
