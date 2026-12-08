// app/_layout.tsx
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import 'react-native-reanimated';

import { useColorScheme } from '@/components/useColorScheme';
import { initializeSecureMMKV } from '@/src/storage';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary
} from 'expo-router';

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  initialRouteName: '(tabs)',
};

// Prevent the splash screen from auto-hiding before asset and storage loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [isStorageReady, setIsStorageReady] = useState(false);

  const [fontsLoaded, fontError] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  // Unlock hardware-backed AES key and initialize encrypted MMKV on boot
  useEffect(() => {
    async function initStorage() {
      try {
        await initializeSecureMMKV();
      } catch (err) {
        console.error('[RootLayout] Failed to initialize secure MMKV:', err);
      } finally {
        setIsStorageReady(true);
      }
    }

    initStorage();
  }, []);

  // Expo Router uses Error Boundaries to catch font loading errors in the navigation tree.
  useEffect(() => {
    if (fontError) throw fontError;
  }, [fontError]);

  // Hide the splash screen only after BOTH fonts and encrypted storage are ready
  const isAppReady = fontsLoaded && isStorageReady;

  useEffect(() => {
    if (isAppReady) {
      SplashScreen.hideAsync();
    }
  }, [isAppReady]);

  if (!isAppReady) {
    return null;
  }

  return <RootLayoutNav />;
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
      </Stack>
    </ThemeProvider>
  );
}
