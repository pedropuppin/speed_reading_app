import Fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import { PrismaClient } from '@prisma/client';
import authPlugin from './plugins/auth.js';
import { authRoutes } from './routes/auth.js';
import { syncRoutes } from './routes/sync.js';

const app = Fastify({ logger: true });
export const prisma = new PrismaClient();

async function start() {
  // Plugins
  await app.register(cors, { origin: true });
  await app.register(jwt, {
    secret: process.env.JWT_SECRET ?? 'change-me-in-production',
  });
  await app.register(authPlugin);

  // Routes
  await app.register(authRoutes, { prefix: '/auth' });
  await app.register(syncRoutes, { prefix: '/sync' });

  // Health
  app.get('/health', async () => ({ ok: true, ts: Date.now() }));

  const port = parseInt(process.env.PORT ?? '3001', 10);
  await app.listen({ port, host: '0.0.0.0' });
  console.log(`API running on http://localhost:${port}`);
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
