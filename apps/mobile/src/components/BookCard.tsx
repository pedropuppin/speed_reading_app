import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { MoreVertical, Star, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import type { Text as AppText, LibraryItem } from '@speed-reader/types';

interface Props {
  text: AppText;
  item: LibraryItem;
  horizontal?: boolean;
  onPress: () => void;
  onFavorite: () => void;
  onDelete: () => void;
}

export function BookCard({ text, item, horizontal = false, onPress, onFavorite, onDelete }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const isFavorite = item.status === 'favorite';
  const progressPct = Math.round(item.progressPct * 100);

  if (horizontal) {
    return (
      <TouchableOpacity style={styles.horizontal} onPress={onPress} activeOpacity={0.8}>
        <CoverImage uri={text.coverUri} size={64} />
        <View style={styles.horizontalInfo}>
          <Text style={styles.cardTitle} numberOfLines={1}>{text.title}</Text>
          {text.author ? <Text style={styles.cardAuthor} numberOfLines={1}>{text.author}</Text> : null}
          {progressPct > 0 && (
            <View style={styles.progressRow}>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
              </View>
              <Text style={styles.progressText}>{progressPct}%</Text>
            </View>
          )}
        </View>
        <View style={styles.menuContainer}>
          <TouchableOpacity onPress={() => setMenuOpen((p) => !p)} style={styles.menuBtn}>
            <MoreVertical size={18} color="#666" />
          </TouchableOpacity>
          {menuOpen && (
            <View style={styles.menu}>
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => { setMenuOpen(false); onFavorite(); }}
              >
                <Star size={14} color={isFavorite ? '#FFD700' : '#CCC'} />
                <Text style={styles.menuItemText}>{isFavorite ? 'Unfavorite' : 'Favorite'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => { setMenuOpen(false); onDelete(); }}
              >
                <Trash2 size={14} color="#E53E3E" />
                <Text style={[styles.menuItemText, { color: '#E53E3E' }]}>Delete</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <CoverImage uri={text.coverUri} size={120} />
      <View style={styles.cardBottom}>
        <View style={styles.cardTextInfo}>
          <Text style={styles.cardTitle} numberOfLines={2}>{text.title}</Text>
          {text.author ? <Text style={styles.cardAuthor} numberOfLines={1}>{text.author}</Text> : null}
        </View>
        <View style={styles.menuContainer}>
          <TouchableOpacity onPress={() => setMenuOpen((p) => !p)} style={styles.menuBtn}>
            <MoreVertical size={16} color="#666" />
          </TouchableOpacity>
          {menuOpen && (
            <View style={[styles.menu, { right: 0, top: 24 }]}>
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => { setMenuOpen(false); onFavorite(); }}
              >
                <Star size={14} color={isFavorite ? '#FFD700' : '#CCC'} />
                <Text style={styles.menuItemText}>{isFavorite ? 'Unfavorite' : 'Favorite'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => { setMenuOpen(false); onDelete(); }}
              >
                <Trash2 size={14} color="#E53E3E" />
                <Text style={[styles.menuItemText, { color: '#E53E3E' }]}>Delete</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
      {progressPct > 0 && (
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
        </View>
      )}
    </TouchableOpacity>
  );
}

function CoverImage({ uri, size }: { uri?: string; size: number }) {
  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={{ width: size, height: size * 1.4, borderRadius: 8 }}
        resizeMode="cover"
      />
    );
  }
  return (
    <View
      style={[
        styles.coverPlaceholder,
        { width: size, height: size * 1.4, borderRadius: 8 },
      ]}
    >
      <Text style={styles.coverPlaceholderText}>📖</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 130,
    backgroundColor: '#111',
    borderRadius: 12,
    overflow: 'hidden',
  },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 8,
  },
  cardTextInfo: { flex: 1 },
  cardTitle: { color: '#FFF', fontSize: 13, fontWeight: '600', lineHeight: 18 },
  cardAuthor: { color: '#888', fontSize: 11, marginTop: 2 },
  menuContainer: { position: 'relative' },
  menuBtn: { padding: 4 },
  menu: {
    position: 'absolute',
    right: 0,
    top: 24,
    backgroundColor: '#222',
    borderRadius: 10,
    paddingVertical: 6,
    minWidth: 130,
    zIndex: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  menuItemText: { color: '#CCC', fontSize: 14 },
  horizontal: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  horizontalInfo: { flex: 1, gap: 4 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  progressTrack: {
    height: 3,
    backgroundColor: '#222',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: 3,
    backgroundColor: '#E53E3E',
    borderRadius: 2,
  },
  progressText: { color: '#888', fontSize: 11 },
  coverPlaceholder: {
    backgroundColor: '#1A1A2E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverPlaceholderText: { fontSize: 32 },
});
