import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api } from '../../src/api/client';
import { Button, EmptyState, Input, Screen, SectionLabel, Title } from '../../src/components/ui';
import { colors, spacing } from '../../src/theme/colors';
import type { ReportSummary, Tip, Venue } from '../../src/types';

export default function OwnerVenueScreen() {
  const router = useRouter();
  const { venueId } = useLocalSearchParams<{ venueId: string }>();
  const [venue, setVenue] = useState<Venue | null>(null);
  const [tips, setTips] = useState<Tip[]>([]);
  const [report, setReport] = useState<ReportSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [account, setAccount] = useState('');

  const load = async () => {
    try {
      setLoading(true);
      const id = Number(venueId);
      const [v, history] = await Promise.all([api.getVenue(id), api.venueTipHistory(id)]);
      setVenue(v);
      setTips(history);
      const to = new Date();
      const from = new Date();
      from.setDate(to.getDate() - 30);
      setReport(await api.venueReports(id, from.toISOString(), to.toISOString()));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [venueId]);

  const addTipee = async () => {
    if (!firstName.trim() || !lastName.trim()) {
      Alert.alert('Tipit', 'Completá nombre y apellido');
      return;
    }
    try {
      await api.addTipee(Number(venueId), {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        photo_url: `https://i.pravatar.cc/150?u=${Date.now()}`,
        payout_method_type: 'mercadopago',
        payout_account: account.trim() || `${firstName.toLowerCase()}@mp.app`,
      });
      setFirstName('');
      setLastName('');
      setAccount('');
      await load();
    } catch (e) {
      Alert.alert('Tipit', e instanceof Error ? e.message : 'No se pudo agregar tipee');
    }
  };

  if (loading || !venue) {
    return (
      <Screen>
        <SafeAreaView style={styles.safe}>
          <ActivityIndicator color={colors.red} />
        </SafeAreaView>
      </Screen>
    );
  }

  return (
    <Screen>
      <SafeAreaView style={styles.safe}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← Locales</Text>
        </Pressable>
        <Title>{venue.name}</Title>
        <Text style={styles.meta}>
          Modalidad: {venue.tip_mode === 'per_team' ? 'Por equipo' : 'Por persona'}
        </Text>

        <ScrollView contentContainerStyle={{ paddingBottom: 48, gap: 10 }}>
          <SectionLabel>Personal (Tipees)</SectionLabel>
          {venue.tipees.map((t) => (
            <View key={t.id} style={styles.person}>
              {t.photo_url ? (
                <Image source={{ uri: t.photo_url }} style={styles.avatar} />
              ) : (
                <View style={[styles.avatar, styles.fallback]} />
              )}
              <View>
                <Text style={styles.name}>
                  {t.first_name} {t.last_name}
                </Text>
                <Text style={styles.account}>{t.payout_account}</Text>
              </View>
            </View>
          ))}

          <SectionLabel>Agregar tipee</SectionLabel>
          <Input placeholder="Nombre" value={firstName} onChangeText={setFirstName} />
          <Input placeholder="Apellido" value={lastName} onChangeText={setLastName} />
          <Input placeholder="Cuenta de cobranza" value={account} onChangeText={setAccount} />
          <Button label="Guardar tipee" onPress={addTipee} />

          <SectionLabel>Reportes (30 días)</SectionLabel>
          {report ? (
            <View style={styles.report}>
              <Text style={styles.reportBig}>
                ${Number(report.total_tips).toLocaleString('es-AR')}
              </Text>
              <Text style={styles.reportSub}>{report.tip_count} propinas</Text>
              {report.by_tipee.map((row) => (
                <Text key={row.tipee_id} style={styles.reportLine}>
                  {row.tipee_name}: ${Number(row.total_amount).toLocaleString('es-AR')} (
                  {row.tip_count})
                </Text>
              ))}
              {report.by_hour.length ? (
                <>
                  <Text style={[styles.reportSub, { marginTop: 12 }]}>Por hora / tipee</Text>
                  {report.by_hour.slice(0, 12).map((row, idx) => (
                    <Text key={`${row.tipee_id}-${row.hour}-${idx}`} style={styles.reportLine}>
                      {row.hour}:00 · {row.tipee_name}: $
                      {Number(row.total_amount).toLocaleString('es-AR')}
                    </Text>
                  ))}
                </>
              ) : null}
            </View>
          ) : null}

          <SectionLabel>Historial</SectionLabel>
          {tips.length ? (
            tips.map((t) => (
              <View key={t.id} style={styles.tipRow}>
                <Text style={styles.name}>
                  {t.tipee_name || 'Equipo'} · ${Number(t.amount).toLocaleString('es-AR')}
                </Text>
                <Text style={styles.account}>
                  {new Date(t.created_at).toLocaleString('es-AR')}
                </Text>
              </View>
            ))
          ) : (
            <EmptyState title="Sin movimientos" body="Cuando tippeen, verás el historial acá." />
          )}
        </ScrollView>
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, padding: spacing.lg },
  back: { fontFamily: 'Nunito_700Bold', color: colors.red, marginBottom: 8 },
  meta: { fontFamily: 'Nunito_500Medium', color: colors.navyMuted, marginBottom: 12 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.mist },
  fallback: {},
  name: { fontFamily: 'Nunito_800ExtraBold', color: colors.navy },
  account: { fontFamily: 'Nunito_500Medium', color: colors.navyMuted, fontSize: 12 },
  report: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 16,
  },
  reportBig: { fontFamily: 'Outfit_700Bold', fontSize: 32, color: colors.red },
  reportSub: { fontFamily: 'Nunito_700Bold', color: colors.navyMuted, marginBottom: 8 },
  reportLine: { fontFamily: 'Nunito_600SemiBold', color: colors.navy, marginTop: 4 },
  tipRow: {
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
});
