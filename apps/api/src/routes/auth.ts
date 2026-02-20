import type { FastifyPluginAsync } from 'fastify';
import bcrypt from 'bcryptjs';
import { prisma } from '../index.js';

export const authRoutes: FastifyPluginAsync = async (app) => {
  // POST /auth/register
  app.post<{
    Body: { email: string; password: string; name?: string };
  }>('/register', async (req, reply) => {
    const { email, password, name } = req.body;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return reply.status(409).send({ error: 'Email already registered' });

    const hash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { email, passwordHash: hash, name: name ?? '' },
    });

    const token = app.jwt.sign({ userId: user.id, email: user.email });
    return { token, userId: user.id };
  });

  // POST /auth/login
  app.post<{
    Body: { email: string; password: string };
  }>('/login', async (req, reply) => {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return reply.status(401).send({ error: 'Invalid credentials' });

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return reply.status(401).send({ error: 'Invalid credentials' });

    const token = app.jwt.sign({ userId: user.id, email: user.email });
    return { token, userId: user.id };
  });

  // GET /auth/me  (authenticated)
  app.get('/me', {
    preHandler: [app.authenticate],
  }, async (req) => {
    const { userId } = req.user as { userId: string };
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, createdAt: true },
    });
    return user;
  });
};
