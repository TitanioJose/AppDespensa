// Componentes visuales de Despensa, pensados para adultos mayores:
// letra grande (ajustable en Perfil), botones amplios, buen contraste y textos claros.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, usePathname } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator, Alert, Platform, Pressable, ScrollView, Text, TextInput, View, useWindowDimensions,
  type StyleProp, type TextInputProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePerfil } from '../lib/perfil';

export const color = {
  fondo: '#F4F5F1',
  tarjeta: '#FFFFFF',
  texto: '#1A211D',
  tenue: '#4B5650',
  linea: '#D9DDD6',
  marca: '#1B6B44',
  marcaSuave: '#E2F1E8',
  marcaBorde: '#B7DCC6',
  alerta: '#A3461A',
  alertaSuave: '#FBEADF',
  aviso: '#6E4D00',
  avisoSuave: '#FFF3D1',
};

// ---------- Tamaño de pantalla (igual que en Agenda de Citas, Marchante y Rutas con Aventura) ----------
export function useLayout() {
  const { width } = useWindowDimensions();
  const wide = width >= 900; // computadora o tableta acostada: menú arriba
  const tablet = width >= 700;
  const cols = width >= 1400 ? 3 : width >= 720 ? 2 : 1;
  const pad = width >= 1500 ? Math.round(width * 0.04) : tablet ? 24 : 16;
  const contentMax = wide ? 1400 : tablet ? 900 : 640;
  return { width, wide, tablet, cols, pad, contentMax };
}

// ---------- Texto con tamaño ajustable ----------
const VARIANTES: Record<string, TextStyle> = {
  grande: { fontSize: 30, fontWeight: '800' },
  titulo: { fontSize: 23, fontWeight: '800' },
  subtitulo: { fontSize: 19, fontWeight: '700' },
  cuerpo: { fontSize: 18 },
  fuerte: { fontSize: 18, fontWeight: '700' },
  tenue: { fontSize: 16, color: color.tenue },
  chico: { fontSize: 14, color: color.tenue },
  precio: { fontSize: 20, fontWeight: '800', fontVariant: ['tabular-nums'] },
};
export type Variante = keyof typeof VARIANTES;

export function useTam() {
  const { escala } = usePerfil();
  return (n: number) => Math.round(n * escala);
}

export function Texto({ v = 'cuerpo', estilo, children, lineas, ...resto }: {
  v?: Variante; estilo?: StyleProp<TextStyle>; children: ReactNode; lineas?: number;
} & Omit<ComponentProps<typeof Text>, 'style' | 'children'>) {
  const tam = useTam();
  const base = VARIANTES[v];
  const fontSize = tam(base.fontSize as number);
  return (
    <Text numberOfLines={lineas} style={[{ color: color.texto }, base, { fontSize, lineHeight: Math.round(fontSize * 1.3) }, estilo]} {...resto}>
      {children}
    </Text>
  );
}

// ---------- Botones ----------
type Icono = ComponentProps<typeof Ionicons>['name'];

export function Boton({ titulo, onPress, variante = 'principal', icono, deshabilitado, cargando, estilo, etiqueta }: {
  titulo: string;
  onPress: () => void;
  variante?: 'principal' | 'secundario' | 'peligro' | 'enlace';
  icono?: Icono;
  deshabilitado?: boolean;
  cargando?: boolean;
  estilo?: StyleProp<ViewStyle>;
  etiqueta?: string;
}) {
  const tam = useTam();
  const fondo = { principal: color.marca, secundario: color.marcaSuave, peligro: color.alertaSuave, enlace: 'transparent' }[variante];
  const tinta = { principal: '#fff', secundario: color.marca, peligro: color.alerta, enlace: color.marca }[variante];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiqueta ?? titulo}
      accessibilityState={{ disabled: !!(deshabilitado || cargando) }}
      onPress={onPress}
      disabled={deshabilitado || cargando}
      style={({ pressed }) => [
        {
          minHeight: variante === 'enlace' ? 44 : 58, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 12,
          flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: fondo,
          borderWidth: variante === 'secundario' ? 1.5 : 0, borderColor: color.marcaBorde,
        },
        (deshabilitado || pressed) && { opacity: deshabilitado ? 0.45 : 0.8 },
        estilo,
      ]}
    >
      {cargando ? <ActivityIndicator color={tinta} /> : (
        <>
          {icono ? <Ionicons name={icono} size={tam(24)} color={tinta} /> : null}
          <Text style={{ color: tinta, fontSize: tam(19), fontWeight: '700', textAlign: 'center', flexShrink: 1 }}>{titulo}</Text>
        </>
      )}
    </Pressable>
  );
}

