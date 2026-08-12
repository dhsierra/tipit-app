import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api } from '../../src/api/client';
import { BrandMark } from '../../src/components/BrandMark';
import { Button, EmptyState, Screen, SectionLabel, Title } from '../../src/components/ui';
import { VenueRow } from '../../src/components/VenueRow';
import { useAuth } from '../../src/context/AuthContext';
import { colors, spacing } from '../../src/theme/colors';
import type { Venue } from '../../src/types';

export default function OwnerHome() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [venues, setVenues] = useState<Venue[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setVenues(await api.myVenues());
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <Screen>
      <SafeAreaView style={styles.safe}>
        <View style={styles.top}>
          <BrandMark size="sm" />
          <Pressable onPress={signOut}>
            <Text style={styles.logout}>Salir</Text>
          </Pressable>
        </View>
        <Title>Hola, {user?.full_name?.split(' ')[0]}</Title>
        <Text style={styles.sub}>Tus locales Tipit</Text>

        <Button label="Agregar local" onPress={() => router.push('/(owner)/onboarding')} />

        {loading ? (
          <ActivityIndicator color={colors.red} style={{ marginTop: 24 }} />
        ) : (
          <ScrollView style={{ marginTop: 18 }} contentContainerStyle={{ paddingBottom: 40 }}>
            <SectionLabel>Locales</SectionLabel>
            {venues.length ? (
              venues.map((v) => (
                <VenueRow
                  key={v.id}
                  venue={v}
                  onPress={() =>
                    router.push({ pathname: '/(owner)/venue', params: { venueId: String(v.id) } })
                  }
                />
              ))
            ) : (
              <EmptyState title="Sin locales" body="Creá tu primer local para empezar." />
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, padding: spacing.lg },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logout: { fontFamily: 'Nunito_700Bold', color: colors.navyMuted },
  sub: {
    fontFamily: 'Nunito_500Medium',
    color: colors.navyMuted,
    marginBottom: 16,
  },
});
