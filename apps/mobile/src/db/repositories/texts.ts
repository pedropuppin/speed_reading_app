import type { Text } from '@speed-reader/types';
import { getDatabase } from '../database';

function rowToText(row: Record<string, unknown>): Text {
  return {
    id: row.id as string,
    title: row.title as string,
    author: row.author as string,
    coverUri: (row.cover_uri as string | null) ?? undefined,
    content: row.content as string,
    wordCount: row.word_count as number,
    createdAt: row.created_at as number,
    updatedAt: row.updated_at as number,
  };
}

export async function insertText(text: Omit<Text, 'createdAt' | 'updatedAt'> & { id: string }): Promise<Text> {
  const db = await getDatabase();
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO texts (id, title, author, cover_uri, content, word_count, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [text.id, text.title, text.author, text.coverUri ?? null, text.content, text.wordCount, now, now],
  );
  return { ...text, createdAt: now, updatedAt: now };
}

export async function getTextById(id: string): Promise<Text | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<Record<string, unknown>>(
    'SELECT * FROM texts WHERE id = ?',
    [id],
  );
  return row ? rowToText(row) : null;
}

export async function getAllTexts(): Promise<Text[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM texts ORDER BY created_at DESC',
  );
  return rows.map(rowToText);
}

export async function updateTextCover(id: string, coverUri: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE texts SET cover_uri = ?, updated_at = ? WHERE id = ?',
    [coverUri, Date.now(), id],
  );
}

export async function deleteText(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM texts WHERE id = ?', [id]);
}
