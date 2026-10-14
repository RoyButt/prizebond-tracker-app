import { getRandomValues } from 'expo-crypto';
import { LinearGradient } from 'expo-linear-gradient';
import { SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Card, content, makeStyles, Pill, SectionTitle, Segmented, WinCard } from '@/components/ui';
import { mono, radius, Theme, useLayout, useStyles, useTheme } from '@/constants/theme';
import { checkRange, digitFrequency, Freq, prefixFrequency, prefixWins, Win } from '@/lib/db';
import { useT } from '@/lib/i18n';

const MAX = 150;           // lever travel in px
const TRIGGER = MAX * 0.85;
const KNOB = 52;
const LEVER_W = 64;
type Mode = 'Pure random' | 'Hot digits';
type Len = 6 | 4 | 3 | 2;
const LENGTHS: Len[] = [6, 4, 3, 2];
/** Frequency views: 1 = single digits anywhere in the number, 2–4 = first N digits. */
type Group = 1 | 2 | 3 | 4;
const GROUPS: Group[] = [1, 2, 3, 4];
type Order = 'Most frequent' | 'Least frequent';
type PrefixInfo = { prefix: string; total: number; first: number; second: number; latest: string | null };

/** Uniform random integer in [0, n) from the OS crypto source, without modulo bias. */
function randInt(n: number) {
  const buf = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / n) * n;
  do { getRandomValues(buf); } while (buf[0] >= limit);
  return buf[0] % n;
}

/** Random entry weighted by how often it appeared in past winning numbers. */
function weightedPick(table: Freq[]) {
  const total = table.reduce((a, b) => a + b.count, 0);
  let r = randInt(total);
  for (const row of table) { r -= row.count; if (r < 0) return row.key; }
  return table[table.length - 1].key;
}

async function fetchTable(db: SQLiteDatabase, g: Group): Promise<Freq[]> {
  if (g > 1) return prefixFrequency(db, g);
  const digits = await digitFrequency(db);
  return digits.map(r => ({ key: String(r.digit), count: r.count })).sort((a, b) => b.count - a.count);
}

