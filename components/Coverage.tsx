import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card, Icon, Pill } from '@/components/ui';
import { rupees, Theme, useStyles, useTheme } from '@/constants/theme';
import { useT } from '@/lib/i18n';
import { coverage, Coverage, stats, Stats } from '@/lib/db';

const YEAR_MS = 365 * 24 * 3600 * 1000;

/** How far the stored results go, overall and per denomination (tap to expand). */
export function CoverageCard() {
  const db = useSQLiteContext();
  const c = useTheme();
  const cs = useStyles(coverageStyles);
  const t = useT();
  const [info, setInfo] = useState<Stats | null>(null);
  const [rows, setRows] = useState<Coverage[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    stats(db).then(setInfo);
    coverage(db).then(setRows);
  }, [db]);

  if (!info) return null;
  const latest = new Date(info.latest).getTime();

  return (
    <Card>
      <Pressable onPress={() => setOpen(o => !o)} style={cs.head} accessibilityRole="button">
        <View style={cs.badge}><Icon ios="checkmark.circle.fill" md="check_circle" size={22} color={c.primary} /></View>
        <View style={{ flex: 1 }}>
          <Text style={cs.title}>{t.coverageTitle(t.date(info.latest))}</Text>
          <Text style={cs.sub}>
            {t.coverageSub(info.draws, t.monthYear(info.first))}
            {info.updated ? ` · ${t.dbUpdatedOn(t.date(info.updated))}` : ''}
          </Text>
        </View>
        <Icon ios={open ? 'chevron.up' : 'chevron.down'} md={open ? 'expand_less' : 'expand_more'} size={18} color={c.muted} />
      </Pressable>

      {open ? rows.map(r => {
        const retired = latest - new Date(r.latest).getTime() > YEAR_MS;
        return (
          <View key={r.value} style={cs.row}>
            <Text style={cs.value}>{rupees(r.value)}</Text>
            <View style={{ flex: 1 }}>
              <Text style={cs.latest}>{t.date(r.latest)}</Text>
              <Text style={cs.sub}>{t.coverageRow(r.draw_number, r.draws, t.monthYear(r.first))}</Text>
            </View>
            {retired ? <Pill text={t.discontinued} tone="plain" /> : <Pill text={t.latest} tone="green" />}
          </View>
        );
      }) : null}
    </Card>
  );
}

const coverageStyles = (c: Theme) => StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  badge: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: c.primarySoft,
    alignItems: 'center', justifyContent: 'center',
  },
  title: { color: c.text, fontSize: 15, fontWeight: '700' },
  sub: { color: c.muted, fontSize: 12, marginTop: 2 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border,
  },
  value: { color: c.text, fontWeight: '800', fontSize: 14, width: 84 },
  latest: { color: c.text, fontSize: 13, fontWeight: '600' },
});
