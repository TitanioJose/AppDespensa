# Despensa: comparador de precios

App móvil (Expo / React Native) que compara el costo de tu lista de despensa entre tiendas,
con los precios que publica Profeco en **Quién es Quién en los Precios** (datos abiertos, CC BY 4.0).

```
app/        App Expo (pantallas en app/src/app, lógica en app/src/lib)
datos/      Script que divide los CSV de Profeco por ciudad
docs/       Lo que publica GitHub Pages: indice.json + ciudades/*.json
```

## Cómo funciona

1. Profeco publica un CSV por quincena con los precios de todo el país.
2. `datos/scripts/dividir-por-ciudad.mjs` lo divide en un archivo JSON por municipio dentro de `docs/`.
3. GitHub Pages publica `docs/`. La app descarga `indice.json`, el usuario elige su ciudad
   y solo se descarga el archivo de esa ciudad, que queda guardado en el teléfono.

## Actualizar los precios (cada quincena)

Profeco bloquea las descargas automáticas, así que el CSV se baja a mano:

1. Abre <https://www.datos.gob.mx/dataset/programa_quien_es_quien_precios_2026> y descarga
   el CSV más reciente (por ejemplo `b07_2026_q2.csv` = julio, 2.ª quincena).
2. Guárdalo en `datos/entrada/` (puedes dejar varias quincenas; se usa el precio más reciente
   de cada producto en cada tienda). Borra las quincenas viejas que ya no quieras incluir.
3. Genera los archivos por ciudad:
   ```
   node datos/scripts/dividir-por-ciudad.mjs
   ```
4. Sube los cambios: `git add docs`, `git commit -m "Precios Profeco <quincena>"` y `git push`.

## Publicar en GitHub Pages (una sola vez)

1. Crea un repositorio en GitHub y súbele este proyecto.
2. En el repositorio: **Settings → Pages → Build and deployment → Deploy from a branch**,
   rama `main`, carpeta `/docs`.
3. En `app/app.json` cambia `expo.extra.datosUrl` por la URL que te da GitHub Pages,
   por ejemplo `https://tu-usuario.github.io/AppDespensa/` (en este proyecto: `https://conoceaimi.com/AppDespensa/`).

## Correr la app

```
cd app
npx expo start
```

Escanea el QR con **Expo Go** en tu celular. Para probar sin datos reales:

```
node datos/test/generar-muestra.mjs
node datos/scripts/dividir-por-ciudad.mjs datos/test/muestra.csv --salida datos/test/salida
npx http-server datos/test/salida -p 8090 --cors
# en otra terminal, dentro de app/:
$env:EXPO_PUBLIC_DATOS_URL = "http://localhost:8090/"; npx expo start --web
```

La muestra de prueba es **ficticia** (tiendas "PRUEBA"); no la publiques en `docs/`.

## Atribución

Los precios provienen de la Procuraduría Federal del Consumidor (Profeco), programa
Quién es Quién en los Precios, bajo licencia Creative Commons Atribución 4.0. Son precios
registrados en fechas pasadas y pueden diferir del precio actual en tienda.
