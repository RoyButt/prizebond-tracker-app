import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, SectionList, StyleSheet, Text, View } from 'react-native';

import { Card, content, EmptyState, Hero, Icon, makeStyles, Pill, Segmented } from '@/components/ui';
import { daysUntil, radius, rupees, Theme, todayIso, useStyles, useTheme } from '@/constants/theme';
import { drawIdsByDate } from '@/lib/db';
import { Strings, useT } from '@/lib/i18n';
import { ScheduleEntry, useSchedules } from '@/lib/schedule';

type Kind = 'National' | 'Premium';
type When = 'Upcoming' | 'Completed';
type Day = { date: string; draws: ScheduleEntry[] };

function whenText(t: Strings, days: number) {
  if (days === 0) return t.today;
  if (days === 1) return t.tomorrow;
  return days > 0 ? t.inDays(days) : '';
}

/** "Draw #109 · Lahore" — whichever of the two the schedule gives. */
function drawDetail(t: Strings, d: ScheduleEntry) {
  return [d.number ? t.drawN(d.number) : '', d.city ? t.city(d.city) : ''].filter(Boolean).join('  ·  ');
}

export default function ScheduleScreen() {
  const db = useSQLiteContext();
  const st = useStyles(makeStyles);
  const ss = useStyles(scheduleStyles);
  const t = useT();
  const schedules = useSchedules();
  const ur = t.dir === 'rtl';
  const [year, setYear] = useState<number>();
  const [kind, setKind] = useState<Kind>();
  const [when, setWhen] = useState<When>();
  const [results, setResults] = useState<Record<string, number>>({});
  const today = todayIso();

  // The next draw can be in a later year's schedule; open that year by default.
  const upcoming = useMemo(() => schedules.flatMap(s => s.draws).filter(d => d.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || b.value - a.value), [schedules, today]);
  const nextDate = upcoming[0]?.date;
  const nextDraws = upcoming.filter(d => d.date === nextDate);
  const schedule = schedules.find(s => s.year === (year ?? Number(nextDate?.slice(0, 4))))
    ?? schedules[schedules.length - 1];

  useEffect(() => { drawIdsByDate(db, schedule.year).then(setResults); }, [db, schedule.year]);

  const all = useMemo(() => [...schedule.draws].sort((a, b) => a.date.localeCompare(b.date) || b.value - a.value),
    [schedule.draws]);
  const left = all.filter(d => d.date >= today).length;
  const done = all.length - left;

  // Filter, then group by date (same-day draws share a card) and by month (sections).
  const sections = useMemo(() => {
    const filtered = all.filter(d =>
      (!kind || (d.type === 'premium') === (kind === 'Premium')) &&
      (!when || (d.date >= today) === (when === 'Upcoming')));
    const months = new Map<string, Day[]>();
    for (const d of filtered) {
      const key = d.date.slice(0, 7);
      const days = months.get(key) ?? [];
      const day = days.find(x => x.date === d.date);
      if (day) day.draws.push(d); else days.push({ date: d.date, draws: [d] });
      months.set(key, days);
    }
    return [...months].map(([key, data]) => ({ key, data }));
  }, [all, kind, when, today]);

  return (
    <View style={st.screen}>
      <SectionList
        contentContainerStyle={content}
        sections={sections}
        keyExtractor={d => d.date}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <View style={{ gap: 14 }}>
            <Hero>
              <View>
                <Text style={ss.heroTitle}>{t.scheduleTitle(schedule.year)}</Text>
                <Text style={ss.heroSub}>
                  {t.scheduleSource(ur || !schedule.source ? t.cdns : schedule.source,
                    schedule.issued ? t.date(schedule.issued) : undefined)}
                </Text>
              </View>

              {nextDate ? (
                <View style={ss.next}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={ss.nextLabel}>{t.nextDraw}</Text>
                    <View style={ss.countdown}>
                      <Text style={ss.countdownText}>{whenText(t, daysUntil(nextDate))}</Text>
                    </View>
                  </View>
                  {nextDraws.map(d => (
                    <Text key={d.value} style={ss.nextValue}>
                      {t.nextDrawLine(d.value, d.type === 'premium')}
                      {drawDetail(t, d) ? <Text style={ss.nextCity}>  ·  {drawDetail(t, d)}</Text> : null}
                    </Text>
                  ))}
                  <Text style={ss.nextDate}>
                    {t.weekday(nextDate)}{ur ? '، ' : ', '}{t.date(nextDate)}
                  </Text>
                </View>
              ) : null}

              <View style={ss.stats}>
                <Stat value={String(all.length)} label={t.totalDraws} />
                <Stat value={String(done)} label={t.completed} />
                <Stat value={String(left)} label={t.remaining} />
              </View>
            </Hero>

            <Card>
              {schedules.length > 1 ? (
                <Segmented options={schedules.map(s => s.year)} value={schedule.year}
                  onChange={y => y && setYear(y)} />
              ) : null}
              <Segmented options={['National', 'Premium'] as Kind[]} value={kind} onChange={setKind}
                allLabel={t.allBonds} format={k => (k === 'National' ? t.national : t.premium)} />
              <Segmented options={['Upcoming', 'Completed'] as When[]} value={when} onChange={setWhen}
                allLabel={t.wholeYear} format={w => (w === 'Upcoming' ? t.upcoming : t.completed)} />
            </Card>
          </View>
        }
        renderSectionHeader={({ section }) => (
          <Text style={[st.section, { marginTop: 8 }]}>{t.monthTitle(section.key)}</Text>
        )}
        renderItem={({ item }) => (
          <DayCard day={item} today={today} isNext={item.date === nextDate} results={results} />
        )}
        ListEmptyComponent={
          <EmptyState icon={{ ios: 'calendar', md: 'calendar_month' }}
            title={schedule.draws.length ? t.noMatch : t.comingSoon}
            text={schedule.draws.length ? t.tryFilter : t.notPublished} />
        }
        ListFooterComponent={schedule.note || schedule.reference ? (
          <View style={ss.footer}>
            <Icon ios="info.circle" md="info" size={16} color={ss.footerText.color as string} />
            <Text style={[ss.footerText, { flex: 1 }]}>
              {ur ? t.holidayNote : schedule.note}
              {schedule.reference ? `\n${t.reference(schedule.reference)}` : ''}
            </Text>
          </View>
        ) : null}
      />
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={heroTile.tile}>
      <Text style={heroTile.value}>{value}</Text>
      <Text style={heroTile.label} numberOfLines={1}>{label}</Text>
    </View>
  );
}

