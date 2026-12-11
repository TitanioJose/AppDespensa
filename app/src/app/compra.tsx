// Detalle de una compra del historial: corregir precios y cantidades, volver a comprar o borrarla.
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { EditorRenglones } from '../components/compra';
import { Boton, Cargando, Pantalla, Tarjeta, Texto, avisar, confirmar } from '../components/ui';
import { pesos, titulo } from '../lib/comparar';
import { useDespensa } from '../lib/despensa';
import { fechaLarga, totalPagado, type RenglonCompra } from '../lib/historial';

export default function DetalleCompra() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { listo, historial, actualizarCompra, borrarCompra, idx, agregar } = useDespensa();
  const compra = historial.find((c) => c.id === id);
  const [cambios, setCambios] = useState<RenglonCompra[] | null>(null);

  if (!listo) return <Cargando />;
  if (!compra) return <Redirect href="/historial" />;

  const renglones = cambios ?? compra.renglones;
  const total = totalPagado({ ...compra, renglones });

  const volverAComprar = () => {
    let agregados = 0;
    for (const r of compra.renglones) {
      const o = idx?.opciones.get(`${r.producto}|${r.presentacion}|${r.marca}`);
      if (o) { for (let i = 0; i < r.cantidad; i++) agregar(o.producto); agregados++; }
    }
    avisar('Listo', agregados === compra.renglones.length
      ? 'Agregué estos productos a tu lista.'
      : `Agregué ${agregados} de ${compra.renglones.length} productos; los demás no tienen precio en tu ciudad actual.`);
    router.dismissTo('/');
  };

  return (
    <Pantalla
      abajo={cambios ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Boton titulo="Descartar" variante="secundario" onPress={() => setCambios(null)} estilo={{ flex: 1 }} />
          <Boton titulo="Guardar cambios" icono="save" onPress={() => { actualizarCompra({ ...compra, renglones }); setCambios(null); }} estilo={{ flex: 1.4 }} />
        </View>
      ) : undefined}
    >
      <Tarjeta estilo={{ gap: 4 }}>
        <Texto v="tenue">{fechaLarga(compra.fecha)}</Texto>
        <Texto v="titulo">{titulo(compra.tienda.nombre)}</Texto>
        <Texto v="chico">{compra.tienda.direccion}</Texto>
        <Texto v="chico">{compra.ciudad}</Texto>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 8 }}>
          <Texto v="subtitulo">Total pagado</Texto>
          <Texto v="grande">{pesos(total)}</Texto>
        </View>
      </Tarjeta>
      <Boton titulo="Volver a comprar lo mismo" icono="repeat" variante="secundario" onPress={volverAComprar} />
      <Texto v="subtitulo">Productos</Texto>
      <EditorRenglones renglones={renglones} onCambio={setCambios} />
      <Boton titulo="Borrar esta compra" icono="trash" variante="peligro"
        onPress={() => confirmar('¿Borrar esta compra?', 'Se quitará de tu historial y no se puede recuperar.', 'Borrar', () => { borrarCompra(compra.id); router.back(); })} />
    </Pantalla>
  );
}
