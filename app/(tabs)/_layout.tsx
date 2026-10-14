import { SymbolView, SymbolViewProps } from 'expo-symbols';
import { Link, Tabs } from 'expo-router';
import { ColorValue, Pressable, Text, View } from 'react-native';

import { Logo } from '@/components/Logo';
import { useClientOnlyValue } from '@/components/useClientOnlyValue';
import { useTheme } from '@/constants/theme';
import { useT } from '@/lib/i18n';
import { useMyWins } from '@/lib/wins';

function icon(name: SymbolViewProps['name']) {
  return function TabIcon({ color }: { color: ColorValue }) {
    return <SymbolView name={name} tintColor={color} size={24} />;
  };
}

function BrandTitle() {
  const c = useTheme();
  const t = useT();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Logo size={28} />
      <Text style={{ color: c.text, fontSize: 17, fontWeight: '800' }}>
        {t.appTitle} <Text style={{ color: c.primary, fontSize: 13, fontWeight: '700' }}>{t.country}</Text>
      </Text>
    </View>
  );
}

function AboutButton() {
  const c = useTheme();
  const t = useT();
  return (
    <Link href="/about" asChild>
      <Pressable hitSlop={10} style={{ marginHorizontal: 16 }} accessibilityLabel={t.hSettings}>
        <SymbolView name={{ ios: 'gearshape', android: 'settings', web: 'settings' }} tintColor={c.primary} size={24} />
      </Pressable>
    </Link>
  );
}

export default function TabLayout() {
  const c = useTheme();
  const { newCount } = useMyWins();
  const t = useT();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.border },
        tabBarLabelStyle: { fontWeight: '600' },
        headerStyle: { backgroundColor: c.surface },
        headerShadowVisible: false,
        headerTitleStyle: { color: c.text, fontWeight: '800' },
        headerTintColor: c.primary,
        headerRight: () => <AboutButton />,
        // Disable the static render of the header on web
        // to prevent a hydration error in React Navigation v6.
        headerShown: useClientOnlyValue(false, true),
      }}>
      <Tabs.Screen name="index" options={{
        title: t.tabCheck, headerTitle: () => <BrandTitle />,
        tabBarIcon: icon({ ios: 'checkmark.seal', android: 'verified', web: 'verified' }),
      }} />
      <Tabs.Screen name="draws" options={{
        title: t.tabDraws, headerTitle: t.hDraws,
        tabBarIcon: icon({ ios: 'list.number', android: 'format_list_numbered', web: 'format_list_numbered' }),
      }} />
      <Tabs.Screen name="mybonds" options={{
        title: t.tabMyBonds, headerTitle: t.hMyBonds,
        tabBarBadge: newCount || undefined,
        tabBarBadgeStyle: { backgroundColor: c.gold, color: '#2E2100', fontWeight: '800' },
        tabBarIcon: icon({ ios: 'wallet.pass', android: 'wallet', web: 'wallet' }),
      }} />
      <Tabs.Screen name="lever" options={{
        title: t.tabLever, headerTitle: t.hLever,
        tabBarIcon: icon({ ios: 'dice', android: 'casino', web: 'casino' }),
      }} />
      <Tabs.Screen name="schedule" options={{
        title: t.tabSchedule, headerTitle: t.hSchedule,
        tabBarIcon: icon({ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }),
      }} />
    </Tabs>
  );
}
