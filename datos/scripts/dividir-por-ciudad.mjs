#!/usr/bin/env node
// Divide los CSV de Profeco "Quién es Quién en los Precios" en un archivo JSON por ciudad
// (municipio), listo para publicarse en GitHub Pages y descargarse desde la app.
//
// Uso:
//   node datos/scripts/dividir-por-ciudad.mjs [carpeta-o-archivos.csv ...] [--salida docs]
//
// Sin argumentos lee todos los .csv de datos/entrada/ y escribe en docs/.
// Si hay varios CSV (varias quincenas), se queda con el precio más reciente
// de cada producto en cada tienda.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// Orden de columnas de Profeco cuando el archivo no trae encabezado.
const COLUMNAS = [
  'producto', 'presentacion', 'marca', 'categoria', 'catalogo', 'precio',
  'fecharegistro', 'cadenacomercial', 'giro', 'nombrecomercial', 'direccion',
  'estado', 'municipio', 'latitud', 'longitud',
];

function argumentos(argv) {
  const entradas = [];
  let salida = path.join(RAIZ, 'docs');
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--salida') salida = path.resolve(argv[++i]);
    else entradas.push(path.resolve(argv[i]));
  }
  if (entradas.length === 0) entradas.push(path.join(RAIZ, 'datos', 'entrada'));
  const archivos = [];
  for (const e of entradas) {
    if (fs.statSync(e).isDirectory()) {
      for (const f of fs.readdirSync(e).sort()) {
        if (f.toLowerCase().endsWith('.csv')) archivos.push(path.join(e, f));
      }
    } else archivos.push(e);
  }
  return { archivos, salida };
}

// Profeco ha publicado archivos en UTF-8 y en Latin-1; se detecta con los primeros bytes.
function detectarCodificacion(archivo) {
  const fd = fs.openSync(archivo, 'r');
  const buf = Buffer.alloc(4 * 1024 * 1024);
  const n = fs.readSync(fd, buf, 0, buf.length, 0);
  fs.closeSync(fd);
  // Recorta al último salto de línea para no cortar un carácter multibyte.
  const fin = buf.lastIndexOf(0x0a, n - 1);
  const muestra = buf.subarray(0, fin > 0 ? fin : n);
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(muestra);
    return 'utf-8';
  } catch {
    return 'latin1';
  }
}

// Lector de CSV por flujo: respeta comillas (direcciones con comas y saltos de línea).
async function* filasCsv(archivo) {
  const decoder = new TextDecoder(detectarCodificacion(archivo));
  const stream = fs.createReadStream(archivo);
  let campo = '';
  let fila = [];
  let enComillas = false;
  let cerroComillas = false; // acaba de cerrar comillas: si sigue otra, era "" (comilla escapada)
  for await (const trozo of stream) {
    const texto = decoder.decode(trozo, { stream: true });
    for (let i = 0; i < texto.length; i++) {
      const c = texto[i];
      if (enComillas) {
        if (c === '"') { enComillas = false; cerroComillas = true; } else campo += c;
        continue;
      }
      if (cerroComillas) {
        cerroComillas = false;
        if (c === '"') { campo += '"'; enComillas = true; continue; }
      }
      if (c === '"') enComillas = true;
      else if (c === ',') { fila.push(campo); campo = ''; }
      else if (c === '\n') { fila.push(campo); campo = ''; yield fila; fila = []; }
      else if (c !== '\r') campo += c;
    }
  }
  if (campo !== '' || fila.length) { fila.push(campo); yield fila; }
}

const normalizar = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/gi, '').toLowerCase();
const limpiar = (s) => (s ?? '').trim().replace(/\s+/g, ' ');

