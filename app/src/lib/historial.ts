// Historial de compras guardado solo en el teléfono.
import AsyncStorage from '@react-native-async-storage/async-storage';

export type RenglonCompra = {
  producto: string;
  presentacion: string;
  marca: string;
  cantidad: number;
  precioProfeco: number; // precio unitario registrado por Profeco
  precioPagado: number; // lo que la persona pagó por pieza (editable; inicia igual al de Profeco)
};

export type Compra = {
  id: string;
  fecha: string; // ISO
  ciudad: string;
  tienda: { nombre: string; cadena: string; direccion: string };
  renglones: RenglonCompra[];
};

const CLAVE = 'despensa:historial';

export async function cargarHistorial(): Promise<Compra[]> {
  const t = await AsyncStorage.getItem(CLAVE);
  return t ? (JSON.parse(t) as Compra[]) : [];
}

export const guardarHistorial = (h: Compra[]) => AsyncStorage.setItem(CLAVE, JSON.stringify(h));

export const totalPagado = (c: Compra) => c.renglones.reduce((s, r) => s + r.precioPagado * r.cantidad, 0);
export const totalProfeco = (c: Compra) => c.renglones.reduce((s, r) => s + r.precioProfeco * r.cantidad, 0);

export const nuevoId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export function fechaLarga(iso: string) {
  const d = new Date(iso);
  return `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
}

export function mesDe(iso: string) {
  const d = new Date(iso);
  const m = MESES[d.getMonth()];
  return `${m[0].toUpperCase()}${m.slice(1)} ${d.getFullYear()}`;
}
