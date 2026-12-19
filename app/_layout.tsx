import { GestureHandlerRootView } from 'react-native-gesture-handler';
import '../global.css';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { Stack } from 'expo-router';
import { focusManager, QueryClientProvider } from '@tanstack/react-query';
import { queries } from '../src/api';
export default function Layout() {
  useEffect(() => {
    const listener = AppState.addEventListener('change', (status) =>
      focusManager.setFocused(status === 'active'),
    );
    return () => listener.remove();
  }, []);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queries}>
        <Stack screenOptions={{ headerShown: false, animation: 'fade' }} />
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
