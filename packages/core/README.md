# `@speed-reader/core`

Pure TypeScript package containing the RSVP engine, ORP algorithm, text tokeniser, and PDF parser. Has **no React/Expo dependencies** — usable in any JS environment.

---

## What's in here

```
src/
├── orp.ts            # ORP index + punctuation pause multipliers
├── text-parser.ts    # tokeniser, chunker, word counter
├── rsvp-engine.ts    # timer-driven engine class (play/pause/seek)
├── pdf-parser.ts     # pdfjs-dist extraction + fileToArrayBuffer helper
└── index.ts          # re-exports everything
```

---

## ORP Algorithm

The **Optimal Recognition Point** is the letter your eye should focus on for the fastest recognition of each word. It is calculated from word length:

| Word length | ORP index (0-based) |
|---|---|
| 1 | 0 |
| 2 – 3 | 1 |
| 4 – 5 | 2 |
| 6 – 9 | 3 |
| 10 – 13 | 4 |
| 14+ | 5 |

```ts
import { getOrpIndex } from '@speed-reader/core';

getOrpIndex(1);   // 0  → "I"   → highlight "I"
getOrpIndex(4);   // 2  → "gets"→ highlight "t"
getOrpIndex(7);   // 3  → "reading" → highlight "d"
```

Word length is measured on the **clean** word (leading/trailing punctuation stripped) so `"hello,"` is treated as 5 characters.

---

## Punctuation Pause Multipliers

After displaying a word, the engine waits `(60000 / wpm) × pauseMultiplier` ms before advancing.

| Trailing character | Default multiplier |
|---|---|
| `. ! ?` | 3.0× |
| `: —` | 2.0× |
| `, ;` | 1.5× |
| `( ) " '` | 1.2× |
| (anything else) | 1.0× |

```ts
import { getPauseMultiplier } from '@speed-reader/core';

getPauseMultiplier('hello.');   // 3.0
getPauseMultiplier('however,'); // 1.5
getPauseMultiplier('world');    // 1.0
```

All multipliers are configurable via the `opts` parameter.

---

## Text Parser

### `splitIntoWords(text: string): string[]`
Splits raw text on whitespace, normalises line endings, filters empty tokens.

### `tokenize(words: string[], opts?): Token[]`
Converts raw words into `Token` objects:
```ts
interface Token {
  word: string;
  orpIndex: number;       // 0-based index of the ORP letter
  pauseMultiplier: number;
  position: number;       // index in the original word array
}
```

### `buildChunks(tokens, chunkSize, wpm): DisplayChunk[]`
Groups tokens into display chunks of `chunkSize` words each. Each chunk records:
- `tokens` — the word(s) to display
- `startIndex` — position in the flat word array
- `durationMs` — how long to show this chunk (uses the last token's pause multiplier)

### `countWords(text: string): number`
Quick word count — used for metadata when importing texts.

---

## RSVP Engine

```ts
import { RSVPEngine } from '@speed-reader/core';

const engine = new RSVPEngine(
  text,         // raw text string
  settings,     // UserSettings (wpm, wordsPerDisplay, pause multipliers, …)
  onChunk,      // (chunk: DisplayChunk, state: RSVPState) => void
  onFinish,     // (state: RSVPState) => void
  startIndex,   // word index to resume from (default 0)
);

engine.play();
engine.pause();
engine.seekToWord(150);     // jump to word 150
engine.stepBack(1);         // go back 1 chunk
engine.stepForward(5);      // skip 5 chunks
engine.updateWpm(400);      // change speed while playing
engine.currentWordIndex;    // current word position (for saving progress)
engine.destroy();           // clean up timers
```

The engine calls `onChunk` every time a new chunk becomes visible, passing both the chunk data and the current `RSVPState`. It never modifies UI directly — it is purely logic.

---

## PDF Parser

```ts
import { extractTextFromPdf, fileToArrayBuffer } from '@speed-reader/core';

// From an ArrayBuffer (web: fetch, Electron: fs.readFileSync)
const text = await extractTextFromPdf(arrayBuffer, (page, total) => {
  console.log(`${page}/${total}`);
});

// From a file URI (Expo document picker result)
const buffer = await fileToArrayBuffer(uri, Platform.OS === 'web');
const text = await extractTextFromPdf(buffer);
```

`extractTextFromPdf` dynamically imports `pdfjs-dist` so it is not bundled in environments that never use it. The consuming app must configure `GlobalWorkerOptions.workerSrc`.

---

## Building and Testing

```bash
pnpm build        # compile TypeScript → dist/
pnpm test         # run Vitest unit tests once
pnpm test:watch   # watch mode
```

Tests are in `src/__tests__/` and cover ORP indices, pause multipliers, tokenisation, chunking, and the timer duration formula.
