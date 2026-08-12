import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api } from '../../src/api/client';
import { Screen, Subtitle, Title } from '../../src/components/ui';
import { colors, spacing } from '../../src/theme/colors';
import type { Venue } from '../../src/types';

export default function SelectPersonScreen() {
  const router = useRouter();
  const { venueId } = useLocalSearchParams<{ venueId: string }>();
  const [venue, setVenue] = useState<Venue | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setVenue(await api.getVenue(Number(venueId)));
      } finally {
        setLoading(false);
      }
    })();
  }, [venueId]);

  if (loading || !venue) {
    return (
      <Screen>
        <SafeAreaView style={styles.safe}>
          <ActivityIndicator color={colors.red} />
        </SafeAreaView>
      </Screen>
    );
  }

  const teamMode = venue.tip_mode === 'per_team';

  return (
    <Screen>
      <SafeAreaView style={styles.safe}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← Locales</Text>
        </Pressable>
        <Title>2 · ¿A quién tippeás?</Title>
        <Subtitle>
          {venue.name}
          {teamMode ? ' · modalidad equipo (se reparte en partes iguales)' : ''}
        </Subtitle>

        <ScrollView contentContainerStyle={{ paddingTop: 18, gap: 12 }}>
          {venue.tipees
            .filter((t) => t.is_active)
            .map((t, index) => (
              <Animated.View key={t.id} entering={FadeInRight.delay(index * 60)}>
                <Pressable
                  style={({ pressed }) => [styles.person, pressed && { transform: [{ scale: 0.98 }] }]}
                  onPress={() =>
                    router.push({
                      pathname: '/tip/amount',
                      params: {
                        venueId: String(venue.id),
                        tipeeId: String(t.id),
                        tipeeName: `${t.first_name} ${t.last_name}`,
                        venueName: venue.name,
                      },
                    })
                  }
                >
                  {t.photo_url ? (
                    <Image source={{ uri: t.photo_url }} style={styles.avatar} />
                  ) : (
                    <View style={[styles.avatar, styles.avatarFallback]}>
                      <Text style={styles.initials}>
                        {t.first_name[0]}
                        {t.last_name[0]}
                      </Text>
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name}>
                      {t.first_name} {t.last_name}
                    </Text>
                    <Text style={styles.hint}>
                      {teamMode ? 'La propina se divide con el equipo' : 'Recibe la propina al instante'}
                    </Text>
                  </View>
                  <Text style={styles.chev}>›</Text>
                </Pressable>
              </Animated.View>
            ))}
        </ScrollView>
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, padding: spacing.lg },
  back: { fontFamily: 'Nunito_700Bold', color: colors.red, marginBottom: 8 },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.mist },
  avatarFallback: { alignItems: 'center', justifyContent: 'center' },
  initials: { fontFamily: 'Outfit_700Bold', color: colors.red, fontSize: 20 },
  name: { fontFamily: 'Nunito_800ExtraBold', fontSize: 18, color: colors.navy },
  hint: { marginTop: 2, fontFamily: 'Nunito_500Medium', color: colors.navyMuted, fontSize: 13 },
  chev: { fontSize: 28, color: colors.red, fontFamily: 'Outfit_700Bold' },
});
