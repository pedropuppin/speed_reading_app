# CLAUDE.md — `apps/api`

Reference for working on the Fastify sync backend. Keep this updated whenever endpoints, DB schema, auth model, or deployment approach change.

---

## Status

Phase 6 (sync) is **scaffolded but not wired to the mobile UI**. The API routes exist and compile. The mobile app does not yet have a login screen or sync trigger. When implementing the UI side, add a sync store in `apps/mobile/src/stores/syncStore.ts`.

---

## Stack

| | |
|---|---|
| Framework | Fastify 4 |
| Language | TypeScript (compiled with `tsc`, run with `tsx` in dev) |
| ORM | Prisma 5 |
| Database | PostgreSQL |
| Auth | JWT via `@fastify/jwt` + bcrypt |
| Plugin system | `fastify-plugin` (`fp()`) for decorators |

---

## File Map

```
src/
├── index.ts           Server bootstrap — registers plugins and routes
├── plugins/
│   └── auth.ts        Adds app.authenticate decorator (JWT verification)
└── routes/
    ├── auth.ts        POST /auth/register, POST /auth/login, GET /auth/me
    └── sync.ts        POST /sync/push, GET /sync/pull
prisma/
└── schema.prisma      PostgreSQL schema
.env.example           Required environment variables
```

---

## Environment Variables

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_SECRET` | Yes | Must be long and random in production |
| `PORT` | No | Defaults to `3001` |

---

## Auth Model

- Passwords hashed with bcrypt (cost factor 12)
- JWT payload: `{ userId: string, email: string }`
- Token has no expiry set (add `expiresIn` to `app.jwt.sign()` for production)
- The `app.authenticate` decorator is registered by `src/plugins/auth.ts` using `fastify-plugin` — this makes it available to all encapsulated scopes

---

## Database Schema

### Key design decisions

- `SyncedText` does **not** store `content` — only metadata. Full text lives on-device only.
- `SyncedLibraryItem` is unique on `(textId, userId)` — one progress record per user per text
- `UserSettings.data` is a JSON string — no individual columns for each setting key (avoids migrations when settings change)

### Running migrations

```bash
# Create and apply a new migration
pnpm db:migrate   # runs: prisma migrate dev

# Regenerate Prisma client after schema change
pnpm db:generate  # runs: prisma generate
```

**Always run `pnpm db:generate` after editing `schema.prisma`**, then rebuild (`pnpm build`) before running the server.

---

## Sync Strategy (Last-Write-Wins)

```
Client → POST /sync/push  (sends all local entities with updatedAt)
       Server upserts — newer updatedAt wins

Client ← GET /sync/pull?since=<lastSyncAt>
       Server returns only entities updated after lastSyncAt
```

This is a simple MVP strategy. It does not handle:
- Conflict resolution (edit on device A and device B while offline)
- Partial failure (push succeeded, pull failed)
- Deleted records (no soft-delete / tombstone mechanism)

When improving sync, consider adding a `deletedAt` column for soft deletes, and a proper conflict resolution strategy (e.g. CRDTs or user-facing merge UI).

---

## Adding a New Endpoint

1. Add route handler in the relevant file under `src/routes/` (or create a new file)
2. Register the route file in `src/index.ts` with `app.register(myRoutes, { prefix: '/prefix' })`
3. If the route needs auth, add `preHandler: [app.authenticate]` to the route options or `app.addHook('preHandler', app.authenticate)` at the plugin level
4. Update `prisma/schema.prisma` if new tables or columns are needed
5. Run `pnpm db:migrate` + `pnpm db:generate`
6. Update this file and `apps/api/README.md`

---

## Prisma Client Import

```ts
import { prisma } from '../index.js';   // singleton exported from src/index.ts
```

The `PrismaClient` instance is created once in `index.ts` and exported. Do not create additional instances.

---

## TypeScript Notes

- `module: "CommonJS"` in `tsconfig.json` — Fastify on Node runs as CJS
- `moduleResolution: "node"` — not bundler
- When importing from within the project, use `.js` extensions (CJS interop with TypeScript)

---

## Deployment Checklist

1. Set `DATABASE_URL` and `JWT_SECRET` on the host
2. Run `pnpm db:migrate` against the production database
3. Run `pnpm build` → `pnpm start` (or use `node dist/index.js`)
4. Add a JWT expiry time (`expiresIn: '7d'`) for production
5. Set up HTTPS in front of the server (reverse proxy — Caddy, nginx, etc.)
6. Consider rate-limiting `/auth/login` and `/auth/register`

---

## When to Update This File

- New endpoint added or removed
- Auth mechanism changes (e.g. adding refresh tokens)
- Prisma schema changes
- Sync strategy changes
- New environment variable required
- Deployment approach changes
