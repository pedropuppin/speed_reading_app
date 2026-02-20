import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

interface Props {
  wpm: number;
  onChange: (wpm: number) => void;
}

export function WpmControl({ wpm, onChange }: Props) {
  const clamp = (v: number) => Math.max(50, Math.min(2000, v));

  return (
    <View style={styles.container}>
      <View style={styles.left}>
        <Btn label="-10" onPress={() => onChange(clamp(wpm - 10))} />
        <Btn label="-100" onPress={() => onChange(clamp(wpm - 100))} />
      </View>

      <View style={styles.center}>
        <Text style={styles.value}>{wpm}</Text>
        <Text style={styles.unit}>WPM</Text>
      </View>

      <View style={styles.right}>
        <Btn label="+10" onPress={() => onChange(clamp(wpm + 10))} />
        <Btn label="+100" onPress={() => onChange(clamp(wpm + 100))} />
      </View>
    </View>
  );
}

function Btn({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.btn} onPress={onPress}>
      <Text style={styles.btnText}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  left: { gap: 10 },
  right: { gap: 10 },
  center: { alignItems: 'center' },
  value: { color: '#FFF', fontSize: 52, fontWeight: '700' },
  unit: { color: '#888', fontSize: 13, fontWeight: '500' },
  btn: {
    backgroundColor: '#1A2A3A',
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 12,
    minWidth: 72,
    alignItems: 'center',
  },
  btnText: { color: '#4A9EFF', fontSize: 17, fontWeight: '700' },
});
