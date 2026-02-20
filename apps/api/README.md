# `apps/api` — Fastify Backend

Optional cloud sync API. Users who create an account can sync their texts, library progress, and settings across devices. The app works fully **offline** without this service — it is only needed for cross-device sync.

---

## Stack

| Layer | Technology |
|---|---|
| Framework | Fastify 4 + TypeScript |
| ORM | Prisma |
| Database | PostgreSQL |
| Auth | JWT (`@fastify/jwt`) + bcrypt |
| Dev runner | `tsx --watch` |

---

## Running

### Prerequisites

- PostgreSQL running locally (or a remote URL)
- `.env` file configured (see below)

### Setup

```bash
# Copy the example env file
cp .env.example .env
# Edit .env — fill in DATABASE_URL and JWT_SECRET

# Generate Prisma client
pnpm db:generate

# Run migrations
pnpm db:migrate

# Start dev server (with hot-reload)
pnpm dev
```

The server starts on `http://localhost:3001` by default.

---

## Environment Variables

| Variable | Description | Example |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:pass@localhost:5432/speed_reader` |
| `JWT_SECRET` | Secret key for JWT signing | any long random string |
| `PORT` | HTTP port (default 3001) | `3001` |

---

## API Endpoints

All sync endpoints require a `Bearer <token>` header.

### Auth

| Method | Path | Body | Response |
|---|---|---|---|
| `POST` | `/auth/register` | `{ email, password, name? }` | `{ token, userId }` |
| `POST` | `/auth/login` | `{ email, password }` | `{ token, userId }` |
| `GET` | `/auth/me` | — | `{ id, email, name, createdAt }` |

### Sync

| Method | Path | Description |
|---|---|---|
| `POST` | `/sync/push` | Upload local data to server |
| `GET` | `/sync/pull?since=<timestamp>` | Download data updated after timestamp |

#### `POST /sync/push` body

```json
{
  "texts": [ ...Text[] ],
  "libraryItems": [ ...LibraryItem[] ],
  "settings": { ...Partial<UserSettings> },
  "lastSyncAt": 1700000000000
}
```

#### `GET /sync/pull` response

```json
{
  "texts": [...],
  "libraryItems": [...],
  "settings": { ... },
  "pulledAt": 1700000000000
}
```

### Health

```
GET /health  →  { ok: true, ts: 1700000000000 }
```

---

## Sync Strategy

**Last-write-wins** per entity (MVP approach):

1. Client calls `POST /sync/push` with all local entities + their `updatedAt` timestamps
2. Server upserts each entity — newer timestamp always wins
3. Client calls `GET /sync/pull?since=<lastSyncAt>` to get server-side changes
4. Client merges pulled data into local SQLite

No conflict resolution — the most recently modified version always wins. This is sufficient for single-user sync across devices.

---

## Database Schema (Prisma)

```
User
  id, email (unique), passwordHash, name, createdAt, updatedAt

SyncedText
  id (same as local), userId, title, author, wordCount, createdAt, updatedAt
  Unique: (id, userId)

SyncedLibraryItem
  id, userId, textId, status, progressWordIndex, progressPct, lastReadAt
  Unique: (textId, userId)

UserSettings
  id, userId (unique), data (JSON string)
```

Note: the `content` field of texts is intentionally **not** synced to save database space. Only metadata and progress are synced. Content lives on-device only.

---

## Project Structure

```
apps/api/
├── prisma/
│   └── schema.prisma
├── src/
│   ├── index.ts           # Server bootstrap
│   ├── plugins/
│   │   └── auth.ts        # `authenticate` decorator for Fastify
│   └── routes/
│       ├── auth.ts        # /auth/* endpoints
│       └── sync.ts        # /sync/* endpoints
├── .env.example
├── package.json
└── tsconfig.json
```

---

## Deploying

Any Node.js host works (Railway, Render, Fly.io, etc.).

```bash
pnpm build        # compile TypeScript → dist/
node dist/index.js
```

Set the environment variables on your host and point `DATABASE_URL` to your managed PostgreSQL instance.
