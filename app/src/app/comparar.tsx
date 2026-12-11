import { Redirect } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Linking, Platform, Pressable, Text, View } from 'react-native';
import { Cargando, Fuente, Ilustracion, Tarjeta, color, s } from '../components/ui';
import { compararTiendas, fechaCorta, mejorCombinacion, pesos, titulo, type PrecioElegido, type ResultadoTienda } from '../lib/comparar';
import { useDespensa } from '../lib/despensa';
import { ilustracion } from '../lib/ilustracion';
import type { ArticuloLista, Tienda } from '../lib/tipos';
import { textoUnitario } from '../lib/unidades';

function abrirMapa(t: Tienda) {
  const q = t.lat != null && t.lng != null ? `${t.lat},${t.lng}` : encodeURIComponent(`${t.n} ${t.d}`);
  const url = Platform.OS === 'ios' ? `http://maps.apple.com/?q=${encodeURIComponent(t.n)}&ll=${q}` : `https://www.google.com/maps/search/?api=1&query=${q}`;
  Linking.openURL(url);
}

// Un renglón de producto: ilustración, cantidad, presentación y marca que se eligió, precio por unidad y subtotal.
function LineaProducto({ articulo, elegido, subtotal, debajo }: { articulo: ArticuloLista; elegido: PrecioElegido; subtotal: number; debajo?: string }) {
  const p = elegido.opcion.producto;
  const otraMarca = p.m !== articulo.marca || p.pr !== articulo.presentacion;
  const unitario = textoUnitario(elegido.precio, elegido.opcion.contenido);
  return (
    <View style={[s.fila, { alignItems: 'flex-start' }]}>
      <Ilustracion emoji={ilustracion(p.p, p.cat)} tamano={32} />
      <View style={{ flex: 1 }}>
        <Text style={[s.texto, { fontSize: 14 }]} numberOfLines={1}>
          {articulo.cantidad} × {titulo(p.p)} <Text style={s.tenue}>{p.pr}</Text>
        </Text>
        <Text style={s.tenue} numberOfLines={1}>
          {titulo(p.m)}{otraMarca ? ' (equivalente)' : ''}{unitario ? ` · ${unitario}` : ''}
        </Text>
        {debajo ? <Text style={s.tenue} numberOfLines={1}>{debajo}</Text> : null}
      </View>
      <Text style={{ fontSize: 14, color: color.texto }}>{pesos(subtotal)}</Text>
    </View>
  );
}

