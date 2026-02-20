import type { ReadingSession } from '@speed-reader/types';
import { getDatabase } from '../database';

export async function insertSession(session: ReadingSession): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO reading_sessions (id, text_id, wpm, words_read, duration_ms, started_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [session.id, session.textId, session.wpm, session.wordsRead, session.durationMs, session.startedAt],
  );
}

export async function getSessionsForText(textId: string): Promise<ReadingSession[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM reading_sessions WHERE text_id = ? ORDER BY started_at DESC',
    [textId],
  );
  return rows.map((r) => ({
    id: r.id as string,
    textId: r.text_id as string,
    wpm: r.wpm as number,
    wordsRead: r.words_read as number,
    durationMs: r.duration_ms as number,
    startedAt: r.started_at as number,
  }));
}

/** Get total words read and duration for a specific date (YYYY-MM-DD) */
export async function getDailyStats(date: string): Promise<{ wordsRead: number; durationMs: number }> {
  const db = await getDatabase();
  const startOfDay = new Date(date).getTime();
  const endOfDay = startOfDay + 86_400_000;

  const row = await db.getFirstAsync<{ total_words: number; total_duration: number }>(
    `SELECT COALESCE(SUM(words_read), 0) as total_words, COALESCE(SUM(duration_ms), 0) as total_duration
     FROM reading_sessions WHERE started_at >= ? AND started_at < ?`,
    [startOfDay, endOfDay],
  );

  return {
    wordsRead: row?.total_words ?? 0,
    durationMs: row?.total_duration ?? 0,
  };
}
