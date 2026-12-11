// Paso 1 de "Agregar producto": escribir y elegir el producto de las sugerencias.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Campo, Cargando, Ilustracion, Pantalla, Tarjeta, Texto, color, useLayout, useTam } from '../components/ui';
import { autocompletar, comunes, type Generico } from '../lib/catalogo';
import { titulo } from '../lib/comparar';
import { useDespensa } from '../lib/despensa';

export default function Buscar() {
  const { listo, idx } = useDespensa();
  const [texto, setTexto] = useState('');
  const { cols } = useLayout();
  const tam = useTam();
  const sugerencias = useMemo(() => (idx ? autocompletar(idx, texto) : []), [idx, texto]);
  const rapidos = useMemo(() => (idx ? comunes(idx) : []), [idx]);

  if (!listo) return <Cargando />;
  if (!idx) return <Redirect href="/ciudad" />;

  const abrir = (g: Generico) => router.push({ pathname: '/producto', params: { nombre: g.nombre } });
  const ancho = cols === 1 ? '100%' : cols === 2 ? '48.5%' : '32%';

  return (
    <Pantalla>
      <Texto v="tenue">Paso 1 de 2</Texto>
      <Campo
        etiqueta="¿Qué producto buscas?"
        value={texto}
        onChangeText={setTexto}
        placeholder="Escribe, por ejemplo: huevo"
        autoFocus
        autoCorrect={false}
        returnKeyType="search"
        onSubmitEditing={() => { if (sugerencias[0]) abrir(sugerencias[0]); }}
      />

      {texto.trim() === '' ? (
        <>
          <Texto v="subtitulo">Lo más comprado</Texto>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {rapidos.map((g) => (
              <Pressable key={g.nombre} onPress={() => abrir(g)} accessibilityRole="button" accessibilityLabel={titulo(g.nombre)}
                style={({ pressed }) => ({
                  width: cols === 1 ? '47.5%' : '23%', minHeight: tam(110), backgroundColor: color.tarjeta, borderRadius: 16, borderWidth: 1, borderColor: color.linea,
                  alignItems: 'center', justifyContent: 'center', gap: 6, padding: 10, opacity: pressed ? 0.7 : 1,
                })}>
                <Texto estilo={{ fontSize: tam(40), lineHeight: tam(48) }}>{g.emoji}</Texto>
                <Texto v="fuerte" lineas={2} estilo={{ textAlign: 'center' }}>{titulo(g.nombre)}</Texto>
              </Pressable>
            ))}
          </View>
        </>
      ) : sugerencias.length === 0 ? (
        <Tarjeta estilo={{ alignItems: 'center', gap: 8, paddingVertical: 24 }}>
          <Ionicons name="search" size={tam(40)} color={color.tenue} />
          <Texto v="subtitulo" estilo={{ textAlign: 'center' }}>No encontré “{texto.trim()}”</Texto>
          <Texto v="tenue" estilo={{ textAlign: 'center' }}>Prueba con otra palabra. Solo aparecen los productos que Profeco registra en tu ciudad.</Texto>
        </Tarjeta>
      ) : (
        <>
          <Texto v="tenue">Toca el producto que quieres:</Texto>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {sugerencias.map((g) => (
              <View key={g.nombre} style={{ width: ancho }}>
                <Tarjeta onPress={() => abrir(g)} etiqueta={`${titulo(g.nombre)}, ${g.presentaciones} presentaciones`} estilo={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Ilustracion emoji={g.emoji} />
                  <View style={{ flex: 1 }}>
                    <Texto v="subtitulo" lineas={2}>{titulo(g.nombre)}</Texto>
                    <Texto v="tenue">{g.presentaciones} {g.presentaciones === 1 ? 'presentación' : 'presentaciones'} · {g.tiendas} {g.tiendas === 1 ? 'tienda' : 'tiendas'}</Texto>
                  </View>
                  <Ionicons name="chevron-forward" size={tam(28)} color={color.marca} />
                </Tarjeta>
              </View>
            ))}
          </View>
        </>
      )}
    </Pantalla>
  );
}
