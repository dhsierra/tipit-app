import { StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme/colors';

type Props = {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  dark?: boolean;
};

export function BrandMark({ size = 'md', showTagline = false, dark = false }: Props) {
  const circle = size === 'lg' ? 96 : size === 'sm' ? 44 : 72;
  const titleSize = size === 'lg' ? 44 : size === 'sm' ? 24 : 34;
  const tSize = size === 'lg' ? 52 : size === 'sm' ? 24 : 40;

  return (
    <View style={styles.wrap}>
      <View
        style={[
          styles.circle,
          {
            width: circle,
            height: circle,
            borderRadius: circle / 2,
          },
        ]}
      >
        <Text style={[styles.t, { fontSize: tSize, lineHeight: tSize + 4 }]}>T</Text>
      </View>
      <Text style={[styles.wordmark, { fontSize: titleSize, color: dark ? colors.white : colors.navy }]}>
        T<Text style={styles.i}>i</Text>pit
      </Text>
      {showTagline ? (
        <View style={styles.tagRow}>
          <View style={styles.line} />
          <Text style={[styles.tag, dark && { color: colors.white }]}>APP DE PROPINAS</Text>
          <View style={styles.line} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  circle: {
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: colors.red,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  t: {
    color: colors.white,
    fontFamily: 'Outfit_700Bold',
    fontWeight: '700',
    textShadowColor: 'rgba(0,0,0,0.18)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 3,
  },
  wordmark: {
    fontFamily: 'Nunito_800ExtraBold',
    letterSpacing: -0.5,
  },
  i: { color: colors.red },
  tagRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  line: {
    width: 28,
    height: 2,
    backgroundColor: colors.red,
    borderRadius: 2,
  },
  tag: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 12,
    letterSpacing: 2,
    color: colors.ink,
  },
});
