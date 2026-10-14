import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  Button, Card, content, EmptyState, Icon, makeStyles, Segmented, WinCard,
} from '@/components/ui';
import { mono, radius, rupees, Theme, todayIso, useStyles, useTheme } from '@/constants/theme';
import { bondTypes, checkNumbers, Win } from '@/lib/db';
import { useT } from '@/lib/i18n';
import { useMyBonds } from '@/lib/myBonds';
import { ocrSupported, scanBondNumbers } from '@/lib/ocr';

export default function ScanScreen() {
  const db = useSQLiteContext();
  const c = useTheme();
  const st = useStyles(makeStyles);
  const ss = useStyles(scanStyles);
  const t = useT();
  const { add } = useMyBonds();
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [found, setFound] = useState<string[] | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [values, setValues] = useState<number[]>([]);
  const [value, setValue] = useState<number>();
  const [wins, setWins] = useState<Win[] | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => { bondTypes(db).then(r => setValues(r.map(x => x.value))); }, [db]);

  if (!ocrSupported) {
    return (
      <ScrollView style={st.screen} contentContainerStyle={content}>
        <Stack.Screen options={{ title: t.hScan }} />
        <EmptyState icon={{ ios: 'camera.viewfinder', md: 'document_scanner' }} title={t.hScan} text={t.scanUnsupported} />
        <Button title={t.modeBulk} variant="secondary" onPress={() => router.back()} />
      </ScrollView>
    );
  }

  if (!permission?.granted) {
    return (
      <ScrollView style={st.screen} contentContainerStyle={content}>
        <Stack.Screen options={{ title: t.hScan }} />
        <EmptyState icon={{ ios: 'camera', md: 'photo_camera' }} title={t.hScan} text={t.cameraNeeded} />
        <Button title={t.allowCamera} onPress={requestPermission} />
      </ScrollView>
    );
  }

  async function capture() {
    if (!camera.current || busy) return;
    setBusy(true);
    setWins(null);
    setMessage('');
    try {
      const photo = await camera.current.takePictureAsync({ quality: 0.8 });
      const numbers = await scanBondNumbers(photo.uri);
      setFound(numbers);
      setPicked(new Set(numbers));
    } finally {
      setBusy(false);
    }
  }

  const selected = (found ?? []).filter(n => picked.has(n));

  function toggle(n: string) {
    setPicked(p => {
      const next = new Set(p);
      if (next.has(n)) next.delete(n); else next.add(n);
      return next;
    });
  }

  async function save() {
    const sorted = [...selected].sort();
    await add({
      label: t.scannedLabel(t.date(todayIso())), start: sorted[0], end: sorted[sorted.length - 1],
      value, numbers: sorted,
    });
    setMessage(t.scanAdded(sorted.length));
  }

  return (
    <ScrollView style={st.screen} contentContainerStyle={content}>
      <Stack.Screen options={{ title: t.hScan }} />
      {found === null ? (
        <>
          <View style={ss.cameraBox}>
            <CameraView ref={camera} style={StyleSheet.absoluteFill} facing="back" onCameraReady={() => setReady(true)} />
            <View pointerEvents="none" style={ss.frame} />
            {busy ? (
              <View style={ss.busy}>
                <ActivityIndicator color="#FFFFFF" />
                <Text style={ss.busyText}>{t.reading}</Text>
              </View>
            ) : null}
          </View>
          <Text style={[st.meta, { textAlign: 'center' }]}>{t.scanHelp}</Text>
          <Button title={t.capture} onPress={capture} disabled={!ready || busy}
            icon={{ ios: 'camera.fill', md: 'photo_camera' }} />
        </>
      ) : (
        <>
          <Card>
            <Text style={st.meta}>{found.length ? t.scanFound(found.length) : t.scanNone}</Text>
            <View style={ss.grid}>
              {found.map(n => {
                const on = picked.has(n);
                return (
                  <Pressable key={n} onPress={() => toggle(n)} style={[ss.chip, on && ss.chipOn]}>
                    <Icon ios={on ? 'checkmark.circle.fill' : 'circle'} md={on ? 'check_circle' : 'radio_button_unchecked'}
                      size={16} color={on ? c.primary : c.muted} />
                    <Text style={ss.num}>{n}</Text>
                  </Pressable>
                );
              })}
            </View>
            {found.length ? (
              <>
                <Text style={st.meta}>{t.denomination}</Text>
                <Segmented options={values} value={value} onChange={setValue} format={rupees} allLabel={t.any} />
                <Button title={t.scanCheck} variant="secondary" disabled={!selected.length}
                  onPress={() => checkNumbers(db, selected, value).then(setWins)} />
                <Button title={t.scanAdd(selected.length)} disabled={!selected.length} onPress={save}
                  icon={{ ios: 'plus.circle.fill', md: 'add_circle' }} />
              </>
            ) : null}
            {message ? <Text style={[st.meta, { color: c.primary, fontWeight: '700' }]}>{message}</Text> : null}
            <Button title={t.retake} variant="secondary" onPress={() => { setFound(null); setReady(false); }}
              icon={{ ios: 'arrow.counterclockwise', md: 'refresh' }} />
          </Card>

          {wins ? (
            wins.length
              ? wins.map((w, i) => <WinCard key={`${w.draw_id}-${w.bond_number}-${i}`} win={w} />)
              : <EmptyState icon={{ ios: 'xmark.seal', md: 'search_off' }} title={t.noPrizes} text={t.noPrizesText} />
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

const scanStyles = (c: Theme) => StyleSheet.create({
  cameraBox: { height: 360, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: '#000' },
  frame: {
    position: 'absolute', left: '8%', right: '8%', top: '38%', height: '24%',
    borderWidth: 3, borderColor: '#FFE08A', borderRadius: 14,
  },
  busy: {
    position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  busyText: { color: '#FFFFFF', fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 8,
    borderRadius: radius.md, borderWidth: 1, borderColor: c.border, backgroundColor: c.surfaceAlt,
  },
  chipOn: { borderColor: c.primary, backgroundColor: c.primarySoft },
  num: { color: c.text, fontSize: 16, letterSpacing: 1, ...mono },
});
