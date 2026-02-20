import { create } from 'zustand';
import type { Text, LibraryItem, LibraryStatus } from '@speed-reader/types';
import { getAllTexts, getTextById, deleteText } from '../db/repositories/texts';
import {
  getAllLibraryItems,
  getLibraryItemsByStatus,
  upsertLibraryItem,
  updateProgress,
  toggleFavorite,
  deleteLibraryItem,
} from '../db/repositories/library';

interface LibraryEntry {
  text: Text;
  item: LibraryItem;
}

interface LibraryStore {
  entries: LibraryEntry[];
  loaded: boolean;
  load: () => Promise<void>;
  addEntry: (text: Text, item: LibraryItem) => Promise<void>;
  removeEntry: (textId: string) => Promise<void>;
  updateProgress: (textId: string, wordIndex: number, totalWords: number) => Promise<void>;
  toggleFavorite: (textId: string) => Promise<void>;
  getEntriesByStatus: (status: LibraryStatus) => LibraryEntry[];
  getEntryByTextId: (textId: string) => LibraryEntry | undefined;
}

export const useLibraryStore = create<LibraryStore>((set, get) => ({
  entries: [],
  loaded: false,

  load: async () => {
    const [texts, items] = await Promise.all([getAllTexts(), getAllLibraryItems()]);
    const itemMap = new Map(items.map((i) => [i.textId, i]));
    const entries: LibraryEntry[] = texts
      .map((text) => ({ text, item: itemMap.get(text.id)! }))
      .filter((e) => e.item);
    set({ entries, loaded: true });
  },

  addEntry: async (text, item) => {
    set((state) => ({
      entries: [{ text, item }, ...state.entries.filter((e) => e.text.id !== text.id)],
    }));
    await upsertLibraryItem(item);
  },

  removeEntry: async (textId) => {
    set((state) => ({ entries: state.entries.filter((e) => e.text.id !== textId) }));
    await deleteLibraryItem(textId);
    await deleteText(textId);
  },

  updateProgress: async (textId, wordIndex, totalWords) => {
    const pct = totalWords > 0 ? wordIndex / totalWords : 0;
    set((state) => ({
      entries: state.entries.map((e) =>
        e.text.id === textId
          ? {
              ...e,
              item: { ...e.item, progressWordIndex: wordIndex, progressPct: pct, lastReadAt: Date.now() },
            }
          : e,
      ),
    }));
    await updateProgress(textId, wordIndex, pct);
  },

  toggleFavorite: async (textId) => {
    set((state) => ({
      entries: state.entries.map((e) =>
        e.text.id === textId
          ? {
              ...e,
              item: {
                ...e.item,
                status: e.item.status === 'favorite' ? 'in_progress' : 'favorite',
              },
            }
          : e,
      ),
    }));
    await toggleFavorite(textId);
  },

  getEntriesByStatus: (status) =>
    get().entries.filter((e) => e.item.status === status),

  getEntryByTextId: (textId) =>
    get().entries.find((e) => e.text.id === textId),
}));
