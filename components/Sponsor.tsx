import { useEffect, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';

import { Logo } from '@/components/Logo';
import { useTheme } from '@/constants/theme';
import { useT } from '@/lib/i18n';

const anchorLogo = require('../assets/images/anchorsofts-logo.png');

/** "AnchorSofts" drawn as text so it stays readable on light, dark and green backgrounds. */
export function AnchorWordmark({ size = 16, color }: { size?: number; color: string }) {
  const dark = useColorScheme() === 'dark';
  return (
    <Text style={{ fontSize: size, fontWeight: '800', color, letterSpacing: -0.3 }}>
      Anchor<Text style={{ color: dark || color === '#FFFFFF' ? '#7FA8FF' : '#2563EB' }}>Softs</Text>
    </Text>
  );
}

export function AnchorLogo({ size = 24 }: { size?: number }) {
  return <Image source={anchorLogo} style={{ width: size, height: size, borderRadius: size * 0.22 }} />;
}

/** One-line "Sponsored by [logo] AnchorSofts" credit. `onDark` for use on the green hero cards. */
export function SponsorStrip({ onDark }: { onDark?: boolean }) {
  const c = useTheme();
  const t = useT();
  const fg = onDark ? '#FFFFFF' : c.text;
  return (
    <View style={styles.strip}>
      <Text style={[styles.by, { color: onDark ? 'rgba(255,255,255,0.75)' : c.muted }]}>{t.sponsoredByShort}</Text>
      <AnchorLogo size={20} />
      <AnchorWordmark size={14} color={fg} />
    </View>
  );
}

/** Launch screen: app name, then "Sponsored by AnchorSofts". Fades out after ~1.8s or on tap. */
export function SponsorIntro({ onDone }: { onDone: () => void }) {
  const c = useTheme();
  const t = useT();
  const [opacity] = useState(() => new Animated.Value(1));
  const [rise] = useState(() => new Animated.Value(16));

  useEffect(() => {
    Animated.timing(rise, { toValue: 0, duration: 500, useNativeDriver: true }).start();
    const timer = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 350, useNativeDriver: true }).start(onDone);
    }, 1800);
    return () => clearTimeout(timer);
  }, [opacity, rise, onDone]);

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity, backgroundColor: c.bg, zIndex: 10 }]}>
      <Pressable style={styles.intro} onPress={onDone} accessibilityLabel="Skip intro">
        <Animated.View style={[styles.center, { transform: [{ translateY: rise }] }]}>
          <Logo size={108} />
          <Text style={[styles.name, { color: c.text }]}>{t.appTitle}</Text>
          <Text style={[styles.country, { color: c.primary }]}>{t.country}</Text>
        </Animated.View>

        <View style={styles.sponsor}>
          <Text style={[styles.sponsoredBy, { color: c.muted }]}>{t.sponsoredBy}</Text>
          <View style={styles.sponsorRow}>
            <AnchorLogo size={46} />
            <View>
              <AnchorWordmark size={24} color={c.text} />
              <Text style={[styles.tagline, { color: c.muted }]}>{t.sponsorTagline}</Text>
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  by: { fontSize: 12, fontWeight: '600' },
  intro: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  center: { alignItems: 'center', gap: 6 },
  name: { fontSize: 28, fontWeight: '800', marginTop: 14 },
  country: { fontSize: 14, fontWeight: '800', letterSpacing: 6 },
  sponsor: { position: 'absolute', bottom: 56, alignItems: 'center', gap: 10 },
  sponsoredBy: { fontSize: 11, fontWeight: '700', letterSpacing: 2 },
  sponsorRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tagline: { fontSize: 11, fontWeight: '600', marginTop: 1 },
});
