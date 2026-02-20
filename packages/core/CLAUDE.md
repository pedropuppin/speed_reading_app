# CLAUDE.md — `packages/core`

Reference for working on the RSVP engine and parsing logic. Keep this updated whenever the algorithm, API surface, or dependencies change.

---

## What this package does

Pure TypeScript library — no React, no Expo, no Node.js APIs. Contains:

1. **ORP algorithm** (`orp.ts`) — maps word length to focal letter index; maps trailing punctuation to pause multiplier
2. **Text parser** (`text-parser.ts`) — splits text into words, tokenises them, groups into display chunks
3. **RSVP engine** (`rsvp-engine.ts`) — timer-driven class that advances through chunks and fires callbacks
4. **PDF parser** (`pdf-parser.ts`) — wraps pdfjs-dist and expo-file-system with dynamic imports

---

## File Map

```
src/
├── orp.ts              getOrpIndex(len) · getPauseMultiplier(word, opts)
├── text-parser.ts      splitIntoWords · tokenize · buildChunks · countWords
├── rsvp-engine.ts      class RSVPEngine
├── pdf-parser.ts       extractTextFromPdf · fileToArrayBuffer
└── index.ts            re-exports all public API
dist/                   compiled output (gitignored)
src/__tests__/
├── orp.test.ts         ORP indices + pause multipliers
└── text-parser.test.ts tokenise, chunks, word count
```

---

## ORP Table (do not change without updating tests and README)

| Word length | ORP index (0-based) |
|---|---|
| 1 | 0 |
| 2 – 3 | 1 |
| 4 – 5 | 2 |
| 6 – 9 | 3 |
| 10 – 13 | 4 |
| 14+ | 5 |

Implemented as if-else chain in `getOrpIndex()`. Word length is calculated on the **clean** word (strip leading/trailing non-alphanumeric characters before measuring).

---

## Pause Multiplier Table (do not change without updating tests and README)

| Trailing character | Default |
|---|---|
| `.` `!` `?` | 3.0 |
| `:` `—` | 2.0 |
| `,` `;` | 1.5 |
| `(` `)` `"` `'` | 1.2 |
| anything else | 1.0 |

The check is on the **last character** of the raw word string (before any trimming). A word like `"(hello"` scores 1.0, not 1.2, because it ends with `o`.

User-configurable via `UserSettings.pauseMultiplier*` fields, passed through `getPauseMultiplier(word, opts)`.

---

## Duration Formula

```
durationMs = (60_000 / wpm) × pauseMultiplier × chunkSize
```

Applied to each `DisplayChunk`. The `pauseMultiplier` used is that of the **last token** in the chunk. `chunkSize` = `settings.wordsPerDisplay`.

---

## RSVPEngine — Key Behaviours

```ts
const engine = new RSVPEngine(text, settings, onChunk, onFinish, startIndex);
```

- Constructor tokenises and chunks immediately; does **not** start playing
- `play()` → calls `onChunk` with the current chunk, then schedules the next via `setTimeout`
- `pause()` → clears the timer; engine remembers position
- `seekToChunk(n)` → jumps; if playing, continues from new position
- `seekToWord(n)` → finds the chunk whose `startIndex + tokens.length > n`
- `updateWpm(wpm)` → re-chunks entirely (to get accurate `durationMs`), resumes at same word
- `currentWordIndex` → `chunk.startIndex` of the current chunk (save this for progress)
- `destroy()` → calls `pause()`, clean up — call in `useEffect` cleanup

### Threading model
The engine uses `setTimeout` internally. It is single-threaded. `onChunk` is called synchronously inside the timeout callback. Do not do heavy work in `onChunk` — setState only and let React batch the render.

---

## PDF Parser — Dynamic Imports

Both `pdfjs-dist` and `expo-file-system` are dynamically imported:

```ts
const { getDocument } = await import('pdfjs-dist');
const FileSystem = await import('expo-file-system');
```

This means:
- They are **not** bundled unless `extractTextFromPdf` / `fileToArrayBuffer` are actually called
- The consuming app must install these packages (they are `peerDependencies`)
- `pdfjs-dist` requires `GlobalWorkerOptions.workerSrc` to be set in the consuming app before calling

---

## Dependencies

```json
"dependencies": {
  "@speed-reader/types": "workspace:*",
  "pdfjs-dist": "^4.2.67"
},
"peerDependencies": {
  "expo-file-system": "*"   ← optional, only needed for native PDF reading
}
```

Do **not** add React Native or Expo packages as regular dependencies here.

---

## Build & Test

```bash
pnpm build          # tsc → dist/
pnpm test           # vitest run
pnpm test:watch     # vitest (watch)
```

All tests must pass before committing changes to this package. When changing the ORP table or multiplier values, update the corresponding test cases in `src/__tests__/`.

---

## When to Update This File

- ORP table changes (algorithm update)
- New export added to `index.ts`
- New dependency added
- Engine API changes (new method, changed signature)
- Duration formula changes
- PDF parser approach changes (e.g. switching from dynamic to static import)
