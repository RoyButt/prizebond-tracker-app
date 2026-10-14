import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { GlitterCard, NewBadge } from '@/components/Glitter';
import { NewPrizesBanner } from '@/components/NewPrizes';
import {
  Button, Card, content, EmptyState, Field, Icon, makeStyles, Pill, SectionTitle, Segmented,
} from '@/components/ui';
import { mono, radius, rupees, Theme, useLayout, useStyles, useTheme } from '@/constants/theme';
import { bondTypes, normalize, parseBulk } from '@/lib/db';
import { useT } from '@/lib/i18n';
import { bondCount, MyBond, useMyBonds } from '@/lib/myBonds';
import { afterTax, useSettings } from '@/lib/settings';
import { MyWin, useMyWins } from '@/lib/wins';

type Mode = 'single' | 'bulk';

export default function MyBondsScreen() {
  const db = useSQLiteContext();
  const c = useTheme();
  const st = useStyles(makeStyles);
  const t = useT();
  const { isWide } = useLayout();
  const columns = isWide ? 2 : 1;
  const { bonds, add, remove } = useMyBonds();
  const { byBond } = useMyWins();
  const [values, setValues] = useState<number[]>([]);
  const [mode, setMode] = useState<Mode>('single');
  const [label, setLabel] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [bulk, setBulk] = useState('');
  const [value, setValue] = useState<number>();
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => { bondTypes(db).then(r => setValues(r.map(x => x.value))); }, [db]);

  const parsed = useMemo(() => parseBulk(bulk), [bulk]);
  const bulkTotal = parsed.singles.length +
    parsed.ranges.reduce((n, [a, b]) => n + Number(b) - Number(a) + 1, 0);
  const bulkItems = (parsed.singles.length ? 1 : 0) + parsed.ranges.length;

  async function saveSingle() {
    const start = normalize(from);
    const end = to.trim() ? normalize(to) : start;
    if (!start || !end) { setError(t.errValid); return; }
    const [lo, hi] = start <= end ? [start, end] : [end, start];
    await add({ label: label.trim() || (lo === hi ? t.defaultBond : t.defaultPacket), start: lo, end: hi, value });
    setLabel(''); setFrom(''); setTo(''); setError('');
  }

  async function saveBulk() {
    if (!bulkItems) { setError(t.bulkNothing); return; }
    const name = label.trim();
    const items: Omit<MyBond, 'id'>[] = parsed.ranges.map(([a, b], i) => ({
      label: name ? `${name} ${i + 1}` : `${t.defaultPacket} ${a}`, start: a, end: b, value,
    }));
    if (parsed.singles.length) {
      const s = parsed.singles;
      items.unshift({
        label: name || t.defaultList(s.length), start: s[0], end: s[s.length - 1], value, numbers: s,
      });
    }
    await add(...items);
    setLabel(''); setBulk(''); setError('');
  }

  const total = bonds.reduce((n, b) => n + bondCount(b), 0);
  const winning = bonds.filter(b => byBond[b.id]?.length).length;

  return (
    <View style={st.screen}>
      <FlatList
        key={columns}
        numColumns={columns}
        columnWrapperStyle={columns > 1 ? { gap: 14 } : undefined}
        contentContainerStyle={content}
        data={bonds}
        keyExtractor={b => b.id}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ gap: 14 }}>
            <NewPrizesBanner />
            <Card>
              <SectionTitle title={t.addTitle} />
              {/* "scan" opens the camera screen instead of switching the form. */}
              <Segmented options={['single', 'bulk', 'scan'] as (Mode | 'scan')[]} value={mode}
                onChange={v => {
                  if (v === 'scan') router.push('/scan');
                  else if (v) { setMode(v); setError(''); }
                }}
                format={m => (m === 'single' ? t.modeSingle : m === 'bulk' ? t.modeBulk : `📷 ${t.scanShort}`)} />

              <Field label={t.nameOptional} value={label} onChangeText={setLabel} placeholder={t.namePlaceholder} />
              {mode === 'single' ? (
                <View style={{ flexDirection: isWide ? 'row' : 'column', gap: 12 }}>
                  <Field label={t.from} numeric value={from} onChangeText={setFrom} placeholder="944801"
                    keyboardType="number-pad" maxLength={7} />
                  <Field label={t.toPacket} numeric value={to} onChangeText={setTo}
                    placeholder="944900" keyboardType="number-pad" maxLength={7} />
                </View>
              ) : (
                <>
                  <Field label={t.bulkLabel} value={bulk} onChangeText={setBulk} placeholder={t.bulkPlaceholder}
                    multiline autoCorrect={false} autoCapitalize="none"
                    style={[st.inputNum, { minHeight: 130, textAlignVertical: 'top', fontSize: 16 }]} />
                  <Text style={st.meta}>{t.bulkHelp}</Text>
                  {bulk.trim() ? (
                    <View style={[st.card, { padding: 12, gap: 4, backgroundColor: c.primarySoft, borderColor: c.primary }]}>
                      <Text style={{ color: c.text, fontWeight: '700' }}>
                        {t.bulkPreview(parsed.singles.length, parsed.ranges.length, bulkTotal)}
                      </Text>
                      {parsed.skipped.length ? (
                        <Text style={{ color: c.danger, fontSize: 12 }}>
                          {t.bulkSkipped(parsed.skipped.length, parsed.skipped.slice(0, 3).join(', '))}
                        </Text>
                      ) : null}
                    </View>
                  ) : null}
                </>
              )}

              <Text style={st.meta}>{t.denomination}</Text>
              <Segmented options={values} value={value} onChange={setValue} format={rupees} allLabel={t.any} />
              {error ? <Text style={{ color: c.danger, fontWeight: '600' }}>{error}</Text> : null}
              {mode === 'single' ? (
                <Button title={t.saveBtn} onPress={saveSingle} icon={{ ios: 'plus.circle.fill', md: 'add_circle' }} />
              ) : (
                <Button title={bulkItems ? t.bulkSave(bulkItems) : t.saveBtn} onPress={saveBulk} disabled={!bulkItems}
                  icon={{ ios: 'square.and.arrow.down.fill', md: 'playlist_add' }} />
              )}
            </Card>
            {bonds.length ? (
              <SectionTitle title={t.saved} right={<Text style={st.meta}>{t.savedSummary(total, winning)}</Text>} />
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <BondRow bond={item} wins={byBond[item.id] ?? []} open={expanded === item.id}
            onToggle={() => setExpanded(e => (e === item.id ? null : item.id))} onDelete={() => remove(item.id)} />
        )}
        ListEmptyComponent={
          <EmptyState icon={{ ios: 'wallet.pass', md: 'wallet' }} title={t.noSaved} text={t.noSavedText} />
        }
      />
    </View>
  );
}

