import { Redirect, router } from 'expo-router';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Boton, Cargando, Fuente, Tarjeta, color, s } from '../components/ui';
import { fechaCorta, titulo } from '../lib/comparar';
import { useDespensa } from '../lib/despensa';

export default function MiLista() {
  const { listo, datos, mapa, lista, cambiarCantidad, quitar } = useDespensa();

  if (!listo) return <Cargando />;
  if (!datos || !mapa) return <Redirect href="/ciudad" />;

  return (
    <View style={s.pantalla}>
      <FlatList
        data={lista}
        keyExtractor={(a) => a.clave}
        contentContainerStyle={[s.contenido, { paddingBottom: 140 }]}
        ListHeaderComponent={
          <Pressable onPress={() => router.push('/ciudad')} accessibilityRole="button">
            <Tarjeta estilo={[s.fila, { justifyContent: 'space-between' }]}>
              <View style={{ flex: 1 }}>
                <Text style={s.tenue}>Comparando en</Text>
                <Text style={s.titulo}>{titulo(datos.municipio)}, {titulo(datos.estado)}</Text>
                <Text style={s.tenue}>{datos.tiendas.length} tiendas · precios al {fechaCorta(datos.periodo.hasta)}</Text>
              </View>
              <Text style={{ color: color.marca, fontWeight: '600' }}>Cambiar</Text>
            </Tarjeta>
          </Pressable>
        }
        ListEmptyComponent={
          <Tarjeta estilo={{ alignItems: 'center', gap: 6, paddingVertical: 28 }}>
            <Text style={s.titulo}>Tu lista está vacía</Text>
            <Text style={[s.tenue, { textAlign: 'center' }]}>Agrega los productos de tu despensa y te digo en qué tienda te sale más barata.</Text>
          </Tarjeta>
        }
        renderItem={({ item }) => {
          const tiendas = mapa.get(item.clave)?.size ?? 0;
          return (
            <Tarjeta estilo={s.fila}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={s.texto} numberOfLines={1}>{titulo(item.producto)}</Text>
                <Text style={s.tenue} numberOfLines={1}>{item.presentacion} · {item.marca}</Text>
                {tiendas === 0 && <Text style={{ color: color.alerta, fontSize: 13 }}>Sin precios en esta ciudad</Text>}
              </View>
              <View style={s.fila}>
                <Pressable accessibilityLabel="Menos" onPress={() => (item.cantidad > 1 ? cambiarCantidad(item.clave, -1) : quitar(item.clave))} style={estiloCirculo}>
                  <Text style={estiloSigno}>{item.cantidad > 1 ? '−' : '×'}</Text>
                </Pressable>
                <Text style={[s.precio, { minWidth: 22, textAlign: 'center' }]}>{item.cantidad}</Text>
                <Pressable accessibilityLabel="Más" onPress={() => cambiarCantidad(item.clave, 1)} style={estiloCirculo}>
                  <Text style={estiloSigno}>+</Text>
                </Pressable>
              </View>
            </Tarjeta>
          );
        }}
        ListFooterComponent={<Fuente />}
      />
      <View style={{ position: 'absolute', left: 16, right: 16, bottom: 24, gap: 10, flexDirection: 'row' }}>
        <Boton titulo="Agregar" variante="secundario" onPress={() => router.push('/buscar')} estilo={{ flex: 1 }} />
        <Boton titulo="Comparar" onPress={() => router.push('/comparar')} deshabilitado={lista.length === 0} estilo={{ flex: 1.4 }} />
      </View>
    </View>
  );
}

const estiloCirculo = { width: 34, height: 34, borderRadius: 17, backgroundColor: color.marcaSuave, alignItems: 'center', justifyContent: 'center' } as const;
const estiloSigno = { color: color.marca, fontSize: 20, fontWeight: '600', lineHeight: 22 } as const;
