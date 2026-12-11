// Interpreta la presentación de Profeco ("Bolsa 900 Gr.", "Paquete C/18", "Canasta con 6 Botellas de 355 Ml.")
// para calcular el precio por kilo, litro o pieza.

export type Unidad = 'kg' | 'l' | 'pza';
export type Contenido = { cantidad: number; unidad: Unidad };

const PESO_VOLUMEN = '(kgs?|kilos?|kilogramos?|grs?|gramos?|g|lts?|litros?|l|ml|mililitros?)';
const ENVASES = '(?:latas?|botellas?|piezas?|pzas?|sobres?|frascos?|bolsas?|envases?|cajas?|vasos?|botes?|paquetes?|barras?|rollos?)';
const NUM = '(\\d+(?:\\.\\d+)?)';

const reMultiple = new RegExp(`(?:c\\/|con|x)?\\s*(\\d+)\\s*${ENVASES}\\s*(?:de|con|x)\\s*${NUM}\\s*${PESO_VOLUMEN}(?![a-z])`);
const reMedida = new RegExp(`${NUM}\\s*${PESO_VOLUMEN}(?![a-z])`);
const rePiezas = /(?:c\/|con)\s*(\d+)(?:\s*(?:piezas?|pzas?|tabletas|c[aá]psulas|comprimidos|sobres|rollos|hojas|toallas|pañales|grageas|unidades))?(?!\d|\.\d)/;
const rePiezas2 = /(\d+)\s*(?:piezas?|pzas?|rollos?|hojas|tabletas|pañales|toallas|sobres)/;

function aMedida(n: number, u: string): Contenido {
  if (/^k/.test(u)) return { cantidad: n, unidad: 'kg' };
  if (/^g/.test(u)) return { cantidad: n / 1000, unidad: 'kg' };
  if (/^m/.test(u)) return { cantidad: n / 1000, unidad: 'l' };
  return { cantidad: n, unidad: 'l' };
}

const cache = new Map<string, Contenido | null>();

export function contenido(presentacion: string): Contenido | null {
  if (cache.has(presentacion)) return cache.get(presentacion)!;
  const s = presentacion.toLowerCase().replace(/(\d),(\d)/g, '$1.$2');
  let r: Contenido | null = null;
  let m = s.match(reMultiple);
  if (m) {
    const base = aMedida(Number(m[2]), m[3]);
    r = { cantidad: Number(m[1]) * base.cantidad, unidad: base.unidad };
  } else if ((m = s.match(reMedida))) {
    r = aMedida(Number(m[1]), m[2]);
  } else if ((m = s.match(rePiezas)) || (m = s.match(rePiezas2))) {
    r = { cantidad: Number(m[1]), unidad: 'pza' };
  } else if (/^pieza\b/.test(s)) {
    r = { cantidad: 1, unidad: 'pza' };
  }
  if (r && !(r.cantidad > 0)) r = null;
  if (r) r.cantidad = Math.round(r.cantidad * 1e6) / 1e6;
  cache.set(presentacion, r);
  return r;
}

export const nombreUnidad: Record<Unidad, string> = { kg: 'kg', l: 'L', pza: 'pza' };

export function precioUnitario(precio: number, c: Contenido | null) {
  return c ? precio / c.cantidad : null;
}

export function textoUnitario(precio: number, c: Contenido | null) {
  const u = precioUnitario(precio, c);
  if (u == null || !c) return '';
  const decimales = u < 100 ? 2 : 0;
  return `$${u.toLocaleString('es-MX', { minimumFractionDigits: decimales, maximumFractionDigits: decimales })}/${nombreUnidad[c.unidad]}`;
}
