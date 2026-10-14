import { router, usePathname } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { GlitterCard, NewBadge } from '@/components/Glitter';
import { Button, Pill } from '@/components/ui';
import { mono, rupees, Theme, useStyles } from '@/constants/theme';
import { useT } from '@/lib/i18n';
import { afterTax, TAX_RATE, useSettings } from '@/lib/settings';
import { useMyWins } from '@/lib/wins';

const SHOW = 3;

/** Celebration banner listing wins on saved bonds that the user hasn't seen yet. */
export function NewPrizesBanner() {
  const st = useStyles(bannerStyles);
  const pathname = usePathname();
  const { wins, newCount, markAllSeen } = useMyWins();
  const t = useT();
  const { settings } = useSettings();
  if (!newCount) return null;

  // One row per new winning number (it may sit in two overlapping packets).
  const fresh = wins.filter((w, i, all) => w.isNew && all.findIndex(x => x.key === w.key) === i);
  const total = fresh.reduce((sum, w) => sum + w.amount, 0);

  return (
    <GlitterCard style={st.card}>
      <View style={{ gap: 6 }}>
        <NewBadge text={newCount > 1 ? t.newPrizes(newCount) : t.newPrize} />
        <Text style={st.title}>{t.congrats}</Text>
        <Text style={st.total}>{t.prizeMoney(total)}</Text>
        <Text style={st.net}>{t.afterTaxTotal(afterTax(total, settings.tax), TAX_RATE[settings.tax])}</Text>
      </View>

      {fresh.slice(0, SHOW).map(w => (
        <View key={w.key} style={st.row}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={st.num}>{w.bond_number}</Text>
            <Text style={st.meta}>{t.bannerRow(w.value, t.date(w.date), w.owner)}</Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 4 }}>
            <Pill text={t.prizeName(w.prize)} tone={w.prize === 1 ? 'gold' : 'green'} />
            <Text style={st.amount}>{rupees(w.amount)}</Text>
          </View>
        </View>
      ))}
      {fresh.length > SHOW ? <Text style={st.meta}>{t.moreInMyBonds(fresh.length - SHOW)}</Text> : null}

      <View style={st.actions}>
        {pathname !== '/mybonds' ? (
          <View style={{ flex: 1 }}>
            <Button title={t.viewAll} onPress={() => router.navigate('/mybonds')} />
          </View>
        ) : null}
        <View style={{ flex: 1 }}>
          <Button title={t.markSeen} variant="secondary" onPress={markAllSeen} />
        </View>
      </View>
      <View style={st.actions}>
        <Text style={[st.meta, { flex: 1 }]}>{t.confirmOfficial}</Text>
        <Text style={st.link} onPress={() => router.push('/claim')}>{t.howToClaim} ›</Text>
      </View>
    </GlitterCard>
  );
}

const bannerStyles = (c: Theme) => StyleSheet.create({
  card: { padding: 16, gap: 12 },
  title: { color: c.text, fontSize: 17, fontWeight: '800' },
  total: { color: c.goldText, fontSize: 22, fontWeight: '900' },
  net: { color: c.text, fontSize: 13, fontWeight: '600' },
  link: { color: c.primary, fontSize: 13, fontWeight: '700' },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.gold,
  },
  num: { color: c.text, fontSize: 20, letterSpacing: 2, ...mono },
  amount: { color: c.goldText, fontSize: 14, fontWeight: '800' },
  meta: { color: c.muted, fontSize: 12 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
