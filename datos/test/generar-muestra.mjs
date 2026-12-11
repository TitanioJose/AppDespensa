// Genera datos/test/muestra.csv con datos FICTICIOS en el formato de Profeco (sin encabezado),
// solo para probar el script y la app mientras no haya un CSV real descargado.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const tiendas = [
  ['TIENDA PRUEBA NORTE', 'CADENA PRUEBA A', 'AV. FICTICIA 100, COL. CENTRO', 19.43, -99.13],
  ['TIENDA PRUEBA SUR', 'CADENA PRUEBA B', 'CALLE INVENTADA 25, COL. "EL SOL"', 19.36, -99.16],
  ['TIENDA PRUEBA ORIENTE', 'CADENA PRUEBA C', 'BLVD. DE EJEMPLO 7', 19.40, -99.08],
];
const productos = [
  ['LECHE', '1 L. ENTERA', 'MARCA X', 'LACTEOS', 'BASICOS', 26],
  ['HUEVO', '18 PZAS. BLANCO', 'MARCA Y', 'HUEVO', 'BASICOS', 58],
  ['ARROZ', 'BOLSA 1 KG. SUPER EXTRA', 'MARCA Z', 'GRANOS', 'BASICOS', 32],
  ['FRIJOL', 'BOLSA 1 KG. NEGRO', 'MARCA Z', 'GRANOS', 'BASICOS', 38],
  ['ACEITE', 'BOTELLA 1 L. VEGETAL', 'MARCA W', 'ACEITES', 'BASICOS', 45],
  ['TORTILLA DE MAIZ', '1 KG.', 'GRANEL', 'TORTILLAS', 'BASICOS', 24],
  ['AZUCAR', 'BOLSA 2 KG. ESTANDAR', 'MARCA V', 'AZUCAR', 'BASICOS', 55],
  ['ATUN', 'LATA 140 GR. EN AGUA', 'MARCA U', 'ENLATADOS', 'BASICOS', 21],
];
const ciudades = [['CIUDAD DE MÉXICO', 'BENITO JUÁREZ'], ['JALISCO', 'ZAPOPAN']];
const q = (s) => (/[",\n]/.test(String(s)) ? `"${String(s).replace(/"/g, '""')}"` : s);
const filas = [];
let semilla = 7;
const azar = () => ((semilla = (semilla * 9301 + 49297) % 233280) / 233280);
for (const [estado, municipio] of ciudades) {
  for (const [nombre, cadena, dir, lat, lng] of tiendas) {
    for (const [prod, pres, marca, cat, catalogo, base] of productos) {
      if (azar() < 0.12) continue; // algunas tiendas no tienen todo
      for (const fecha of ['2026-07-16', '2026-07-28']) {
        const precio = (base * (0.85 + azar() * 0.35)).toFixed(2);
        filas.push([prod, pres, marca, cat, catalogo, precio, fecha, cadena, 'SUPERMERCADO', nombre, dir, estado, municipio, lat, lng].map(q).join(','));
      }
    }
  }
}
fs.writeFileSync(path.join(aqui, 'muestra.csv'), filas.join('\r\n') + '\r\n');
console.log(`muestra.csv: ${filas.length} filas ficticias`);
