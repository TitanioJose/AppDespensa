import { Redirect } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Linking, Platform, Pressable, Text, View } from 'react-native';
import { Cargando, Fuente, Tarjeta, color, s } from '../components/ui';
import { compararTiendas, fechaCorta, mejorCombinacion, pesos, titulo, type ResultadoTienda } from '../lib/comparar';
import { useDespensa } from '../lib/despensa';
import type { Tienda } from '../lib/tipos';

function abrirMapa(t: Tienda) {
  const q = t.lat != null && t.lng != null ? `${t.lat},${t.lng}` : encodeURIComponent(`${t.n} ${t.d}`);
  const url = Platform.OS === 'ios' ? `http://maps.apple.com/?q=${encodeURIComponent(t.n)}&ll=${q}` : `https://www.google.com/maps/search/?api=1&query=${q}`;
  Linking.openURL(url);
}

export default function Comparar() {
  const { listo, datos, mapa, lista } = useDespensa();
  const [abierta, setAbierta] = useState<number | null>(null);

  const tiendas = useMemo(() => (datos && mapa ? compararTiendas(datos, mapa, lista) : []), [datos, mapa, lista]);
  const mejor = useMemo(() => (datos && mapa ? mejorCombinacion(datos, mapa, lista) : null), [datos, mapa, lista]);

  if (!listo) return <Cargando />;
  if (!datos || !mapa || !mejor) return <Redirect href="/ciudad" />;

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

          <Tarjeta estilo={{ gap: 8 }}>
            <View style={[s.fila, { justifyContent: 'space-between' }]}>
              <Text style={s.titulo}>Comprando cada cosa donde está más barata</Text>
            </View>
            <Text style={s.precio}>
              {pesos(mejor.total)} <Text style={s.tenue}>en {mejor.tiendas} {mejor.tiendas === 1 ? 'tienda' : 'tiendas'}</Text>
            </Text>
            {mejor.opciones.map((o) => (
              <View key={o.articulo.clave} style={[s.fila, { alignItems: 'flex-start' }]}>
                <View style={{ flex: 1 }}>
                  <Text style={s.texto} numberOfLines={1}>{o.articulo.cantidad} × {titulo(o.articulo.producto)} <Text style={s.tenue}>{o.articulo.presentacion}</Text></Text>
                  <Text style={s.tenue} numberOfLines={1}>{titulo(o.tienda.n)}</Text>
                </View>
                <Text style={s.texto}>{pesos(o.subtotal)}</Text>
              </View>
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
      ListFooterComponent={<Fuente periodo={`del ${fechaCorta(datos.periodo.desde)} al ${fechaCorta(datos.periodo.hasta)}`} />}
    />
  );
}

function FilaTienda({ r, posicion, totalLista, abierta, alternar }: { r: ResultadoTienda; posicion: number; totalLista: number; abierta: boolean; alternar: () => void }) {
  const completa = r.faltantes.length === 0;
  return (
    <Pressable onPress={alternar} accessibilityRole="button" style={[s.tarjeta, { gap: 8 }]}>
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
        <View style={{ gap: 6, paddingLeft: 32 }}>
          <Text style={s.tenue}>{r.tienda.d}</Text>
          {r.encontrados.map((e) => (
            <View key={e.articulo.clave} style={s.fila}>
              <Text style={[s.texto, { flex: 1, fontSize: 14 }]} numberOfLines={1}>{e.articulo.cantidad} × {titulo(e.articulo.producto)} <Text style={s.tenue}>{e.articulo.presentacion}</Text></Text>
              <Text style={{ fontSize: 14 }}>{pesos(e.subtotal)}</Text>
            </View>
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
