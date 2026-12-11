import type { ArticuloLista, DatosCiudad, Producto, Tienda } from './tipos';
import { contenido, precioUnitario, type Contenido } from './unidades';

export const claveProducto = (p: Producto) => `${p.p}|${p.pr}|${p.m}`;

export const sinAcentos = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const pesos = (n: number) =>
  '$' + n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ---------- Variedad: lo que distingue un producto más allá de marca y tamaño ----------
// "Bolsa 900 Gr. Negro" y "Bolsa 1 Kg. Negro" son la misma variedad (negro); "Pinto" no.
const RUIDO = new Set([
  'bolsa', 'plastico', 'caja', 'botella', 'lata', 'paquete', 'frasco', 'envase', 'bote', 'cartera', 'canastilla',
  'canasta', 'granel', 'o', 'de', 'en', 'con', 'y', 'la', 'el', 'cu', 'c', 'u', 'x', 'pza', 'pzas', 'pieza', 'piezas',
  'kg', 'kgs', 'kilo', 'kilos', 'gr', 'grs', 'g', 'gramos', 'lt', 'lts', 'l', 'litro', 'litros', 'ml', 'tetrapak', 'sobre', 'sobres', 'rollo', 'rollos', 'charola',
]);

const cacheVariedad = new Map<string, string>();
export function variedad(presentacion: string): string {
  let v = cacheVariedad.get(presentacion);
  if (v === undefined) {
    v = sinAcentos(presentacion)
      .replace(/\d+(?:[.,]\d+)?/g, ' ')
      .split(/[^a-zñ]+/)
      .filter((w) => w && !RUIDO.has(w))
      // Singular: "dobles hojas" y "doble hoja" son lo mismo.
      .map((w) => (w.length > 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w))
      .filter((w, i, todas) => !RUIDO.has(w) && todas.indexOf(w) === i)
      .sort()
      .join(' ');
    cacheVariedad.set(presentacion, v);
  }
  return v;
}

// ---------- Índice de la ciudad ----------
export type PrecioTienda = { precio: number; fecha: string };
export type Opcion = { clave: string; producto: Producto; contenido: Contenido | null; precios: Map<number, PrecioTienda> };

export type IndiceCiudad = {
  datos: DatosCiudad;
  opciones: Map<string, Opcion>; // clave de producto -> opción
  porVariedad: Map<string, Opcion[]>; // `${p}|${variedad}` -> opciones de todas las marcas y tamaños
};

const claveVariedad = (producto: string, presentacion: string) => `${producto}|${variedad(presentacion)}`;

export function indexar(datos: DatosCiudad): IndiceCiudad {
  const opciones = new Map<string, Opcion>();
  const porIndice: Opcion[] = datos.productos.map((producto) => {
    const o: Opcion = { clave: claveProducto(producto), producto, contenido: contenido(producto.pr), precios: new Map() };
    opciones.set(o.clave, o);
    return o;
  });
  for (const [p, t, precio, fecha] of datos.precios) porIndice[p].precios.set(t, { precio, fecha });
  const porVariedad = new Map<string, Opcion[]>();
  for (const o of opciones.values()) {
    if (o.precios.size === 0) continue;
    const k = claveVariedad(o.producto.p, o.producto.pr);
    if (!porVariedad.has(k)) porVariedad.set(k, []);
    porVariedad.get(k)!.push(o);
  }
  return { datos, opciones, porVariedad };
}

const mismaUnidadYTamano = (a: Contenido | null, b: Contenido | null) =>
  !!a && !!b && a.unidad === b.unidad && b.cantidad >= a.cantidad * 0.75 && b.cantidad <= a.cantidad * 1.25;

export const usaEquivalentes = (a: ArticuloLista) => a.equivalentes !== false;

