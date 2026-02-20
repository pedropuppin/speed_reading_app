import type { FastifyPluginAsync } from 'fastify';
import { prisma } from '../index.js';
import type { Text, LibraryItem, UserSettings } from '@speed-reader/types';

export const syncRoutes: FastifyPluginAsync = async (app) => {
  // All sync routes require auth
  app.addHook('preHandler', app.authenticate);

  /** Push local data to server (upsert with last-write-wins) */
  app.post<{
    Body: {
      texts?: Text[];
      libraryItems?: LibraryItem[];
      settings?: Partial<UserSettings>;
      lastSyncAt?: number;
    };
  }>('/push', async (req) => {
    const { userId } = req.user as { userId: string };
    const { texts = [], libraryItems = [], settings } = req.body;

    // Upsert texts
    for (const text of texts) {
      await prisma.syncedText.upsert({
        where: { id_userId: { id: text.id, userId } },
        create: {
          id: text.id,
          userId,
          title: text.title,
          author: text.author,
          wordCount: text.wordCount,
          createdAt: new Date(text.createdAt),
          updatedAt: new Date(text.updatedAt),
        },
        update: {
          title: text.title,
          author: text.author,
          wordCount: text.wordCount,
          updatedAt: new Date(text.updatedAt),
        },
      });
    }

    // Upsert library items
    for (const item of libraryItems) {
      await prisma.syncedLibraryItem.upsert({
        where: { textId_userId: { textId: item.textId, userId } },
        create: {
          id: item.id,
          userId,
          textId: item.textId,
          status: item.status,
          progressWordIndex: item.progressWordIndex,
          progressPct: item.progressPct,
          lastReadAt: new Date(item.lastReadAt),
        },
        update: {
          status: item.status,
          progressWordIndex: item.progressWordIndex,
          progressPct: item.progressPct,
          lastReadAt: new Date(item.lastReadAt),
        },
      });
    }

    // Save settings
    if (settings) {
      await prisma.userSettings.upsert({
        where: { userId },
        create: { userId, data: JSON.stringify(settings) },
        update: { data: JSON.stringify(settings) },
      });
    }

    return { ok: true, syncedAt: Date.now() };
  });

  /** Pull server data newer than lastSyncAt */
  app.get<{
    Querystring: { since?: string };
  }>('/pull', async (req) => {
    const { userId } = req.user as { userId: string };
    const since = req.query.since ? new Date(parseInt(req.query.since)) : new Date(0);

    const [texts, libraryItems, settingsRecord] = await Promise.all([
      prisma.syncedText.findMany({
        where: { userId, updatedAt: { gte: since } },
      }),
      prisma.syncedLibraryItem.findMany({
        where: { userId, lastReadAt: { gte: since } },
      }),
      prisma.userSettings.findUnique({ where: { userId } }),
    ]);

    return {
      texts,
      libraryItems,
      settings: settingsRecord ? JSON.parse(settingsRecord.data) : null,
      pulledAt: Date.now(),
    };
  });
};