// Botón redondo de + / − (grande, fácil de tocar)
export function BotonRedondo({ icono, onPress, etiqueta }: { icono: Icono; onPress: () => void; etiqueta: string }) {
  const tam = useTam();
  const d = tam(48);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={etiqueta} onPress={onPress} hitSlop={6}
      style={({ pressed }) => ({ width: d, height: d, borderRadius: d / 2, backgroundColor: color.marcaSuave, borderWidth: 1.5, borderColor: color.marcaBorde, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
      <Ionicons name={icono} size={tam(26)} color={color.marca} />
    </Pressable>
  );
}

export function Cantidad({ valor, onMenos, onMas, nombre }: { valor: number; onMenos: () => void; onMas: () => void; nombre: string }) {
  const tam = useTam();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <BotonRedondo icono={valor > 1 ? 'remove' : 'trash-outline'} onPress={onMenos} etiqueta={valor > 1 ? `Quitar uno de ${nombre}` : `Quitar ${nombre} de la lista`} />
      <Text accessibilityLabel={`${valor} de ${nombre}`} style={{ fontSize: tam(22), fontWeight: '800', minWidth: tam(28), textAlign: 'center', color: color.texto }}>{valor}</Text>
      <BotonRedondo icono="add" onPress={onMas} etiqueta={`Agregar uno de ${nombre}`} />
    </View>
  );
}

// ---------- Opciones seleccionables (filtros) ----------
export function Opcion({ texto, activa, onPress, detalle }: { texto: string; activa: boolean; onPress: () => void; detalle?: string }) {
  const tam = useTam();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected: activa }}
      accessibilityLabel={detalle ? `${texto}, ${detalle}` : texto}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: tam(50), paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999, justifyContent: 'center',
        backgroundColor: activa ? color.marca : color.tarjeta, borderWidth: 1.5, borderColor: activa ? color.marca : color.linea,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Text style={{ fontSize: tam(17), fontWeight: '700', color: activa ? '#fff' : color.texto }}>
        {activa ? '✓ ' : ''}{texto}
      </Text>
      {detalle ? <Text style={{ fontSize: tam(13), color: activa ? '#DDF0E4' : color.tenue }}>{detalle}</Text> : null}
    </Pressable>
  );
}

export function GrupoOpciones({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <View accessibilityRole="radiogroup" style={{ gap: 10 }}>
      <Texto v="subtitulo">{titulo}</Texto>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{children}</View>
    </View>
  );
}

// ---------- Contenedores ----------
export function Tarjeta({ children, estilo, onPress, etiqueta }: { children: ReactNode; estilo?: StyleProp<ViewStyle>; onPress?: () => void; etiqueta?: string }) {
  const base: ViewStyle = { backgroundColor: color.tarjeta, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: color.linea };
  if (!onPress) return <View style={[base, estilo]}>{children}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={etiqueta} style={({ pressed }) => [base, estilo, { opacity: pressed ? 0.75 : 1 }]}>
      {children}
    </Pressable>
  );
}

export function Aviso({ texto, tipo = 'info', icono }: { texto: string; tipo?: 'info' | 'error' | 'consejo'; icono?: Icono }) {
  const tam = useTam();
  const fondo = { info: color.marcaSuave, error: color.alertaSuave, consejo: color.avisoSuave }[tipo];
  const tinta = { info: color.marca, error: color.alerta, consejo: color.aviso }[tipo];
  const ic = icono ?? ({ info: 'information-circle', error: 'alert-circle', consejo: 'bulb' } as const)[tipo];
  return (
    <View accessibilityRole={tipo === 'error' ? 'alert' : undefined} style={{ backgroundColor: fondo, borderRadius: 14, padding: 14, flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
      <Ionicons name={ic} size={tam(24)} color={tinta} />
      <Text style={{ color: tinta, fontSize: tam(17), flex: 1, lineHeight: tam(23) }}>{texto}</Text>
    </View>
  );
}

export function Ilustracion({ emoji, tamano = 56 }: { emoji: string; tamano?: number }) {
  const tam = useTam();
  const d = tam(tamano);
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={{ width: d, height: d, borderRadius: d / 2, backgroundColor: color.marcaSuave, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: d * 0.55, lineHeight: d * 0.72 }}>{emoji}</Text>
    </View>
  );
}

export function Campo({ etiqueta, ...props }: { etiqueta?: string } & TextInputProps) {
  const tam = useTam();
  return (
    <View style={{ gap: 6 }}>
      {etiqueta ? <Texto v="fuerte">{etiqueta}</Texto> : null}
      <TextInput
        accessibilityLabel={etiqueta ?? props.placeholder}
        placeholderTextColor={color.tenue}
        {...props}
        style={[{
          backgroundColor: color.tarjeta, borderWidth: 2, borderColor: color.linea, borderRadius: 14,
          paddingHorizontal: 16, paddingVertical: 14, fontSize: tam(19), color: color.texto, minHeight: tam(58),
        }, props.style]}
      />
    </View>
  );
}

export function Cargando({ texto }: { texto?: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: color.fondo, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
      <ActivityIndicator size="large" color={color.marca} />
      {texto ? <Texto v="tenue">{texto}</Texto> : null}
    </View>
  );
}

export function Fuente({ periodo }: { periodo?: string }) {
  return (
    <Texto v="chico" estilo={{ textAlign: 'center', paddingVertical: 10 }}>
      Precios: Profeco, Quién es Quién en los Precios (datos abiertos, CC BY 4.0).
      {periodo ? ` Registrados ${periodo}.` : ''} Pueden haber cambiado en la tienda.
    </Texto>
  );
}

// Pantalla con desplazamiento y ancho máximo en computadora.
export function Pantalla({ children, abajo, menu = false, titulo }: { children: ReactNode; abajo?: ReactNode; menu?: boolean; titulo?: string }) {
  const { wide, pad, contentMax } = useLayout();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: color.fondo }}>
      {menu && wide ? <Menu /> : null}
      {menu && !wide ? <View style={{ height: insets.top }} /> : null}
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: pad, paddingBottom: abajo ? 24 : 40, gap: 14, width: '100%', maxWidth: contentMax, alignSelf: 'center' }}>
        {titulo ? <Texto v="grande" accessibilityRole="header">{titulo}</Texto> : null}
        {children}
      </ScrollView>
      {abajo ? (
        <View style={{ paddingHorizontal: pad, paddingTop: 10, paddingBottom: menu && !wide ? 10 : Math.max(insets.bottom, 12), borderTopWidth: 1, borderColor: color.linea, backgroundColor: color.fondo }}>
          <View style={{ width: '100%', maxWidth: contentMax, alignSelf: 'center' }}>{abajo}</View>
        </View>
      ) : null}
      {menu && !wide ? <Menu /> : null}
    </View>
  );
}

