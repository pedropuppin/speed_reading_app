import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

const PRESET_COLORS = [
  '#000000', '#FFFFFF', '#1A1A2E', '#16213E', '#0F3460',
  '#E53E3E', '#E6A817', '#38A169', '#3182CE', '#805AD5',
];

interface Props {
  label: string;
  value: string;
  onChange: (color: string) => void;
}

export function ColorPicker({ label, value, onChange }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Text style={styles.label}>{label}</Text>
        <View style={[styles.preview, { backgroundColor: value }]} />
      </View>
      <View style={styles.swatches}>
        {PRESET_COLORS.map((color) => (
          <TouchableOpacity
            key={color}
            style={[
              styles.swatch,
              { backgroundColor: color },
              value === color && styles.swatchActive,
            ]}
            onPress={() => onChange(color)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { color: '#CCC', fontSize: 15 },
  preview: { width: 28, height: 28, borderRadius: 6, borderWidth: 1, borderColor: '#333' },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  swatch: {
    width: 28,
    height: 28,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#333',
  },
  swatchActive: {
    borderWidth: 2,
    borderColor: '#FFF',
  },
});
