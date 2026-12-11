import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Boton, Cargando, Pantalla, Tarjeta, Texto, color, useLayout, useTam } from '../components/ui';
import { pesos, titulo } from '../lib/comparar';
import { useDespensa } from '../lib/despensa';
import { fechaLarga, mesDe, totalPagado, totalProfeco, type Compra } from '../lib/historial';

export default function Historial() {
  const { listo, historial } = useDespensa();
  const { cols } = useLayout();
  const tam = useTam();
  if (!listo) return <Cargando />;

  // Agrupar por mes (el historial ya viene del más reciente al más antiguo).
  const meses: { mes: string; compras: Compra[] }[] = [];
  for (const c of [...historial].sort((a, b) => b.fecha.localeCompare(a.fecha))) {
    const mes = mesDe(c.fecha);
    const g = meses.find((m) => m.mes === mes);
    if (g) g.compras.push(c);
    else meses.push({ mes, compras: [c] });
  }
  const ancho = cols === 1 ? '100%' : cols === 2 ? '48.5%' : '32%';

  return (
    <Pantalla menu titulo="Historial de compras">
      {historial.length === 0 ? (
        <Tarjeta estilo={{ alignItems: 'center', gap: 10, paddingVertical: 32 }}>
          <Ionicons name="receipt-outline" size={tam(56)} color={color.marca} />
          <Texto v="titulo">Aún no hay compras</Texto>
          <Texto v="tenue" estilo={{ textAlign: 'center' }}>
            Cuando compares precios, abre una tienda y toca “Ya compré aquí”. Tu compra se guardará aquí, solo en tu teléfono.
          </Texto>
          <Boton titulo="Ir a mi lista" icono="cart" onPress={() => router.replace('/')} estilo={{ alignSelf: 'stretch', marginTop: 8 }} />
        </Tarjeta>
      ) : (
        meses.map(({ mes, compras }) => {
          const total = compras.reduce((s, c) => s + totalPagado(c), 0);
          return (
            <View key={mes} style={{ gap: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 6 }}>
                <Texto v="titulo">{mes}</Texto>
                <Texto v="subtitulo">{pesos(total)}</Texto>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                {compras.map((c) => {
                  const pagado = totalPagado(c);
                  const dif = pagado - totalProfeco(c);
                  const piezas = c.renglones.reduce((s, r) => s + r.cantidad, 0);
                  return (
                    <View key={c.id} style={{ width: ancho }}>
                      <Tarjeta onPress={() => router.push({ pathname: '/compra', params: { id: c.id } })}
                        etiqueta={`Compra del ${fechaLarga(c.fecha)} en ${c.tienda.nombre}, ${pesos(pagado)}`}
                        estilo={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <Ionicons name="bag-check" size={tam(34)} color={color.marca} />
                        <View style={{ flex: 1, gap: 2 }}>
                          <Texto v="fuerte">{titulo(c.tienda.nombre)}</Texto>
                          <Texto v="tenue">{fechaLarga(c.fecha)} · {piezas} {piezas === 1 ? 'artículo' : 'artículos'}</Texto>
                          {Math.abs(dif) >= 0.5 ? (
                            <Texto v="chico">{dif > 0 ? `Pagaste ${pesos(dif)} más` : `Pagaste ${pesos(-dif)} menos`} que el precio de Profeco</Texto>
                          ) : null}
                        </View>
                        <Texto v="precio">{pesos(pagado)}</Texto>
                      </Tarjeta>
                    </View>
                  );
                })}
              </View>
            </View>
          );
        })
      )}
    </Pantalla>
  );
}
