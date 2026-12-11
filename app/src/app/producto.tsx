// Paso 2 de "Agregar producto": elegir tamaño (kilo, piezas, rollos…), tipo y marca, y agregar.
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Aviso, Boton, Cantidad, Cargando, GrupoOpciones, Ilustracion, Opcion, Pantalla, Tarjeta, Texto, color, useLayout } from '../components/ui';
import { aplicarFiltros, opcionesDeGenerico, resumirOpciones, tamanoDe, valoresFiltro, type Filtros } from '../lib/catalogo';
import { pesos, titulo } from '../lib/comparar';
import { useDespensa } from '../lib/despensa';
import { ilustracion } from '../lib/ilustracion';
import { textoUnitario } from '../lib/unidades';

const MAX_VISIBLES = 12;

export default function Producto() {
  const { nombre } = useLocalSearchParams<{ nombre: string }>();
  const { listo, idx, lista, agregar, cambiarCantidad, quitar } = useDespensa();
  const { cols } = useLayout();
  const [filtros, setFiltros] = useState<Filtros>({ tamano: null, tipo: null, marca: null });
  const [verTodas, setVerTodas] = useState(false);

  const opciones = useMemo(() => (idx && nombre ? opcionesDeGenerico(idx, nombre) : []), [idx, nombre]);
  const valores = useMemo(() => valoresFiltro(opciones, filtros), [opciones, filtros]);
  const resultados = useMemo(() => resumirOpciones(aplicarFiltros(opciones, filtros)), [opciones, filtros]);
  const cantidades = useMemo(() => new Map(lista.map((a) => [a.clave, a])), [lista]);

  if (!listo) return <Cargando />;
  if (!idx) return <Redirect href="/ciudad" />;
  if (!nombre || opciones.length === 0) return <Redirect href="/buscar" />;

  const cat = opciones[0].producto.cat;
  const cambiar = (k: keyof Filtros, v: string | null) => { setFiltros((f) => ({ ...f, [k]: f[k] === v ? null : v })); setVerTodas(false); };
  const visibles = verTodas ? resultados : resultados.slice(0, MAX_VISIBLES);
  const ancho = cols === 1 ? '100%' : cols === 2 ? '48.5%' : '32%';
  const mejor = resultados[0];

  return (
    <Pantalla>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Ilustracion emoji={ilustracion(nombre, cat)} tamano={72} />
        <View style={{ flex: 1 }}>
          <Texto v="tenue">Paso 2 de 2</Texto>
          <Texto v="titulo" accessibilityRole="header">{titulo(nombre)}</Texto>
        </View>
      </View>

      {valores.tamanos.length > 1 ? (
        <GrupoOpciones titulo="¿De qué tamaño?">
          <Opcion texto="Todos" activa={!filtros.tamano} onPress={() => cambiar('tamano', null)} />
          {valores.tamanos.map((t) => (
            <Opcion key={t.clave} texto={t.texto} activa={filtros.tamano === t.clave} onPress={() => cambiar('tamano', t.clave)} />
          ))}
        </GrupoOpciones>
      ) : null}

      {valores.tipos.length > 1 ? (
        <GrupoOpciones titulo="¿De qué tipo?">
          <Opcion texto="Todos" activa={!filtros.tipo} onPress={() => cambiar('tipo', null)} />
          {valores.tipos.slice(0, 14).map((t) => (
            <Opcion key={t.clave} texto={t.texto} activa={filtros.tipo === t.clave} onPress={() => cambiar('tipo', t.clave)} />
          ))}
        </GrupoOpciones>
      ) : null}

      {valores.marcas.length > 1 ? (
        <GrupoOpciones titulo="¿De qué marca?">
          <Opcion texto="Cualquier marca" activa={!filtros.marca} onPress={() => cambiar('marca', null)} />
          {valores.marcas.map((m) => (
            <Opcion key={m.clave} texto={m.texto} activa={filtros.marca === m.clave} onPress={() => cambiar('marca', m.clave)} />
          ))}
        </GrupoOpciones>
      ) : null}

      {mejor && !filtros.marca ? (
        <Aviso tipo="consejo" texto={`Con “Cualquier marca”, al comparar se busca en cada tienda la opción más barata de ${tamanoDe(mejor.opcion).texto.toLowerCase()} y del mismo tipo.`} />
      ) : null}

      <Texto v="subtitulo">{resultados.length === 1 ? '1 opción' : `${resultados.length} opciones`}, de la más barata por unidad a la más cara</Texto>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {visibles.map((r, i) => {
          const p = r.opcion.producto;
          const enLista = cantidades.get(r.opcion.clave);
          const unitario = r.unitario != null && r.opcion.contenido ? textoUnitario(r.minimo, r.opcion.contenido) : '';
          return (
            <View key={r.opcion.clave} style={{ width: ancho }}>
              <Tarjeta estilo={[{ gap: 10 }, i === 0 ? { borderColor: color.marca, borderWidth: 2 } : null]}>
                {i === 0 && resultados.length > 1 ? <Texto v="fuerte" estilo={{ color: color.marca }}>⭐ La más barata por unidad</Texto> : null}
                <Texto v="subtitulo">{p.m === 'S/M' ? 'Sin marca' : titulo(p.m)}</Texto>
                <Texto v="tenue">{p.pr}</Texto>
                <Texto v="precio">
                  {r.minimo === r.maximo ? pesos(r.minimo) : `${pesos(r.minimo)} a ${pesos(r.maximo)}`}
                </Texto>
                <Texto v="tenue">{unitario ? `${unitario} · ` : ''}en {r.tiendas} {r.tiendas === 1 ? 'tienda' : 'tiendas'}</Texto>
                {enLista ? (
                  <View style={{ gap: 8 }}>
                    <Texto v="fuerte" estilo={{ color: color.marca }}>✓ En tu lista</Texto>
                    <Cantidad valor={enLista.cantidad} nombre={titulo(p.p)}
                      onMas={() => cambiarCantidad(enLista.clave, 1)}
                      onMenos={() => (enLista.cantidad > 1 ? cambiarCantidad(enLista.clave, -1) : quitar(enLista.clave))} />
                  </View>
                ) : (
                  <Boton titulo="Agregar a mi lista" icono="add-circle" onPress={() => agregar(p, !!filtros.marca ? false : true)} />
                )}
              </Tarjeta>
            </View>
          );
        })}
      </View>
      {resultados.length > visibles.length ? (
        <Boton titulo={`Ver las ${resultados.length - visibles.length} opciones restantes`} variante="secundario" onPress={() => setVerTodas(true)} />
      ) : null}
      <Boton titulo="Listo, volver a mi lista" icono="checkmark-circle" variante="secundario" onPress={() => router.dismissTo('/')} />
    </Pantalla>
  );
}
