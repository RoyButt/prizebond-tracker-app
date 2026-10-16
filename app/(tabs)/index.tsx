import { useAudioPlayer } from 'expo-audio';
import { Asset } from 'expo-asset';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Logo } from '@/components/Logo';
import { NewPrizesBanner } from '@/components/NewPrizes';
import { SponsorStrip } from '@/components/Sponsor';
import { TableWin, WinTable } from '@/components/WinTable';
import {
  Button, Card, content, EmptyState, Field, Hero, makeStyles, SectionTitle, Segmented,
} from '@/components/ui';
import { rupees, useLayout, useStyles } from '@/constants/theme';
import { useT } from '@/lib/i18n';
import { bondTypes, checkRange, parseLookup, Stats, stats } from '@/lib/db';
import { useMyBonds } from '@/lib/myBonds';
import { MyWin, useMyWins } from '@/lib/wins';

const TADA = require('@/assets/sounds/tada.wav');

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
  const [query, setQuery] = useState('');
  const input = useRef<TextInput>(null);
  const tada = useAudioPlayer(TADA);
  const [results, setResults] = useState<TableWin[] | null>(null);
  const [searchId, setSearchId] = useState(0);
  const [message, setMessage] = useState('');

  useEffect(() => {
    bondTypes(db).then(t => setValues(t.map(x => x.value)));
    stats(db).then(setInfo);
  }, [db]);

  async function check() {
    const range = parseLookup(query);
    if (!range) { setMessage(t.errEnterNumber); setResults(null); return; }
    show(await checkRange(db, range.start, range.end, value));
    setMessage(range.prefix ? t.resultsStarting(range.prefix) : t.resultsFor(range.start, range.end));
    // Ready for the next number or series straight away.
    setQuery('');
    input.current?.focus();
  }

  async function checkMine() {
    if (!bonds.length) { setMessage(t.addFirst); setResults(null); return; }
    show(wins as MyWin[]);
    setMessage(t.resultsForSaved(bonds.length));
  }

  /** Shows results and plays the "ta-daaa" when there is at least one prize; silent otherwise. */
  function show(found: TableWin[]) {
    setResults(found);
    setSearchId(n => n + 1);
    if (!found.length) return;
    if (Platform.OS === 'web') {
      // Browsers may refuse to play sound; expo-audio's web player doesn't catch that.
      new Audio(Asset.fromModule(TADA).uri).play().catch(() => {});
    } else {
      tada.seekTo(0);
      tada.play();
    }
  }

  return (
    <View style={st.screen}>
      <ScrollView contentContainerStyle={content} keyboardShouldPersistTaps="handled">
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
            <Text style={st.meta}>{t.denomination}</Text>
            <Segmented options={values} value={value} onChange={setValue} format={rupees} allLabel={t.all} />
            <Field ref={input} label={t.bondNumber} numeric value={query} onChangeText={setQuery}
              keyboardType="number-pad" maxLength={6} returnKeyType="search" submitBehavior="submit"
              onSubmitEditing={check} />
            <Text style={st.meta}>{t.lookupHint}</Text>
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
          {results?.length ? <WinTable key={searchId} wins={results} /> : null}
          {results && !results.length ? (
            <EmptyState icon={{ ios: 'xmark.seal', md: 'search_off' }} title={t.noPrizes} text={t.noPrizesText} />
          ) : null}
        </View>
      </ScrollView>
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
