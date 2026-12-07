import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: '#fff',
          },
          headerTintColor: '#000',
          headerTitleStyle: {
            fontWeight: '600',
          },
        }}
      >
        <Stack.Screen
          name="index"
          options={{
            title: 'Focus',
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="detector"
          options={{
            title: 'Session',
            headerBackTitle: 'Retour',
            presentation: 'fullScreenModal',
          }}
        />
        <Stack.Screen
          name="history"
          options={{
            title: 'Historique',
            headerBackTitle: 'Retour',
          }}
        />
        <Stack.Screen
          name="settings"
          options={{
            title: 'Réglages',
            headerBackTitle: 'Retour',
          }}
        />
      </Stack>
    </>
  );
}