export default function Comparar() {
  const { listo, datos, idx, lista } = useDespensa();
  const [abierta, setAbierta] = useState<number | null>(null);

  const tiendas = useMemo(() => (idx ? compararTiendas(idx, lista) : []), [idx, lista]);
  const mejor = useMemo(() => (idx ? mejorCombinacion(idx, lista) : null), [idx, lista]);

  if (!listo) return <Cargando />;
  if (!datos || !idx || !mejor) return <Redirect href="/ciudad" />;

  const completas = tiendas.filter((t) => t.faltantes.length === 0);
  const masBarata = completas[0];
  const masCara = completas.at(-1);

  return (
    <FlatList
      style={s.pantalla}
      data={tiendas}
      keyExtractor={(t) => String(t.indice)}
      contentContainerStyle={s.contenido}
      ListHeaderComponent={
        <View style={{ gap: 12 }}>
          {masBarata ? (
            <Tarjeta estilo={{ backgroundColor: color.marca, borderColor: color.marca, gap: 4 }}>
              <Text style={{ color: '#D7EDE0', fontSize: 13 }}>Toda tu lista en una sola tienda</Text>
              <Text style={{ color: '#fff', fontSize: 28, fontWeight: '800' }}>{pesos(masBarata.total)}</Text>
              <Text style={{ color: '#fff', fontSize: 15, fontWeight: '600' }}>{titulo(masBarata.tienda.n)}</Text>
              {masCara && masCara !== masBarata && (
                <Text style={{ color: '#D7EDE0', fontSize: 13 }}>Ahorras {pesos(masCara.total - masBarata.total)} contra la más cara ({titulo(masCara.tienda.n)}).</Text>
              )}
            </Tarjeta>
          ) : (
            <Tarjeta estilo={{ backgroundColor: color.alertaSuave, borderColor: color.alertaSuave }}>
              <Text style={{ color: color.alerta }}>Ninguna tienda tiene registrados todos tus productos. Abajo ves cuáles tiene cada una.</Text>
            </Tarjeta>
          )}

          <Tarjeta estilo={{ gap: 10 }}>
            <Text style={s.titulo}>Comprando cada cosa donde está más barata</Text>
            <Text style={s.precio}>
              {pesos(mejor.total)} <Text style={s.tenue}>en {mejor.tiendas} {mejor.tiendas === 1 ? 'tienda' : 'tiendas'}</Text>
            </Text>
            {mejor.opciones.map((o) => (
              <LineaProducto key={o.articulo.clave} articulo={o.articulo} elegido={o.elegido} subtotal={o.subtotal} debajo={titulo(o.tienda.n)} />
            ))}
            {mejor.sinPrecio.length > 0 && (
              <Text style={{ color: color.alerta, fontSize: 13 }}>Sin precio en esta ciudad: {mejor.sinPrecio.map((a) => titulo(a.producto)).join(', ')}</Text>
            )}
          </Tarjeta>

          <Text style={[s.tenue, { fontWeight: '700', letterSpacing: 0.5, marginTop: 4 }]}>TODAS LAS TIENDAS ({tiendas.length})</Text>
        </View>
      }
      renderItem={({ item, index }) => (
        <FilaTienda r={item} posicion={index + 1} totalLista={lista.length} abierta={abierta === item.indice} alternar={() => setAbierta(abierta === item.indice ? null : item.indice)} />
      )}
      ListEmptyComponent={<Text style={[s.tenue, { textAlign: 'center' }]}>Ninguna tienda de esta ciudad tiene precios de tu lista.</Text>}
      ListFooterComponent={
        <Fuente periodo={`del ${fechaCorta(datos.periodo.desde)} al ${fechaCorta(datos.periodo.hasta)}`} />
      }
    />
  );
}

function FilaTienda({ r, posicion, totalLista, abierta, alternar }: { r: ResultadoTienda; posicion: number; totalLista: number; abierta: boolean; alternar: () => void }) {
  const completa = r.faltantes.length === 0;
  return (
    <Pressable onPress={alternar} accessibilityRole="button" accessibilityState={{ expanded: abierta }} style={[s.tarjeta, { gap: 10 }]}>
      <View style={s.fila}>
        <Text style={[s.tenue, { width: 22, fontWeight: '700' }]}>{posicion}</Text>
        <View style={{ flex: 1 }}>
          <Text style={s.texto} numberOfLines={1}>{titulo(r.tienda.n)}</Text>
          <Text style={[s.tenue, !completa && { color: color.alerta }]}>
            {completa ? 'Tiene toda tu lista' : `Tiene ${r.encontrados.length} de ${totalLista} productos`}
          </Text>
        </View>
        <Text style={s.precio}>{pesos(r.total)}</Text>
      </View>
      {abierta && (
        <View style={{ gap: 8, paddingLeft: 32 }}>
          <Text style={s.tenue}>{r.tienda.d}</Text>
          {r.encontrados.map((e) => (
            <LineaProducto key={e.articulo.clave} articulo={e.articulo} elegido={e.elegido} subtotal={e.subtotal} />
          ))}
          {r.faltantes.map((a) => (
            <Text key={a.clave} style={{ color: color.alerta, fontSize: 14 }}>Sin precio: {titulo(a.producto)} {a.presentacion}</Text>
          ))}
          <Pressable onPress={() => abrirMapa(r.tienda)} accessibilityRole="link">
            <Text style={{ color: color.marca, fontWeight: '600', paddingVertical: 4 }}>Ver en el mapa</Text>
          </Pressable>
        </View>
      )}
    </Pressable>
  );
}
