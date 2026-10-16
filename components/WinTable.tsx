import { router } from 'expo-router';
import { Fragment, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/ui';
import { mono, radius, rupees, Theme, useLayout, useStyles, useTheme } from '@/constants/theme';
import { Win } from '@/lib/db';
import { useT } from '@/lib/i18n';

export type TableWin = Win & { owner?: string; isNew?: boolean };

const PAGE = 300;

/** All wins in one card: newest first, grouped by year, one row per prize. Long lists show in pages. */
export function WinTable({ wins }: { wins: TableWin[] }) {
  const c = useTheme();
  const s = useStyles(tableStyles);
  const t = useT();
  const { isWide } = useLayout();
  const [limit, setLimit] = useState(PAGE);
  const sorted = [...wins].sort((a, b) => b.date.localeCompare(a.date) || a.prize - b.prize);
  const rows = sorted.slice(0, limit);

  return (
    <View style={s.card}>
      {isWide ? (
        <View style={[s.row, s.head]}>
          <Text style={[s.headText, s.colPrize]}>{t.colPrize}</Text>
          <Text style={[s.headText, s.colNum]}>{t.colNumber}</Text>
          <Text style={[s.headText, s.colAmount]}>{t.colAmount}</Text>
          <Text style={[s.headText, s.colBond]}>{t.colBond}</Text>
          <Text style={[s.headText, s.colDraw]}>{t.colDraw}</Text>
          <Text style={[s.headText, s.colDate]}>{t.colDate}</Text>
          <Text style={[s.headText, s.colCity]}>{t.colCity}</Text>
        </View>
      ) : null}

      {rows.map((w, i) => {
        const year = w.date.slice(0, 4);
        const newYear = i === 0 || rows[i - 1].date.slice(0, 4) !== year;
        const prize = (
          <View style={[s.badge, w.prize === 1 ? s.badge1 : w.prize === 2 ? s.badge2 : s.badge3]}>
            <Text style={[s.badgeText, { color: w.prize === 1 ? c.goldText : w.prize === 2 ? c.primary : c.muted }]}>
              {t.prizeShort(w.prize)}
            </Text>
          </View>
        );
        const extra = (w.isNew || w.owner) ? (
          <Text style={s.extra}>
            {w.isNew ? <Text style={{ color: c.goldText, fontWeight: '800' }}>{t.newTag}  </Text> : null}
            {w.owner ? t.fromOwner(w.owner) : null}
          </Text>
        ) : null;
        return (
          <Fragment key={`${w.draw_id}-${w.bond_number}-${i}`}>
            {newYear ? <Text style={s.year}>{year}</Text> : null}
            {isWide ? (
              <View style={[s.row, w.isNew && s.rowNew]}>
                <View style={s.colPrize}>{prize}</View>
                <View style={s.colNum}>
                  <Text style={s.num}>{w.bond_number}</Text>
                  {extra}
                </View>
                <Text style={[s.amount, s.colAmount]}>{rupees(w.amount)}</Text>
                <Text style={[s.cell, s.colBond]}>{rupees(w.value)}</Text>
                <Text style={[s.cell, s.colDraw]}>#{w.draw_number}</Text>
                <Text style={[s.cell, s.colDate]}>{t.date(w.date)}</Text>
                <Text style={[s.cell, s.colCity]}>{t.city(w.city)}</Text>
              </View>
            ) : (
              <View style={[s.row, s.rowNarrow, w.isNew && s.rowNew]}>
                <View style={s.line}>
                  {prize}
                  <Text style={s.num}>{w.bond_number}</Text>
                  <Text style={[s.amount, { marginStart: 'auto' }]}>{rupees(w.amount)}</Text>
                </View>
                <Text style={s.cell}>
                  {t.winMeta(w.value, w.draw_number, t.date(w.date), t.city(w.city))}
                </Text>
                {extra}
              </View>
            )}
          </Fragment>
        );
      })}

      {sorted.length > rows.length ? (
        <View style={s.more}>
          <Text style={s.cell}>{t.showingLatest(rows.length, sorted.length)}</Text>
          <Pressable onPress={() => setLimit(l => l + PAGE)} hitSlop={6}
            style={({ pressed }) => [s.moreButton, pressed && { opacity: 0.7 }]}>
            <Text style={s.claimText}>{t.showMore}</Text>
          </Pressable>
        </View>
      ) : null}

      <Pressable onPress={() => router.push('/claim')} hitSlop={6} style={s.claim}>
        <Icon ios="checkmark.seal.fill" md="verified" size={16} color={c.primary} />
        <Text style={s.claimText}>{t.howToClaim}</Text>
        <Icon ios="chevron.right" md="chevron_right" size={14} color={c.primary} />
      </Pressable>
    </View>
  );
}

const tableStyles = (c: Theme) => StyleSheet.create({
  card: {
    backgroundColor: c.surface, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.border, overflow: 'hidden',
  },
  head: { backgroundColor: c.surfaceAlt, paddingVertical: 8 },
  headText: { color: c.muted, fontSize: 11, fontWeight: '800', letterSpacing: 0.6, textTransform: 'uppercase' },
  year: {
    color: c.primary, fontSize: 12, fontWeight: '800', letterSpacing: 1,
    paddingHorizontal: 14, paddingTop: 12, paddingBottom: 4,
  },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border,
  },
  rowNarrow: { flexDirection: 'column', alignItems: 'stretch', gap: 4 },
  rowNew: { backgroundColor: c.goldSoft },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  colPrize: { width: 56 },
  colNum: { flex: 1.3 },
  colAmount: { flex: 1.2 },
  colBond: { flex: 0.9 },
  colDraw: { flex: 0.7 },
  colDate: { flex: 1.2 },
  colCity: { flex: 1.1 },
  badge: { borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  badge1: { backgroundColor: c.goldSoft, borderWidth: 1, borderColor: c.gold },
  badge2: { backgroundColor: c.primarySoft },
  badge3: { backgroundColor: c.surfaceAlt },
  badgeText: { fontSize: 12, fontWeight: '800' },
  num: { color: c.text, fontSize: 17, letterSpacing: 2, ...mono },
  amount: { color: c.goldText, fontSize: 15, fontWeight: '800' },
  cell: { color: c.muted, fontSize: 13 },
  extra: { color: c.primary, fontSize: 12, fontWeight: '600' },
  claim: {
    flexDirection: 'row', alignItems: 'center', gap: 6, padding: 14,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border,
  },
  claimText: { color: c.primary, fontSize: 14, fontWeight: '700' },
  more: {
    alignItems: 'center', gap: 8, padding: 14,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border,
  },
  moreButton: { paddingHorizontal: 18, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: c.primarySoft },
});
