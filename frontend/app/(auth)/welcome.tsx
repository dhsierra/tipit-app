import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandMark } from '../../src/components/BrandMark';
import { Button, FadeBlock, Screen, Subtitle } from '../../src/components/ui';
import { colors, spacing } from '../../src/theme/colors';

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <Screen>
      <SafeAreaView style={styles.safe}>
        <View style={styles.hero}>
          <FadeBlock>
            <BrandMark size="lg" showTagline />
          </FadeBlock>
          <FadeBlock delay={120}>
            <Subtitle>
              Dejá propinas en segundos, en restaurantes, bares, cafeterías o donde estés.
            </Subtitle>
          </FadeBlock>
        </View>

        <FadeBlock delay={220} up>
          <View style={styles.actions}>
            <Text style={styles.choose}>¿Cómo querés usar Tipit?</Text>
            <Button label="Soy Tipper" onPress={() => router.push('/(auth)/login?role=tipper')} />
            <Button
              label="Soy Owner"
              variant="secondary"
              onPress={() => router.push('/(auth)/login?role=owner')}
            />
            <Text style={styles.demo}>
              Demo: tipper@tipit.app / owner@tipit.app · tipit123
            </Text>
          </View>
        </FadeBlock>
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, paddingHorizontal: spacing.lg, justifyContent: 'space-between' },
  hero: { flex: 1, justifyContent: 'center', gap: 18 },
  actions: { gap: 12, paddingBottom: spacing.lg },
  choose: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 16,
    color: colors.navy,
    marginBottom: 4,
  },
  demo: {
    marginTop: 8,
    textAlign: 'center',
    fontFamily: 'Nunito_500Medium',
    fontSize: 12,
    color: colors.navyMuted,
  },
});
