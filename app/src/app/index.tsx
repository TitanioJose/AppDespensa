import { Redirect, router } from 'expo-router';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Boton, Cargando, Etiqueta, Fuente, Ilustracion, Tarjeta, color, s } from '../components/ui';
import { fechaCorta, sugerenciaUnitaria, tiendasCon, titulo, usaEquivalentes } from '../lib/comparar';
import { useDespensa } from '../lib/despensa';
import { ilustracion } from '../lib/ilustracion';
import { nombreUnidad, textoUnitario } from '../lib/unidades';
import type { ArticuloLista } from '../lib/tipos';

export default function MiLista() {
  const { listo, datos, idx, lista } = useDespensa();

  if (!listo) return <Cargando />;
  if (!datos || !idx) return <Redirect href="/ciudad" />;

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
            <Text style={{ fontSize: 40 }}>🛒</Text>
            <Text style={s.titulo}>Tu lista está vacía</Text>
            <Text style={[s.tenue, { textAlign: 'center' }]}>Agrega los productos de tu despensa y te digo en qué tienda te sale más barata.</Text>
          </Tarjeta>
        }
        renderItem={({ item }) => <Renglon articulo={item} />}
        ListFooterComponent={<Fuente />}
      />
      <View style={{ position: 'absolute', left: 16, right: 16, bottom: 24, gap: 10, flexDirection: 'row' }}>
        <Boton titulo="Agregar" variante="secundario" onPress={() => router.push('/buscar')} estilo={{ flex: 1 }} />
        <Boton titulo="Comparar" onPress={() => router.push('/comparar')} deshabilitado={lista.length === 0} estilo={{ flex: 1.4 }} />
      </View>
    </View>
  );
}

function Renglon({ articulo }: { articulo: ArticuloLista }) {
  const { idx, cambiarCantidad, quitar, alternarEquivalentes, reemplazar } = useDespensa();
  if (!idx) return null;
  const tiendas = tiendasCon(idx, articulo);
  const sugerencia = sugerenciaUnitaria(idx, articulo);
  const equivalentes = usaEquivalentes(articulo);
  const cat = idx.opciones.get(articulo.clave)?.producto.cat ?? '';

  return (
    <Tarjeta estilo={{ gap: 10 }}>
      <View style={s.fila}>
        <Ilustracion emoji={ilustracion(articulo.producto, cat)} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={s.texto} numberOfLines={1}>{titulo(articulo.producto)}</Text>
          <Text style={s.tenue} numberOfLines={1}>{articulo.presentacion}</Text>
          {tiendas === 0 ? (
            <Text style={{ color: color.alerta, fontSize: 13 }}>Sin precios en esta ciudad</Text>
          ) : (
            <Text style={s.tenue}>{tiendas} {tiendas === 1 ? 'tienda' : 'tiendas'}</Text>
          )}
        </View>
        <View style={s.fila}>
          <Pressable accessibilityLabel={articulo.cantidad > 1 ? 'Menos' : 'Quitar'} onPress={() => (articulo.cantidad > 1 ? cambiarCantidad(articulo.clave, -1) : quitar(articulo.clave))} style={estiloCirculo}>
            <Text style={estiloSigno}>{articulo.cantidad > 1 ? '−' : '×'}</Text>
          </Pressable>
          <Text style={[s.precio, { minWidth: 22, textAlign: 'center' }]}>{articulo.cantidad}</Text>
          <Pressable accessibilityLabel="Más" onPress={() => cambiarCantidad(articulo.clave, 1)} style={estiloCirculo}>
            <Text style={estiloSigno}>+</Text>
          </Pressable>
        </View>
      </View>

      <View style={[s.fila, { gap: 8, flexWrap: 'wrap', paddingLeft: 54 }]}>
        <Etiqueta texto={equivalentes ? 'Cualquier marca' : `Solo ${titulo(articulo.marca)}`} activa={equivalentes} onPress={() => alternarEquivalentes(articulo.clave)} />
      </View>

      {sugerencia && (
        <Pressable
          onPress={() => reemplazar(articulo.clave, sugerencia.opcion.producto)}
          accessibilityRole="button"
          style={{ marginLeft: 54, backgroundColor: '#FFF6E0', borderRadius: 10, padding: 10, gap: 2 }}
        >
          <Text style={{ fontSize: 13, color: '#7A5600', fontWeight: '700' }}>
            💡 {Math.round(sugerencia.ahorroPct)}% más barato por {nombreUnidad[sugerencia.opcion.contenido!.unidad]}
          </Text>
          <Text style={{ fontSize: 13, color: '#7A5600' }}>
            {sugerencia.opcion.producto.pr} · {titulo(sugerencia.opcion.producto.m)}:{' '}
            {textoUnitario(sugerencia.unitario, { cantidad: 1, unidad: sugerencia.opcion.contenido!.unidad })} contra{' '}
            {textoUnitario(sugerencia.actual, { cantidad: 1, unidad: sugerencia.opcion.contenido!.unidad })}
          </Text>
          <Text style={{ fontSize: 13, color: color.marca, fontWeight: '700' }}>Cambiar a esta presentación</Text>
        </Pressable>
      )}
    </Tarjeta>
  );
}

const estiloCirculo = { width: 34, height: 34, borderRadius: 17, backgroundColor: color.marcaSuave, alignItems: 'center', justifyContent: 'center' } as const;
const estiloSigno = { color: color.marca, fontSize: 20, fontWeight: '600', lineHeight: 22 } as const;
