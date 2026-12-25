import '@/lib/browserShim';
import '../global.css';
import React, { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Toaster } from 'sonner-native';
import { WorkSans_400Regular, WorkSans_500Medium, WorkSans_600SemiBold, WorkSans_700Bold } from '@expo-google-fonts/work-sans';
import { InstrumentSerif_400Regular } from '@expo-google-fonts/instrument-serif';
import { loadBrowserStorage } from '@/lib/browserShim';
import { AppProvider, useApp } from '@/lib/appState';
import { ThemeProvider, useTheme } from '@/lib/theme';
import { usePushNotifications } from '@/lib/notifications';

// Shows an error page instead of closing the app if a screen fails.
export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootStack() {
  const { user, isLoading } = useApp();
  const { theme } = useTheme();
  usePushNotifications(user?.id || null);
  useEffect(() => {
    if (!isLoading) SplashScreen.hideAsync().catch(() => {});
  }, [isLoading]);
  if (isLoading) return null;
  return (
    <>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <Stack id={undefined} screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!!user}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="agents/[id]" />
          <Stack.Screen name="channels/[id]" />
        </Stack.Protected>
        <Stack.Screen name="support" />
        <Stack.Protected guard={!user}>
          <Stack.Screen name="auth" />
        </Stack.Protected>
      </Stack>
      <Toaster position="top-center" richColors theme={theme} />
    </>
  );
}

export default function RootLayout() {
  const [storageReady, setStorageReady] = useState(false);
  const [fontsLoaded] = useFonts({
    WorkSans_400Regular,
    WorkSans_500Medium,
    WorkSans_600SemiBold,
    WorkSans_700Bold,
    InstrumentSerif_400Regular,
  });
  useEffect(() => {
    loadBrowserStorage().finally(() => setStorageReady(true));
  }, []);
  if (!fontsLoaded || !storageReady) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AppProvider>
            <RootStack />
          </AppProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