export default function LeverScreen() {
  const db = useSQLiteContext();
  const c = useTheme();
  const st = useStyles(makeStyles);
  const ls = useStyles(leverStyles);
  const t = useT();
  const { contentWidth } = useLayout();
  const [length, setLength] = useState<Len>(6);
  const [mode, setMode] = useState<Mode>('Pure random');
  const [reels, setReels] = useState<number[]>(Array(6).fill(0));
  const [spinning, setSpinning] = useState<boolean[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [tables, setTables] = useState<Partial<Record<Group, Freq[]>>>({});
  const [group, setGroup] = useState<Group>(1);
  const [order, setOrder] = useState<Order>('Most frequent');
  const [pastWins, setPastWins] = useState<Win[] | null>(null);
  const [prefixInfo, setPrefixInfo] = useState<PrefixInfo | null>(null);
  const [hint, setHint] = useState<string | null>(null);

  const [y] = useState(() => new Animated.Value(0));
  const busy = useRef(false);
  const fired = useRef(false);
  const spinRef = useRef<() => void>(() => {});

  // Reels share the machine width (capped so they don't get huge on tablets or with few digits).
  const machineW = Math.min(contentWidth, 600) - LEVER_W - 12;
  const reelW = Math.min(96, Math.floor((machineW - 32 - (length - 1) * 6) / length));
  const reelH = Math.min(Math.round(reelW * 1.35), 104);
  const digitSize = Math.min(54, Math.round(reelW * 0.62));

  const loadTable = useCallback((g: Group) => {
    fetchTable(db, g).then(rows => setTables(t => ({ ...t, [g]: rows })));
  }, [db]);

  useEffect(() => {
    fetchTable(db, 1).then(rows => setTables(t => ({ ...t, 1: rows })));
  }, [db]);

  function changeGroup(g: Group) {
    setGroup(g);
    if (!tables[g]) loadTable(g);
  }

  function changeLength(n: Len) {
    setLength(n);
    setReels(Array(n).fill(0));
    setPastWins(null);
    setPrefixInfo(null);
    // Show the matching frequency view, e.g. "First 3" for 3-digit picks.
    if (n <= 4) changeGroup(n as Group);
  }

  function makePick(n: Len): number[] {
    if (mode === 'Hot digits') {
      if (n === 6 && tables[1]) return Array.from({ length: n }, () => Number(weightedPick(tables[1]!)));
      if (n !== 6 && tables[n as Group]) return weightedPick(tables[n as Group]!).split('').map(Number);
    }
    return Array.from({ length: n }, () => randInt(10));
  }

  function spin() {
    busy.current = true;
    const n = length;
    const result = makePick(n);
    setHint(t.drawing);
    setPastWins(null);
    setPrefixInfo(null);
    setSpinning(Array(n).fill(true));
    const stopped: boolean[] = Array(n).fill(false);
    const timer = setInterval(() => setReels(r => r.map((d, i) => (stopped[i] ? d : randInt(10)))), 50);
    result.forEach((digit, i) => setTimeout(() => {
      stopped[i] = true;
      setReels(r => r.map((d, j) => (j === i ? digit : d)));
      setSpinning(sp => sp.map((v, j) => (j === i ? false : v)));
      if (i === n - 1) {
        clearInterval(timer);
        const num = result.join('');
        setHint(t.luckyPick(num));
        setHistory(h => [num, ...h].slice(0, 12));
        busy.current = false;
        if (n === 6) checkRange(db, num, num).then(setPastWins);
        else prefixWins(db, num).then(p => p && setPrefixInfo({ prefix: num, ...p }));
      }
    }, 450 + i * 220));
  }

  useEffect(() => { spinRef.current = spin; });

  function springBack() {
    Animated.spring(y, { toValue: 0, friction: 4, tension: 120, useNativeDriver: false }).start();
  }

  function pullWithButton() {
    if (busy.current) return;
    Animated.timing(y, { toValue: MAX, duration: 180, useNativeDriver: false }).start(() => {
      spin();
      springBack();
    });
  }

  // Refs are only read inside gesture callbacks, never during render.
  // eslint-disable-next-line react-hooks/refs
  const [pan] = useState(() => PanResponder.create({
    onStartShouldSetPanResponder: () => !busy.current,
    onMoveShouldSetPanResponder: () => !busy.current,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => { fired.current = false; },
    onPanResponderMove: (_, g) => {
      const pos = Math.max(0, Math.min(MAX, g.dy));
      y.setValue(pos);
      if (!fired.current && pos >= TRIGGER) { fired.current = true; spinRef.current(); }
    },
    onPanResponderRelease: () => {
      if (!fired.current) setHint('pullAllWay');
      Animated.spring(y, { toValue: 0, friction: 4, tension: 120, useNativeDriver: false }).start();
    },
  }));

  // Frequency card rows: all 10 digits, or the top / bottom 10 groups for prefixes.
  const table = tables[group] ?? [];
  const rows = group === 1 ? table : order === 'Most frequent' ? table.slice(0, 10) : table.slice(-10).reverse();
  const maxCount = table[0]?.count ?? 1;
  const minCount = table[table.length - 1]?.count ?? 0;
  const totalWins = table.reduce((a, b) => a + b.count, 0);
  const groups = 10 ** group;
  const pickRank = prefixInfo && tables[prefixInfo.prefix.length as Group]
    ? tables[prefixInfo.prefix.length as Group]!.findIndex(r => r.key === prefixInfo.prefix) + 1 : 0;

  return (
    <ScrollView style={st.screen} contentContainerStyle={content}>
      <Card>
        <Text style={st.meta}>{t.pickStyle}</Text>
        <Segmented options={['Pure random', 'Hot digits'] as Mode[]} value={mode} onChange={v => v && setMode(v)}
          format={m => (m === 'Pure random' ? t.pureRandom : t.hotDigits)} />
        <Text style={st.meta}>{t.numberLength}</Text>
        <Segmented options={LENGTHS} value={length} onChange={v => v && changeLength(v)} format={t.digits} />
      </Card>

      <View style={ls.machineRow}>
        <LinearGradient colors={['#F6D776', '#D9A425', '#A87808']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }}
          style={[ls.cabinet, { width: machineW }]}>
          <Text style={ls.plate}>{t.luckyDraw}</Text>
          <View style={ls.window}>
            {reels.map((d, i) => (
              <LinearGradient key={i} colors={['#C9CFCC', c.reel, c.reel, '#C9CFCC']}
                locations={[0, 0.3, 0.7, 1]} style={[ls.reel, { width: reelW, height: reelH }]}>
                <Text style={[ls.digit, { fontSize: digitSize }, spinning[i] && { color: '#8A938F' }]}>{d}</Text>
              </LinearGradient>
            ))}
          </View>
        </LinearGradient>

        <View style={ls.lever}>
          <View style={ls.slot} />
          <Animated.View style={[ls.rod, { height: Animated.add(Animated.subtract(MAX, y), 14) }]} />
          <Animated.View {...pan.panHandlers} style={[ls.knob, { transform: [{ translateY: y }] }]}>
            <View style={ls.knobShine} />
          </Animated.View>
        </View>
      </View>

      <Text style={[ls.hint, t.dir === 'rtl' && { fontFamily: undefined }]}>{hint === null ? t.pullDown : hint === 'pullAllWay' ? t.pullAllWay : hint}</Text>
      <View style={{ alignSelf: 'center', minWidth: 220 }}>
        <Button title={t.pullBtn} variant="gold" onPress={pullWithButton}
          icon={{ ios: 'arrow.down.circle.fill', md: 'arrow_circle_down' }} />
      </View>

      {prefixInfo ? (
        <Card style={{ borderColor: c.gold }}>
          <View style={st.sectionRow}>
            <Text style={st.section}>{t.startingWith(prefixInfo.prefix)}</Text>
            {pickRank ? <Pill text={t.rankOf(pickRank, 10 ** prefixInfo.prefix.length)} /> : null}
          </View>
          <View style={ls.infoRow}>
            <InfoTile value={prefixInfo.total.toLocaleString()} label={t.timesWon} />
            <InfoTile value={String(prefixInfo.first)} label={t.firstPrizes} />
            <InfoTile value={String(prefixInfo.second)} label={t.secondPrizes} />
          </View>
          {prefixInfo.latest ? <Text style={st.meta}>{t.lastWon(t.date(prefixInfo.latest))}</Text> : null}
        </Card>
      ) : null}

      {pastWins?.length ? (
        <View style={{ gap: 10 }}>
          <SectionTitle title={t.wonBefore} />
          {pastWins.map(w => <WinCard key={`${w.draw_id}`} win={w} />)}
        </View>
      ) : null}

      {history.length ? (
        <Card>
          <SectionTitle title={t.yourPicks} right={<Text style={st.meta}>{t.latestFirst}</Text>} />
          <View style={ls.history}>
            {history.map((h, i) => (
              <Text key={i} style={[ls.pick, i === 0 && ls.pickFirst]}>{h}</Text>
            ))}
          </View>
        </Card>
      ) : null}

      <Card>
        <SectionTitle title={t.freqTitle} />
        <Segmented options={GROUPS} value={group} onChange={v => v && changeGroup(v)}
          format={g => (g === 1 ? t.singleDigit : t.firstN(g))} />
        {group > 1 ? (
          <Segmented options={['Most frequent', 'Least frequent'] as Order[]} value={order}
            onChange={v => v && setOrder(v)} format={o => (o === 'Most frequent' ? t.mostFrequent : t.leastFrequent)} />
        ) : null}
        <Text style={st.meta}>
          {group === 1
            ? t.freqSingle(totalWins)
            : t.freqGroups(group, groups, Math.round(totalWins / groups), order === 'Most frequent')}
        </Text>

        {table.length ? rows.map((row, i) => {
          const tone = group === 1
            ? (i < 3 ? c.gold : i > 6 ? c.muted : c.primary)
            : (order === 'Most frequent' ? c.gold : c.muted);
          const mine = prefixInfo?.prefix === row.key;
          return (
            <View key={row.key} style={[ls.barRow, mine && ls.barRowMine]}>
              <Text style={[ls.barKey, { width: 14 * group + 6 }]}>{row.key}</Text>
              <View style={ls.barTrack}>
                <View style={[ls.bar, {
                  // Bars start from just below the minimum so small differences stay visible.
                  width: `${12 + ((row.count - minCount) / Math.max(1, maxCount - minCount)) * 88}%`,
                  backgroundColor: tone,
                }]} />
              </View>
              <Text style={[st.meta, { width: 62, textAlign: 'right' }]}>{row.count.toLocaleString()}</Text>
            </View>
          );
        }) : <Text style={st.meta}>{t.loading}</Text>}

        <Text style={st.meta}>
          {t.freqDisclaimer}
        </Text>
      </Card>
    </ScrollView>
  );
}