function BondRow({ bond, wins, open, onToggle, onDelete }: {
  bond: MyBond; wins: MyWin[]; open: boolean; onToggle: () => void; onDelete: () => void;
}) {
  const c = useTheme();
  const bs = useStyles(bondStyles);
  const t = useT();
  const { settings } = useSettings();
  const count = bondCount(bond);
  const newWins = wins.filter(w => w.isNew).length;
  const numbersText = bond.numbers
    ? bond.numbers.slice(0, 3).join(', ') + (bond.numbers.length > 3 ? ' …' : '')
    : `${bond.start}${bond.end !== bond.start ? ` – ${bond.end}` : ''}`;

  const body = (
    <>
      <Pressable onPress={wins.length ? onToggle : undefined} style={bs.head}
        accessibilityRole={wins.length ? 'button' : undefined}>
        <View style={[bs.icon, newWins ? { backgroundColor: c.gold } : null]}>
          <Icon ios={bond.numbers ? 'list.bullet.rectangle' : count > 1 ? 'square.stack.3d.up.fill' : 'ticket.fill'}
            md={bond.numbers ? 'list_alt' : count > 1 ? 'layers' : 'confirmation_number'}
            size={20} color={newWins ? '#2E2100' : c.primary} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          {newWins ? <NewBadge text={newWins > 1 ? t.newPrizes(newWins) : t.newPrize} /> : null}
          <Text style={bs.title} numberOfLines={1}>{bond.label}</Text>
          <Text style={bs.num} numberOfLines={1}>{numbersText}</Text>
          <Text style={bs.meta}>
            {bond.value ? rupees(bond.value) : t.anyDenomination} · {t.bondsCount(count)}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 10 }}>
          {wins.length ? <Pill text={t.won(wins.length)} /> : <Pill text={t.noWins} tone="plain" />}
          <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            {wins.length ? (
              <Icon ios={open ? 'chevron.up' : 'chevron.down'} md={open ? 'expand_less' : 'expand_more'}
                size={18} color={c.muted} />
            ) : null}
            <Pressable onPress={onDelete} hitSlop={10} accessibilityLabel={t.deleteLabel(bond.label)}>
              <Icon ios="trash" md="delete" size={18} color={c.muted} />
            </Pressable>
          </View>
        </View>
      </Pressable>

      {open ? wins.map(w => (
        <View key={w.key} style={[bs.win, w.isNew && { borderTopColor: c.gold }]}>
          <View style={{ flex: 1, gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={bs.winNum}>{w.bond_number}</Text>
              {w.isNew ? <Text style={bs.newTag}>{t.newTag}</Text> : null}
            </View>
            <Text style={bs.meta}>{t.drawN(w.draw_number)} · {t.date(w.date)} · {t.city(w.city)}</Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 2 }}>
            <Text style={[bs.prize, w.prize === 1 && { color: c.goldText }]}>{t.prizeName(w.prize)}</Text>
            <Text style={bs.amount}>{rupees(w.amount)}</Text>
            <Text style={bs.meta}>≈ {rupees(afterTax(w.amount, settings.tax))}</Text>
          </View>
        </View>
      )) : null}
      {open && wins.length ? (
        <Text style={bs.claim} onPress={() => router.push('/claim')}>{t.howToClaim} ›</Text>
      ) : null}
    </>
  );

  return newWins
    ? <GlitterCard style={[bs.cardBase, { flex: 1 }]}>{body}</GlitterCard>
    : <View style={[bs.cardBase, bs.card, wins.length ? { borderColor: c.gold } : null]}>{body}</View>;
}

const bondStyles = (c: Theme) => StyleSheet.create({
  cardBase: { padding: 14, gap: 10 },
  card: { flex: 1, backgroundColor: c.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: c.border },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  win: {
    flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border,
  },
  winNum: { color: c.text, fontSize: 17, letterSpacing: 2, ...mono },
  newTag: {
    color: '#2E2100', backgroundColor: c.gold, fontSize: 10, fontWeight: '900', paddingHorizontal: 6,
    paddingVertical: 1, borderRadius: 4, overflow: 'hidden',
  },
  prize: { color: c.primary, fontSize: 12, fontWeight: '700' },
  amount: { color: c.text, fontSize: 14, fontWeight: '800' },
  claim: { color: c.primary, fontSize: 13, fontWeight: '700', paddingTop: 4 },
  icon: {
    width: 42, height: 42, borderRadius: 12, backgroundColor: c.primarySoft,
    alignItems: 'center', justifyContent: 'center',
  },
  title: { color: c.text, fontWeight: '700', fontSize: 15 },
  num: { color: c.text, fontSize: 15, letterSpacing: 1, ...mono },
  meta: { color: c.muted, fontSize: 12 },
});
