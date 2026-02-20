import { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { X, FileText, ClipboardList, FileInput } from 'lucide-react-native';
import { countWords, extractTextFromPdf, fileToArrayBuffer } from '@speed-reader/core';
import { useLibraryStore } from '@/stores/libraryStore';
import { insertText } from '@/db/repositories/texts';
import type { Text as AppText, LibraryItem } from '@speed-reader/types';
import { generateId } from '@/utils/id';
import { readAsStringAsync } from 'expo-file-system';

type Tab = 'paste' | 'file';

export default function ImportScreen() {
  const router = useRouter();
  const { addEntry } = useLibraryStore();

  const [tab, setTab] = useState<Tab>('paste');
  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteAuthor, setPasteAuthor] = useState('');
  const [pasteContent, setPasteContent] = useState('');
  const [loading, setLoading] = useState(false);

  const handleClose = () => router.back();

  const importText = useCallback(
    async (title: string, author: string, content: string) => {
      if (!content.trim()) {
        Alert.alert('Error', 'Content cannot be empty.');
        return;
      }

      const id = generateId();
      const wordCount = countWords(content);
      const now = Date.now();

      const text: AppText = {
        id,
        title: title.trim() || 'Untitled',
        author: author.trim(),
        content,
        wordCount,
        createdAt: now,
        updatedAt: now,
      };

      const item: LibraryItem = {
        id: generateId(),
        textId: id,
        status: 'recent',
        progressWordIndex: 0,
        progressPct: 0,
        lastReadAt: now,
      };

      await insertText(text);
      await addEntry(text, item);
      router.back();
    },
    [addEntry, router],
  );

  const handlePasteImport = useCallback(async () => {
    setLoading(true);
    try {
      await importText(pasteTitle, pasteAuthor, pasteContent);
    } finally {
      setLoading(false);
    }
  }, [pasteTitle, pasteAuthor, pasteContent, importText]);

  const handleFilePick = useCallback(async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['text/plain', 'application/pdf'],
      copyToCacheDirectory: true,
    });

    if (result.canceled) return;

    const asset = result.assets[0];
    if (!asset) return;

    setLoading(true);
    try {
      let content = '';
      const isPdf = asset.mimeType === 'application/pdf' || asset.name?.endsWith('.pdf');

      if (isPdf) {
        const isWeb = Platform.OS === 'web';
        const buffer = await fileToArrayBuffer(asset.uri, isWeb);
        content = await extractTextFromPdf(buffer, (page, total) => {
          console.log(`Parsing PDF page ${page}/${total}`);
        });
      } else {
        // TXT file
        content = await readAsStringAsync(asset.uri);
      }

      const name = asset.name?.replace(/\.[^.]+$/, '') ?? 'Imported Text';
      await importText(name, '', content);
    } catch (err) {
      Alert.alert('Import Error', String(err));
    } finally {
      setLoading(false);
    }
  }, [importText]);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Import Text</Text>
        <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
          <X size={22} color="#FFF" />
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TabBtn label="Paste" icon={<ClipboardList size={16} color={tab === 'paste' ? '#FFF' : '#888'} />} active={tab === 'paste'} onPress={() => setTab('paste')} />
        <TabBtn label="File (TXT / PDF)" icon={<FileInput size={16} color={tab === 'file' ? '#FFF' : '#888'} />} active={tab === 'file'} onPress={() => setTab('file')} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {tab === 'paste' ? (
          <>
            <Field label="Title">
              <TextInput
                style={styles.input}
                value={pasteTitle}
                onChangeText={setPasteTitle}
                placeholder="Book or article title"
                placeholderTextColor="#555"
              />
            </Field>
            <Field label="Author (optional)">
              <TextInput
                style={styles.input}
                value={pasteAuthor}
                onChangeText={setPasteAuthor}
                placeholder="Author name"
                placeholderTextColor="#555"
              />
            </Field>
            <Field label="Content">
              <TextInput
                style={[styles.input, styles.textarea]}
                value={pasteContent}
                onChangeText={setPasteContent}
                placeholder="Paste your text here…"
                placeholderTextColor="#555"
                multiline
                textAlignVertical="top"
              />
            </Field>
            <TouchableOpacity
              style={[styles.primaryBtn, loading && styles.btnDisabled]}
              onPress={handlePasteImport}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.primaryBtnText}>Import</Text>
              )}
            </TouchableOpacity>
          </>
        ) : (
          <View style={styles.fileSection}>
            <View style={styles.fileIllustration}>
              <FileText size={64} color="#333" />
              <Text style={styles.fileHint}>Supports .txt and .pdf files</Text>
              <Text style={styles.fileSubhint}>PDF text is extracted client-side — no data is sent to any server.</Text>
            </View>
            <TouchableOpacity
              style={[styles.primaryBtn, loading && styles.btnDisabled]}
              onPress={handleFilePick}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.primaryBtnText}>Choose File</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function TabBtn({
  label,
  icon,
  active,
  onPress,
}: {
  label: string;
  icon: React.ReactNode;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.tab, active && styles.tabActive]}
      onPress={onPress}
    >
      {icon}
      <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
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
  title: { color: '#FFF', fontSize: 22, fontWeight: '700' },
  closeBtn: { padding: 8 },
  tabs: { flexDirection: 'row', paddingHorizontal: 20, gap: 8, marginBottom: 20 },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#111',
  },
  tabActive: { backgroundColor: '#222' },
  tabText: { color: '#888', fontSize: 14, fontWeight: '600' },
  tabTextActive: { color: '#FFF' },
  content: { paddingHorizontal: 20, paddingBottom: 40, gap: 16 },
  field: { gap: 8 },
  fieldLabel: { color: '#888', fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.8 },
  input: {
    backgroundColor: '#111',
    color: '#FFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#222',
  },
  textarea: { minHeight: 200, paddingTop: 14 },
  primaryBtn: {
    backgroundColor: '#E53E3E',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  btnDisabled: { opacity: 0.6 },
  primaryBtnText: { color: '#FFF', fontSize: 17, fontWeight: '700' },
  fileSection: { gap: 32 },
  fileIllustration: { alignItems: 'center', paddingVertical: 40, gap: 12 },
  fileHint: { color: '#CCC', fontSize: 18, fontWeight: '600' },
  fileSubhint: { color: '#666', fontSize: 13, textAlign: 'center', lineHeight: 20, maxWidth: 280 },
});
