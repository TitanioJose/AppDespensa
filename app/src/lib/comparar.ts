import type { ArticuloLista, DatosCiudad, Producto, Tienda } from './tipos';

export const claveProducto = (p: Producto) => `${p.p}|${p.pr}|${p.m}`;

export const sinAcentos = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const pesos = (n: number) =>
  '$' + n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Precios de la ciudad organizados por clave de producto: clave -> (índice de tienda -> precio)
export type MapaPrecios = Map<string, Map<number, { precio: number; fecha: string }>>;

export function mapaPrecios(datos: DatosCiudad): MapaPrecios {
  const mapa: MapaPrecios = new Map();
  const claves = datos.productos.map(claveProducto);
  for (const [p, t, precio, fecha] of datos.precios) {
    const k = claves[p];
    let porTienda = mapa.get(k);
    if (!porTienda) mapa.set(k, (porTienda = new Map()));
    porTienda.set(t, { precio, fecha });
  }
  return mapa;
}

export type ResultadoBusqueda = {
  clave: string;
  producto: Producto;
  minimo: number;
  maximo: number;
  tiendas: number;
};

export function buscarProductos(datos: DatosCiudad, mapa: MapaPrecios, texto: string, limite = 60): ResultadoBusqueda[] {
  const palabras = sinAcentos(texto).split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return [];
  const resultados: ResultadoBusqueda[] = [];
  for (const producto of datos.productos) {
    const enTexto = sinAcentos(`${producto.p} ${producto.pr} ${producto.m} ${producto.cat}`);
    if (!palabras.every((w) => enTexto.includes(w))) continue;
    const clave = claveProducto(producto);
    const precios = [...(mapa.get(clave)?.values() ?? [])].map((x) => x.precio);
    if (precios.length === 0) continue;
    resultados.push({ clave, producto, minimo: Math.min(...precios), maximo: Math.max(...precios), tiendas: precios.length });
  }
  // Primero los que empiezan con lo buscado, luego los que están en más tiendas.
  const inicio = palabras[0];
  resultados.sort((a, b) => {
    const ia = sinAcentos(a.producto.p).startsWith(inicio) ? 0 : 1;
    const ib = sinAcentos(b.producto.p).startsWith(inicio) ? 0 : 1;
    return ia - ib || b.tiendas - a.tiendas || a.producto.p.localeCompare(b.producto.p);
  });
  return resultados.slice(0, limite);
}

export type RenglonTienda = { articulo: ArticuloLista; precio: number; subtotal: number; fecha: string };

export type ResultadoTienda = {
  indice: number;
  tienda: Tienda;
  total: number;
  encontrados: RenglonTienda[];
  faltantes: ArticuloLista[];
};

// Total de la lista en cada tienda. Ordena por: más artículos encontrados, luego menor total.
export function compararTiendas(datos: DatosCiudad, mapa: MapaPrecios, lista: ArticuloLista[]): ResultadoTienda[] {
  const resultados: ResultadoTienda[] = [];
  datos.tiendas.forEach((tienda, indice) => {
    const encontrados: RenglonTienda[] = [];
    const faltantes: ArticuloLista[] = [];
    for (const articulo of lista) {
      const p = mapa.get(articulo.clave)?.get(indice);
      if (p) encontrados.push({ articulo, precio: p.precio, subtotal: p.precio * articulo.cantidad, fecha: p.fecha });
      else faltantes.push(articulo);
    }
    if (encontrados.length === 0) return;
    const total = encontrados.reduce((s, r) => s + r.subtotal, 0);
    resultados.push({ indice, tienda, total, encontrados, faltantes });
  });
  resultados.sort((a, b) => b.encontrados.length - a.encontrados.length || a.total - b.total);
  return resultados;
}

export type MejorOpcion = {
  articulo: ArticuloLista;
  precio: number;
  subtotal: number;
  tienda: Tienda;
} ;

// Cada artículo en la tienda donde está más barato (puede implicar ir a varias tiendas).
export function mejorCombinacion(datos: DatosCiudad, mapa: MapaPrecios, lista: ArticuloLista[]) {
  const opciones: MejorOpcion[] = [];
  const sinPrecio: ArticuloLista[] = [];
  for (const articulo of lista) {
    let mejor: { t: number; precio: number } | null = null;
    for (const [t, { precio }] of mapa.get(articulo.clave) ?? []) {
      if (!mejor || precio < mejor.precio) mejor = { t, precio };
    }
    if (mejor) {
      opciones.push({ articulo, precio: mejor.precio, subtotal: mejor.precio * articulo.cantidad, tienda: datos.tiendas[mejor.t] });
    } else sinPrecio.push(articulo);
  }
  const total = opciones.reduce((s, o) => s + o.subtotal, 0);
  const tiendas = new Set(opciones.map((o) => `${o.tienda.n}|${o.tienda.d}`)).size;
  return { opciones, sinPrecio, total, tiendas };
}

export function fechaCorta(iso: string | null | undefined) {
  if (!iso) return '—';
  const [a, m, d] = iso.split('-').map(Number);
  const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  return `${d} ${meses[m - 1]} ${a}`;
}

export const titulo = (s: string) =>
  s.toLowerCase().replace(/(^|[\s(/-])([a-záéíóúñü])/g, (_, a, b) => a + b.toUpperCase());
