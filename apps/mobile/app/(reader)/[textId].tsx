import { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Dimensions,
  StatusBar,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Settings2,
} from 'lucide-react-native';
import { RSVPEngine } from '@speed-reader/core';
import type { DisplayChunk, RSVPState } from '@speed-reader/types';
import { useSettingsStore } from '@/stores/settingsStore';
import { useLibraryStore } from '@/stores/libraryStore';
import { getTextById } from '@/db/repositories/texts';
import { insertSession } from '@/db/repositories/sessions';
import type { Text as TextType } from '@speed-reader/types';
import { WpmOverlay } from '@/components/WpmOverlay';
import { ProgressBar } from '@/components/ProgressBar';
import { generateId } from '@/utils/id';

const { width: SCREEN_W } = Dimensions.get('window');

export default function ReaderScreen() {
  const { textId } = useLocalSearchParams<{ textId: string }>();
  const router = useRouter();
  const { settings } = useSettingsStore();
  const { getEntryByTextId, updateProgress } = useLibraryStore();

  const [text, setText] = useState<TextType | null>(null);
  const [chunk, setChunk] = useState<DisplayChunk | null>(null);
  const [rsvpState, setRsvpState] = useState<RSVPState | null>(null);
  const [showWpmOverlay, setShowWpmOverlay] = useState(false);

  const engineRef = useRef<RSVPEngine | null>(null);
  const sessionStartRef = useRef<number>(Date.now());
  const wordsReadRef = useRef<number>(0);

  // Load text and initialize engine
  useEffect(() => {
    if (!textId) return;

    getTextById(textId).then((t) => {
      if (!t) return;
      setText(t);

      const entry = getEntryByTextId(textId);
      const startIndex = entry?.item.progressWordIndex ?? 0;

      const engine = new RSVPEngine(
        t.content,
        settings,
        (newChunk, state) => {
          setChunk(newChunk);
          setRsvpState({ ...state });
          wordsReadRef.current = newChunk.startIndex + newChunk.tokens.length;
        },
        async (state) => {
          // Finished reading
          setRsvpState({ ...state });
          await saveProgress(t, state.totalWords, state.totalWords);
          await saveSession(t.id, t.wordCount);
        },
        startIndex,
      );

      engineRef.current = engine;

      // Show first chunk immediately
      const firstChunk = engine.currentChunk;
      if (firstChunk) {
        setChunk(firstChunk);
        setRsvpState(engine.currentState);
      }
    });

    sessionStartRef.current = Date.now();

    return () => {
      engineRef.current?.destroy();
      engineRef.current = null;
    };
  }, [textId]);

  const saveProgress = useCallback(
    async (t: TextType, wordIndex: number, totalWords: number) => {
      await updateProgress(t.id, wordIndex, totalWords);
    },
    [updateProgress],
  );

  const saveSession = useCallback(
    async (tId: string, totalWordCount: number) => {
      const durationMs = Date.now() - sessionStartRef.current;
      if (durationMs < 1000) return;
      await insertSession({
        id: generateId(),
        textId: tId,
        wpm: settings.wpm,
        wordsRead: wordsReadRef.current,
        durationMs,
        startedAt: sessionStartRef.current,
      });
    },
    [settings.wpm],
  );

  // Auto-save on back
  const handleBack = useCallback(async () => {
    const engine = engineRef.current;
    if (engine) {
      engine.pause();
      if (text) {
        await saveProgress(text, engine.currentWordIndex, engine.currentState.totalWords);
        await saveSession(text.id, text.wordCount);
      }
    }
    router.back();
  }, [text, saveProgress, saveSession, router]);

  const togglePlay = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.currentState.isPlaying) {
      engine.pause();
      if (text) saveProgress(text, engine.currentWordIndex, engine.currentState.totalWords);
    } else {
      engine.play();
    }
    setRsvpState(engine.currentState);
  }, [text, saveProgress]);

  const handleWpmChange = useCallback(
    (newWpm: number) => {
      engineRef.current?.updateWpm(newWpm);
      setRsvpState(engineRef.current?.currentState ?? null);
    },
    [],
  );

  if (!text || !chunk || !rsvpState) {
    return (
      <View style={[styles.container, { backgroundColor: settings.backgroundColor }]}>
        <Text style={{ color: settings.textColor, marginTop: 40 }}>Loading…</Text>
      </View>
    );
  }

  const isPlaying = rsvpState.isPlaying;
  const progress = rsvpState.totalWords > 0 ? rsvpState.currentIndex / rsvpState.chunks.length : 0;

  return (
    <View style={[styles.container, { backgroundColor: settings.backgroundColor }]}>
      <SafeAreaView style={styles.safeArea}>
        {/* Top bar */}
        <View style={styles.topBar}>
          <TouchableOpacity onPress={handleBack} style={styles.topBtn}>
            <ChevronLeft size={26} color={settings.textColor} />
          </TouchableOpacity>
          <View style={styles.topCenter}>
            <Text style={[styles.topTitle, { color: settings.textColor }]} numberOfLines={1}>
              {text.title}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.topBtn}
            onPress={() => setShowWpmOverlay(true)}
          >
            <Text style={[styles.wpmBadge, { color: settings.textColor }]}>
              {rsvpState.wpm}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Progress bar */}
        <ProgressBar progress={progress} color={settings.highlightColor} />

        {/* RSVP display */}
        <View style={styles.displayArea}>
          {/* Guide lines */}
          <View style={styles.guideContainer} pointerEvents="none">
            <View style={[styles.guideLine, styles.guideTop, { borderColor: '#333' }]} />
            <View style={[styles.guideLine, styles.guideBottom, { borderColor: '#333' }]} />
          </View>

          {/* Word display */}
          <WordDisplay
            chunk={chunk}
            textColor={settings.textColor}
            highlightColor={settings.highlightColor}
            fontSize={settings.fontSize}
            wordsPerDisplay={settings.wordsPerDisplay}
          />
        </View>

        {/* Controls */}
        <View style={styles.controls}>
          <TouchableOpacity
            style={styles.controlBtn}
            onPress={() => {
              engineRef.current?.stepBack(5);
              setRsvpState({ ...engineRef.current!.currentState });
            }}
          >
            <SkipBack size={24} color={settings.textColor} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.controlBtn}
            onPress={() => {
              engineRef.current?.stepBack(1);
              setRsvpState({ ...engineRef.current!.currentState });
            }}
          >
            <ChevronLeft size={28} color={settings.textColor} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.playBtn, { backgroundColor: settings.highlightColor }]}
            onPress={togglePlay}
          >
            {isPlaying ? (
              <Pause size={30} color="#FFF" />
            ) : (
              <Play size={30} color="#FFF" />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.controlBtn}
            onPress={() => {
              engineRef.current?.stepForward(1);
              setRsvpState({ ...engineRef.current!.currentState });
            }}
          >
            <ChevronRight size={28} color={settings.textColor} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.controlBtn}
            onPress={() => {
              engineRef.current?.stepForward(5);
              setRsvpState({ ...engineRef.current!.currentState });
            }}
          >
            <SkipForward size={24} color={settings.textColor} />
          </TouchableOpacity>
        </View>

        {/* Word count */}
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: '#555' }]}>
            {rsvpState.currentIndex * settings.wordsPerDisplay} / {rsvpState.totalWords} words
          </Text>
        </View>
      </SafeAreaView>

      {/* WPM overlay */}
      {showWpmOverlay && (
        <WpmOverlay
          wpm={rsvpState.wpm}
          onChange={handleWpmChange}
          onClose={() => setShowWpmOverlay(false)}
        />
      )}
    </View>
  );
}

