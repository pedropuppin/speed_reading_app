# CLAUDE.md — `apps/mobile`

Reference for working on the Expo app. Keep this updated whenever screens, DB schema, stores, components, or routing change.

---

## Stack

- **Expo SDK 51** with `expo-router` v3 (file-based routing)
- **React Native 0.74**
- **expo-sqlite v14** (async API only — `openDatabaseAsync`, `runAsync`, `getFirstAsync`, `getAllAsync`)
- **Zustand v4** for global state
- **lucide-react-native** for all icons
- **pdfjs-dist** for client-side PDF parsing

---

## Path Alias

`@/` maps to `src/` — configured in `tsconfig.json`. Always use this for imports from `src/`.

```ts
import { useSettingsStore } from '@/stores/settingsStore';  // ✅
import { useSettingsStore } from '../../stores/settingsStore'; // ✗
```

---

## Routing Map (Expo Router)

| URL / Route | File | Notes |
|---|---|---|
| `/` (default tab) | `app/(tabs)/index.tsx` | Library screen |
| `/settings` | `app/(tabs)/settings.tsx` | Settings tab |
| `/(reader)/[textId]` | `app/(reader)/[textId].tsx` | RSVP reader; `textId` is the text UUID |
| `/import` | `app/import.tsx` | Presented as modal (`presentation: 'modal'`) |

Root layout (`app/_layout.tsx`) initialises the DB and loads stores on mount. All navigation happens via `useRouter()` from `expo-router`.

---

## Database Layer

### Init flow
`app/_layout.tsx` → `getDatabase()` → opens `speed_reader.db`, sets WAL + FK, runs `CREATE TABLE IF NOT EXISTS` for all tables.

### Schema (`src/db/schema.ts`)
All table definitions live here as a single SQL string `CREATE_TABLES_SQL`. **When adding a column:** edit this file AND drop/recreate the DB locally (no migration runner for local SQLite). For production schema migrations, a versioned migration system would be needed.

### Repositories (`src/db/repositories/`)

| File | Entity | Key pattern |
|---|---|---|
| `texts.ts` | `Text` | insert, getById, getAll, updateCover, delete |
| `library.ts` | `LibraryItem` | upsert (ON CONFLICT), updateProgress, toggleFavorite |
| `sessions.ts` | `ReadingSession` | insert, getForText, getDailyStats |
| `settings.ts` | `UserSettings` | getSetting, setSetting, getAll, saveAll (key-value JSON) |

**Rule:** Components and stores call repositories. Repositories call `getDatabase()`. No component ever calls `getDatabase()` directly.

---

## Zustand Stores (`src/stores/`)

### `settingsStore`
- **State:** `settings: UserSettings`, `loaded: boolean`
- **Actions:** `load()` (from DB on startup), `update(key, value)` (persists immediately), `updateAll(settings)`
- **Consumed by:** Reader screen (wpm, colours, font), Settings screen

### `libraryStore`
- **State:** `entries: LibraryEntry[]` (text + libraryItem pairs), `loaded: boolean`
- **Actions:** `load()`, `addEntry()`, `removeEntry()`, `updateProgress()`, `toggleFavorite()`
- **Getters:** `getEntriesByStatus(status)`, `getEntryByTextId(textId)`
- **Optimistic:** Updates in-memory store immediately, then persists to DB

**Rule:** Only one store per data domain. Do not create a store just to pass props — use component state or prop drilling for local UI state.

---

## Screens

### Library (`app/(tabs)/index.tsx`)
Sections: Recent → In Progress → Favorites → All. Uses `useLibraryStore`. Each section is horizontally scrollable. The "All" section is a vertical list. Navigation to reader: `router.push({ pathname: '/(reader)/[textId]', params: { textId } })`.

### Reader (`app/(reader)/[textId].tsx`)
1. On mount: loads text from DB via `getTextById(textId)`, reads progress from `getEntryByTextId(textId)`, creates `RSVPEngine` with `startIndex = progressWordIndex`
2. Engine's `onChunk` callback → `setChunk(chunk)` + `setRsvpState({...state})` (shallow copy for re-render)
3. On pause / back: saves progress via `updateProgress(textId, engine.currentWordIndex, totalWords)` + inserts a `ReadingSession`
4. `useEffect` cleanup: `engine.destroy()`
5. WPM overlay: `WpmOverlay` modal — calls `engine.updateWpm(newWpm)` which re-chunks in place

**Critical:** `engine.currentWordIndex` returns `chunk.startIndex`, not `chunk.startIndex + tokens.length`. This is the word to resume FROM, not the word after.

### Settings (`app/(tabs)/settings.tsx`)
All settings are persisted immediately via `settingsStore.update(key, value)`. No save button needed (except the WPM overlay which has an explicit "Save" button that just closes).

### Import (`app/import.tsx`)
- **Paste tab:** Creates `Text` + `LibraryItem`, calls `insertText()` + `libraryStore.addEntry()`, navigates back
- **File tab:** Uses `expo-document-picker`. TXT → `readAsStringAsync`. PDF → `fileToArrayBuffer` + `extractTextFromPdf`. Filename (without extension) becomes the title.

---

## Components (`src/components/`)

| Component | Props | Notes |
|---|---|---|
| `BookCard` | text, item, horizontal?, onPress, onFavorite, onDelete | `horizontal=false` → vertical card for row. `horizontal=true` → wide list item |
| `SectionHeader` | label, count?, expanded, onToggle | Collapsible — chevron icon changes |
| `WpmControl` | wpm, onChange | ±10 / ±100 buttons; clamps 50–2000 |
| `WpmOverlay` | wpm, onChange, onClose | Modal bottom sheet wrapping `WpmControl` |
| `ProgressBar` | progress (0–1), color?, height? | Thin bar; used at top of reader |
| `ColorPicker` | label, value, onChange | Preset swatches; no custom hex input yet |

---

## Utilities (`src/utils/`)

### `id.ts` → `generateId(): string`
Format: `${Date.now().toString(36)}-${random}`. Used for all new entity IDs (Text, LibraryItem, ReadingSession). Never use numeric auto-increment IDs.

---

## App Config (`app.json`)
- `scheme: "speed-reader"` — deep link scheme
- `web.output: "single"` — single-page build for Electron loading
- `experiments.typedRoutes: true` — typed Expo Router links
- Plugins: `expo-router`, `expo-sqlite`, `expo-document-picker`

---

## Metro Config (`metro.config.js`)
Configured for monorepo: watches the entire workspace root, resolves `node_modules` from both the app dir and the workspace root. Do not add workspace packages to `blockList`.

---

## Type-Checking

```bash
cd apps/mobile
npx tsc --noEmit
```

Run this before committing. The build (Expo) doesn't fail on type errors but TypeScript errors should always be fixed.

---

## When to Update This File

- New screen added or route changed
- New store or store action added
- DB schema changed (table, column, index)
- New component added to `src/components/`
- New utility added
- Dependency added or updated
- Routing convention changes
- Import modal gains new source type (e.g. EPUB)
