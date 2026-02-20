import { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  StyleSheet,
  SafeAreaView,
  Alert,
} from 'react-native';
import { useSettingsStore } from '@/stores/settingsStore';
import { WpmControl } from '@/components/WpmControl';
import { ColorPicker } from '@/components/ColorPicker';
import type { UserSettings } from '@speed-reader/types';

const WORDS_OPTIONS = [1, 2, 3] as const;

export default function SettingsScreen() {
  const { settings, update } = useSettingsStore();
  const [saving, setSaving] = useState(false);

  async function handleUpdate<K extends keyof UserSettings>(key: K, value: UserSettings[K]) {
    setSaving(true);
    await update(key, value);
    setSaving(false);
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Settings</Text>
        {saving && <Text style={styles.saving}>Saving…</Text>}
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Reading Speed */}
        <Section title="Reading Speed">
          <WpmControl
            wpm={settings.wpm}
            onChange={(v) => handleUpdate('wpm', v)}
          />
        </Section>

        {/* Words per Display */}
        <Section title="Words per Display">
          <View style={styles.row}>
            {WORDS_OPTIONS.map((n) => (
              <TouchableOpacity
                key={n}
                style={[styles.chip, settings.wordsPerDisplay === n && styles.chipActive]}
                onPress={() => handleUpdate('wordsPerDisplay', n)}
              >
                <Text style={[styles.chipText, settings.wordsPerDisplay === n && styles.chipTextActive]}>
                  {n}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Section>

        {/* Colors */}
        <Section title="Colors">
          <ColorPicker
            label="Background"
            value={settings.backgroundColor}
            onChange={(v) => handleUpdate('backgroundColor', v)}
          />
          <ColorPicker
            label="Text"
            value={settings.textColor}
            onChange={(v) => handleUpdate('textColor', v)}
          />
          <ColorPicker
            label="Highlight (ORP)"
            value={settings.highlightColor}
            onChange={(v) => handleUpdate('highlightColor', v)}
          />
        </Section>

        {/* Punctuation Pauses */}
        <Section title="Punctuation Pauses">
          <View style={styles.switchRow}>
            <Text style={styles.label}>Enable Pauses</Text>
            <Switch
              value={settings.pausesEnabled}
              onValueChange={(v) => handleUpdate('pausesEnabled', v)}
              trackColor={{ false: '#333', true: '#E53E3E' }}
              thumbColor="#FFF"
            />
          </View>
          {settings.pausesEnabled && (
            <View style={{ gap: 8, marginTop: 12 }}>
              <MultiplierRow
                label=". ! ?"
                value={settings.pauseMultiplierDot}
                onChange={(v) => handleUpdate('pauseMultiplierDot', v)}
              />
              <MultiplierRow
                label=": —"
                value={settings.pauseMultiplierColon}
                onChange={(v) => handleUpdate('pauseMultiplierColon', v)}
              />
              <MultiplierRow
                label=", ;"
                value={settings.pauseMultiplierComma}
                onChange={(v) => handleUpdate('pauseMultiplierComma', v)}
              />
              <MultiplierRow
                label={'( ) " \' '}
                value={settings.pauseMultiplierBracket}
                onChange={(v) => handleUpdate('pauseMultiplierBracket', v)}
              />
            </View>
          )}
        </Section>

        {/* Font */}
        <Section title="Font Size">
          <View style={styles.row}>
            {[32, 42, 56, 72].map((sz) => (
              <TouchableOpacity
                key={sz}
                style={[styles.chip, settings.fontSize === sz && styles.chipActive]}
                onPress={() => handleUpdate('fontSize', sz)}
              >
                <Text style={[styles.chipText, settings.fontSize === sz && styles.chipTextActive]}>
                  {sz}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionContent}>{children}</View>
    </View>
  );
}

function MultiplierRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <View style={styles.multiplierRow}>
      <Text style={styles.multiplierLabel}>{label}</Text>
      <View style={styles.multiplierControls}>
        <TouchableOpacity
          style={styles.multBtn}
          onPress={() => onChange(Math.max(1.0, parseFloat((value - 0.5).toFixed(1))))}
        >
          <Text style={styles.multBtnText}>−</Text>
        </TouchableOpacity>
        <Text style={styles.multiplierValue}>{value.toFixed(1)}×</Text>
        <TouchableOpacity
          style={styles.multBtn}
          onPress={() => onChange(parseFloat((value + 0.5).toFixed(1)))}
        >
          <Text style={styles.multBtnText}>+</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  title: { color: '#FFF', fontSize: 28, fontWeight: '700' },
  saving: { color: '#888', fontSize: 13 },
  content: { paddingHorizontal: 20, paddingBottom: 40, gap: 24 },
  section: {},
  sectionTitle: { color: '#888', fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 },
  sectionContent: { backgroundColor: '#111', borderRadius: 16, padding: 16, gap: 12 },
  row: { flexDirection: 'row', gap: 12 },
  chip: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#222',
    minWidth: 56,
    alignItems: 'center',
  },
  chipActive: { backgroundColor: '#E53E3E' },
  chipText: { color: '#888', fontSize: 16, fontWeight: '600' },
  chipTextActive: { color: '#FFF' },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { color: '#FFF', fontSize: 16 },
  multiplierRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  multiplierLabel: { color: '#CCC', fontSize: 15, fontFamily: 'monospace' },
  multiplierControls: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  multBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#333', alignItems: 'center', justifyContent: 'center' },
  multBtnText: { color: '#FFF', fontSize: 18, fontWeight: '700' },
  multiplierValue: { color: '#FFF', fontSize: 15, minWidth: 48, textAlign: 'center' },
});
