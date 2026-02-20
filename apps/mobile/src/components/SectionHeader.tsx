import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ChevronDown, ChevronRight } from 'lucide-react-native';

interface Props {
  label: string;
  count?: number;
  expanded: boolean;
  onToggle: () => void;
}

export function SectionHeader({ label, count, expanded, onToggle }: Props) {
  return (
    <TouchableOpacity style={styles.container} onPress={onToggle} activeOpacity={0.7}>
      <Text style={styles.label}>{label}</Text>
      {count != null && <Text style={styles.count}>{count}</Text>}
      <View style={styles.spacer} />
      {expanded ? (
        <ChevronDown size={16} color="#888" />
      ) : (
        <ChevronRight size={16} color="#888" />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
  },
  label: { color: '#FFF', fontSize: 20, fontWeight: '700' },
  count: { color: '#888', fontSize: 14, fontWeight: '500' },
  spacer: { flex: 1 },
});
