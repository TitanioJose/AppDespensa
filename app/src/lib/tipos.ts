// Formato de los archivos que genera datos/scripts/dividir-por-ciudad.mjs

export type CiudadIndice = {
  id: string;
  estado: string;
  municipio: string;
  tiendas: number;
  productos: number;
  precios: number;
  archivo: string;
  bytes: number;
};

export type Indice = {
  version: number;
  generado: string;
  fuente: string;
  periodo: { desde: string | null; hasta: string | null };
  ciudades: CiudadIndice[];
};

export type Tienda = {
  n: string; // nombre comercial (sucursal)
  c: string; // cadena comercial
  g: string; // giro
  d: string; // dirección
  lat: number | null;
  lng: number | null;
};

export type Producto = {
  p: string; // producto genérico, ej. LECHE
  pr: string; // presentación
  m: string; // marca
  cat: string; // categoría
};

// [índice de producto, índice de tienda, precio, fecha AAAA-MM-DD]
export type Precio = [number, number, number, string];

export type DatosCiudad = {
  version: number;
  id: string;
  estado: string;
  municipio: string;
  generado: string;
  fuente: string;
  periodo: { desde: string | null; hasta: string | null };
  tiendas: Tienda[];
  productos: Producto[];
  precios: Precio[];
};

// Un renglón de la lista. Se guarda con la clave de texto del producto para que
// la lista sobreviva al cambiar de ciudad (los índices cambian entre ciudades).
export type ArticuloLista = {
  clave: string; // `${p}|${pr}|${m}`
  producto: string;
  presentacion: string;
  marca: string;
  cantidad: number;
  // true o ausente: acepta cualquier marca de la misma variedad y tamaño parecido.
  equivalentes?: boolean;
};
