import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

export const color = {
  fondo: '#F6F7F4',
  tarjeta: '#FFFFFF',
  texto: '#1D2420',
  tenue: '#66706A',
  linea: '#E3E6E1',
  marca: '#1F7A4D',
  marcaSuave: '#E4F2EA',
  alerta: '#B4541F',
  alertaSuave: '#FBEDE4',
};

export function Boton({ titulo, onPress, variante = 'principal', deshabilitado, cargando, estilo }: {
  titulo: string;
  onPress: () => void;
  variante?: 'principal' | 'secundario';
  deshabilitado?: boolean;
  cargando?: boolean;
  estilo?: StyleProp<ViewStyle>;
}) {
  const principal = variante === 'principal';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={deshabilitado || cargando}
      style={({ pressed }) => [
        s.boton,
        principal ? s.botonPrincipal : s.botonSecundario,
        (deshabilitado || pressed) && { opacity: deshabilitado ? 0.45 : 0.8 },
        estilo,
      ]}
    >
      {cargando ? (
        <ActivityIndicator color={principal ? '#fff' : color.marca} />
      ) : (
        <Text style={[s.botonTexto, { color: principal ? '#fff' : color.marca }]}>{titulo}</Text>
      )}
    </Pressable>
  );
}

export function Ilustracion({ emoji, tamano = 44 }: { emoji: string; tamano?: number }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: tamano, height: tamano, borderRadius: tamano / 2, backgroundColor: color.marcaSuave, alignItems: 'center', justifyContent: 'center' }}
    >
      <Text style={{ fontSize: tamano * 0.55, lineHeight: tamano * 0.7 }}>{emoji}</Text>
    </View>
  );
}

export function Etiqueta({ texto, activa, onPress }: { texto: string; activa?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'switch' : undefined}
      accessibilityState={onPress ? { checked: !!activa } : undefined}
      hitSlop={6}
      style={{
        alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4,
        backgroundColor: activa ? color.marcaSuave : '#EFF0ED', borderWidth: 1, borderColor: activa ? '#BFE0CC' : color.linea,
      }}
    >
      <Text style={{ fontSize: 12, fontWeight: '600', color: activa ? color.marca : color.tenue }}>{texto}</Text>
    </Pressable>
  );
}

export function Cargando() {
  return (
    <View style={{ flex: 1, backgroundColor: color.fondo, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator color={color.marca} />
    </View>
  );
}

export function Tarjeta({ children, estilo }: { children: ReactNode; estilo?: StyleProp<ViewStyle> }) {
  return <View style={[s.tarjeta, estilo]}>{children}</View>;
}

export function Aviso({ texto, tipo = 'info' }: { texto: string; tipo?: 'info' | 'error' }) {
  return (
    <View style={[s.aviso, tipo === 'error' && { backgroundColor: color.alertaSuave }]}>
      <Text style={{ color: tipo === 'error' ? color.alerta : color.marca, fontSize: 14 }}>{texto}</Text>
    </View>
  );
}

export function Fuente({ periodo }: { periodo?: string }) {
  return (
    <Text style={s.fuente}>
      Precios: Profeco, Quién es Quién en los Precios (datos abiertos, CC BY 4.0).
      {periodo ? ` Registrados ${periodo}.` : ''} Pueden haber cambiado en tienda.
    </Text>
  );
}

export const s = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: color.fondo },
  contenido: { padding: 16, gap: 12 },
  tarjeta: { backgroundColor: color.tarjeta, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: color.linea },
  boton: { borderRadius: 12, paddingVertical: 13, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  botonPrincipal: { backgroundColor: color.marca },
  botonSecundario: { backgroundColor: color.marcaSuave },
  botonTexto: { fontSize: 16, fontWeight: '600' },
  aviso: { backgroundColor: color.marcaSuave, borderRadius: 12, padding: 12 },
  titulo: { fontSize: 17, fontWeight: '700', color: color.texto },
  texto: { fontSize: 15, color: color.texto },
  tenue: { fontSize: 13, color: color.tenue },
  precio: { fontSize: 16, fontWeight: '700', color: color.texto, fontVariant: ['tabular-nums'] },
  entrada: {
    backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.linea, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: color.texto,
  },
  fuente: { fontSize: 12, color: color.tenue, textAlign: 'center', paddingVertical: 8 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
