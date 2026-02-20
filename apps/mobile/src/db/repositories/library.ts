import type { LibraryItem, LibraryStatus } from '@speed-reader/types';
import { getDatabase } from '../database';

function rowToItem(row: Record<string, unknown>): LibraryItem {
  return {
    id: row.id as string,
    textId: row.text_id as string,
    status: row.status as LibraryStatus,
    progressWordIndex: row.progress_word_index as number,
    progressPct: row.progress_pct as number,
    lastReadAt: row.last_read_at as number,
  };
}

export async function upsertLibraryItem(item: LibraryItem): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO library_items (id, text_id, status, progress_word_index, progress_pct, last_read_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       status = excluded.status,
       progress_word_index = excluded.progress_word_index,
       progress_pct = excluded.progress_pct,
       last_read_at = excluded.last_read_at`,
    [item.id, item.textId, item.status, item.progressWordIndex, item.progressPct, item.lastReadAt],
  );
}

export async function getLibraryItemByTextId(textId: string): Promise<LibraryItem | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<Record<string, unknown>>(
    'SELECT * FROM library_items WHERE text_id = ?',
    [textId],
  );
  return row ? rowToItem(row) : null;
}

export async function getLibraryItemsByStatus(status: LibraryStatus): Promise<LibraryItem[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM library_items WHERE status = ? ORDER BY last_read_at DESC',
    [status],
  );
  return rows.map(rowToItem);
}

export async function getAllLibraryItems(): Promise<LibraryItem[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM library_items ORDER BY last_read_at DESC',
  );
  return rows.map(rowToItem);
}

export async function updateProgress(
  textId: string,
  wordIndex: number,
  pct: number,
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE library_items SET progress_word_index = ?, progress_pct = ?, last_read_at = ?,
     status = CASE WHEN status = 'recent' THEN 'in_progress' ELSE status END
     WHERE text_id = ?`,
    [wordIndex, pct, Date.now(), textId],
  );
}

export async function toggleFavorite(textId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE library_items SET status = CASE WHEN status = 'favorite' THEN 'in_progress' ELSE 'favorite' END
     WHERE text_id = ?`,
    [textId],
  );
}

export async function deleteLibraryItem(textId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM library_items WHERE text_id = ?', [textId]);
}
