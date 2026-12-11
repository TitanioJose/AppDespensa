// Catálogo para el flujo "Agregar producto": autocompletar el producto, y luego filtrar por
// tamaño (kilo, piezas por charola, rollos…), tipo y marca.
import { sinAcentos, titulo, variedad, type IndiceCiudad, type Opcion } from './comparar';
import { ilustracion } from './ilustracion';
import { precioUnitario, type Contenido } from './unidades';

export type Generico = { nombre: string; categoria: string; emoji: string; presentaciones: number; tiendas: number };

const cacheGenericos = new WeakMap<IndiceCiudad, Generico[]>();

export function genericos(idx: IndiceCiudad): Generico[] {
  let lista = cacheGenericos.get(idx);
  if (lista) return lista;
  const porNombre = new Map<string, { cat: string; n: number; tiendas: Set<number> }>();
  for (const o of idx.opciones.values()) {
    if (o.precios.size === 0) continue;
    const g = porNombre.get(o.producto.p) ?? { cat: o.producto.cat, n: 0, tiendas: new Set<number>() };
    g.n++;
    for (const t of o.precios.keys()) g.tiendas.add(t);
    porNombre.set(o.producto.p, g);
  }
  lista = [...porNombre.entries()]
    .map(([nombre, g]) => ({ nombre, categoria: g.cat, emoji: ilustracion(nombre, g.cat), presentaciones: g.n, tiendas: g.tiendas.size }))
    .sort((a, b) => b.tiendas - a.tiendas || a.nombre.localeCompare(b.nombre, 'es'));
  cacheGenericos.set(idx, lista);
  return lista;
}

// Productos de despensa más comunes, para mostrarlos como accesos rápidos.
// Cada uno con sus nombres preferidos en orden (Profeco usa nombres distintos según la presentación).
const COMUNES: string[][] = [
  ['HUEVO'], ['LECHE ULTRAPASTEURIZADA', 'LECHE PASTEURIZADA', 'LECHE'], ['TORTILLA DE MAÍZ', 'TORTILLA'], ['FRIJOL'], ['ARROZ'],
  ['ACEITE'], ['AZÚCAR'], ['PAN DE CAJA', 'PAN BLANCO BOLILLO'], ['ATÚN'], ['PAPEL HIGIÉNICO'], ['JITOMATE'], ['CEBOLLA'],
  ['PAPA'], ['POLLO ENTERO', 'POLLO'], ['CAFÉ SOLUBLE', 'CAFÉ'], ['JABÓN DE TOCADOR', 'JABÓN'], ['DETERGENTE PARA ROPA', 'DETERGENTE'],
];

export function comunes(idx: IndiceCiudad): Generico[] {
  const todos = genericos(idx);
  const r: Generico[] = [];
  for (const nombres of COMUNES) {
    let g: Generico | undefined;
    for (const nombre of nombres) {
      const k = sinAcentos(nombre);
      // Nombre exacto, o que empiece con la palabra completa ("PAN " sí, "PANTALLAS" no).
      g = todos.find((x) => sinAcentos(x.nombre) === k) ?? todos.find((x) => sinAcentos(x.nombre).startsWith(`${k} `));
      if (g) break;
    }
    if (g && !r.includes(g)) r.push(g);
  }
  return r;
}

// Autocompletar: primero los que empiezan con lo escrito, luego los que tienen una palabra que empieza así,
// y al final los que solo lo contienen.
export function autocompletar(idx: IndiceCiudad, texto: string, limite = 12): Generico[] {
  const palabras = sinAcentos(texto).split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return [];
  const grupos: Generico[][] = [[], [], []];
  for (const g of genericos(idx)) {
    const n = sinAcentos(g.nombre);
    if (!palabras.every((w) => `${n} ${sinAcentos(g.categoria)}`.includes(w))) continue;
    const nivel = n.startsWith(palabras[0]) ? 0 : n.split(/[\s.,]+/).some((w) => w.startsWith(palabras[0])) ? 1 : 2;
    grupos[nivel].push(g);
  }
  return grupos.flat().slice(0, limite);
}

// ---------- Opciones de un producto ----------
export const opcionesDeGenerico = (idx: IndiceCiudad, nombre: string): Opcion[] =>
  [...idx.opciones.values()].filter((o) => o.producto.p === nombre && o.precios.size > 0);

const num = (n: number) => n.toLocaleString('es-MX', { maximumFractionDigits: 2 });

function palabraPiezas(presentacion: string) {
  const s = sinAcentos(presentacion);
  if (/rollo/.test(s)) return 'rollos';
  if (/hoja/.test(s)) return 'hojas';
  if (/tableta|capsula|comprimido/.test(s)) return 'tabletas';
  if (/sobre/.test(s)) return 'sobres';
  if (/lata/.test(s)) return 'latas';
  return 'piezas';
}

