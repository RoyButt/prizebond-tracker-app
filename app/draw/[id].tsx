import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';

import { content, Hero, makeStyles, Pill } from '@/components/ui';
import { mono, radius, Theme, useLayout, useStyles } from '@/constants/theme';
import { BondType, DrawRow, drawInfo, drawNumbers } from '@/lib/db';
import { useT } from '@/lib/i18n';

export default function DrawDetail() {
  const db = useSQLiteContext();
  const st = useStyles(makeStyles);
  const ns = useStyles(numStyles);
  const t = useT();
  const { contentWidth } = useLayout();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const [info, setInfo] = useState<(DrawRow & BondType) | null>(null);
  const [numbers, setNumbers] = useState<{ bond_number: string; prize: number }[]>([]);
  const perRow = Math.max(3, Math.floor(contentWidth / 96));

  useEffect(() => {
    drawInfo(db, id).then(setInfo);
    drawNumbers(db, id).then(setNumbers);
  }, [db, id]);

  // Third prize lists are long (1,000+ numbers), so pack them into rows for SectionList.
  const sections = useMemo(() => [1, 2, 3].map(prize => {
    const nums = numbers.filter(n => n.prize === prize).map(n => n.bond_number);
    const rows: string[][] = [];
    const cols = prize === 3 ? perRow : Math.max(2, Math.floor(perRow / 2));
    for (let i = 0; i < nums.length; i += cols) rows.push(nums.slice(i, i + cols));
    return { prize, count: nums.length, cols, data: rows };
  }).filter(sec => sec.count), [numbers, perRow]);

  const amount = (p: number) => info ? [0, info.first_prize, info.second_prize, info.third_prize][p] : 0;

  return (
    <View style={st.screen}>
      <Stack.Screen options={{ title: info ? t.drawN(info.draw_number) : t.hDraw }} />
      <SectionList
        contentContainerStyle={content}
        sections={sections}
        keyExtractor={(row, i) => row[0] + i}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={info ? (
          <Hero>
            <Text style={ns.heroValue}>{t.prizeBond(info.value)}</Text>
            <Text style={ns.heroMeta}>
              {t.drawN(info.draw_number)} · {t.date(info.date)} · {t.city(info.city)}
            </Text>
            <View style={ns.prizes}>
              {[1, 2, 3].map(p => (
                <View key={p} style={ns.prizeTile}>
                  <Text style={ns.prizeName}>{t.prizeName(p)}</Text>
                  <Text style={ns.prizeAmount} numberOfLines={1} adjustsFontSizeToFit>{t.compact(amount(p))}</Text>
                </View>
              ))}
            </View>
          </Hero>
        ) : null}
        renderSectionHeader={({ section }) => (
          <View style={[st.sectionRow, { marginTop: 10 }]}>
            <Text style={st.section}>{t.prizeName(section.prize)}</Text>
            <Pill text={t.numbersCount(section.count)}
              tone={section.prize === 1 ? 'gold' : 'green'} />
          </View>
        )}
        renderItem={({ item, section }) => (
          <View style={ns.row}>
            {item.map(n => (
              <View key={n} style={[ns.cell, section.prize === 1 && ns.cellFirst, section.prize === 2 && ns.cellSecond]}>
                <Text style={[ns.num, section.prize < 3 && ns.numBig]}>{n}</Text>
              </View>
            ))}
            {Array.from({ length: section.cols - item.length }, (_, i) => <View key={i} style={{ flex: 1 }} />)}
          </View>
        )}
      />
    </View>
  );
}

const numStyles = (c: Theme) => StyleSheet.create({
  heroValue: { color: '#FFFFFF', fontSize: 24, fontWeight: '800' },
  heroMeta: { color: 'rgba(255,255,255,0.8)', fontSize: 14, marginTop: -6 },
  prizes: { flexDirection: 'row', gap: 10 },
  prizeTile: { flex: 1, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 12, padding: 10 },
  prizeName: { color: 'rgba(255,255,255,0.75)', fontSize: 11 },
  prizeAmount: { color: '#FFE08A', fontSize: 15, fontWeight: '800', marginTop: 2 },
  row: { flexDirection: 'row', gap: 8, marginTop: 8 },
  cell: {
    flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: radius.sm,
    backgroundColor: c.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: c.border,
  },
  cellFirst: { backgroundColor: c.goldSoft, borderColor: c.gold },
  cellSecond: { backgroundColor: c.primarySoft, borderColor: c.primary },
  num: { color: c.text, fontSize: 15, letterSpacing: 1, ...mono },
  numBig: { fontSize: 22, letterSpacing: 2 },
});