// ---------- Menú principal: abajo en el celular, arriba en computadora ----------
const SECCIONES: { ruta: '/' | '/historial' | '/perfil'; texto: string; icono: Icono; iconoActivo: Icono }[] = [
  { ruta: '/', texto: 'Mi lista', icono: 'cart-outline', iconoActivo: 'cart' },
  { ruta: '/historial', texto: 'Historial', icono: 'receipt-outline', iconoActivo: 'receipt' },
  { ruta: '/perfil', texto: 'Perfil', icono: 'person-circle-outline', iconoActivo: 'person-circle' },
];

export function Menu() {
  const ruta = usePathname();
  const { wide, pad } = useLayout();
  const insets = useSafeAreaInsets();
  const tam = useTam();
  const botones = SECCIONES.map((sec) => {
    const activa = ruta === sec.ruta;
    return (
      <Pressable
        key={sec.ruta}
        accessibilityRole="tab"
        accessibilityState={{ selected: activa }}
        accessibilityLabel={sec.texto}
        onPress={() => { if (!activa) router.replace(sec.ruta); }}
        style={({ pressed }) => ({
          flex: wide ? undefined : 1, flexDirection: wide ? 'row' : 'column', alignItems: 'center', justifyContent: 'center', gap: wide ? 8 : 2,
          paddingVertical: wide ? 10 : 8, paddingHorizontal: wide ? 18 : 4, borderRadius: 12,
          backgroundColor: activa ? color.marcaSuave : 'transparent', opacity: pressed ? 0.7 : 1, minHeight: 56,
        })}
      >
        <Ionicons name={activa ? sec.iconoActivo : sec.icono} size={tam(wide ? 24 : 28)} color={activa ? color.marca : color.tenue} />
        <Text style={{ fontSize: tam(wide ? 18 : 15), fontWeight: activa ? '800' : '600', color: activa ? color.marca : color.tenue }}>{sec.texto}</Text>
      </Pressable>
    );
  });
  if (wide) {
    return (
      <View accessibilityRole="tablist" style={{ paddingTop: insets.top + 8, paddingBottom: 8, paddingHorizontal: pad, backgroundColor: color.tarjeta, borderBottomWidth: 1, borderColor: color.linea, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ fontSize: tam(24), fontWeight: '800', color: color.marca, marginRight: 24 }}>🛒 Despensa</Text>
        {botones}
      </View>
    );
  }
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 6, paddingHorizontal: 8, paddingTop: 6, paddingBottom: Math.max(insets.bottom, 8), backgroundColor: color.tarjeta, borderTopWidth: 1, borderColor: color.linea }}>
      {botones}
    </View>
  );
}

// ---------- Confirmaciones (Alert no funciona en la versión web) ----------
export function confirmar(titulo: string, mensaje: string, accion: string, alAceptar: () => void) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${titulo}\n\n${mensaje}`)) alAceptar();
    return;
  }
  Alert.alert(titulo, mensaje, [{ text: 'Cancelar', style: 'cancel' }, { text: accion, style: 'destructive', onPress: alAceptar }]);
}

export function avisar(titulo: string, mensaje: string) {
  if (Platform.OS === 'web') globalThis.alert?.(`${titulo}\n\n${mensaje}`);
  else Alert.alert(titulo, mensaje);
}
