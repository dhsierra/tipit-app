import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme/colors';
import type { Venue } from '../types';

const categoryLabel: Record<string, string> = {
  restaurant: 'Restaurante',
  bar: 'Bar',
  cafe: 'Cafetería',
  parking: 'Estacionamiento',
  hotel: 'Hotel',
  other: 'Otro',
};

export function VenueRow({
  venue,
  onPress,
  onToggleFavorite,
}: {
  venue: Venue;
  onPress: () => void;
  onToggleFavorite?: () => void;
}) {
  const photo = venue.photos?.[0]?.url || venue.logo_url;

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.9 }]}>
      {photo ? (
        <Image source={{ uri: photo }} style={styles.image} contentFit="cover" />
      ) : (
        <View style={[styles.image, styles.placeholder]}>
          <Text style={styles.placeholderText}>{venue.name.slice(0, 1)}</Text>
        </View>
      )}
      <View style={styles.meta}>
        <Text style={styles.name} numberOfLines={1}>
          {venue.name}
        </Text>
        <Text style={styles.desc} numberOfLines={2}>
          {venue.description || venue.address}
        </Text>
        <View style={styles.metaRow}>
          <Text style={styles.chip}>{categoryLabel[venue.category] || venue.category}</Text>
          {venue.distance_km != null ? (
            <Text style={styles.distance}>{venue.distance_km.toFixed(1)} km</Text>
          ) : null}
        </View>
      </View>
      {onToggleFavorite ? (
        <Pressable onPress={onToggleFavorite} hitSlop={12} style={styles.favBtn}>
          <Text style={[styles.fav, venue.is_favorite && styles.favOn]}>
            {venue.is_favorite ? '★' : '☆'}
          </Text>
        </Pressable>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  image: {
    width: 72,
    height: 72,
    borderRadius: 18,
    backgroundColor: colors.mist,
  },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  placeholderText: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 24,
    color: colors.red,
  },
  meta: { flex: 1 },
  name: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 17,
    color: colors.navy,
  },
  desc: {
    marginTop: 2,
    fontFamily: 'Nunito_500Medium',
    fontSize: 13,
    color: colors.navyMuted,
    lineHeight: 18,
  },
  metaRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chip: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 11,
    color: colors.red,
    backgroundColor: colors.redSoft,
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  distance: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 12,
    color: colors.navyMuted,
  },
  favBtn: { padding: 4 },
  fav: { fontSize: 22, color: colors.border },
  favOn: { color: colors.red },
});
