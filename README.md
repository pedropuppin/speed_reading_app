# Speed Reader

A cross-platform speed reading app using the **RSVP** (Rapid Serial Visual Presentation) technique — the same approach used by Spritz and Spreeder. Words are displayed one at a time with the **ORP** (Optimal Recognition Point) letter highlighted in red, so your eye never needs to move and you read significantly faster.

Runs on **iOS**, **Android**, **Web**, and **Desktop** (Electron) from a single codebase.

---

## Features

- **RSVP reader** — words flash at your chosen WPM with the focal letter highlighted
- **ORP algorithm** — scientifically determined focal position per word length
- **Smart punctuation pauses** — configurable multipliers for `.`, `,`, `:`, `(`, etc.
- **Multi-word display** — 1, 2, or 3 words per flash
- **Library** — import TXT files, PDFs (client-side parsing), or paste text
- **Progress saving** — auto-saves position when you pause or close
- **Reading sessions** — tracks WPM, words read, and duration per session
- **Goals** — daily/monthly reading goals with progress tracking
- **Customisable** — background colour, text colour, ORP highlight colour, font size
- **Desktop app** — Electron wrapper with native file picker
- **Sync** (optional) — Fastify + PostgreSQL backend for cross-device sync

---

## Monorepo Structure

```
speed_reading_app/
├── apps/
│   ├── mobile/          # Expo app (iOS · Android · Web)
│   ├── desktop/         # Electron wrapper (Windows · macOS · Linux)
│   └── api/             # Fastify + TypeScript backend (optional sync)
├── packages/
│   ├── core/            # RSVP engine, ORP algorithm, text/PDF parser
│   └── types/           # Shared TypeScript types
├── turbo.json
├── pnpm-workspace.yaml
└── tsconfig.base.json
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Mobile / Web UI | Expo (React Native) + Expo Router |
| Desktop | Electron |
| State | Zustand |
| Local DB | expo-sqlite (SQLite) |
| Backend | Fastify + TypeScript |
| Cloud DB | PostgreSQL via Prisma |
| PDF parsing | pdfjs-dist (client-side) |
| Monorepo | Turborepo + pnpm workspaces |
| Icons | lucide-react-native |

---

## Prerequisites

| Tool | Version |
|---|---|
| Node.js | ≥ 18 |
| pnpm | ≥ 9 |

Install pnpm if you don't have it:

```bash
npm install -g pnpm
```

---

## Getting Started

### 1. Clone and install

```bash
git clone https://github.com/your-username/speed-reading-app.git
cd speed-reading-app
pnpm install
```

### 2. Run the mobile / web app

```bash
pnpm dev:mobile
```

This starts the Expo development server. Then:

- Press `w` to open in your **browser**
- Press `a` to open on an **Android** emulator
- Press `i` to open on an **iOS** simulator
- Scan the QR code with **Expo Go** on a physical device

### 3. Run the desktop app (Electron)

```bash
# First build the web export
pnpm build:web

# Then start Electron
pnpm electron:dev
```

> The Electron app loads the Expo web build from `apps/mobile/dist/`.
> During development you can also point it to the Expo dev server (port 8081).

### 4. Run the API (optional — only needed for cloud sync)

```bash
# Copy and fill in your credentials
cp apps/api/.env.example apps/api/.env

# Run database migrations
pnpm --filter api db:migrate

# Start the API server
pnpm dev:api
```

The API runs on `http://localhost:3001` by default.

---

## All Dev Commands

| Command | Description |
|---|---|
| `pnpm install` | Install all workspace dependencies |
| `pnpm dev:mobile` | Start Expo dev server (mobile + web) |
| `pnpm dev:api` | Start Fastify API in watch mode |
| `pnpm build` | Build all packages (via Turbo) |
| `pnpm build:web` | Build Expo web export (`apps/mobile/dist/`) |
| `pnpm electron:dev` | Launch Electron (loads web build) |
| `pnpm test` | Run all tests (Vitest, via Turbo) |
| `pnpm lint` | Lint all packages |

---

## Testing

Unit tests live in `packages/core`. Run them directly:

```bash
cd packages/core
pnpm test          # run once
pnpm test:watch    # watch mode
```

Tests cover:
- ORP index calculation for all word lengths
- Pause multipliers for all punctuation classes
- Tokeniser, chunker, word count
- Timer formula accuracy

---

## Packaging for Distribution

### Desktop (Electron)

```bash
pnpm build:web                       # build Expo web
pnpm --filter desktop dist           # package with electron-builder
```

Outputs are placed in `apps/desktop/dist/packages/`:
- **Windows** — NSIS installer (`.exe`)
- **macOS** — disk image (`.dmg`)
- **Linux** — AppImage

### Mobile

Use [EAS Build](https://docs.expo.dev/build/introduction/) for iOS and Android production builds:

```bash
npx eas build --platform all
```

---

## Project Documentation

| Document | Description |
|---|---|
| [`packages/core/README.md`](packages/core/README.md) | RSVP engine, ORP algorithm, API reference |
| [`apps/mobile/README.md`](apps/mobile/README.md) | Expo app: screens, DB, stores, routing |
| [`apps/desktop/README.md`](apps/desktop/README.md) | Electron wrapper, IPC bridge, packaging |
| [`apps/api/README.md`](apps/api/README.md) | Fastify API: auth, sync endpoints, DB schema |

---

## Implementation Phases

| Phase | Status | Description |
|---|---|---|
| 1 | ✅ | Monorepo setup + core engine + shared types |
| 2 | ✅ | RSVP reader screen, SQLite DB, library, settings |
| 3 | ✅ | Import (TXT, PDF, paste) + library sections |
| 4 | ✅ | Settings (colours, WPM, words/display, pauses) |
| 5 | ✅ | Electron desktop wrapper + IPC file bridge |
| 6 | 🔲 | Backend sync (Fastify + PostgreSQL) — scaffolded, not wired to UI |

---

## Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feat/my-feature`
3. Make changes (run `pnpm test` before committing)
4. Open a pull request

---

## Licence

MIT
