# `apps/mobile` — Expo App

The main application — runs on iOS, Android, and Web from a single codebase using **Expo** and **Expo Router** (file-based routing).

---

## Running

```bash
# From the repo root
pnpm dev:mobile

# Or directly inside this directory
npx expo start
```

Press `w` (web), `a` (Android emulator), `i` (iOS simulator), or scan the QR with Expo Go.

---

## Directory Structure

```
apps/mobile/
├── app/                       # Expo Router pages (file-based routes)
│   ├── _layout.tsx            # Root layout — DB init, store loading
│   ├── import.tsx             # Import modal (paste / TXT / PDF)
│   ├── (tabs)/
│   │   ├── _layout.tsx        # Bottom tab bar
│   │   ├── index.tsx          # Library screen
│   │   └── settings.tsx       # Settings screen
│   └── (reader)/
│       └── [textId].tsx       # RSVP reader screen
├── src/
│   ├── components/            # Shared UI components
│   ├── db/                    # SQLite database layer
│   │   ├── schema.ts          # CREATE TABLE statements
│   │   ├── database.ts        # DB initialisation (WAL, FK, create tables)
│   │   └── repositories/      # Query functions per entity
│   ├── stores/                # Zustand state stores
│   └── utils/                 # Utility functions
├── assets/                    # Icons, splash image
├── app.json                   # Expo config
├── babel.config.js
└── metro.config.js            # Monorepo-aware Metro config
```

---

## Screens

### Library (`app/(tabs)/index.tsx`)
- Sections: Recent · In Progress · Favorites · All
- Horizontal scroll cards per section with cover art, title, author, progress %
- Tap a card → navigates to the reader, resuming at last position
- `+` button → opens import modal
- Long-press menu → favorite / delete

### Reader (`app/(reader)/[textId].tsx`)
- Full-screen RSVP display with guide lines
- Word(s) displayed with ORP letter highlighted in the configured colour
- Top bar: back button, title, WPM badge (tap to open WPM overlay)
- Progress bar across the full width
- Controls: skip-5-back · back · play/pause · forward · skip-5-forward
- Auto-saves progress on pause and on back navigation
- Saves reading session to SQLite when done

### Settings (`app/(tabs)/settings.tsx`)
- **Reading Speed** — WPM control (±10, ±100 buttons)
- **Words per display** — 1, 2, or 3
- **Colours** — background, text, ORP highlight (preset swatches)
- **Punctuation pauses** — toggle on/off, adjust each multiplier
- **Font size** — 32 / 42 / 56 / 72

### Import (`app/import.tsx`)
- **Paste** tab — title, author, free-text area
- **File** tab — opens native document picker for `.txt` or `.pdf`
  - TXT: read directly via expo-file-system
  - PDF: parsed client-side with pdfjs-dist (no server involved)

---

## Database (SQLite via expo-sqlite)

Schema is defined in `src/db/schema.ts` and created on first launch by `src/db/database.ts`.

| Table | Purpose |
|---|---|
| `texts` | Full text content + metadata |
| `library_items` | Per-text reading status and progress |
| `reading_sessions` | Each reading session (WPM, words read, duration) |
| `user_settings` | Key-value JSON settings store |
| `goals` | Reading goals (words/day, time/day, books/month, books/year) |
| `goal_progress` | Daily progress values per goal |

### Repositories

Each entity has its own file in `src/db/repositories/`:

| File | Key functions |
|---|---|
| `texts.ts` | `insertText`, `getTextById`, `getAllTexts`, `updateTextCover`, `deleteText` |
| `library.ts` | `upsertLibraryItem`, `getLibraryItemsByStatus`, `updateProgress`, `toggleFavorite` |
| `sessions.ts` | `insertSession`, `getSessionsForText`, `getDailyStats` |
| `settings.ts` | `getSetting`, `setSetting`, `getAllSettings`, `saveAllSettings` |

---

## State (Zustand)

### `settingsStore`
- Loads settings from SQLite on app start
- `update(key, value)` — persists a single setting immediately
- Consumed by Reader (WPM, colours, font) and Settings screen

### `libraryStore`
- In-memory cache of all `LibraryEntry` objects (text + item paired)
- `addEntry` — called after import
- `updateProgress` — called by the reader on pause/close
- `toggleFavorite`, `removeEntry`
- `getEntriesByStatus(status)` — filters for Library screen sections

---

## Routing

Uses **Expo Router** file-based routing. Key routes:

| Route | File | Notes |
|---|---|---|
| `/` | `app/(tabs)/index.tsx` | Library (default tab) |
| `/settings` | `app/(tabs)/settings.tsx` | Settings tab |
| `/(reader)/[textId]` | `app/(reader)/[textId].tsx` | Dynamic — `textId` param |
| `/import` | `app/import.tsx` | Presented as modal |

---

## Components

| Component | Purpose |
|---|---|
| `BookCard` | Card for a library entry — vertical (scrollable row) or horizontal (list) |
| `SectionHeader` | Collapsible section header with label + count |
| `WpmControl` | WPM input with ±10 / ±100 buttons |
| `WpmOverlay` | Bottom sheet modal wrapping `WpmControl` |
| `ProgressBar` | Thin horizontal progress indicator |
| `ColorPicker` | Colour swatch grid for theme customisation |

---

## Web Export (for Electron)

```bash
pnpm build   # runs: expo export -p web → outputs to dist/
```

The Electron desktop app loads `dist/index.html` from this output.

---

## TypeScript Path Aliases

`@/*` maps to `src/*` — configured in `tsconfig.json`.

```ts
import { useSettingsStore } from '@/stores/settingsStore';
import { getDatabase }      from '@/db/database';
```
