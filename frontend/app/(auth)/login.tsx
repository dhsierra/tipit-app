import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandMark } from '../../src/components/BrandMark';
import { Button, FadeBlock, Input, Screen, Subtitle, Title } from '../../src/components/ui';
import { useAuth } from '../../src/context/AuthContext';
import { colors, spacing } from '../../src/theme/colors';
import type { UserRole } from '../../src/types';

export default function LoginScreen() {
  const router = useRouter();
  const { role: roleParam } = useLocalSearchParams<{ role?: string }>();
  const role = (roleParam === 'owner' ? 'owner' : 'tipper') as UserRole;
  const { signIn, signUp, signInSSO } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(role === 'owner' ? 'owner@tipit.app' : 'tipper@tipit.app');
  const [password, setPassword] = useState('tipit123');
  const [loading, setLoading] = useState(false);

  const goNext = (userRole: UserRole, onboardingComplete: boolean) => {
    if (!onboardingComplete) {
      router.replace(userRole === 'owner' ? '/(owner)/onboarding' : '/(tipper)/onboarding');
      return;
    }
    router.replace(userRole === 'owner' ? '/(owner)/home' : '/(tipper)/home');
  };

  const onSubmit = async () => {
    try {
      setLoading(true);
      const user =
        mode === 'login'
          ? await signIn(email.trim(), password)
          : await signUp({
              email: email.trim(),
              password,
              full_name: fullName.trim() || 'Usuario Tipit',
              role,
            });
      goNext(user.role, user.onboarding_complete);
    } catch (e) {
      Alert.alert('Tipit', e instanceof Error ? e.message : 'No se pudo iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  const onSSO = async (provider: 'google' | 'apple' | 'x') => {
    try {
      setLoading(true);
      const user = await signInSSO(provider, role, role === 'owner' ? 'Owner SSO' : 'Tipper SSO');
      goNext(user.role, user.onboarding_complete);
    } catch (e) {
      Alert.alert('Tipit', e instanceof Error ? e.message : 'SSO falló');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <SafeAreaView style={styles.safe}>
        <FadeBlock>
          <BrandMark size="sm" />
          <Title>{mode === 'login' ? 'Ingresá' : 'Creá tu cuenta'}</Title>
          <Subtitle>
            {role === 'owner'
              ? 'Gestioná tus locales y el personal que recibe propinas.'
              : 'Configurá tu cuenta y empezá a dejar propinas en 3 toques.'}
          </Subtitle>
        </FadeBlock>

        <FadeBlock delay={100}>
          <View style={styles.form}>
            {mode === 'register' ? (
              <Input placeholder="Nombre completo" value={fullName} onChangeText={setFullName} />
            ) : null}
            <Input
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
            />
            <Input
              secureTextEntry
              placeholder="Contraseña"
              value={password}
              onChangeText={setPassword}
            />
            <Button
              label={mode === 'login' ? 'Continuar' : 'Crear cuenta'}
              onPress={onSubmit}
              loading={loading}
            />
          </View>
        </FadeBlock>

        <FadeBlock delay={180}>
          <Text style={styles.or}>o continuá con</Text>
          <View style={styles.ssoRow}>
            {(['google', 'apple', 'x'] as const).map((p) => (
              <Pressable key={p} style={styles.sso} onPress={() => onSSO(p)}>
                <Text style={styles.ssoText}>{p === 'x' ? 'X' : p[0].toUpperCase() + p.slice(1)}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable onPress={() => setMode(mode === 'login' ? 'register' : 'login')}>
            <Text style={styles.switch}>
              {mode === 'login' ? '¿No tenés cuenta? Registrate' : '¿Ya tenés cuenta? Ingresá'}
            </Text>
          </Pressable>
        </FadeBlock>
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, padding: spacing.lg, gap: 22 },
  form: { gap: 12 },
  or: {
    textAlign: 'center',
    fontFamily: 'Nunito_600SemiBold',
    color: colors.navyMuted,
    marginBottom: 10,
  },
  ssoRow: { flexDirection: 'row', gap: 10 },
  sso: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
  },
  ssoText: {
    fontFamily: 'Nunito_800ExtraBold',
    color: colors.navy,
  },
  switch: {
    marginTop: 18,
    textAlign: 'center',
    fontFamily: 'Nunito_700Bold',
    color: colors.red,
  },
});
