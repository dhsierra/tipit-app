import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api } from '../../src/api/client';
import { Button, FadeBlock, Input, Screen, Subtitle, Title } from '../../src/components/ui';
import { VenueRow } from '../../src/components/VenueRow';
import { useAuth } from '../../src/context/AuthContext';
import { colors, spacing } from '../../src/theme/colors';
import type { Venue } from '../../src/types';

const steps = ['Ubicación', 'Notificaciones', 'Barrio', 'Pago'] as const;

export default function TipperOnboarding() {
  const router = useRouter();
  const { updateUser } = useAuth();
  const [step, setStep] = useState(0);
  const [neighborhood, setNeighborhood] = useState('Palermo');
  const [venues, setVenues] = useState<Venue[]>([]);
  const [loading, setLoading] = useState(false);

  const progress = useMemo(() => ((step + 1) / steps.length) * 100, [step]);

  const enableLocation = async () => {
    try {
      setLoading(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        await updateUser({ location_enabled: false });
        Alert.alert('Tipit', 'Podés elegir el barrio manualmente en el siguiente paso.');
        setStep(1);
        return;
      }
      const pos = await Location.getCurrentPositionAsync({});
      await updateUser({
        location_enabled: true,
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      });
      setStep(1);
    } catch {
      await updateUser({ location_enabled: false });
      setStep(1);
    } finally {
      setLoading(false);
    }
  };

  const enableNotifications = async () => {
    await updateUser({ notifications_enabled: true });
    setStep(2);
  };

  const loadNeighborhood = async () => {
    try {
      setLoading(true);
      await updateUser({ neighborhood });
      const list = await api.listVenues({ neighborhood });
      setVenues(list);
    } catch (e) {
      Alert.alert('Tipit', e instanceof Error ? e.message : 'No se pudieron cargar locales');
    } finally {
      setLoading(false);
    }
  };

  const toggleFavorite = async (venue: Venue) => {
    try {
      if (venue.is_favorite) {
        await api.removeFavorite(venue.id);
      } else {
        await api.addFavorite(venue.id);
      }
      const list = await api.listVenues({ neighborhood });
      setVenues(list);
    } catch (e) {
      Alert.alert('Tipit', e instanceof Error ? e.message : 'Error al guardar favorito');
    }
  };

  const connectPayment = async (method: 'mercadopago' | 'card') => {
    try {
      setLoading(true);
      await api.addPaymentMethod({
        method_type: method,
        label: method === 'mercadopago' ? 'MercadoPago' : 'Tarjeta',
        account_ref: method === 'mercadopago' ? 'usuario@mp.app' : '**** 4242',
        is_default: true,
      });
      await updateUser({ onboarding_complete: true });
      router.replace('/(tipper)/home');
    } catch (e) {
      Alert.alert('Tipit', e instanceof Error ? e.message : 'No se pudo conectar el pago');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <SafeAreaView style={styles.safe}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
        <Text style={styles.stepLabel}>
          Paso {step + 1} · {steps[step]}
        </Text>

        {step === 0 ? (
          <FadeBlock>
            <Title>Activá tu ubicación</Title>
            <Subtitle>
              Así Tipit puede sugerirte el local donde estás y poner tus favoritos primero.
            </Subtitle>
            <View style={styles.actions}>
              <Button label="Permitir ubicación" onPress={enableLocation} loading={loading} />
              <Button label="Ahora no" variant="ghost" onPress={() => setStep(1)} />
            </View>
          </FadeBlock>
        ) : null}

        {step === 1 ? (
          <FadeBlock>
            <Title>Activá notificaciones</Title>
            <Subtitle>Te avisamos cuando una propina se confirma al instante.</Subtitle>
            <View style={styles.actions}>
              <Button label="Activar notificaciones" onPress={enableNotifications} />
              <Button label="Ahora no" variant="ghost" onPress={() => setStep(2)} />
            </View>
          </FadeBlock>
        ) : null}

        {step === 2 ? (
          <FadeBlock>
            <Title>Elegí tu barrio</Title>
            <Subtitle>Marcá favoritos para acceso rápido al tippear.</Subtitle>
            <Input value={neighborhood} onChangeText={setNeighborhood} placeholder="Barrio" />
            <Button label="Ver locales" onPress={loadNeighborhood} loading={loading} />
            <ScrollView style={styles.list}>
              {venues.map((v) => (
                <VenueRow
                  key={v.id}
                  venue={v}
                  onPress={() => toggleFavorite(v)}
                  onToggleFavorite={() => toggleFavorite(v)}
                />
              ))}
            </ScrollView>
            <Button label="Continuar" onPress={() => setStep(3)} />
          </FadeBlock>
        ) : null}

        {step === 3 ? (
          <FadeBlock>
            <Title>Conectá tu pago</Title>
            <Subtitle>MercadoPago o tarjeta. La propina llega al instante al personal.</Subtitle>
            <View style={styles.actions}>
              <Button
                label="Conectar MercadoPago"
                onPress={() => connectPayment('mercadopago')}
                loading={loading}
              />
              <Button
                label="Agregar tarjeta"
                variant="secondary"
                onPress={() => connectPayment('card')}
                loading={loading}
              />
            </View>
          </FadeBlock>
        ) : null}
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, padding: spacing.lg, gap: 14 },
  progressTrack: {
    height: 6,
    backgroundColor: colors.mist,
    borderRadius: 99,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.red,
  },
  stepLabel: {
    fontFamily: 'Nunito_700Bold',
    color: colors.navyMuted,
    letterSpacing: 0.4,
  },
  actions: { marginTop: 24, gap: 10 },
  list: { maxHeight: 280, marginVertical: 12 },
});
