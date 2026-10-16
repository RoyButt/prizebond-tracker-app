import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode, Ref, useState } from 'react';
import {
  ColorValue, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle,
} from 'react-native';

import { GlitterCard, NewBadge } from '@/components/Glitter';
import { MAX_WIDTH, mono, radius, rupees, Theme, useStyles, useTheme } from '@/constants/theme';
import { Win } from '@/lib/db';
import { useT } from '@/lib/i18n';
import { afterTax, TAX_RATE, useSettings } from '@/lib/settings';

/** SF Symbol on iOS, Material Symbol on Android and web. */
export function Icon({ ios, md, size = 20, color }: { ios: string; md: string; size?: number; color: ColorValue }) {
  return <SymbolView name={{ ios, android: md, web: md } as never} tintColor={color} size={size} />;
}

/** Centred, width-capped content area used by every screen. */
export const content: ViewStyle = {
  width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', padding: 16, gap: 14, paddingBottom: 40,
};

export function Hero({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  return (
    <LinearGradient colors={[c.heroFrom, c.heroTo]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={[{ borderRadius: radius.lg, padding: 20, gap: 14, overflow: 'hidden' }, style]}>
      {children}
    </LinearGradient>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const st = useStyles(makeStyles);
  return <View style={[st.card, style]}>{children}</View>;
}

export function SectionTitle({ title, right }: { title: string; right?: ReactNode }) {
  const st = useStyles(makeStyles);
  return (
    <View style={st.sectionRow}>
      <Text style={st.section}>{title}</Text>
      {right}
    </View>
  );
}

export function Segmented<T extends string | number>({ options, value, onChange, format, allLabel }: {
  options: T[]; value: T | undefined; onChange: (v: T | undefined) => void;
  format?: (v: T) => string; allLabel?: string;
}) {
  const st = useStyles(makeStyles);
  const items: (T | undefined)[] = allLabel ? [undefined, ...options] : options;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}
      contentContainerStyle={st.chips}>
      {items.map(o => {
        const active = value === o;
        const label = o === undefined ? allLabel! : format ? format(o) : String(o);
        return (
          <Pressable key={String(o)} onPress={() => onChange(o)} style={[st.chip, active && st.chipOn]}>
            <Text style={[st.chipText, active && st.chipTextOn]}>{label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function Button({ title, onPress, disabled, variant = 'primary', icon }: {
  title: string; onPress: () => void; disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'gold'; icon?: { ios: string; md: string };
}) {
  const c = useTheme();
  const st = useStyles(makeStyles);
  const fg = variant === 'primary' ? c.primaryText : variant === 'gold' ? '#1F1600' : c.primary;
  return (
    <Pressable onPress={onPress} disabled={disabled}
      style={({ pressed }) => [st.btn, st[variant], (pressed || disabled) && { opacity: 0.7 }]}>
      {icon ? <Icon {...icon} size={18} color={fg} /> : null}
      <Text style={[st.btnText, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

export function Field(props: TextInputProps & { label: string; numeric?: boolean; ref?: Ref<TextInput> }) {
  const c = useTheme();
  const st = useStyles(makeStyles);
  const [focused, setFocused] = useState(false);
  const { label, numeric, style, ...rest } = props;
  return (
    <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 'auto', minWidth: 140 }}>
      <Text style={st.label}>{label}</Text>
      <TextInput
        placeholderTextColor={c.muted}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        {...rest}
        style={[st.input, numeric && st.inputNum, focused && { borderColor: c.primary }, style]}
      />
    </View>
  );
}

export function Pill({ text, tone = 'gold' }: { text: string; tone?: 'gold' | 'green' | 'plain' }) {
  const c = useTheme();
  const bg = tone === 'gold' ? c.goldSoft : tone === 'green' ? c.primarySoft : c.surfaceAlt;
  const fg = tone === 'gold' ? c.goldText : tone === 'green' ? c.primary : c.muted;
  return (
    <View style={{ backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 }}>
      <Text style={{ color: fg, fontSize: 12, fontWeight: '700' }}>{text}</Text>
    </View>
  );
}

/** A winning result shaped like a bond ticket. New (unseen) wins glitter. */
export function WinCard({ win, label, isNew }: { win: Win; label?: string; isNew?: boolean }) {
  const c = useTheme();
  const st = useStyles(makeStyles);
  const t = useT();
  const { settings } = useSettings();
  const body = (
    <>
      <View style={[st.winStripe, { backgroundColor: win.prize === 1 ? c.gold : win.prize === 2 ? c.primary : c.muted }]} />
      <View style={{ flex: 1, padding: 14, gap: 6 }}>
        {isNew ? (
          <View style={st.sectionRow}>
            <NewBadge />
            <Text style={[st.meta, { color: c.goldText, fontWeight: '700' }]}>{t.drawnOn(t.date(win.date))}</Text>
          </View>
        ) : null}
        <View style={st.sectionRow}>
          <Text style={st.winNum}>{win.bond_number}</Text>
          <Pill text={t.prizeName(win.prize)} tone={win.prize === 1 ? 'gold' : 'green'} />
        </View>
        <Text style={st.winAmount}>{rupees(win.amount)}</Text>
        <Text style={st.net}>{t.receive(afterTax(win.amount, settings.tax), TAX_RATE[settings.tax])}</Text>
        <Text style={st.meta}>{t.winMeta(win.value, win.draw_number, t.date(win.date), t.city(win.city))}</Text>
        {label ? <Text style={[st.meta, { color: c.primary }]}>{label}</Text> : null}
        <Pressable onPress={() => router.push('/claim')} hitSlop={6} style={st.claimLink}>
          <Text style={st.claimText}>{t.howToClaim}</Text>
          <Icon ios="chevron.right" md="chevron_right" size={14} color={c.primary} />
        </Pressable>
      </View>
    </>
  );
  return isNew
    ? <GlitterCard style={{ flexDirection: 'row' }}>{body}</GlitterCard>
    : <View style={st.win}>{body}</View>;
}

export function EmptyState({ icon, title, text }: { icon: { ios: string; md: string }; title: string; text?: string }) {
  const c = useTheme();
  const st = useStyles(makeStyles);
  return (
    <View style={st.empty}>
      <View style={st.emptyIcon}><Icon {...icon} size={28} color={c.primary} /></View>
      <Text style={st.emptyTitle}>{title}</Text>
      {text ? <Text style={[st.meta, { textAlign: 'center', maxWidth: 320 }]}>{text}</Text> : null}
    </View>
  );
}

export const makeStyles = (c: Theme) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  card: {
    backgroundColor: c.surface, borderRadius: radius.lg, padding: 16, gap: 12,
    borderWidth: StyleSheet.hairlineWidth, borderColor: c.border,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 1,
  },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  section: { color: c.text, fontSize: 17, fontWeight: '700' },
  meta: { color: c.muted, fontSize: 13, lineHeight: 18 },
  chips: { gap: 8, paddingVertical: 2 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill,
    backgroundColor: c.surfaceAlt, borderWidth: 1, borderColor: c.border,
  },
  chipOn: { backgroundColor: c.primary, borderColor: c.primary },
  chipText: { color: c.text, fontWeight: '600', fontSize: 13 },
  chipTextOn: { color: c.primaryText },
  btn: {
    flexDirection: 'row', gap: 8, justifyContent: 'center', alignItems: 'center',
    paddingVertical: 14, paddingHorizontal: 18, borderRadius: radius.md,
  },
  primary: { backgroundColor: c.primary },
  secondary: { backgroundColor: c.primarySoft },
  gold: { backgroundColor: c.gold },
  btnText: { fontWeight: '700', fontSize: 15 },
  label: { color: c.muted, fontSize: 12, fontWeight: '600', marginBottom: 6, letterSpacing: 0.3 },
  input: {
    backgroundColor: c.surfaceAlt, color: c.text, borderRadius: radius.md, borderWidth: 1.5,
    borderColor: c.border, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16,
  },
  inputNum: { fontSize: 19, letterSpacing: 2, ...mono },
  win: {
    flexDirection: 'row', backgroundColor: c.surface, borderRadius: radius.lg, overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth, borderColor: c.border,
  },
  winStripe: { width: 6 },
  winNum: { color: c.text, fontSize: 24, letterSpacing: 3, ...mono },
  winAmount: { color: c.goldText, fontSize: 18, fontWeight: '800' },
  net: { color: c.text, fontSize: 13, fontWeight: '600' },
  claimLink: { flexDirection: 'row', alignItems: 'center', gap: 2, alignSelf: 'flex-start', marginTop: 2 },
  claimText: { color: c.primary, fontSize: 13, fontWeight: '700' },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 36 },
  emptyIcon: {
    width: 60, height: 60, borderRadius: 30, backgroundColor: c.primarySoft,
    alignItems: 'center', justifyContent: 'center', marginBottom: 4,
  },
  emptyTitle: { color: c.text, fontSize: 16, fontWeight: '700' },
});
