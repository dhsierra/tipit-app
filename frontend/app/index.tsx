import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useAuth } from '../src/context/AuthContext';
import { colors } from '../src/theme/colors';

export default function Index() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.red} size="large" />
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/(auth)/welcome" />;
  }

  if (!user.onboarding_complete) {
    return user.role === 'owner' ? (
      <Redirect href="/(owner)/onboarding" />
    ) : (
      <Redirect href="/(tipper)/onboarding" />
    );
  }

  return user.role === 'owner' ? (
    <Redirect href="/(owner)/home" />
  ) : (
    <Redirect href="/(tipper)/home" />
  );
}
