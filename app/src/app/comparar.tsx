import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import { Aviso, Boton, Cargando, Fuente, Ilustracion, Pantalla, Tarjeta, Texto, color, useLayout, useTam } from '../components/ui';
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

const registrar = (indice: number) => router.push({ pathname: '/registrar', params: { tienda: String(indice) } });

function LineaProducto({ articulo, elegido, subtotal, debajo }: { articulo: ArticuloLista; elegido: PrecioElegido; subtotal: number; debajo?: string }) {
  const p = elegido.opcion.producto;
  const otraMarca = p.m !== articulo.marca || p.pr !== articulo.presentacion;
  const unitario = textoUnitario(elegido.precio, elegido.opcion.contenido);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
      <Ilustracion emoji={ilustracion(p.p, p.cat)} tamano={40} />
      <View style={{ flex: 1, gap: 1 }}>
        <Texto v="fuerte">{articulo.cantidad} × {titulo(p.p)}</Texto>
        <Texto v="tenue">{p.pr} · {p.m === 'S/M' ? 'Sin marca' : titulo(p.m)}{otraMarca ? ' (equivalente)' : ''}</Texto>
        {unitario ? <Texto v="chico">{unitario}</Texto> : null}
        {debajo ? <Texto v="chico">📍 {debajo}</Texto> : null}
      </View>
      <Texto v="fuerte">{pesos(subtotal)}</Texto>
    </View>
  );
}

export default function Comparar() {
  const { listo, datos, idx, lista } = useDespensa();
  const [abierta, setAbierta] = useState<number | null>(null);
  const { cols } = useLayout();

  const tiendas = useMemo(() => (idx ? compararTiendas(idx, lista) : []), [idx, lista]);
  const mejor = useMemo(() => (idx ? mejorCombinacion(idx, lista) : null), [idx, lista]);

  if (!listo) return <Cargando />;
  if (!datos || !idx || !mejor) return <Redirect href="/ciudad" />;

  const completas = tiendas.filter((t) => t.faltantes.length === 0);
  const masBarata = completas[0];
  const masCara = completas.at(-1);

  return (
    <Pantalla>
      <View style={{ flexDirection: cols > 1 ? 'row' : 'column', gap: 14, alignItems: 'flex-start' }}>
        <View style={{ flex: 1, gap: 14, width: '100%' }}>
          {masBarata ? (
            <Tarjeta estilo={{ backgroundColor: color.marca, borderColor: color.marca, gap: 6 }}>
              <Texto estilo={{ color: '#DDF0E4' }}>Toda tu lista en una sola tienda</Texto>
              <Texto v="grande" estilo={{ color: '#fff' }}>{pesos(masBarata.total)}</Texto>
              <Texto v="subtitulo" estilo={{ color: '#fff' }}>{titulo(masBarata.tienda.n)}</Texto>
              {masCara && masCara !== masBarata ? (
                <Texto estilo={{ color: '#DDF0E4' }}>Ahorras {pesos(masCara.total - masBarata.total)} contra la más cara ({titulo(masCara.tienda.n)}).</Texto>
              ) : null}
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 6, flexWrap: 'wrap' }}>
                <Boton titulo="Ver en el mapa" icono="map" variante="secundario" onPress={() => abrirMapa(masBarata.tienda)} estilo={{ flexGrow: 1 }} />
                <Boton titulo="Ya compré aquí" icono="checkmark-done" variante="secundario" onPress={() => registrar(masBarata.indice)} estilo={{ flexGrow: 1 }} />
              </View>
            </Tarjeta>
          ) : (
            <Aviso tipo="error" texto="Ninguna tienda tiene registrados todos tus productos. Abajo ves cuáles tiene cada una." />
          )}

          <Tarjeta estilo={{ gap: 12 }}>
            <Texto v="subtitulo">Si compras cada cosa donde está más barata</Texto>
            <Texto v="precio">{pesos(mejor.total)} <Texto v="tenue">en {mejor.tiendas} {mejor.tiendas === 1 ? 'tienda' : 'tiendas'}</Texto></Texto>
            {mejor.opciones.map((o) => (
              <LineaProducto key={o.articulo.clave} articulo={o.articulo} elegido={o.elegido} subtotal={o.subtotal} debajo={titulo(o.tienda.n)} />
            ))}
            {mejor.sinPrecio.length > 0 ? (
              <Aviso tipo="error" texto={`Sin precio en tu ciudad: ${mejor.sinPrecio.map((a) => titulo(a.producto)).join(', ')}`} />
            ) : null}
          </Tarjeta>
        </View>

        <View style={{ flex: 1, gap: 12, width: '100%' }}>
          <Texto v="subtitulo">Todas las tiendas ({tiendas.length})</Texto>
          <Texto v="tenue">Toca una tienda para ver el detalle.</Texto>
          {tiendas.length === 0 ? <Aviso tipo="error" texto="Ninguna tienda de tu ciudad tiene precios de tu lista." /> : null}
          {tiendas.map((r, i) => (
            <FilaTienda key={r.indice} r={r} posicion={i + 1} totalLista={lista.length} abierta={abierta === r.indice}
              alternar={() => setAbierta(abierta === r.indice ? null : r.indice)} />
          ))}
        </View>
      </View>
      <Fuente periodo={`del ${fechaCorta(datos.periodo.desde)} al ${fechaCorta(datos.periodo.hasta)}`} />
    </Pantalla>
  );
}

function FilaTienda({ r, posicion, totalLista, abierta, alternar }: { r: ResultadoTienda; posicion: number; totalLista: number; abierta: boolean; alternar: () => void }) {
  const completa = r.faltantes.length === 0;
  const tam = useTam();
  return (
    <Tarjeta onPress={alternar} etiqueta={`${posicion}. ${r.tienda.n}, ${pesos(r.total)}. ${abierta ? 'Toca para cerrar' : 'Toca para ver el detalle'}`} estilo={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Texto v="subtitulo" estilo={{ width: tam(30), color: color.tenue }}>{posicion}</Texto>
        <View style={{ flex: 1 }}>
          <Texto v="fuerte" lineas={2}>{titulo(r.tienda.n)}</Texto>
          <Texto v="tenue" estilo={!completa ? { color: color.alerta } : undefined}>
            {completa ? 'Tiene toda tu lista' : `Tiene ${r.encontrados.length} de ${totalLista} productos`}
          </Texto>
        </View>
        <Texto v="precio">{pesos(r.total)}</Texto>
        <Ionicons name={abierta ? 'chevron-up' : 'chevron-down'} size={tam(24)} color={color.marca} />
      </View>
      {abierta ? (
        <View style={{ gap: 10 }}>
          <Texto v="tenue">📍 {r.tienda.d}</Texto>
          {r.encontrados.map((e) => <LineaProducto key={e.articulo.clave} articulo={e.articulo} elegido={e.elegido} subtotal={e.subtotal} />)}
          {r.faltantes.map((a) => <Texto key={a.clave} estilo={{ color: color.alerta }}>✗ Sin precio: {titulo(a.producto)} {a.presentacion}</Texto>)}
          <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
            <Boton titulo="Ver en el mapa" icono="map" variante="secundario" onPress={() => abrirMapa(r.tienda)} estilo={{ flexGrow: 1 }} />
            <Boton titulo="Ya compré aquí" icono="checkmark-done" onPress={() => registrar(r.indice)} estilo={{ flexGrow: 1 }} />
          </View>
        </View>
      ) : null}
    </Tarjeta>
  );
}
