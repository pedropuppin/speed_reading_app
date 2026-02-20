import type { UserSettings } from '@speed-reader/types';
import { DEFAULT_SETTINGS } from '@speed-reader/types';
import { getDatabase } from '../database';

export async function getSetting<K extends keyof UserSettings>(key: K): Promise<UserSettings[K]> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM user_settings WHERE key = ?',
    [key],
  );
  if (!row) return DEFAULT_SETTINGS[key];
  return JSON.parse(row.value) as UserSettings[K];
}

export async function setSetting<K extends keyof UserSettings>(key: K, value: UserSettings[K]): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO user_settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [key, JSON.stringify(value)],
  );
}

export async function getAllSettings(): Promise<UserSettings> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ key: string; value: string }>(
    'SELECT key, value FROM user_settings',
  );

  const settings: UserSettings = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    const key = row.key as keyof UserSettings;
    if (key in DEFAULT_SETTINGS) {
      (settings as unknown as Record<string, unknown>)[key] = JSON.parse(row.value);
    }
  }
  return settings;
}

export async function saveAllSettings(settings: UserSettings): Promise<void> {
  const db = await getDatabase();
  const entries = Object.entries(settings) as [keyof UserSettings, unknown][];
  for (const [key, value] of entries) {
    await db.runAsync(
      `INSERT INTO user_settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [key, JSON.stringify(value)],
    );
  }
}
