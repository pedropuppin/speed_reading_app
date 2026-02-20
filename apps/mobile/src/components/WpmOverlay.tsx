import { View, Text, TouchableOpacity, StyleSheet, Modal, SafeAreaView } from 'react-native';
import { WpmControl } from './WpmControl';

interface Props {
  wpm: number;
  onChange: (wpm: number) => void;
  onClose: () => void;
}

export function WpmOverlay({ wpm, onChange, onClose }: Props) {
  return (
    <Modal animationType="slide" transparent presentationStyle="overFullScreen">
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Reading Speed (WPM)</Text>
            <TouchableOpacity onPress={onClose} style={styles.saveBtn}>
              <Text style={styles.saveBtnText}>Save</Text>
            </TouchableOpacity>
          </View>
          <WpmControl wpm={wpm} onChange={onChange} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  sheet: {
    backgroundColor: '#1A1A1A',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 48,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  title: { color: '#FFF', fontSize: 18, fontWeight: '700' },
  saveBtn: {},
  saveBtnText: { color: '#4A9EFF', fontSize: 17, fontWeight: '600' },
});
