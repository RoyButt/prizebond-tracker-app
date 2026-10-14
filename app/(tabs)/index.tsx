import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { Logo } from '@/components/Logo';
import { NewPrizesBanner } from '@/components/NewPrizes';
import { SponsorStrip } from '@/components/Sponsor';
import {
  Button, Card, content, EmptyState, Field, Hero, makeStyles, SectionTitle, Segmented, WinCard,
} from '@/components/ui';
import { rupees, useLayout, useStyles } from '@/constants/theme';
import { useT } from '@/lib/i18n';
import { bondTypes, checkRange, normalize, Stats, stats, Win } from '@/lib/db';
import { useMyBonds } from '@/lib/myBonds';
import { MyWin, useMyWins } from '@/lib/wins';

type Result = Win & { owner?: string; isNew?: boolean };

export default function CheckScreen() {
  const db = useSQLiteContext();
  const st = useStyles(makeStyles);
  const { isWide } = useLayout();
  const { bonds } = useMyBonds();
  const { wins } = useMyWins();
  const t = useT();
  const [values, setValues] = useState<number[]>([]);
  const [info, setInfo] = useState<Stats | null>(null);
  const [value, setValue] = useState<number>();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [results, setResults] = useState<Result[] | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    bondTypes(db).then(t => setValues(t.map(x => x.value)));
    stats(db).then(setInfo);
  }, [db]);

  async function check() {
    const start = normalize(from);
    const end = to.trim() ? normalize(to) : start;
    if (!start || !end) { setMessage(t.errEnterNumber); setResults(null); return; }
    setResults(await checkRange(db, start, end, value));
    setMessage(t.resultsFor(start, end));
  }

  async function checkMine() {
    if (!bonds.length) { setMessage(t.addFirst); setResults(null); return; }
    setResults(wins as MyWin[]);
    setMessage(t.resultsForSaved(bonds.length));
  }

  return (
    <View style={st.screen}>
      <FlatList
        contentContainerStyle={content}
        data={results ?? []}
        keyExtractor={(w, i) => `${w.draw_id}-${w.bond_number}-${i}`}
        renderItem={({ item }) => <WinCard win={item} isNew={item.isNew} label={item.owner && t.fromOwner(item.owner)} />}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ gap: 14 }}>
            <NewPrizesBanner />
            <Hero>
              <View style={hs.brand}>
                <Logo size={52} />
                <View style={{ flex: 1 }}>
                  <Text style={hs.title}>{t.appTitle}</Text>
                  <Text style={hs.country}>{t.country}</Text>
                  <Text style={hs.subtitle}>{t.tagline}</Text>
                </View>
              </View>
              <View style={hs.stats}>
                <Stat label={t.statDraws} value={info ? String(info.draws) : '–'} />
                <Stat label={t.statNumbers} value={info ? info.numbers.toLocaleString() : '–'} />
                <Stat label={t.statUpTo} value={info ? t.monthYear(info.latest) : '–'} />
              </View>
              {info ? (
                <Text style={hs.updated}>
                  {t.includesUpTo(t.date(info.latest))}
                  {info.updated ? `  ·  ${t.updatedOn(t.date(info.updated))}` : ''}
                </Text>
              ) : null}
              <View style={hs.sponsor}>
                <SponsorStrip onDark />
              </View>
            </Hero>

            <Card>
              <SectionTitle title={t.checkYourBonds} />
              <View style={{ flexDirection: isWide ? 'row' : 'column', gap: 12 }}>
                <Field label={t.bondNumber} numeric value={from} onChangeText={setFrom}
                  placeholder="758760" keyboardType="number-pad" maxLength={7} returnKeyType="search"
                  onSubmitEditing={check} />
                <Field label={t.toOptional} numeric value={to} onChangeText={setTo}
                  placeholder="758860" keyboardType="number-pad" maxLength={7} />
              </View>
              <Text style={st.meta}>{t.denomination}</Text>
              <Segmented options={values} value={value} onChange={setValue} format={rupees} allLabel={t.all} />
              <View style={{ flexDirection: isWide ? 'row' : 'column', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Button title={t.checkNumbers} onPress={check} icon={{ ios: 'magnifyingglass', md: 'search' }} />
                </View>
                <View style={{ flex: 1 }}>
                  <Button title={t.checkSaved} variant="secondary" onPress={checkMine}
                    icon={{ ios: 'wallet.pass', md: 'wallet' }} />
                </View>
              </View>
              <Button title={t.scanWithCamera} variant="secondary" onPress={() => router.push('/scan')}
                icon={{ ios: 'camera.viewfinder', md: 'document_scanner' }} />
            </Card>

            {message ? (
              <SectionTitle title={message}
                right={results?.length ? <Text style={st.meta}>{t.winsCount(results.length)}</Text> : null} />
            ) : null}
          </View>
        }
        ListEmptyComponent={results ? (
          <EmptyState icon={{ ios: 'xmark.seal', md: 'search_off' }} title={t.noPrizes} text={t.noPrizesText} />
        ) : null}
      />
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={hs.stat}>
      <Text style={hs.statValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text style={hs.statLabel} numberOfLines={1}>{label}</Text>
    </View>
  );
}

const hs = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  title: { color: '#FFFFFF', fontSize: 24, fontWeight: '800' },
  country: { color: '#FFE08A', fontSize: 12, fontWeight: '800', letterSpacing: 4, marginTop: 1 },
  subtitle: { color: 'rgba(255,255,255,0.8)', fontSize: 14, marginTop: 2 },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 12, padding: 10 },
  statValue: { color: '#FFE08A', fontSize: 15, fontWeight: '800' },
  statLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 11, marginTop: 2 },
  updated: { color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '600' },
  sponsor: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.25)', paddingTop: 12 },
});
