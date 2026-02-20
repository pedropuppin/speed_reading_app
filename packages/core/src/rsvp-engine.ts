import type { DisplayChunk, RSVPState, UserSettings } from '@speed-reader/types';
import { tokenize, buildChunks, splitIntoWords } from './text-parser.js';

export type OnChunkChange = (chunk: DisplayChunk, state: RSVPState) => void;
export type OnFinish = (state: RSVPState) => void;

export class RSVPEngine {
  private state: RSVPState;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private onChunk: OnChunkChange;
  private onFinish: OnFinish;
  private settings: UserSettings;

  constructor(
    text: string,
    settings: UserSettings,
    onChunk: OnChunkChange,
    onFinish: OnFinish,
    startIndex = 0,
  ) {
    this.settings = settings;
    this.onChunk = onChunk;
    this.onFinish = onFinish;

    const words = splitIntoWords(text);
    const tokens = tokenize(words, {
      dot: settings.pauseMultiplierDot,
      colon: settings.pauseMultiplierColon,
      comma: settings.pauseMultiplierComma,
      bracket: settings.pauseMultiplierBracket,
    });
    const chunks = buildChunks(tokens, settings.wordsPerDisplay, settings.wpm);

    // Find the chunk index that contains startIndex
    const chunkIndex = chunks.findIndex(
      (c) => c.startIndex + c.tokens.length > startIndex,
    );

    this.state = {
      isPlaying: false,
      currentIndex: Math.max(0, chunkIndex),
      wpm: settings.wpm,
      chunks,
      totalWords: words.length,
    };
  }

  get currentState(): RSVPState {
    return { ...this.state };
  }

  get currentChunk(): DisplayChunk | null {
    return this.state.chunks[this.state.currentIndex] ?? null;
  }

  /** Word index (in flat word array) of the current position */
  get currentWordIndex(): number {
    return this.currentChunk?.startIndex ?? 0;
  }

  play(): void {
    if (this.state.isPlaying) return;
    this.state.isPlaying = true;
    this.scheduleNext();
  }

  pause(): void {
    this.state.isPlaying = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  /** Jump to a specific chunk index */
  seekToChunk(chunkIndex: number): void {
    const wasPlaying = this.state.isPlaying;
    this.pause();
    this.state.currentIndex = Math.max(
      0,
      Math.min(chunkIndex, this.state.chunks.length - 1),
    );
    if (wasPlaying) this.play();
    else {
      // emit new position immediately so UI updates
      const chunk = this.currentChunk;
      if (chunk) this.onChunk(chunk, this.currentState);
    }
  }

  /** Jump to a specific word index (finds the matching chunk) */
  seekToWord(wordIndex: number): void {
    const idx = this.state.chunks.findIndex(
      (c) => c.startIndex + c.tokens.length > wordIndex,
    );
    this.seekToChunk(Math.max(0, idx));
  }

  stepBack(steps = 1): void {
    this.seekToChunk(this.state.currentIndex - steps);
  }

  stepForward(steps = 1): void {
    this.seekToChunk(this.state.currentIndex + steps);
  }

  updateWpm(wpm: number): void {
    this.settings = { ...this.settings, wpm };
    this.state.wpm = wpm;
    // Rebuild chunks with new wpm to get accurate durations
    const wasPlaying = this.state.isPlaying;
    const wordIdx = this.currentWordIndex;
    this.pause();

    const words = this.state.chunks.flatMap((c) => c.tokens.map((t) => t.word));
    const tokens = tokenize(words, {
      dot: this.settings.pauseMultiplierDot,
      colon: this.settings.pauseMultiplierColon,
      comma: this.settings.pauseMultiplierComma,
      bracket: this.settings.pauseMultiplierBracket,
    });
    this.state.chunks = buildChunks(tokens, this.settings.wordsPerDisplay, wpm);

    this.seekToWord(wordIdx);
    if (wasPlaying) this.play();
  }

  destroy(): void {
    this.pause();
  }

  private scheduleNext(): void {
    const chunk = this.state.chunks[this.state.currentIndex];
    if (!chunk) return;

    this.onChunk(chunk, this.currentState);

    this.timer = setTimeout(() => {
      if (!this.state.isPlaying) return;

      this.state.currentIndex += 1;

      if (this.state.currentIndex >= this.state.chunks.length) {
        this.state.isPlaying = false;
        this.state.currentIndex = this.state.chunks.length - 1;
        this.onFinish(this.currentState);
        return;
      }

      this.scheduleNext();
    }, chunk.durationMs);
  }
}
