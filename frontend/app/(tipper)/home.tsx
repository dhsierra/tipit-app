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
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api } from '../../src/api/client';
import { BrandMark } from '../../src/components/BrandMark';
import { Button, EmptyState, Screen, SectionLabel } from '../../src/components/ui';
import { VenueRow } from '../../src/components/VenueRow';
import { useAuth } from '../../src/context/AuthContext';
import { colors, spacing } from '../../src/theme/colors';
import type { Venue } from '../../src/types';

export default function TipperHome() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [favorites, setFavorites] = useState<Venue[]>([]);
  const [nearby, setNearby] = useState<Venue[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [favs, near] = await Promise.all([
        api.listVenues({ favorites_only: true }),
        user?.location_enabled ? api.listVenues({ nearby: true }) : Promise.resolve([]),
      ]);
      setFavorites(favs);
      setNearby(near);
    } finally {
      setLoading(false);
    }
  }, [user?.location_enabled]);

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

        <Text style={styles.hello}>Hola, {user?.full_name?.split(' ')[0]}</Text>
        <Text style={styles.sub}>
          {user?.neighborhood ? `${user.neighborhood} · ` : ''}listo para tippear
        </Text>

        <Animated.View entering={ZoomIn.springify()} style={styles.ctaWrap}>
          <Pressable
            onPress={() => router.push('/tip/select-venue')}
            style={({ pressed }) => [styles.tipitBtn, pressed && { transform: [{ scale: 0.98 }] }]}
          >
            <View style={styles.tipitCircle}>
              <Text style={styles.tipitT}>T</Text>
            </View>
            <Text style={styles.tipitLabel}>TIPIT</Text>
            <Text style={styles.tipitHint}>Dejá una propina en 3 toques</Text>
          </Pressable>
        </Animated.View>

        <View style={styles.quick}>
          <Button
            label="Historial"
            variant="secondary"
            onPress={() => router.push('/(tipper)/history')}
          />
        </View>

        {loading ? (
          <ActivityIndicator color={colors.red} style={{ marginTop: 24 }} />
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
            <Animated.View entering={FadeIn.delay(80)}>
              <SectionLabel>Favoritos</SectionLabel>
              {favorites.length ? (
                favorites.map((v) => (
                  <VenueRow
                    key={v.id}
                    venue={v}
                    onPress={() =>
                      router.push({ pathname: '/tip/select-person', params: { venueId: String(v.id) } })
                    }
                  />
                ))
              ) : (
                <EmptyState title="Sin favoritos aún" body="Marcá locales en el onboarding o al tippear." />
              )}
            </Animated.View>

            {user?.location_enabled ? (
              <Animated.View entering={FadeIn.delay(160)} style={{ marginTop: 24 }}>
                <SectionLabel>Cercanos</SectionLabel>
                {nearby.length ? (
                  nearby.map((v) => (
                    <VenueRow
                      key={v.id}
                      venue={v}
                      onPress={() =>
                        router.push({
                          pathname: '/tip/select-person',
                          params: { venueId: String(v.id) },
                        })
                      }
                    />
                  ))
                ) : (
                  <EmptyState title="Nada cerca" body="Acercate a un local Tipit o buscá en la lista." />
                )}
              </Animated.View>
            ) : null}
          </ScrollView>
        )}
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, paddingHorizontal: spacing.lg },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  logout: { fontFamily: 'Nunito_700Bold', color: colors.navyMuted },
  hello: {
    marginTop: 10,
    fontFamily: 'Outfit_700Bold',
    fontSize: 28,
    color: colors.navy,
  },
  sub: {
    fontFamily: 'Nunito_500Medium',
    color: colors.navyMuted,
    marginBottom: 18,
  },
  ctaWrap: { marginBottom: 14 },
  tipitBtn: {
    backgroundColor: colors.navy,
    borderRadius: 28,
    paddingVertical: 28,
    alignItems: 'center',
    overflow: 'hidden',
  },
  tipitCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  tipitT: {
    color: colors.white,
    fontFamily: 'Outfit_700Bold',
    fontSize: 42,
  },
  tipitLabel: {
    color: colors.white,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 28,
    letterSpacing: 2,
  },
  tipitHint: {
    marginTop: 4,
    color: '#C8D0DB',
    fontFamily: 'Nunito_500Medium',
  },
  quick: { marginBottom: 18 },
});
