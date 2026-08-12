import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandMark } from '../../src/components/BrandMark';
import { Button, Screen } from '../../src/components/ui';
import { colors, spacing } from '../../src/theme/colors';

export default function TipSuccessScreen() {
  const router = useRouter();
  const { amount, venueName, tipeeName, tipMode } = useLocalSearchParams<{
    amount: string;
    venueName: string;
    tipeeName: string;
    tipMode: string;
  }>();

  return (
    <Screen style={{ backgroundColor: colors.navy }}>
      <SafeAreaView style={styles.safe}>
        <Animated.View entering={ZoomIn.springify()}>
          <BrandMark size="md" dark />
        </Animated.View>

        <Animated.View entering={FadeIn.delay(180)} style={styles.center}>
          <Text style={styles.ok}>¡Propina enviada!</Text>
          <Text style={styles.amount}>${Number(amount).toLocaleString('es-AR')}</Text>
          <Text style={styles.meta}>
            {tipeeName}
            {'\n'}
            {venueName}
          </Text>
          <Text style={styles.note}>
            {tipMode === 'per_team'
              ? 'Se repartió en partes iguales entre el equipo, al instante.'
              : 'Llegó directo a la cuenta del tipee, al instante.'}
          </Text>
        </Animated.View>

        <Button label="Volver al inicio" onPress={() => router.replace('/(tipper)/home')} />
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    padding: spacing.lg,
    justifyContent: 'space-between',
    backgroundColor: colors.navy,
  },
  center: { alignItems: 'center', gap: 10 },
  ok: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 22,
    color: colors.white,
  },
  amount: {
    fontFamily: 'Outfit_700Bold',
    fontSize: 56,
    color: colors.red,
  },
  meta: {
    textAlign: 'center',
    fontFamily: 'Nunito_600SemiBold',
    color: '#D5DCE7',
    fontSize: 16,
    lineHeight: 24,
  },
  note: {
    marginTop: 8,
    textAlign: 'center',
    fontFamily: 'Nunito_500Medium',
    color: '#A8B3C4',
    paddingHorizontal: 20,
  },
});
