import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, router } from 'expo-router';
import { View } from 'react-native';
import { Aviso, Boton, Cantidad, Cargando, Fuente, Ilustracion, Pantalla, Tarjeta, Texto, color, confirmar, useLayout, useTam } from '../components/ui';
import { fechaCorta, sugerenciaUnitaria, tiendasCon, titulo, usaEquivalentes } from '../lib/comparar';
import { useDespensa } from '../lib/despensa';
import { ilustracion } from '../lib/ilustracion';
import { usePerfil } from '../lib/perfil';
import type { ArticuloLista } from '../lib/tipos';
import { nombreUnidad, textoUnitario } from '../lib/unidades';

function saludo() {
  const h = new Date().getHours();
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
}

export default function MiLista() {
  const { listo, datos, idx, lista, vaciar } = useDespensa();
  const perfil = usePerfil();
  const { cols } = useLayout();
  const tam = useTam();

  if (!listo || !perfil.listo) return <Cargando />;
  if (!datos || !idx) return <Redirect href="/ciudad" />;

  const botones = (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <Boton titulo="Agregar" icono="add-circle" variante="secundario" onPress={() => router.push('/buscar')} estilo={{ flex: 1 }} />
      <Boton titulo="Comparar precios" icono="pricetags" onPress={() => router.push('/comparar')} deshabilitado={lista.length === 0} estilo={{ flex: 1.5 }} />
    </View>
  );

  return (
    <Pantalla menu abajo={lista.length > 0 ? botones : undefined}>
      <View style={{ gap: 2 }}>
        <Texto v="tenue">{saludo()}{perfil.nombre ? `, ${perfil.nombre}` : ''}</Texto>
        <Texto v="grande" accessibilityRole="header">Mi lista</Texto>
      </View>

      <Tarjeta onPress={() => router.push('/ciudad')} etiqueta={`Comparando en ${datos.municipio}. Toca para cambiar de ciudad`} estilo={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Ionicons name="location" size={tam(30)} color={color.marca} />
        <View style={{ flex: 1 }}>
          <Texto v="tenue">Comparando en</Texto>
          <Texto v="subtitulo">{titulo(datos.municipio)}, {titulo(datos.estado)}</Texto>
          <Texto v="chico">{datos.tiendas.length} tiendas · precios al {fechaCorta(datos.periodo.hasta)}</Texto>
        </View>
        <Texto v="fuerte" estilo={{ color: color.marca }}>Cambiar</Texto>
      </Tarjeta>

      {lista.length === 0 ? (
        <Tarjeta estilo={{ alignItems: 'center', gap: 10, paddingVertical: 32 }}>
          <Texto estilo={{ fontSize: tam(56), lineHeight: tam(66) }}>🛒</Texto>
          <Texto v="titulo">Tu lista está vacía</Texto>
          <Texto v="tenue" estilo={{ textAlign: 'center' }}>Agrega lo que compras normalmente y te digo en qué tienda te sale más barato.</Texto>
          <Boton titulo="Agregar mi primer producto" icono="add-circle" onPress={() => router.push('/buscar')} estilo={{ alignSelf: 'stretch', marginTop: 8 }} />
        </Tarjeta>
      ) : (
        <>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Texto v="subtitulo">{lista.length} {lista.length === 1 ? 'producto' : 'productos'}</Texto>
            <Boton titulo="Vaciar lista" variante="enlace" icono="trash-outline"
              onPress={() => confirmar('¿Vaciar la lista?', 'Se quitarán todos los productos de tu lista.', 'Vaciar', vaciar)} />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
            {lista.map((a) => (
              <View key={a.clave} style={{ width: cols === 1 ? '100%' : cols === 2 ? '48.5%' : '32%' }}>
                <Renglon articulo={a} />
              </View>
            ))}
          </View>
        </>
      )}
      <Fuente />
    </Pantalla>
  );
}

function Renglon({ articulo }: { articulo: ArticuloLista }) {
  const { idx, cambiarCantidad, quitar, alternarEquivalentes, reemplazar } = useDespensa();
  if (!idx) return null;
  const tiendas = tiendasCon(idx, articulo);
  const sugerencia = sugerenciaUnitaria(idx, articulo);
  const equivalentes = usaEquivalentes(articulo);
  const cat = idx.opciones.get(articulo.clave)?.producto.cat ?? '';
  const nombre = titulo(articulo.producto);

  return (
    <Tarjeta estilo={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Ilustracion emoji={ilustracion(articulo.producto, cat)} />
        <View style={{ flex: 1, gap: 2 }}>
          <Texto v="subtitulo" lineas={2}>{nombre}</Texto>
          <Texto v="tenue" lineas={2}>{articulo.presentacion}</Texto>
          <Texto v="tenue">{equivalentes ? 'Cualquier marca' : `Marca: ${titulo(articulo.marca)}`}</Texto>
        </View>
      </View>
      {tiendas === 0 ? <Aviso tipo="error" texto="No hay precios de este producto en tu ciudad." /> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <Cantidad
          valor={articulo.cantidad}
          nombre={nombre}
          onMas={() => cambiarCantidad(articulo.clave, 1)}
          onMenos={() => (articulo.cantidad > 1
            ? cambiarCantidad(articulo.clave, -1)
            : confirmar(`¿Quitar ${nombre}?`, 'Se quitará de tu lista.', 'Quitar', () => quitar(articulo.clave)))}
        />
        <Boton titulo={equivalentes ? 'Solo esta marca' : 'Cualquier marca'} variante="enlace" icono="swap-horizontal"
          etiqueta={equivalentes ? `Cambiar ${nombre} a solo la marca ${articulo.marca}` : `Aceptar cualquier marca de ${nombre}`}
          onPress={() => alternarEquivalentes(articulo.clave)} />
      </View>
      {sugerencia && sugerencia.opcion.contenido ? (
        <View style={{ backgroundColor: color.avisoSuave, borderRadius: 14, padding: 14, gap: 8 }}>
          <Texto v="fuerte" estilo={{ color: color.aviso }}>
            💡 Te conviene más: {Math.round(sugerencia.ahorroPct)}% más barato por {nombreUnidad[sugerencia.opcion.contenido.unidad] === 'pza' ? 'pieza' : nombreUnidad[sugerencia.opcion.contenido.unidad]}
          </Texto>
          <Texto estilo={{ color: color.aviso }}>
            {sugerencia.opcion.producto.pr} ({titulo(sugerencia.opcion.producto.m)}) sale a{' '}
            {textoUnitario(sugerencia.unitario, { cantidad: 1, unidad: sugerencia.opcion.contenido.unidad })}; el que elegiste, a{' '}
            {textoUnitario(sugerencia.actual, { cantidad: 1, unidad: sugerencia.opcion.contenido.unidad })}.
          </Texto>
          <Boton titulo="Cambiar a esa presentación" variante="secundario" icono="swap-horizontal"
            onPress={() => reemplazar(articulo.clave, sugerencia.opcion.producto)} />
        </View>
      ) : null}
    </Tarjeta>
  );
}
