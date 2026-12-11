import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Aviso, Boton, Campo, Fuente, Pantalla, Tarjeta, Texto, color, useLayout, useTam } from '../components/ui';
import { descargarIndice } from '../lib/almacen';
import { fechaCorta, sinAcentos, titulo } from '../lib/comparar';
import { useDespensa } from '../lib/despensa';
import { abrirPrivacidad, abrirTerminos } from '../lib/legal';
import type { CiudadIndice, Indice } from '../lib/tipos';

export default function ElegirCiudad() {
  const { datos, elegirCiudad } = useDespensa();
  const [indice, setIndice] = useState<Indice | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filtro, setFiltro] = useState('');
  const [descargando, setDescargando] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  const { cols } = useLayout();
  const tam = useTam();
  const primeraVez = !datos;

  useEffect(() => {
    descargarIndice()
      .then((i) => { setIndice(i); setError(null); })
      .catch(() => setError('No pude descargar la lista de ciudades. Revisa tu conexión a internet e intenta de nuevo.'));
  }, [intento]);

  const secciones = useMemo(() => {
    if (!indice) return [];
    const f = sinAcentos(filtro.trim());
    const porEstado = new Map<string, CiudadIndice[]>();
    for (const c of indice.ciudades) {
      if (f && !sinAcentos(`${c.municipio} ${c.estado}`).includes(f)) continue;
      if (!porEstado.has(c.estado)) porEstado.set(c.estado, []);
      porEstado.get(c.estado)!.push(c);
    }
    return [...porEstado.entries()]
      .sort(([a], [b]) => a.localeCompare(b, 'es'))
      .map(([estado, lista]) => ({ estado, lista: lista.sort((a, b) => a.municipio.localeCompare(b.municipio, 'es')) }));
  }, [indice, filtro]);

  const elegir = async (c: CiudadIndice) => {
    setDescargando(c.id);
    setError(null);
    try {
      await elegirCiudad(c);
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch {
      setError('No pude descargar los precios de esa ciudad. Revisa tu conexión a internet e intenta de nuevo.');
    } finally {
      setDescargando(null);
    }
  };

  const ancho = cols === 1 ? '100%' : cols === 2 ? '48.5%' : '32%';

  return (
    <Pantalla>
      {primeraVez ? (
        <Tarjeta estilo={{ gap: 10, alignItems: 'center', paddingVertical: 24 }}>
          <Texto estilo={{ fontSize: tam(56), lineHeight: tam(66) }}>🛒</Texto>
          <Texto v="grande" estilo={{ textAlign: 'center' }}>Bienvenido a Despensa</Texto>
          <Texto v="tenue" estilo={{ textAlign: 'center' }}>
            Arma tu lista del súper y te digo en qué tienda de tu ciudad te sale más barata, con los precios que publica Profeco.
          </Texto>
          <Texto v="chico" estilo={{ textAlign: 'center' }}>
            Al usar la app aceptas los Términos de uso y el Aviso de Privacidad. No necesitas cuenta: tus datos se quedan en tu teléfono.
          </Texto>
          <View style={{ flexDirection: 'row', gap: 4, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Boton titulo="Términos de uso" variante="enlace" onPress={abrirTerminos} />
            <Boton titulo="Aviso de Privacidad" variante="enlace" onPress={abrirPrivacidad} />
          </View>
        </Tarjeta>
      ) : null}

      <Texto v="titulo" accessibilityRole="header">{primeraVez ? '¿En qué ciudad compras?' : 'Elige tu ciudad'}</Texto>
      <Texto v="tenue">Solo se descargan los precios de la ciudad que elijas.{indice ? ` Precios del ${fechaCorta(indice.periodo.desde)} al ${fechaCorta(indice.periodo.hasta)}.` : ''}</Texto>

      {error ? (
        <View style={{ gap: 10 }}>
          <Aviso tipo="error" texto={error} />
          {!indice ? <Boton titulo="Intentar de nuevo" icono="refresh" onPress={() => { setError(null); setIntento((n) => n + 1); }} /> : null}
        </View>
      ) : null}

      {!indice ? (
        !error ? <View style={{ paddingVertical: 40, alignItems: 'center', gap: 10 }}><ActivityIndicator size="large" color={color.marca} /><Texto v="tenue">Cargando ciudades…</Texto></View> : null
      ) : (
        <>
          <Campo value={filtro} onChangeText={setFiltro} placeholder="Escribe tu ciudad o municipio" autoCorrect={false} etiqueta="Buscar ciudad" />
          {secciones.length === 0 ? <Aviso texto="No hay precios de Profeco para esa ciudad. Prueba con la ciudad más cercana." /> : null}
          {secciones.map(({ estado, lista }) => (
            <View key={estado} style={{ gap: 10 }}>
              <Texto v="subtitulo" estilo={{ color: color.tenue, marginTop: 8 }}>{titulo(estado)}</Texto>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {lista.map((c) => {
                  const actual = datos?.id === c.id;
                  return (
                    <View key={c.id} style={{ width: ancho }}>
                      <Tarjeta onPress={descargando ? undefined : () => elegir(c)} etiqueta={`${c.municipio}, ${c.tiendas} tiendas${actual ? ', ciudad actual' : ''}`}
                        estilo={[{ flexDirection: 'row', alignItems: 'center', gap: 12 }, actual ? { borderColor: color.marca, borderWidth: 2 } : null]}>
                        <Ionicons name="location-outline" size={tam(28)} color={color.marca} />
                        <View style={{ flex: 1 }}>
                          <Texto v="subtitulo">{titulo(c.municipio)}</Texto>
                          <Texto v="tenue">{c.tiendas} tiendas · {c.productos.toLocaleString('es-MX')} productos</Texto>
                        </View>
                        {descargando === c.id ? <ActivityIndicator color={color.marca} /> : actual ? <Texto v="fuerte" estilo={{ color: color.marca }}>Actual</Texto> : <Ionicons name="chevron-forward" size={tam(26)} color={color.marca} />}
                      </Tarjeta>
                    </View>
                  );
                })}
              </View>
            </View>
          ))}
        </>
      )}
      <Fuente />
    </Pantalla>
  );
}
