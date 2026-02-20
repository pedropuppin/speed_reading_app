import { View, StyleSheet } from 'react-native';

interface Props {
  progress: number; // 0–1
  color?: string;
  height?: number;
}

export function ProgressBar({ progress, color = '#E53E3E', height = 2 }: Props) {
  return (
    <View style={[styles.track, { height }]}>
      <View
        style={[
          styles.fill,
          {
            width: `${Math.min(100, Math.max(0, progress * 100))}%`,
            backgroundColor: color,
            height,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: '100%', backgroundColor: '#1A1A1A' },
  fill: {},
});
