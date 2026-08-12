import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api } from '../../src/api/client';
import { Button, Input, Screen, Subtitle, Title } from '../../src/components/ui';
import { colors, spacing } from '../../src/theme/colors';

const presets = [500, 1000, 2000, 5000];

export default function TipAmountScreen() {
  const router = useRouter();
  const { venueId, tipeeId, tipeeName, venueName } = useLocalSearchParams<{
    venueId: string;
    tipeeId: string;
    tipeeName: string;
    venueName: string;
  }>();
  const [amount, setAmount] = useState('1000');
  const [loading, setLoading] = useState(false);

  const sendTip = async () => {
    const value = Number(amount);
    if (!value || value <= 0) {
      Alert.alert('Tipit', 'Ingresá un monto válido');
      return;
    }
    try {
      setLoading(true);
      const tip = await api.createTip({
        venue_id: Number(venueId),
        tipee_id: Number(tipeeId),
        amount: value,
        currency: 'ARS',
      });
      router.replace({
        pathname: '/tip/success',
        params: {
          amount: String(tip.amount),
          venueName: tip.venue_name || venueName,
          tipeeName: tip.tipee_name || tipeeName,
          tipMode: tip.tip_mode,
        },
      });
    } catch (e) {
      Alert.alert('Tipit', e instanceof Error ? e.message : 'No se pudo enviar la propina');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <SafeAreaView style={styles.safe}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← Personal</Text>
        </Pressable>
        <Title>3 · Monto</Title>
        <Subtitle>
          Para {tipeeName} en {venueName}
        </Subtitle>

        <Animated.View entering={FadeInDown.springify()} style={styles.amountBox}>
          <Text style={styles.currency}>ARS</Text>
          <Input
            keyboardType="numeric"
            value={amount}
            onChangeText={setAmount}
            style={styles.amountInput}
          />
        </Animated.View>

        <View style={styles.presets}>
          {presets.map((p) => (
            <Pressable key={p} style={styles.preset} onPress={() => setAmount(String(p))}>
              <Text style={styles.presetText}>${p.toLocaleString('es-AR')}</Text>
            </Pressable>
          ))}
        </View>

        <Button label="TIPIT" onPress={sendTip} loading={loading} />
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, padding: spacing.lg, gap: 16 },
  back: { fontFamily: 'Nunito_700Bold', color: colors.red },
  amountBox: {
    marginTop: 12,
    backgroundColor: colors.white,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 18,
  },
  currency: {
    fontFamily: 'Nunito_700Bold',
    color: colors.navyMuted,
    letterSpacing: 1,
  },
  amountInput: {
    borderWidth: 0,
    fontFamily: 'Outfit_700Bold',
    fontSize: 42,
    paddingHorizontal: 0,
    marginTop: 4,
  },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  preset: {
    backgroundColor: colors.redSoft,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  presetText: { fontFamily: 'Nunito_800ExtraBold', color: colors.red },
});
