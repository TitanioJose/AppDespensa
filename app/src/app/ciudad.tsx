import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, SectionList, Text, TextInput, View } from 'react-native';
import { Aviso, Boton, Fuente, color, s } from '../components/ui';
import { descargarIndice } from '../lib/almacen';
import { fechaCorta, sinAcentos, titulo } from '../lib/comparar';
import { useDespensa } from '../lib/despensa';
import type { CiudadIndice, Indice } from '../lib/tipos';

export default function ElegirCiudad() {
  const { datos, elegirCiudad } = useDespensa();
  const [indice, setIndice] = useState<Indice | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filtro, setFiltro] = useState('');
  const [descargando, setDescargando] = useState<string | null>(null);

  const [intento, setIntento] = useState(0);
  useEffect(() => {
    descargarIndice()
      .then((i) => { setIndice(i); setError(null); })
      .catch((e: Error) => setError(e.message));
  }, [intento]);
  const cargar = () => { setError(null); setIntento((n) => n + 1); };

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
      .map(([estado, data]) => ({ title: estado, data: data.sort((a, b) => a.municipio.localeCompare(b.municipio, 'es')) }));
  }, [indice, filtro]);

  const elegir = async (c: CiudadIndice) => {
    setDescargando(c.id);
    setError(null);
    try {
      await elegirCiudad(c);
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setDescargando(null);
    }
  };

  if (!indice) {
    return (
      <View style={[s.pantalla, s.contenido, { justifyContent: 'center' }]}>
        {error ? (
          <>
            <Aviso tipo="error" texto={`No pude obtener la lista de ciudades. ${error}`} />
            <Boton titulo="Reintentar" onPress={cargar} />
          </>
        ) : (
          <ActivityIndicator color={color.marca} />
        )}
      </View>
    );
  }

  return (
    <View style={s.pantalla}>
      <View style={[s.contenido, { paddingBottom: 4 }]}>
        <Text style={s.tenue}>
          Solo se descargan los precios de la ciudad que elijas. Datos del {fechaCorta(indice.periodo.desde)} al {fechaCorta(indice.periodo.hasta)}.
        </Text>
        <TextInput
          value={filtro}
          onChangeText={setFiltro}
          placeholder="Busca tu ciudad o municipio"
          placeholderTextColor={color.tenue}
          style={s.entrada}
          autoCorrect={false}
        />
        {error && <Aviso tipo="error" texto={error} />}
      </View>
      <SectionList
        sections={secciones}
        keyExtractor={(c) => c.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
        stickySectionHeadersEnabled
        renderSectionHeader={({ section }) => (
          <Text style={[s.tenue, { backgroundColor: color.fondo, paddingTop: 14, paddingBottom: 6, fontWeight: '700', letterSpacing: 0.5 }]}>
            {section.title}
          </Text>
        )}
        renderItem={({ item }) => {
          const actual = datos?.id === item.id;
          return (
            <Pressable
              onPress={() => elegir(item)}
              disabled={descargando !== null}
              accessibilityRole="button"
              style={({ pressed }) => [s.tarjeta, s.fila, { marginBottom: 8, opacity: pressed ? 0.7 : 1 }, actual && { borderColor: color.marca }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={s.texto}>{titulo(item.municipio)}</Text>
                <Text style={s.tenue}>
                  {item.tiendas} tiendas · {item.productos.toLocaleString('es-MX')} productos · {item.bytes < 1e5 ? `${Math.max(1, Math.round(item.bytes / 1e3))} KB` : `${(item.bytes / 1e6).toFixed(1)} MB`}
                </Text>
              </View>
              {descargando === item.id ? <ActivityIndicator color={color.marca} /> : actual ? <Text style={{ color: color.marca, fontWeight: '600' }}>Actual</Text> : null}
            </Pressable>
          );
        }}
        ListEmptyComponent={<Text style={[s.tenue, { textAlign: 'center', marginTop: 20 }]}>No hay datos de Profeco para esa ciudad.</Text>}
        ListFooterComponent={<Fuente />}
      />
    </View>
  );
}
