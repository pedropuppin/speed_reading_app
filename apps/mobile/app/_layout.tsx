import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSettingsStore } from '@/stores/settingsStore';
import { useLibraryStore } from '@/stores/libraryStore';
import { getDatabase } from '@/db/database';

export default function RootLayout() {
  const loadSettings = useSettingsStore((s) => s.load);
  const loadLibrary = useLibraryStore((s) => s.load);

  useEffect(() => {
    // Initialize DB and load data
    getDatabase().then(() => {
      loadSettings();
      loadLibrary();
    });
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#000' },
          animation: 'fade',
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(reader)/[textId]" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="import" options={{ presentation: 'modal' }} />
      </Stack>
    </GestureHandlerRootView>
  );
}
