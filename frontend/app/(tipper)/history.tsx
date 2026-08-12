import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api } from '../../src/api/client';
import { EmptyState, Screen, Title } from '../../src/components/ui';
import { colors, spacing } from '../../src/theme/colors';
import type { Tip } from '../../src/types';

export default function TipHistoryScreen() {
  const router = useRouter();
  const [tips, setTips] = useState<Tip[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        try {
          setLoading(true);
          setTips(await api.tipHistory());
        } finally {
          setLoading(false);
        }
      })();
    }, []),
  );

  return (
    <Screen>
      <SafeAreaView style={styles.safe}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← Volver</Text>
        </Pressable>
        <Title>Historial</Title>
        {loading ? (
          <ActivityIndicator color={colors.red} style={{ marginTop: 24 }} />
        ) : (
          <FlatList
            data={tips}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={{ paddingTop: 16, paddingBottom: 40 }}
            ListEmptyComponent={
              <EmptyState title="Sin tippeos aún" body="Tu primera propina aparece acá." />
            }
            renderItem={({ item }) => (
              <View style={styles.row}>
                <View>
                  <Text style={styles.venue}>{item.venue_name}</Text>
                  <Text style={styles.meta}>
                    {item.tipee_name || 'Equipo'} ·{' '}
                    {new Date(item.created_at).toLocaleString('es-AR')}
                  </Text>
                </View>
                <Text style={styles.amount}>
                  ${Number(item.amount).toLocaleString('es-AR')}
                </Text>
              </View>
            )}
          />
        )}
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, padding: spacing.lg },
  back: {
    fontFamily: 'Nunito_700Bold',
    color: colors.red,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  venue: { fontFamily: 'Nunito_800ExtraBold', fontSize: 16, color: colors.navy },
  meta: { marginTop: 2, fontFamily: 'Nunito_500Medium', color: colors.navyMuted, fontSize: 12 },
  amount: { fontFamily: 'Outfit_700Bold', fontSize: 18, color: colors.red },
});