function InfoTile({ value, label }: { value: string; label: string }) {
  const ls = useStyles(leverStyles);
  return (
    <View style={ls.infoTile}>
      <Text style={ls.infoValue}>{value}</Text>
      <Text style={ls.infoLabel}>{label}</Text>
    </View>
  );
}

const leverStyles = (c: Theme) => StyleSheet.create({
  machineRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  cabinet: {
    borderRadius: 20, padding: 10, paddingTop: 8, gap: 8,
    shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 6,
  },
  plate: { color: '#5A3D00', fontWeight: '900', textAlign: 'center', letterSpacing: 3, fontSize: 12 },
  window: {
    flexDirection: 'row', gap: 6, padding: 6, borderRadius: 12, backgroundColor: '#14110A',
    justifyContent: 'center',
  },
  reel: { borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  digit: { color: '#14110A', fontWeight: '700', ...mono },
  lever: { width: LEVER_W, height: MAX + KNOB + 20 },
  slot: {
    position: 'absolute', left: LEVER_W / 2 - 9, top: KNOB / 2, bottom: 6, width: 18, borderRadius: 9,
    backgroundColor: '#14110A', borderWidth: 3, borderColor: '#A87808',
  },
  rod: {
    position: 'absolute', left: LEVER_W / 2 - 4, bottom: 10, width: 8, borderRadius: 4, backgroundColor: '#C8CDCB',
  },
  knob: {
    position: 'absolute', left: (LEVER_W - KNOB) / 2, top: 0, width: KNOB, height: KNOB, borderRadius: KNOB / 2,
    backgroundColor: '#D93636', borderWidth: 3, borderColor: '#F07070',
    shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 6, shadowOffset: { width: 0, height: 4 }, elevation: 5,
  },
  knobShine: {
    position: 'absolute', top: 7, left: 9, width: 16, height: 12, borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
  hint: { color: c.text, fontSize: 16, textAlign: 'center', fontWeight: '600', ...mono },
  history: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pick: {
    color: c.text, backgroundColor: c.surfaceAlt, paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: radius.sm, fontSize: 15, overflow: 'hidden', letterSpacing: 2, ...mono,
  },
  pickFirst: { backgroundColor: c.goldSoft, color: c.goldText },
  infoRow: { flexDirection: 'row', gap: 10 },
  infoTile: { flex: 1, backgroundColor: c.surfaceAlt, borderRadius: radius.md, padding: 10 },
  infoValue: { color: c.text, fontSize: 18, fontWeight: '800' },
  infoLabel: { color: c.muted, fontSize: 11, marginTop: 2 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.sm, paddingVertical: 2 },
  barRowMine: { backgroundColor: c.goldSoft, paddingHorizontal: 6, marginHorizontal: -6 },
  barKey: { color: c.text, fontSize: 16, letterSpacing: 1, ...mono },
  barTrack: { flex: 1, height: 10, backgroundColor: c.surfaceAlt, borderRadius: 5, overflow: 'hidden' },
  bar: { height: 10, borderRadius: 5 },
});