// ─── Word Display ─────────────────────────────────────────────────────────────

function WordDisplay({
  chunk,
  textColor,
  highlightColor,
  fontSize,
  wordsPerDisplay,
}: {
  chunk: DisplayChunk;
  textColor: string;
  highlightColor: string;
  fontSize: number;
  wordsPerDisplay: number;
}) {
  // For single word: render with ORP highlighted
  if (wordsPerDisplay === 1 || chunk.tokens.length === 1) {
    const token = chunk.tokens[0];
    if (!token) return null;
    const { word, orpIndex } = token;

    return (
      <View style={styles.wordRow}>
        <Text style={[styles.wordPart, { color: textColor, fontSize }]}>
          {word.slice(0, orpIndex)}
        </Text>
        <Text style={[styles.wordPart, { color: highlightColor, fontSize }]}>
          {word[orpIndex] ?? ''}
        </Text>
        <Text style={[styles.wordPart, { color: textColor, fontSize }]}>
          {word.slice(orpIndex + 1)}
        </Text>
      </View>
    );
  }

  // Multi-word: display all tokens with middle one's ORP highlighted
  const middleIdx = Math.floor(chunk.tokens.length / 2);

  return (
    <View style={styles.wordRow}>
      {chunk.tokens.map((token, i) => {
        const { word, orpIndex } = token;
        const isMain = i === middleIdx;

        if (isMain) {
          return (
            <Text key={i} style={{ fontSize, lineHeight: fontSize * 1.4 }}>
              <Text style={{ color: textColor }}>{word.slice(0, orpIndex)}</Text>
              <Text style={{ color: highlightColor }}>{word[orpIndex] ?? ''}</Text>
              <Text style={{ color: textColor }}>{word.slice(orpIndex + 1)}</Text>
              {i < chunk.tokens.length - 1 && <Text style={{ color: textColor }}>{' '}</Text>}
            </Text>
          );
        }

        return (
          <Text key={i} style={[{ color: textColor, fontSize, lineHeight: fontSize * 1.4 }]}>
            {word}{i < chunk.tokens.length - 1 ? ' ' : ''}
          </Text>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  topBtn: { padding: 8, minWidth: 44, alignItems: 'center' },
  topCenter: { flex: 1, alignItems: 'center' },
  topTitle: { fontSize: 15, fontWeight: '600', opacity: 0.6 },
  wpmBadge: { fontSize: 16, fontWeight: '700', opacity: 0.6 },
  displayArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  guideContainer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideLine: {
    position: 'absolute',
    width: '80%',
    borderTopWidth: 1,
  },
  guideTop: { top: '35%' },
  guideBottom: { bottom: '35%' },
  wordRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
  },
  wordPart: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    lineHeight: 64,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    gap: 16,
  },
  controlBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#111',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: { alignItems: 'center', paddingBottom: 8 },
  footerText: { fontSize: 12 },
});
