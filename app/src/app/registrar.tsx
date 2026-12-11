// "Ya compré aquí": guarda la compra en el historial con los precios de Profeco, que se pueden corregir.
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Platform, View } from 'react-native';
import { EditorRenglones } from '../components/compra';
import { Aviso, Boton, Cargando, Pantalla, Tarjeta, Texto, avisar, color } from '../components/ui';
import { compararTiendas, pesos, titulo } from '../lib/comparar';
import { useDespensa } from '../lib/despensa';
import type { RenglonCompra } from '../lib/historial';

export default function Registrar() {
  const { tienda } = useLocalSearchParams<{ tienda: string }>();
  const { listo, datos, idx, lista, registrarCompra, vaciar } = useDespensa();
  const indice = Number(tienda);

  const inicial = useMemo<RenglonCompra[]>(() => {
    if (!idx) return [];
    const r = compararTiendas(idx, lista).find((x) => x.indice === indice);
    return (r?.encontrados ?? []).map((e) => ({
      producto: e.elegido.opcion.producto.p,
      presentacion: e.elegido.opcion.producto.pr,
      marca: e.elegido.opcion.producto.m,
      cantidad: e.articulo.cantidad,
      precioProfeco: e.elegido.precio,
      precioPagado: e.elegido.precio,
    }));
  }, [idx, lista, indice]);
  const [renglones, setRenglones] = useState<RenglonCompra[] | null>(null);
  const actuales = renglones ?? inicial;
  const [vaciarLista, setVaciarLista] = useState(true);

  if (!listo) return <Cargando />;
  if (!datos || !idx) return <Redirect href="/ciudad" />;
  const t = datos.tiendas[indice];
  if (!t) return <Redirect href="/comparar" />;

  const total = actuales.reduce((s, r) => s + r.precioPagado * r.cantidad, 0);

  const guardar = () => {
    registrarCompra({
      fecha: new Date().toISOString(),
      ciudad: `${titulo(datos.municipio)}, ${titulo(datos.estado)}`,
      tienda: { nombre: t.n, cadena: t.c, direccion: t.d },
      renglones: actuales,
    });
    if (vaciarLista) vaciar();
    if (Platform.OS !== 'web') avisar('Compra guardada', 'La encuentras en Historial.');
    router.dismissAll();
    router.replace('/historial');
  };

  return (
    <Pantalla
      abajo={
        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Texto v="subtitulo">Total</Texto>
            <Texto v="grande">{pesos(total)}</Texto>
          </View>
          <Boton titulo="Guardar en mi historial" icono="save" onPress={guardar} deshabilitado={actuales.length === 0} />
        </View>
      }
    >
      <Tarjeta estilo={{ gap: 4 }}>
        <Texto v="tenue">Compraste en</Texto>
        <Texto v="subtitulo">{titulo(t.n)}</Texto>
        <Texto v="chico">{t.d}</Texto>
      </Tarjeta>
      <Aviso tipo="consejo" texto="Revisa tu ticket: si pagaste otro precio, corrígelo. Si no compraste algo, quítalo con el botón del bote de basura." />
      {actuales.length === 0 ? (
        <Aviso tipo="error" texto="No quedan productos en esta compra." />
      ) : (
        <EditorRenglones renglones={actuales} onCambio={setRenglones} />
      )}
      <Tarjeta onPress={() => setVaciarLista(!vaciarLista)} etiqueta={`Vaciar mi lista al guardar: ${vaciarLista ? 'sí' : 'no'}`}
        estilo={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderColor: vaciarLista ? color.marca : color.linea }}>
        <Texto v="titulo" estilo={{ color: color.marca }}>{vaciarLista ? '☑' : '☐'}</Texto>
        <Texto estilo={{ flex: 1 }}>Vaciar mi lista al guardar (ya la compré)</Texto>
      </Tarjeta>
    </Pantalla>
  );
}
