// Lista editable de productos de una compra: cantidad y precio pagado de cada uno.
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { pesos, titulo } from '../lib/comparar';
import type { RenglonCompra } from '../lib/historial';
import { ilustracion } from '../lib/ilustracion';
import { Boton, Cantidad, Ilustracion, Tarjeta, Texto, color, useTam } from './ui';

function CampoPrecio({ valor, onCambio, nombre }: { valor: number; onCambio: (n: number) => void; nombre: string }) {
  const tam = useTam();
  const [texto, setTexto] = useState(valor.toFixed(2));
  // Si el precio cambia desde fuera (por ejemplo "Volver al precio de Profeco"), actualizar lo escrito.
  const [anterior, setAnterior] = useState(valor);
  if (valor !== anterior) {
    setAnterior(valor);
    if (Number(texto) !== valor) setTexto(valor.toFixed(2));
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Texto v="subtitulo">$</Texto>
      <TextInput
        accessibilityLabel={`Precio pagado por ${nombre}`}
        value={texto}
        onChangeText={(t) => {
          const limpio = t.replace(',', '.').replace(/[^\d.]/g, '');
          setTexto(limpio);
          const n = Number(limpio);
          if (Number.isFinite(n) && n >= 0) onCambio(n);
        }}
        onBlur={() => setTexto(valor.toFixed(2))}
        keyboardType="decimal-pad"
        selectTextOnFocus
        style={{
          minWidth: tam(110), borderWidth: 2, borderColor: color.linea, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10,
          fontSize: tam(20), fontWeight: '700', color: color.texto, backgroundColor: color.tarjeta, minHeight: tam(54),
        }}
      />
    </View>
  );
}

export function EditorRenglones({ renglones, onCambio }: { renglones: RenglonCompra[]; onCambio: (r: RenglonCompra[]) => void }) {
  const cambiar = (i: number, c: Partial<RenglonCompra>) => onCambio(renglones.map((r, j) => (j === i ? { ...r, ...c } : r)));
  return (
    <View style={{ gap: 12 }}>
      {renglones.map((r, i) => {
        const nombre = titulo(r.producto);
        const distinto = Math.abs(r.precioPagado - r.precioProfeco) >= 0.01;
        return (
          <Tarjeta key={`${r.producto}|${r.presentacion}|${r.marca}|${i}`} estilo={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Ilustracion emoji={ilustracion(r.producto)} tamano={48} />
              <View style={{ flex: 1 }}>
                <Texto v="subtitulo">{nombre}</Texto>
                <Texto v="tenue">{r.presentacion} · {r.marca === 'S/M' ? 'Sin marca' : titulo(r.marca)}</Texto>
              </View>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, alignItems: 'flex-end', justifyContent: 'space-between' }}>
              <View style={{ gap: 4 }}>
                <Texto v="tenue">Cuántos</Texto>
                <Cantidad valor={r.cantidad} nombre={nombre}
                  onMas={() => cambiar(i, { cantidad: r.cantidad + 1 })}
                  onMenos={() => (r.cantidad > 1 ? cambiar(i, { cantidad: r.cantidad - 1 }) : onCambio(renglones.filter((_, j) => j !== i)))} />
              </View>
              <View style={{ gap: 4 }}>
                <Texto v="tenue">Precio que pagaste (cada uno)</Texto>
                <CampoPrecio valor={r.precioPagado} nombre={nombre} onCambio={(n) => cambiar(i, { precioPagado: n })} />
              </View>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <Texto v="chico">Profeco: {pesos(r.precioProfeco)}{distinto ? ` · diferencia ${r.precioPagado > r.precioProfeco ? '+' : '−'}${pesos(Math.abs(r.precioPagado - r.precioProfeco))}` : ''}</Texto>
              <Texto v="fuerte">Subtotal {pesos(r.precioPagado * r.cantidad)}</Texto>
            </View>
            {distinto ? <Boton titulo="Volver al precio de Profeco" variante="enlace" icono="refresh" onPress={() => cambiar(i, { precioPagado: r.precioProfeco })} /> : null}
          </Tarjeta>
        );
      })}
    </View>
  );
}
