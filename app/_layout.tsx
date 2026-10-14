import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, LocaleProvider, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteDatabase, SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { I18nManager, Platform, useColorScheme, View } from 'react-native';
import 'react-native-reanimated';

import { SponsorIntro } from '@/components/Sponsor';
import { useTheme } from '@/constants/theme';
import { applyRemoteUpdate, DB_NAME } from '@/lib/db';
import { useT } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { WinsProvider } from '@/lib/wins';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  // Ensure that reloading on `/draw/[id]` keeps a back button present.
  initialRouteName: '(tabs)',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

// Defined once: SQLiteProvider reopens the database (and remounts the navigator, losing the
// current screen) whenever these props change identity between renders.
const DB_ASSET = { assetId: require('../assets/prizebond.db') };
const initDb = async (db: SQLiteDatabase) => { applyRemoteUpdate(db).catch(() => {}); };

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return <AppShell />;
}

function AppShell() {
  const c = useTheme();
  const dark = useColorScheme() === 'dark';
  const base = dark ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: { ...base.colors, background: c.bg, card: c.surface, primary: c.primary, text: c.text, border: c.border },
  };
  const [intro, setIntro] = useState(true);
  const hideIntro = useCallback(() => setIntro(false), []);
  const t = useT();
  const { settings, loaded } = useSettings();
  const rtl = settings.lang === 'ur';

  // Layout direction follows the chosen language, not the phone's language. Native apps pick up
  // a direction change on next launch (the language switch in Settings reloads the app).
  useEffect(() => {
    if (!loaded) return;
    if (Platform.OS === 'web') {
      document.documentElement.dir = rtl ? 'rtl' : 'ltr';
      document.documentElement.lang = settings.lang;
    } else if (I18nManager.isRTL !== rtl) {
      I18nManager.allowRTL(rtl);
      I18nManager.forceRTL(rtl);
    }
  }, [loaded, rtl, settings.lang]);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <SQLiteProvider
        databaseName={DB_NAME}
        assetSource={DB_ASSET}
        onInit={initDb}>
        <WinsProvider>
          <LocaleProvider direction={rtl ? 'rtl' : 'ltr'}>
          <ThemeProvider value={theme}>
            <StatusBar style={dark ? 'light' : 'dark'} />
            <Stack screenOptions={{
              headerStyle: { backgroundColor: c.surface }, headerTintColor: c.primary, headerShadowVisible: false,
              headerTitleStyle: { color: c.text, fontWeight: '800' },
            }}>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="draw/[id]" options={{ title: t.hDraw }} />
              <Stack.Screen name="about" options={{ title: t.hSettings }} />
              <Stack.Screen name="claim" options={{ title: t.hClaim }} />
              <Stack.Screen name="scan" options={{ title: t.hScan, presentation: 'modal' }} />
            </Stack>
          </ThemeProvider>
          </LocaleProvider>
        </WinsProvider>
      </SQLiteProvider>
      {intro ? <SponsorIntro onDone={hideIntro} /> : null}
    </View>
  );
}