// Opciones que cuentan para un artículo de la lista: el producto exacto o, con equivalentes,
// cualquier marca de la misma variedad y tamaño parecido.
export function opcionesDe(idx: IndiceCiudad, articulo: ArticuloLista): Opcion[] {
  const exacta = idx.opciones.get(articulo.clave);
  if (!usaEquivalentes(articulo)) return exacta ? [exacta] : [];
  const c = contenido(articulo.presentacion);
  const grupo = idx.porVariedad.get(claveVariedad(articulo.producto, articulo.presentacion)) ?? [];
  const r = grupo.filter((o) => o.clave === articulo.clave || (c ? mismaUnidadYTamano(c, o.contenido) : o.producto.pr === articulo.presentacion));
  if (exacta && !r.includes(exacta)) r.push(exacta);
  return r;
}

export type PrecioElegido = { opcion: Opcion; precio: number; fecha: string; unitario: number | null };

// En una tienda, la opción con menor precio por unidad (o menor precio si no se sabe el contenido).
export function mejorEnTienda(opciones: Opcion[], tienda: number): PrecioElegido | null {
  let mejor: PrecioElegido | null = null;
  for (const opcion of opciones) {
    const p = opcion.precios.get(tienda);
    if (!p) continue;
    const unitario = precioUnitario(p.precio, opcion.contenido);
    const candidato = { opcion, precio: p.precio, fecha: p.fecha, unitario };
    if (!mejor || comparaPrecio(candidato, mejor) < 0) mejor = candidato;
  }
  return mejor;
}

function comparaPrecio(a: PrecioElegido, b: PrecioElegido) {
  if (a.unitario != null && b.unitario != null) return a.unitario - b.unitario || a.precio - b.precio;
  return a.precio - b.precio;
}

// ---------- Búsqueda ----------
export type ResultadoBusqueda = {
  clave: string;
  producto: Producto;
  contenido: Contenido | null;
  minimo: number;
  maximo: number;
  tiendas: number;
  mejorUnitario: boolean; // el menor precio por unidad entre los resultados del mismo producto
};

export function buscarProductos(idx: IndiceCiudad, texto: string, limite = 60): ResultadoBusqueda[] {
  const palabras = sinAcentos(texto).split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return [];
  const resultados: ResultadoBusqueda[] = [];
  for (const o of idx.opciones.values()) {
    if (o.precios.size === 0) continue;
    const p = o.producto;
    const enTexto = sinAcentos(`${p.p} ${p.pr} ${p.m} ${p.cat}`);
    if (!palabras.every((w) => enTexto.includes(w))) continue;
    const precios = [...o.precios.values()].map((x) => x.precio);
    resultados.push({
      clave: o.clave, producto: p, contenido: o.contenido,
      minimo: Math.min(...precios), maximo: Math.max(...precios), tiendas: precios.length, mejorUnitario: false,
    });
  }
  // Marca el menor precio por unidad de cada producto genérico (por unidad: pza, kg o L).
  const mejores = new Map<string, ResultadoBusqueda>();
  for (const r of resultados) {
    if (!r.contenido || r.tiendas < 2) continue;
    const k = `${r.producto.p}|${r.contenido.unidad}`;
    const actual = mejores.get(k);
    if (!actual || r.minimo / r.contenido.cantidad < actual.minimo / actual.contenido!.cantidad) mejores.set(k, r);
  }
  for (const r of mejores.values()) r.mejorUnitario = true;

  const inicio = palabras[0];
  resultados.sort((a, b) => {
    const ia = sinAcentos(a.producto.p).startsWith(inicio) ? 0 : 1;
    const ib = sinAcentos(b.producto.p).startsWith(inicio) ? 0 : 1;
    return ia - ib || b.tiendas - a.tiendas || a.producto.p.localeCompare(b.producto.p);
  });
  return resultados.slice(0, limite);
}

// ---------- Sugerencia: otra presentación más barata por unidad ----------
export type Sugerencia = { opcion: Opcion; unitario: number; actual: number; ahorroPct: number };

