import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api } from '../../src/api/client';
import { Screen, SectionLabel, Title } from '../../src/components/ui';
import { VenueRow } from '../../src/components/VenueRow';
import { colors, spacing } from '../../src/theme/colors';
import type { Venue } from '../../src/types';

const categories = [
  { key: '', label: 'Todos' },
  { key: 'restaurant', label: 'Restos' },
  { key: 'bar', label: 'Bares' },
  { key: 'cafe', label: 'Cafés' },
  { key: 'parking', label: 'Parking' },
];

export default function SelectVenueScreen() {
  const router = useRouter();
  const [venues, setVenues] = useState<Venue[]>([]);
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setVenues(await api.listVenues(category ? { category } : undefined));
      } finally {
        setLoading(false);
      }
    })();
  }, [category]);

  const sorted = useMemo(
    () => [...venues].sort((a, b) => Number(!!b.is_favorite) - Number(!!a.is_favorite)),
    [venues],
  );

  return (
    <Screen>
      <SafeAreaView style={styles.safe}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← Cancelar</Text>
        </Pressable>
        <Title>1 · Elegí el local</Title>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.cats}>
          {categories.map((c) => (
            <Pressable
              key={c.key || 'all'}
              onPress={() => setCategory(c.key)}
              style={[styles.cat, category === c.key && styles.catOn]}
            >
              <Text style={[styles.catText, category === c.key && styles.catTextOn]}>{c.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {loading ? (
          <ActivityIndicator color={colors.red} style={{ marginTop: 24 }} />
        ) : (
          <ScrollView>
            <SectionLabel>Locales</SectionLabel>
            {sorted.map((v) => (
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
            ))}
          </ScrollView>
        )}
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, padding: spacing.lg },
  back: { fontFamily: 'Nunito_700Bold', color: colors.red, marginBottom: 8 },
  cats: { marginVertical: 14, maxHeight: 44 },
  cat: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    marginRight: 8,
  },
  catOn: { backgroundColor: colors.red, borderColor: colors.red },
  catText: { fontFamily: 'Nunito_700Bold', color: colors.navy },
  catTextOn: { color: colors.white },
});
