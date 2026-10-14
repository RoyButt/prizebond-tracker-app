import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { CoverageCard } from '@/components/Coverage';
import { Card, content, EmptyState, Icon, makeStyles, Pill, Segmented } from '@/components/ui';
import { mono, radius, rupees, Theme, useLayout, useStyles, useTheme } from '@/constants/theme';
import { useT } from '@/lib/i18n';
import { bondTypes, DrawRow, listDraws, years } from '@/lib/db';

export default function DrawsScreen() {
  const db = useSQLiteContext();
  const st = useStyles(makeStyles);
  const t = useT();
  const { isWide } = useLayout();
  const columns = isWide ? 2 : 1;
  const [values, setValues] = useState<number[]>([]);
  const [allYears, setAllYears] = useState<string[]>([]);
  const [value, setValue] = useState<number>();
  const [year, setYear] = useState<string>();
  const [draws, setDraws] = useState<DrawRow[]>([]);

  useEffect(() => {
    bondTypes(db).then(t => setValues(t.map(x => x.value)));
    years(db).then(setAllYears);
  }, [db]);

  useEffect(() => { listDraws(db, value, year).then(setDraws); }, [db, value, year]);

  return (
    <View style={st.screen}>
      <FlatList
        key={columns}
        numColumns={columns}
        columnWrapperStyle={columns > 1 ? { gap: 14 } : undefined}
        contentContainerStyle={content}
        data={draws}
        keyExtractor={d => String(d.id)}
        ListHeaderComponent={
          <View style={{ gap: 14 }}>
            <CoverageCard />
            <Card>
              <Text style={st.meta}>{t.denomination}</Text>
              <Segmented options={values} value={value} onChange={setValue} format={rupees} allLabel={t.all} />
              <Text style={st.meta}>{t.year}</Text>
              <Segmented options={allYears} value={year} onChange={setYear} allLabel={t.allYears} />
              <Text style={st.meta}>{t.drawsCount(draws.length)}</Text>
            </Card>
          </View>
        }
        renderItem={({ item }) => <DrawCard draw={item} />}
        ListEmptyComponent={
          <EmptyState icon={{ ios: 'list.number', md: 'format_list_numbered' }} title={t.noDraws} text={t.noDrawsText} />
        }
      />
    </View>
  );
}

function DrawCard({ draw }: { draw: DrawRow }) {
  const c = useTheme();
  const ds = useStyles(drawStyles);
  const t = useT();
  return (
    <Pressable style={({ pressed }) => [ds.card, pressed && { opacity: 0.85 }]}
      onPress={() => router.push(`/draw/${draw.id}`)}>
      <View style={ds.top}>
        <Text style={ds.value}>{rupees(draw.value)}</Text>
        <Pill text={t.drawN(draw.draw_number)} tone="plain" />
      </View>
      <View style={ds.metaRow}>
        <Icon ios="calendar" md="calendar_month" size={14} color={c.muted} />
        <Text style={ds.meta}>{t.date(draw.date)}</Text>
        <Icon ios="mappin.and.ellipse" md="location_on" size={14} color={c.muted} />
        <Text style={ds.meta}>{t.city(draw.city)}</Text>
      </View>
      <View style={ds.first}>
        <Text style={ds.firstLabel}>{t.firstPrizeLabel}</Text>
        <Text style={ds.firstNum} numberOfLines={1} adjustsFontSizeToFit>{draw.first ?? '—'}</Text>
        <Icon ios="chevron.right" md="chevron_right" size={16} color={c.goldText} />
      </View>
    </Pressable>
  );
}

const drawStyles = (c: Theme) => StyleSheet.create({
  card: {
    flex: 1, backgroundColor: c.surface, borderRadius: radius.lg, padding: 16, gap: 10,
    borderWidth: StyleSheet.hairlineWidth, borderColor: c.border,
  },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  value: { color: c.text, fontSize: 20, fontWeight: '800' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' },
  meta: { color: c.muted, fontSize: 13, marginRight: 8 },
  first: {
    flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.goldSoft,
    borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10,
  },
  firstLabel: { color: c.goldText, fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  firstNum: { flex: 1, color: c.goldText, fontSize: 20, letterSpacing: 2, ...mono },
});
