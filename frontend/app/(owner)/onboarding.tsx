import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api } from '../../src/api/client';
import { Button, Input, Screen, Subtitle, Title } from '../../src/components/ui';
import { useAuth } from '../../src/context/AuthContext';
import { colors, spacing } from '../../src/theme/colors';
import type { TipMode, VenueCategory } from '../../src/types';

export default function OwnerOnboarding() {
  const router = useRouter();
  const { updateUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [neighborhood, setNeighborhood] = useState('Palermo');
  const [category, setCategory] = useState<VenueCategory>('restaurant');
  const [tipMode, setTipMode] = useState<TipMode>('per_person');
  const [tipeeFirst, setTipeeFirst] = useState('');
  const [tipeeLast, setTipeeLast] = useState('');
  const [tipeeAccount, setTipeeAccount] = useState('');

  const categories: VenueCategory[] = ['restaurant', 'bar', 'cafe', 'parking', 'hotel', 'other'];

  const submit = async () => {
    if (!name.trim() || !address.trim() || !tipeeFirst.trim() || !tipeeLast.trim()) {
      Alert.alert('Tipit', 'Completá local y al menos un tipee');
      return;
    }
    try {
      setLoading(true);
      await api.createVenue({
        name: name.trim(),
        description: description.trim() || null,
        category,
        logo_url: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=200',
        address: address.trim(),
        neighborhood: neighborhood.trim(),
        city: 'Buenos Aires',
        latitude: -34.5875,
        longitude: -58.425,
        tip_mode: tipMode,
        payout_method_type: 'mercadopago',
        payout_account: 'owner@mp.app',
        photos: [
          {
            url: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=800',
            sort_order: 0,
          },
        ],
        tipees: [
          {
            first_name: tipeeFirst.trim(),
            last_name: tipeeLast.trim(),
            photo_url: 'https://i.pravatar.cc/150?img=68',
            payout_method_type: 'mercadopago',
            payout_account: tipeeAccount.trim() || `${tipeeFirst.toLowerCase()}@mp.app`,
          },
        ],
      });
      await updateUser({ onboarding_complete: true, neighborhood });
      router.replace('/(owner)/home');
    } catch (e) {
      Alert.alert('Tipit', e instanceof Error ? e.message : 'No se pudo crear el local');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 40 }}>
          <Title>Alta de local</Title>
          <Subtitle>Completá los datos del lugar y tu primer tipee. El owner no retiene propinas.</Subtitle>

          <Input placeholder="Nombre del local" value={name} onChangeText={setName} />
          <Input placeholder="Descripción" value={description} onChangeText={setDescription} />
          <Input placeholder="Dirección" value={address} onChangeText={setAddress} />
          <Input placeholder="Barrio" value={neighborhood} onChangeText={setNeighborhood} />

          <Text style={styles.label}>Categoría</Text>
          <View style={styles.row}>
            {categories.map((c) => (
              <Button
                key={c}
                label={c}
                variant={category === c ? 'primary' : 'secondary'}
                onPress={() => setCategory(c)}
              />
            ))}
          </View>

          <Text style={styles.label}>Modalidad de propina</Text>
          <Button
            label="Por persona"
            variant={tipMode === 'per_person' ? 'primary' : 'secondary'}
            onPress={() => setTipMode('per_person')}
          />
          <Button
            label="Por equipo (partes iguales)"
            variant={tipMode === 'per_team' ? 'primary' : 'secondary'}
            onPress={() => setTipMode('per_team')}
          />

          <Text style={styles.label}>Primer tipee</Text>
          <Input placeholder="Nombre" value={tipeeFirst} onChangeText={setTipeeFirst} />
          <Input placeholder="Apellido" value={tipeeLast} onChangeText={setTipeeLast} />
          <Input
            placeholder="Cuenta MercadoPago / banco"
            value={tipeeAccount}
            onChangeText={setTipeeAccount}
          />

          <Button label="Crear local y continuar" onPress={submit} loading={loading} />
        </ScrollView>
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, padding: spacing.lg },
  label: {
    marginTop: 8,
    fontFamily: 'Nunito_800ExtraBold',
    color: colors.navy,
  },
  row: { gap: 8 },
});
