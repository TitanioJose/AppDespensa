import { Redirect } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { Cargando, color, s } from '../components/ui';
import { buscarProductos, pesos, titulo } from '../lib/comparar';
import { useDespensa } from '../lib/despensa';

export default function Buscar() {
  const { listo, datos, mapa, lista, agregar } = useDespensa();
  const [texto, setTexto] = useState('');
  const resultados = useMemo(() => (datos && mapa ? buscarProductos(datos, mapa, texto) : []), [datos, mapa, texto]);
  const cantidades = useMemo(() => new Map(lista.map((a) => [a.clave, a.cantidad])), [lista]);

  if (!listo) return <Cargando />;
  if (!datos || !mapa) return <Redirect href="/ciudad" />;

  return (
    <View style={s.pantalla}>
      <View style={[s.contenido, { paddingBottom: 4 }]}>
        <TextInput
          value={texto}
          onChangeText={setTexto}
          placeholder="Ej. leche, huevo, arroz…"
          placeholderTextColor={color.tenue}
          style={s.entrada}
          autoFocus
          autoCorrect={false}
          returnKeyType="search"
        />
      </View>
      <FlatList
        data={resultados}
        keyExtractor={(r) => r.clave}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, gap: 8 }}
        ListEmptyComponent={
          <Text style={[s.tenue, { textAlign: 'center', marginTop: 24 }]}>
            {texto.trim() ? 'No encontré ese producto en los datos de Profeco de esta ciudad.' : 'Escribe el producto que quieres agregar.'}
          </Text>
        }
        renderItem={({ item }) => {
          const enLista = cantidades.get(item.clave);
          return (
            <Pressable
              onPress={() => agregar(item.producto)}
              accessibilityRole="button"
              accessibilityLabel={`Agregar ${item.producto.p} ${item.producto.pr}`}
              style={({ pressed }) => [s.tarjeta, s.fila, { opacity: pressed ? 0.7 : 1 }, enLista ? { borderColor: color.marca } : null]}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={s.texto} numberOfLines={1}>{titulo(item.producto.p)}</Text>
                <Text style={s.tenue} numberOfLines={2}>{item.producto.pr} · {item.producto.m}</Text>
                <Text style={s.tenue}>
                  {item.minimo === item.maximo ? pesos(item.minimo) : `${pesos(item.minimo)} – ${pesos(item.maximo)}`} · {item.tiendas} {item.tiendas === 1 ? 'tienda' : 'tiendas'}
                </Text>
              </View>
              <View style={{ minWidth: 44, height: 34, borderRadius: 17, paddingHorizontal: 10, backgroundColor: enLista ? color.marca : color.marcaSuave, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: enLista ? '#fff' : color.marca, fontWeight: '700', fontSize: 16 }}>{enLista ? `${enLista}` : '+'}</Text>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}
