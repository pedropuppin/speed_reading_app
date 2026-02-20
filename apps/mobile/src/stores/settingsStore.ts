import { create } from 'zustand';
import type { UserSettings } from '@speed-reader/types';
import { DEFAULT_SETTINGS } from '@speed-reader/types';
import { getAllSettings, saveAllSettings, setSetting } from '../db/repositories/settings';

interface SettingsStore {
  settings: UserSettings;
  loaded: boolean;
  load: () => Promise<void>;
  update: <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => Promise<void>;
  updateAll: (settings: UserSettings) => Promise<void>;
}

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  loaded: false,

  load: async () => {
    const settings = await getAllSettings();
    set({ settings, loaded: true });
  },

  update: async (key, value) => {
    const settings = { ...get().settings, [key]: value };
    set({ settings });
    await setSetting(key, value);
  },

  updateAll: async (settings) => {
    set({ settings });
    await saveAllSettings(settings);
  },
}));
