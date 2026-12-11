import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { color } from '../components/ui';
import { DespensaProvider } from '../lib/despensa';
import { PerfilProvider, usePerfil } from '../lib/perfil';

function Navegacion() {
  const { escala } = usePerfil();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: color.tarjeta },
        headerTintColor: color.marca,
        headerTitleStyle: { color: color.texto, fontSize: Math.round(20 * escala), fontWeight: '800' },
        headerShadowVisible: true,
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: color.fondo },
        animation: 'slide_from_right',
      }}
    >
      {/* Secciones del menú principal: sin encabezado (llevan su propio menú) */}
      <Stack.Screen name="index" options={{ headerShown: false, animation: 'none' }} />
      <Stack.Screen name="historial" options={{ headerShown: false, animation: 'none' }} />
      <Stack.Screen name="perfil" options={{ headerShown: false, animation: 'none' }} />
      <Stack.Screen name="ciudad" options={{ title: 'Elige tu ciudad' }} />
      <Stack.Screen name="buscar" options={{ title: 'Agregar producto' }} />
      <Stack.Screen name="producto" options={{ title: 'Elige cómo lo quieres' }} />
      <Stack.Screen name="comparar" options={{ title: '¿Dónde me sale más barato?' }} />
      <Stack.Screen name="registrar" options={{ title: 'Registrar mi compra' }} />
      <Stack.Screen name="compra" options={{ title: 'Detalle de la compra' }} />
    </Stack>
  );
}

export default function Layout() {
  return (
    <PerfilProvider>
      <DespensaProvider>
        <StatusBar style="dark" />
        <Navegacion />
      </DespensaProvider>
    </PerfilProvider>
  );
}
