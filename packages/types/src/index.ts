// ─── Text & Library ───────────────────────────────────────────────────────────

export interface Text {
  id: string;
  title: string;
  author: string;
  coverUri?: string;
  content: string;
  wordCount: number;
  createdAt: number;
  updatedAt: number;
}

export type LibraryStatus = 'recent' | 'in_progress' | 'completed' | 'favorite';

export interface LibraryItem {
  id: string;
  textId: string;
  status: LibraryStatus;
  progressWordIndex: number;
  progressPct: number;
  lastReadAt: number;
}

// ─── Reading Sessions ─────────────────────────────────────────────────────────

export interface ReadingSession {
  id: string;
  textId: string;
  wpm: number;
  wordsRead: number;
  durationMs: number;
  startedAt: number;
}

// ─── Settings ─────────────────────────────────────────────────────────────────

export interface UserSettings {
  wpm: number;
  wordsPerDisplay: number;
  backgroundColor: string;
  textColor: string;
  highlightColor: string;
  pausesEnabled: boolean;
  pauseMultiplierDot: number;      // . ! ?
  pauseMultiplierColon: number;    // : —
  pauseMultiplierComma: number;    // , ;
  pauseMultiplierBracket: number;  // ( ) " '
  fontSize: number;
  fontFamily: string;
}

export const DEFAULT_SETTINGS: UserSettings = {
  wpm: 300,
  wordsPerDisplay: 1,
  backgroundColor: '#000000',
  textColor: '#FFFFFF',
  highlightColor: '#E53E3E',
  pausesEnabled: true,
  pauseMultiplierDot: 3.0,
  pauseMultiplierColon: 2.0,
  pauseMultiplierComma: 1.5,
  pauseMultiplierBracket: 1.2,
  fontSize: 42,
  fontFamily: 'Georgia',
};

// ─── Goals ────────────────────────────────────────────────────────────────────

export type GoalType = 'words_day' | 'time_day' | 'books_month' | 'books_year';

export interface Goal {
  id: string;
  type: GoalType;
  target: number;
  period: string;
  createdAt: number;
}

export interface GoalProgress {
  id: string;
  goalId: string;
  date: string;
  value: number;
}

// ─── RSVP Engine ─────────────────────────────────────────────────────────────

export interface Token {
  word: string;
  /** 0-based index of the ORP (Optimal Recognition Point) letter */
  orpIndex: number;
  /** pause multiplier from trailing punctuation (default 1.0) */
  pauseMultiplier: number;
  /** position in the original word array */
  position: number;
}

export interface DisplayChunk {
  tokens: Token[];
  /** index in source word array of the first token */
  startIndex: number;
  /** ms to show this chunk (already includes pause multiplier of last token) */
  durationMs: number;
}

export interface RSVPState {
  isPlaying: boolean;
  currentIndex: number;
  wpm: number;
  chunks: DisplayChunk[];
  totalWords: number;
}

// ─── Import ───────────────────────────────────────────────────────────────────

export type ImportSource = 'paste' | 'txt' | 'pdf';

export interface ImportResult {
  title: string;
  author: string;
  content: string;
  source: ImportSource;
}
