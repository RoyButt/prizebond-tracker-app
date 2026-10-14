import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode, useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, DimensionValue, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { radius, useTheme } from '@/constants/theme';

/** True when the user has asked the OS to reduce motion; glitter then stays still. */
export function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => sub?.remove();
  }, []);
  return reduce;
}

/** A soft band of light that sweeps across its parent every few seconds. */
function Shimmer() {
  const [x] = useState(() => new Animated.Value(0));
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(x, { toValue: 1, duration: 1400, useNativeDriver: true }),
      Animated.delay(1600),
      Animated.timing(x, { toValue: 0, duration: 0, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [x]);

  const translateX = x.interpolate({ inputRange: [0, 1], outputRange: [-140, width + 140] });
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      <Animated.View style={[styles.band, { transform: [{ translateX }, { rotate: '18deg' }] }]}>
        <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.5)', 'rgba(255,255,255,0)']}
          start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ flex: 1 }} />
      </Animated.View>
    </View>
  );
}

const SPARKLES: { top: DimensionValue; left: DimensionValue; size: number; delay: number }[] = [
  { top: '10%', left: '88%', size: 16, delay: 0 },
  { top: '62%', left: '94%', size: 11, delay: 500 },
  { top: '78%', left: '52%', size: 12, delay: 900 },
  { top: '14%', left: '46%', size: 10, delay: 1300 },
  { top: '70%', left: '6%', size: 9, delay: 300 },
];

function Sparkle({ top, left, size, delay, color }: (typeof SPARKLES)[number] & { color: string }) {
  const [v] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(delay),
      Animated.timing(v, { toValue: 1, duration: 450, useNativeDriver: true }),
      Animated.timing(v, { toValue: 0, duration: 550, useNativeDriver: true }),
      Animated.delay(1200 - delay / 2),
    ]));
    loop.start();
    return () => loop.stop();
  }, [v, delay]);

  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1.2] });
  return (
    <Animated.Text style={{ position: 'absolute', top, left, fontSize: size, color, opacity: v, transform: [{ scale }] }}>
      ✦
    </Animated.Text>
  );
}

/** Gold-framed card with a light sweep and twinkling sparkles, for brand-new prizes. */
export function GlitterCard({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  const reduce = useReduceMotion();
  return (
    <View style={[styles.card, { backgroundColor: c.goldSoft, borderColor: c.gold, shadowColor: c.gold }, style]}>
      {children}
      {reduce ? null : (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Shimmer />
          {SPARKLES.map((s, i) => <Sparkle key={i} {...s} color={c.gold} />)}
        </View>
      )}
    </View>
  );
}

/** Pulsing "✨ NEW PRIZE" pill. */
export function NewBadge({ text = 'NEW PRIZE' }: { text?: string }) {
  const reduce = useReduceMotion();
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduce) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 700, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [pulse, reduce]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] });
  return (
    <Animated.View style={{ transform: [{ scale }], alignSelf: 'flex-start' }}>
      <LinearGradient colors={['#FCE38A', '#E8B730', '#C99A1A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={styles.badge}>
        <Text style={styles.badgeText}>✨ {text}</Text>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 2, borderRadius: radius.lg, overflow: 'hidden',
    shadowOpacity: 0.45, shadowRadius: 12, shadowOffset: { width: 0, height: 0 }, elevation: 6,
  },
  band: { position: 'absolute', top: -40, bottom: -40, width: 90 },
  badge: { borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { color: '#2E2100', fontSize: 11, fontWeight: '900', letterSpacing: 0.8 },
});
