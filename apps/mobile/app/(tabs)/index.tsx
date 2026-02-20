import { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useLibraryStore } from '@/stores/libraryStore';
import type { LibraryStatus } from '@speed-reader/types';
import { BookCard } from '@/components/BookCard';
import { SectionHeader } from '@/components/SectionHeader';

const SECTIONS: { status: LibraryStatus; label: string }[] = [
  { status: 'recent', label: 'Recent' },
  { status: 'in_progress', label: 'In Progress' },
  { status: 'favorite', label: 'Favorites' },
];

export default function LibraryScreen() {
  const router = useRouter();
  const { entries, loaded, getEntriesByStatus, removeEntry, toggleFavorite } = useLibraryStore();
  const [expandedSections, setExpandedSections] = useState<Set<LibraryStatus>>(
    new Set(['recent', 'in_progress', 'favorite']),
  );

  const toggleSection = useCallback((status: LibraryStatus) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(status)) next.delete(status);
      else next.add(status);
      return next;
    });
  }, []);

  const handleDelete = useCallback((textId: string, title: string) => {
    Alert.alert('Delete', `Delete "${title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => removeEntry(textId),
      },
    ]);
  }, [removeEntry]);

  if (!loaded) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator color="#E53E3E" style={{ marginTop: 40 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Library</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push('/import')}
          accessibilityLabel="Import text"
        >
          <Plus size={22} color="#FFF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {SECTIONS.map(({ status, label }) => {
          const sectionEntries = getEntriesByStatus(status);
          if (sectionEntries.length === 0) return null;
          const expanded = expandedSections.has(status);

          return (
            <View key={status} style={styles.section}>
              <SectionHeader
                label={label}
                count={sectionEntries.length}
                expanded={expanded}
                onToggle={() => toggleSection(status)}
              />
              {expanded && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.cardsRow}
                >
                  {sectionEntries.map(({ text, item }) => (
                    <BookCard
                      key={text.id}
                      text={text}
                      item={item}
                      onPress={() =>
                        router.push({
                          pathname: '/(reader)/[textId]',
                          params: { textId: text.id },
                        })
                      }
                      onFavorite={() => toggleFavorite(text.id)}
                      onDelete={() => handleDelete(text.id, text.title)}
                    />
                  ))}
                </ScrollView>
              )}
            </View>
          );
        })}

        {/* All books */}
        {entries.length > 0 && (
          <View style={styles.section}>
            <SectionHeader label="All" count={entries.length} expanded onToggle={() => {}} />
            <View style={styles.allList}>
              {entries.map(({ text, item }) => (
                <BookCard
                  key={text.id}
                  text={text}
                  item={item}
                  horizontal
                  onPress={() =>
                    router.push({
                      pathname: '/(reader)/[textId]',
                      params: { textId: text.id },
                    })
                  }
                  onFavorite={() => toggleFavorite(text.id)}
                  onDelete={() => handleDelete(text.id, text.title)}
                />
              ))}
            </View>
          </View>
        )}

        {entries.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No texts yet</Text>
            <Text style={styles.emptySubtitle}>
              Tap the + button to import a text file, PDF, or paste content.
            </Text>
            <TouchableOpacity
              style={styles.importButton}
              onPress={() => router.push('/import')}
            >
              <Text style={styles.importButtonText}>Import Text</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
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
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E53E3E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: { paddingBottom: 32 },
  section: { marginBottom: 24 },
  cardsRow: { paddingHorizontal: 20, gap: 16 },
  allList: { paddingHorizontal: 20, gap: 12 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: 80, paddingHorizontal: 32 },
  emptyTitle: { color: '#FFF', fontSize: 22, fontWeight: '700', marginBottom: 12 },
  emptySubtitle: { color: '#888', fontSize: 15, textAlign: 'center', lineHeight: 22 },
  importButton: {
    marginTop: 24,
    paddingHorizontal: 32,
    paddingVertical: 14,
    backgroundColor: '#E53E3E',
    borderRadius: 12,
  },
  importButtonText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
});
