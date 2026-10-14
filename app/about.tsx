import { reloadAppAsync } from 'expo';
import Constants from 'expo-constants';
import { router, Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { I18nManager, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Logo } from '@/components/Logo';
import { AnchorLogo, AnchorWordmark } from '@/components/Sponsor';
import { Card, content, Hero, Icon, makeStyles, SectionTitle, Segmented } from '@/components/ui';
import { radius, SPONSOR, Theme, useStyles, useTheme } from '@/constants/theme';
import { Stats, stats } from '@/lib/db';
import { useT } from '@/lib/i18n';
import { Lang, TaxStatus, useSettings } from '@/lib/settings';

const PROMO_ICONS = [
  { ios: 'apps.iphone', md: 'devices' },
  { ios: 'book.closed.fill', md: 'menu_book' },
  { ios: 'graduationcap.fill', md: 'school' },
  { ios: 'waveform', md: 'record_voice_over' },
];

export default function AboutScreen() {
  const db = useSQLiteContext();
  const c = useTheme();
  const st = useStyles(makeStyles);
  const as = useStyles(aboutStyles);
  const t = useT();
  const { settings, update } = useSettings();
  const [info, setInfo] = useState<Stats | null>(null);
  const version = Constants.expoConfig?.version ?? '1.0.0';

  useEffect(() => { stats(db).then(setInfo); }, [db]);

  async function setLang(lang: Lang) {
    await update({ lang });
    // Text switches at once; a native app must restart to flip the layout direction.
    const rtl = lang === 'ur';
    if (Platform.OS !== 'web' && I18nManager.isRTL !== rtl) {
      I18nManager.allowRTL(rtl);
      I18nManager.forceRTL(rtl);
      reloadAppAsync().catch(() => {});
    }
  }

  return (
    <ScrollView style={st.screen} contentContainerStyle={content}>
      <Stack.Screen options={{ title: t.hSettings }} />

      <Hero style={{ alignItems: 'center' }}>
        <Logo size={84} />
        <View style={{ alignItems: 'center' }}>
          <Text style={as.name}>{t.appTitle}</Text>
          <Text style={as.country}>{t.country}</Text>
        </View>
        <Text style={as.version}>{t.version(version)}</Text>
      </Hero>

      <Card>
        <SectionTitle title={t.preferences} />
        <Text style={st.meta}>{t.language}</Text>
        <Segmented options={['en', 'ur'] as Lang[]} value={settings.lang} onChange={v => v && setLang(v)}
          format={l => (l === 'en' ? 'English' : 'اردو')} />
        <Text style={st.meta}>{t.taxStatus}</Text>
        <Segmented options={['filer', 'nonfiler'] as TaxStatus[]} value={settings.tax}
          onChange={v => v && update({ tax: v })} format={s => (s === 'filer' ? t.filer : t.nonFiler)} />
        <Text style={st.meta}>{t.taxHelp}</Text>
      </Card>

      <Pressable onPress={() => router.push('/claim')}
        style={({ pressed }) => [as.linkCard, pressed && { opacity: 0.85 }]}>
        <View style={as.linkIcon}><Icon ios="checkmark.seal.fill" md="verified" size={22} color={c.primary} /></View>
        <Text style={[st.section, { flex: 1 }]}>{t.hClaim}</Text>
        <Icon ios="chevron.right" md="chevron_right" size={18} color={c.muted} />
      </Pressable>

      <Pressable onPress={() => WebBrowser.openBrowserAsync(SPONSOR.url)}
        style={({ pressed }) => [as.sponsor, pressed && { opacity: 0.85 }]}>
        <Text style={as.sponsoredBy}>{t.sponsoredBy}</Text>
        <View style={as.sponsorRow}>
          <AnchorLogo size={56} />
          <View style={{ flex: 1 }}>
            <AnchorWordmark size={24} color={c.text} />
            <Text style={[st.meta, { marginTop: 2 }]}>{t.sponsorTagline}</Text>
          </View>
        </View>
        <View style={as.link}>
          <Text style={{ color: c.primary, fontWeight: '700' }}>{t.visitSite}</Text>
          <Icon ios="arrow.up.right" md="open_in_new" size={14} color={c.primary} />
        </View>
      </Pressable>

      <Card>
        <SectionTitle title={t.moreFromAnchor} />
        {t.promo.map((p, i) => (
          <Pressable key={p.url} onPress={() => WebBrowser.openBrowserAsync(p.url)}
            style={({ pressed }) => [as.promo, i > 0 && as.promoBorder, pressed && { opacity: 0.7 }]}>
            <View style={as.promoIcon}><Icon {...PROMO_ICONS[i]} size={20} color="#FFFFFF" /></View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={as.promoTitle}>{p.title}</Text>
              <Text style={st.meta}>{p.desc}</Text>
            </View>
            <Icon ios="arrow.up.right" md="open_in_new" size={14} color={c.muted} />
          </Pressable>
        ))}
      </Card>

      {info ? (
        <Card>
          <SectionTitle title={t.drawData} />
          <Row label={t.includesUpToLabel} value={t.date(info.latest)} />
          <Row label={t.drawsStored} value={t.drawsStoredValue(info.draws, t.date(info.first))} />
          <Row label={t.winningNumbers} value={info.numbers.toLocaleString()} />
          {info.updated ? <Row label={t.dbUpdated} value={t.date(info.updated)} /> : null}
        </Card>
      ) : null}

      <Card>
        <SectionTitle title={t.goodToKnow} />
        <Text style={st.meta}>{t.about1}</Text>
        <Text style={st.meta}>{t.about2}</Text>
        <Text style={st.meta}>{t.about3}</Text>
      </Card>
    </ScrollView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  const as = useStyles(aboutStyles);
  return (
    <View style={as.row}>
      <Text style={as.rowLabel}>{label}</Text>
      <Text style={as.rowValue}>{value}</Text>
    </View>
  );
}

const aboutStyles = (c: Theme) => StyleSheet.create({
  name: { color: '#FFFFFF', fontSize: 24, fontWeight: '800' },
  country: { color: '#FFE08A', fontSize: 13, fontWeight: '800', letterSpacing: 5, marginTop: 2 },
  version: { color: 'rgba(255,255,255,0.75)', fontSize: 13 },
  linkCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.lg,
    backgroundColor: c.surface, borderWidth: 1, borderColor: c.border,
  },
  linkIcon: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: c.primarySoft,
    alignItems: 'center', justifyContent: 'center',
  },
  sponsor: {
    borderRadius: radius.lg, borderWidth: 1, padding: 18, gap: 14, backgroundColor: c.surface, borderColor: c.border,
  },
  sponsoredBy: { fontSize: 11, fontWeight: '700', letterSpacing: 2, color: c.muted },
  sponsorRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  promo: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  promoBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border, paddingTop: 12 },
  promoIcon: {
    width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#4F46E5',
  },
  promoTitle: { color: c.text, fontSize: 15, fontWeight: '700' },
  row: {
    flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border,
  },
  rowLabel: { color: c.muted, fontSize: 14 },
  rowValue: { color: c.text, fontSize: 14, fontWeight: '700', flexShrink: 1, textAlign: 'right' },
});
