import { Stack } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card, content, Hero, Icon, makeStyles, SectionTitle } from '@/components/ui';
import { radius, Theme, useStyles, useTheme } from '@/constants/theme';
import { useT } from '@/lib/i18n';
import { afterTax } from '@/lib/settings';

const SAMPLE = 750000;

export default function ClaimScreen() {
  const c = useTheme();
  const st = useStyles(makeStyles);
  const cs = useStyles(claimStyles);
  const t = useT();

  return (
    <ScrollView style={st.screen} contentContainerStyle={content}>
      <Stack.Screen options={{ title: t.hClaim }} />
      <Hero>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={cs.heroIcon}><Icon ios="checkmark.seal.fill" md="verified" size={26} color="#FFE08A" /></View>
          <Text style={cs.heroTitle}>{t.hClaim}</Text>
        </View>
        <Text style={cs.heroText}>{t.claimIntro}</Text>
      </Hero>

      <Card>
        {t.claimSteps.map((step, i) => (
          <View key={i} style={[cs.step, i > 0 && cs.stepBorder]}>
            <View style={cs.num}><Text style={cs.numText}>{i + 1}</Text></View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={cs.stepTitle}>{step.title}</Text>
              <Text style={st.meta}>{step.body}</Text>
            </View>
          </View>
        ))}
      </Card>

      <Card>
        <SectionTitle title={t.claimTaxTitle} />
        <Text style={st.meta}>{t.claimTax(afterTax(SAMPLE, 'filer'), afterTax(SAMPLE, 'nonfiler'), SAMPLE)}</Text>
      </Card>

      <Card>
        <SectionTitle title={t.claimFamilyTitle} />
        <Text style={st.meta}>{t.claimFamily}</Text>
      </Card>

      <View style={cs.note}>
        <Icon ios="exclamationmark.triangle" md="warning" size={16} color={c.goldText} />
        <Text style={[st.meta, { flex: 1, color: c.goldText }]}>{t.claimDisclaimer}</Text>
      </View>
    </ScrollView>
  );
}

const claimStyles = (c: Theme) => StyleSheet.create({
  heroIcon: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  heroTitle: { color: '#FFFFFF', fontSize: 22, fontWeight: '800', flex: 1 },
  heroText: { color: 'rgba(255,255,255,0.85)', fontSize: 14, lineHeight: 20 },
  step: { flexDirection: 'row', gap: 12 },
  stepBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border, paddingTop: 12 },
  num: {
    width: 30, height: 30, borderRadius: 15, backgroundColor: c.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  numText: { color: c.primaryText, fontWeight: '800' },
  stepTitle: { color: c.text, fontSize: 15, fontWeight: '700' },
  note: { flexDirection: 'row', gap: 8, padding: 14, borderRadius: radius.md, backgroundColor: c.goldSoft },
});