// Busca, entre todas las marcas y tamaños de la misma variedad, la que sale más barata por unidad.
export function sugerenciaUnitaria(idx: IndiceCiudad, articulo: ArticuloLista): Sugerencia | null {
  const c = contenido(articulo.presentacion);
  if (!c) return null;
  const minUnitario = (o: Opcion) =>
    o.contenido && o.contenido.unidad === c.unidad ? Math.min(...[...o.precios.values()].map((p) => p.precio)) / o.contenido.cantidad : Infinity;

  const actual = Math.min(...opcionesDe(idx, articulo).map(minUnitario));
  if (!Number.isFinite(actual)) return null;
  let mejor: Opcion | null = null;
  let mejorU = actual;
  for (const o of idx.porVariedad.get(claveVariedad(articulo.producto, articulo.presentacion)) ?? []) {
    const u = minUnitario(o);
    if (u < mejorU) { mejor = o; mejorU = u; }
  }
  if (!mejor) return null;
  const ahorroPct = (1 - mejorU / actual) * 100;
  return ahorroPct >= 5 ? { opcion: mejor, unitario: mejorU, actual, ahorroPct } : null;
}

// ---------- Comparación ----------
export type RenglonTienda = { articulo: ArticuloLista; elegido: PrecioElegido; subtotal: number };

export type ResultadoTienda = {
  indice: number;
  tienda: Tienda;
  total: number;
  encontrados: RenglonTienda[];
  faltantes: ArticuloLista[];
};

// Total de la lista en cada tienda. Ordena por: más artículos encontrados, luego menor total.
export function compararTiendas(idx: IndiceCiudad, lista: ArticuloLista[]): ResultadoTienda[] {
  const opciones = lista.map((a) => opcionesDe(idx, a));
  const resultados: ResultadoTienda[] = [];
  idx.datos.tiendas.forEach((tienda, indice) => {
    const encontrados: RenglonTienda[] = [];
    const faltantes: ArticuloLista[] = [];
    lista.forEach((articulo, i) => {
      const elegido = mejorEnTienda(opciones[i], indice);
      if (elegido) encontrados.push({ articulo, elegido, subtotal: elegido.precio * articulo.cantidad });
      else faltantes.push(articulo);
    });
    if (encontrados.length === 0) return;
    const total = encontrados.reduce((s, r) => s + r.subtotal, 0);
    resultados.push({ indice, tienda, total, encontrados, faltantes });
  });
  resultados.sort((a, b) => b.encontrados.length - a.encontrados.length || a.total - b.total);
  return resultados;
}

export type MejorOpcion = { articulo: ArticuloLista; elegido: PrecioElegido; subtotal: number; tienda: Tienda };

// Cada artículo en la tienda donde está más barato (puede implicar ir a varias tiendas).
export function mejorCombinacion(idx: IndiceCiudad, lista: ArticuloLista[]) {
  const opciones: MejorOpcion[] = [];
  const sinPrecio: ArticuloLista[] = [];
  for (const articulo of lista) {
    const ops = opcionesDe(idx, articulo);
    let mejor: { t: number; e: PrecioElegido } | null = null;
    const tiendas = new Set(ops.flatMap((o) => [...o.precios.keys()]));
    for (const t of tiendas) {
      const e = mejorEnTienda(ops, t);
      if (e && (!mejor || comparaPrecio(e, mejor.e) < 0)) mejor = { t, e };
    }
    if (mejor) opciones.push({ articulo, elegido: mejor.e, subtotal: mejor.e.precio * articulo.cantidad, tienda: idx.datos.tiendas[mejor.t] });
    else sinPrecio.push(articulo);
  }
  const total = opciones.reduce((s, o) => s + o.subtotal, 0);
  const tiendas = new Set(opciones.map((o) => `${o.tienda.n}|${o.tienda.d}`)).size;
  return { opciones, sinPrecio, total, tiendas };
}

// Cuántas tiendas tienen el artículo (exacto o equivalente).
export const tiendasCon = (idx: IndiceCiudad, articulo: ArticuloLista) =>
  new Set(opcionesDe(idx, articulo).flatMap((o) => [...o.precios.keys()])).size;

export function fechaCorta(iso: string | null | undefined) {
  if (!iso) return '—';
  const [a, m, d] = iso.split('-').map(Number);
  const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  return `${d} ${meses[m - 1]} ${a}`;
}

export const titulo = (s: string) =>
  s.toLowerCase().replace(/(^|[\s(/-])([a-záéíóúñü])/g, (_, a, b) => a + b.toUpperCase());