function DayCard({ day, today, isNext, results }: {
  day: Day; today: string; isNext: boolean; results: Record<string, number>;
}) {
  const c = useTheme();
  const ss = useStyles(scheduleStyles);
  const t = useT();
  const d = new Date(day.date + 'T00:00:00');
  const past = day.date < today;
  const days = daysUntil(day.date);

  return (
    <View style={[ss.card, isNext && ss.cardNext, past && { opacity: 0.8 }]}>
      <View style={[ss.dateTile, isNext && { backgroundColor: c.primary }, past && { backgroundColor: c.surfaceAlt }]}>
        <Text style={[ss.weekday, isNext && { color: c.primaryText }, past && { color: c.muted }]}>
          {t.weekdayShort(day.date)}
        </Text>
        <Text style={[ss.day, isNext && { color: c.primaryText }, past && { color: c.muted }]}>{d.getDate()}</Text>
      </View>

      <View style={{ flex: 1, gap: 10 }}>
        {day.draws.map(draw => {
          const id = results[`${draw.date}|${draw.value}`];
          return (
            <View key={draw.value} style={ss.drawRow}>
              <View style={{ flex: 1, gap: 3 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <Text style={ss.value}>{rupees(draw.value)}</Text>
                  {draw.type === 'premium' ? <Pill text={t.premium} /> : null}
                </View>
                {draw.city ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Icon ios="mappin.and.ellipse" md="location_on" size={13} color={c.muted} />
                    <Text style={ss.city}>{drawDetail(t, draw)}</Text>
                  </View>
                ) : draw.number ? (
                  <Text style={ss.city}>{t.drawN(draw.number)}</Text>
                ) : null}
              </View>
              {id ? (
                <Pressable onPress={() => router.push(`/draw/${id}`)} hitSlop={8}
                  style={({ pressed }) => [ss.resultsBtn, pressed && { opacity: 0.7 }]}>
                  <Text style={ss.resultsText}>{t.results}</Text>
                  <Icon ios="chevron.right" md="chevron_right" size={14} color={c.primary} />
                </Pressable>
              ) : past ? (
                <Pill text={t.held} tone="plain" />
              ) : isNext ? (
                <Pill text={whenText(t, days).toUpperCase()} tone="green" />
              ) : (
                <Text style={ss.when}>{whenText(t, days)}</Text>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const heroTile = StyleSheet.create({
  tile: { flex: 1, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 12, padding: 10 },
  value: { color: '#FFE08A', fontSize: 18, fontWeight: '800' },
  label: { color: 'rgba(255,255,255,0.75)', fontSize: 11, marginTop: 2 },
});

const scheduleStyles = (c: Theme) => StyleSheet.create({
  heroTitle: { color: '#FFFFFF', fontSize: 24, fontWeight: '800' },
  heroSub: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 2 },
  next: { backgroundColor: 'rgba(0,0,0,0.18)', borderRadius: 14, padding: 14, gap: 4 },
  nextLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  countdown: { backgroundColor: '#FFE08A', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 },
  countdownText: { color: '#3A2A00', fontSize: 12, fontWeight: '800' },
  nextValue: { color: '#FFFFFF', fontSize: 19, fontWeight: '800' },
  nextCity: { color: 'rgba(255,255,255,0.85)', fontSize: 15, fontWeight: '600' },
  nextDate: { color: '#FFE08A', fontSize: 14, fontWeight: '700', marginTop: 2 },
  stats: { flexDirection: 'row', gap: 10 },
  card: {
    flexDirection: 'row', gap: 14, backgroundColor: c.surface, borderRadius: radius.lg, padding: 14,
    borderWidth: 1, borderColor: c.border, marginTop: 10,
  },
  cardNext: { borderColor: c.primary, borderWidth: 2 },
  dateTile: {
    width: 56, height: 60, borderRadius: 14, backgroundColor: c.primarySoft,
    alignItems: 'center', justifyContent: 'center',
  },
  weekday: { color: c.primary, fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  day: { color: c.primary, fontSize: 24, fontWeight: '800', lineHeight: 28 },
  drawRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  value: { color: c.text, fontSize: 17, fontWeight: '800' },
  city: { color: c.muted, fontSize: 13 },
  resultsBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: c.primarySoft,
    borderRadius: radius.pill, paddingLeft: 12, paddingRight: 8, paddingVertical: 6,
  },
  resultsText: { color: c.primary, fontWeight: '700', fontSize: 13 },
  when: { color: c.muted, fontSize: 13, fontWeight: '600' },
  footer: {
    flexDirection: 'row', gap: 8, marginTop: 16, padding: 14, borderRadius: radius.md,
    backgroundColor: c.surfaceAlt,
  },
  footerText: { color: c.muted, fontSize: 12, lineHeight: 18 },
});