// Clave y nombre del tamaño: "Por kilo (a granel)", "900 g", "12 piezas", "4 rollos", "1 L"…
export function tamanoDe(o: Opcion): { clave: string; texto: string; orden: number } {
  const c: Contenido | null = o.contenido;
  const pr = sinAcentos(o.producto.pr);
  if (!c) return { clave: `otro|${o.producto.pr}`, texto: titulo(o.producto.pr.split('.')[0]), orden: 1e9 };
  if (c.unidad === 'kg') {
    if (/granel/.test(pr)) return { clave: 'granel-kg', texto: 'Por kilo (a granel)', orden: 0 };
    return { clave: `kg|${c.cantidad}`, texto: c.cantidad >= 1 ? `${num(c.cantidad)} kg` : `${num(c.cantidad * 1000)} g`, orden: 1 + c.cantidad };
  }
  if (c.unidad === 'l') {
    if (/granel/.test(pr)) return { clave: 'granel-l', texto: 'Por litro (a granel)', orden: 0 };
    return { clave: `l|${c.cantidad}`, texto: c.cantidad >= 1 ? `${num(c.cantidad)} L` : `${num(c.cantidad * 1000)} ml`, orden: 1 + c.cantidad };
  }
  const palabra = palabraPiezas(o.producto.pr);
  if (c.cantidad === 1 && palabra === 'piezas') return { clave: 'pza|1', texto: 'Por pieza', orden: 1 };
  return { clave: `pza|${c.cantidad}|${palabra}`, texto: `${num(c.cantidad)} ${palabra}`, orden: 1000 + c.cantidad };
}

export function tipoDe(o: Opcion): string {
  const v = variedad(o.producto.pr);
  return v ? titulo(v) : 'Normal';
}

export type Filtros = { tamano: string | null; tipo: string | null; marca: string | null };

export function aplicarFiltros(opciones: Opcion[], f: Filtros, ignorar?: keyof Filtros) {
  return opciones.filter((o) =>
    (ignorar === 'tamano' || !f.tamano || tamanoDe(o).clave === f.tamano) &&
    (ignorar === 'tipo' || !f.tipo || tipoDe(o) === f.tipo) &&
    (ignorar === 'marca' || !f.marca || o.producto.m === f.marca),
  );
}

export type Conteo = { clave: string; texto: string; cuantos: number };

// Valores posibles de cada filtro, contando solo lo que cumple los demás filtros.
export function valoresFiltro(opciones: Opcion[], f: Filtros) {
  const contar = (lista: Opcion[], obtener: (o: Opcion) => { clave: string; texto: string; orden?: number }) => {
    const m = new Map<string, Conteo & { orden: number }>();
    for (const o of lista) {
      const { clave, texto, orden = 0 } = obtener(o);
      const actual = m.get(clave) ?? { clave, texto, cuantos: 0, orden };
      actual.cuantos++;
      m.set(clave, actual);
    }
    return [...m.values()];
  };
  const tamanos = contar(aplicarFiltros(opciones, f, 'tamano'), tamanoDe).sort((a, b) => a.orden - b.orden);
  const tipos = contar(aplicarFiltros(opciones, f, 'tipo'), (o) => ({ clave: tipoDe(o), texto: tipoDe(o) })).sort((a, b) => b.cuantos - a.cuantos);
  const marcas = contar(aplicarFiltros(opciones, f, 'marca'), (o) => ({ clave: o.producto.m, texto: o.producto.m === 'S/M' ? 'Sin marca' : titulo(o.producto.m) }))
    .sort((a, b) => a.texto.localeCompare(b.texto, 'es'));
  return { tamanos, tipos, marcas };
}

export type Resumen = { opcion: Opcion; minimo: number; maximo: number; tiendas: number; unitario: number | null };

// Opciones ordenadas de la más barata por unidad a la más cara.
export function resumirOpciones(opciones: Opcion[]): Resumen[] {
  return opciones
    .map((opcion) => {
      const precios = [...opcion.precios.values()].map((p) => p.precio);
      const minimo = Math.min(...precios);
      return { opcion, minimo, maximo: Math.max(...precios), tiendas: precios.length, unitario: precioUnitario(minimo, opcion.contenido) };
    })
    .sort((a, b) => {
      if (a.unitario != null && b.unitario != null && a.opcion.contenido?.unidad === b.opcion.contenido?.unidad) return a.unitario - b.unitario;
      return a.minimo - b.minimo;
    });
}
