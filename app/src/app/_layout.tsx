import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { color } from '../components/ui';
import { DespensaProvider } from '../lib/despensa';

export default function Layout() {
  return (
    <DespensaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: color.fondo },
          headerTintColor: color.marca,
          headerTitleStyle: { color: color.texto },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: color.fondo },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Mi despensa' }} />
        <Stack.Screen name="ciudad" options={{ title: 'Elige tu ciudad' }} />
        <Stack.Screen name="buscar" options={{ title: 'Agregar producto' }} />
        <Stack.Screen name="comparar" options={{ title: '¿Dónde me sale más barato?' }} />
      </Stack>
    </DespensaProvider>
  );
}