export function idCiudad(estado, municipio) {
  return `${estado}-${municipio}`
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// Fechas de Profeco: "2026-07-28" o "28/07/2026"; se guardan como AAAA-MM-DD.
function fechaIso(s) {
  const t = limpiar(s);
  let m = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return '';
}

async function main() {
  const { archivos, salida } = argumentos(process.argv.slice(2));
  if (archivos.length === 0) {
    console.error('No encontré archivos .csv. Descarga uno de Profeco y guárdalo en datos/entrada/.');
    process.exit(1);
  }

  // ciudades: id -> { estado, municipio, tiendas: Map, productos: Map, precios: Map }
  const ciudades = new Map();
  let leidas = 0, descartadas = 0, fechaMin = '9999', fechaMax = '0000';

  for (const archivo of archivos) {
    console.log(`Leyendo ${path.basename(archivo)} ...`);
    let indice = null;
    for await (const fila of filasCsv(archivo)) {
      if (indice === null) {
        const nombres = fila.map(normalizar);
        if (nombres.includes('producto') && nombres.includes('precio')) {
          indice = Object.fromEntries(COLUMNAS.map((c) => [c, nombres.indexOf(c)]));
          continue;
        }
        indice = Object.fromEntries(COLUMNAS.map((c, i) => [c, i]));
      }
      if (fila.length < 13) { descartadas++; continue; }
      const v = (c) => limpiar(fila[indice[c]]);
      const precio = Number(v('precio').replace(/[$,]/g, ''));
      const estado = v('estado').toUpperCase();
      const municipio = v('municipio').toUpperCase();
      const producto = v('producto').toUpperCase();
      const tiendaNombre = v('nombrecomercial');
      if (!(precio > 0) || !estado || !municipio || !producto || !tiendaNombre) { descartadas++; continue; }
      leidas++;
      const fecha = fechaIso(v('fecharegistro'));
      if (fecha) { if (fecha < fechaMin) fechaMin = fecha; if (fecha > fechaMax) fechaMax = fecha; }

      const id = idCiudad(estado, municipio);
      let ciudad = ciudades.get(id);
      if (!ciudad) {
        ciudad = { id, estado, municipio, tiendas: new Map(), productos: new Map(), precios: new Map() };
        ciudades.set(id, ciudad);
      }

      const direccion = v('direccion');
      const claveTienda = `${tiendaNombre}|${direccion}`;
      let t = ciudad.tiendas.get(claveTienda);
      if (t === undefined) {
        t = ciudad.tiendas.size;
        const lat = Number(v('latitud')), lng = Number(v('longitud'));
        ciudad.tiendas.set(claveTienda, {
          i: t,
          n: tiendaNombre,
          c: v('cadenacomercial') || tiendaNombre,
          g: v('giro'),
          d: direccion,
          lat: Number.isFinite(lat) && lat !== 0 ? Math.round(lat * 1e5) / 1e5 : null,
          lng: Number.isFinite(lng) && lng !== 0 ? Math.round(lng * 1e5) / 1e5 : null,
        });
      } else t = t.i;

      const presentacion = v('presentacion');
      const marca = v('marca');
      const claveProd = `${producto}|${presentacion}|${marca}`;
      let p = ciudad.productos.get(claveProd);
      if (p === undefined) {
        p = ciudad.productos.size;
        ciudad.productos.set(claveProd, { i: p, p: producto, pr: presentacion, m: marca, cat: v('categoria') });
      } else p = p.i;

      const clavePrecio = p * 100000 + t;
      const anterior = ciudad.precios.get(clavePrecio);
      if (!anterior || fecha > anterior.f || (fecha === anterior.f && precio < anterior.v)) {
        ciudad.precios.set(clavePrecio, { p, t, v: precio, f: fecha });
      }
    }
  }

  const dirCiudades = path.join(salida, 'ciudades');
  fs.mkdirSync(dirCiudades, { recursive: true });
  for (const f of fs.readdirSync(dirCiudades)) if (f.endsWith('.json')) fs.unlinkSync(path.join(dirCiudades, f));

  const generado = new Date().toISOString();
  const periodo = { desde: fechaMin === '9999' ? null : fechaMin, hasta: fechaMax === '0000' ? null : fechaMax };
  const fuente = 'Profeco, Quién es Quién en los Precios (datos abiertos, CC BY 4.0)';
  const lista = [];

  for (const c of [...ciudades.values()].sort((a, b) => a.id.localeCompare(b.id))) {
    const fechasCiudad = [...c.precios.values()].map((x) => x.f).filter(Boolean).sort();
    const datos = {
      version: 1,
      id: c.id,
      estado: c.estado,
      municipio: c.municipio,
      generado,
      fuente,
      periodo: { desde: fechasCiudad[0] ?? null, hasta: fechasCiudad.at(-1) ?? null },
      tiendas: [...c.tiendas.values()].map(({ i, ...t }) => t),
      productos: [...c.productos.values()].map(({ i, ...p }) => p),
      // [índice de producto, índice de tienda, precio, fecha]
      precios: [...c.precios.values()].map((x) => [x.p, x.t, x.v, x.f]),
    };
    const archivo = `ciudades/${c.id}.json`;
    fs.writeFileSync(path.join(salida, archivo), JSON.stringify(datos));
    lista.push({
      id: c.id,
      estado: c.estado,
      municipio: c.municipio,
      tiendas: c.tiendas.size,
      productos: c.productos.size,
      precios: c.precios.size,
      archivo,
      bytes: fs.statSync(path.join(salida, archivo)).size,
    });
  }

  fs.writeFileSync(path.join(salida, 'indice.json'), JSON.stringify({ version: 1, generado, fuente, periodo, ciudades: lista }));
  // Evita que GitHub Pages procese la carpeta con Jekyll.
  fs.writeFileSync(path.join(salida, '.nojekyll'), '');

  const mb = lista.reduce((s, c) => s + c.bytes, 0) / 1e6;
  console.log(`Listo: ${leidas} registros (${descartadas} descartados), ${lista.length} ciudades, ${mb.toFixed(1)} MB en ${salida}`);
  console.log(`Periodo de los precios: ${periodo.desde} a ${periodo.hasta}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
