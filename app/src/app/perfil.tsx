import Constants from 'expo-constants';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Boton, Campo, Cargando, GrupoOpciones, Opcion, Pantalla, Tarjeta, Texto, color, confirmar } from '../components/ui';
import { fechaCorta, pesos, titulo } from '../lib/comparar';
import { useDespensa } from '../lib/despensa';
import { totalPagado } from '../lib/historial';
import { abrirPrivacidad, abrirTerminos } from '../lib/legal';
import { ESCALAS, usePerfil, type TamanoLetra } from '../lib/perfil';

const TAMANOS: { clave: TamanoLetra; texto: string }[] = [
  { clave: 'normal', texto: 'Normal' },
  { clave: 'grande', texto: 'Grande' },
  { clave: 'muy-grande', texto: 'Muy grande' },
];

export default function Perfil() {
  const perfil = usePerfil();
  const { listo, datos, historial, lista, vaciar, borrarHistorial } = useDespensa();
  if (!listo || !perfil.listo) return <Cargando />;

  const gastado = historial.reduce((s, c) => s + totalPagado(c), 0);

  return (
    <Pantalla menu titulo="Mi perfil">
      <Tarjeta estilo={{ gap: 14 }}>
        <Campo etiqueta="¿Cómo te llamas? (opcional)" value={perfil.nombre} onChangeText={(nombre) => perfil.guardar({ nombre })}
          placeholder="Tu nombre" autoCapitalize="words" maxLength={40} />
        <Texto v="chico">Solo se usa para saludarte. Se guarda únicamente en este teléfono.</Texto>
      </Tarjeta>

      <Tarjeta estilo={{ gap: 14 }}>
        <GrupoOpciones titulo="Tamaño de la letra">
          {TAMANOS.map((t) => (
            <Opcion key={t.clave} texto={t.texto} activa={perfil.tamano === t.clave} onPress={() => perfil.guardar({ tamano: t.clave })} />
          ))}
        </GrupoOpciones>
        <Texto estilo={{ fontSize: Math.round(18 * ESCALAS[perfil.tamano]) }}>Así se ve el texto con este tamaño.</Texto>
      </Tarjeta>

      <Tarjeta estilo={{ gap: 10 }}>
        <Texto v="subtitulo">Mi ciudad</Texto>
        <Texto>{datos ? `${titulo(datos.municipio)}, ${titulo(datos.estado)}` : 'Sin elegir'}</Texto>
        {datos ? <Texto v="chico">Precios del {fechaCorta(datos.periodo.desde)} al {fechaCorta(datos.periodo.hasta)}</Texto> : null}
        <Boton titulo="Cambiar de ciudad" icono="location" variante="secundario" onPress={() => router.push('/ciudad')} />
      </Tarjeta>

      <Tarjeta estilo={{ gap: 6 }}>
        <Texto v="subtitulo">Mis números</Texto>
        <Texto>{historial.length} {historial.length === 1 ? 'compra registrada' : 'compras registradas'}</Texto>
        <Texto>Total registrado: {pesos(gastado)}</Texto>
        <Texto>{lista.length} {lista.length === 1 ? 'producto' : 'productos'} en tu lista</Texto>
      </Tarjeta>

      <Tarjeta estilo={{ gap: 10 }}>
        <Texto v="subtitulo">Tus datos</Texto>
        <Texto v="tenue">
          Despensa no te pide cuenta ni contraseña. Tu nombre, tu lista y tu historial se guardan solo en este teléfono;
          si borras la app o cambias de teléfono, se pierden.
        </Texto>
        <Boton titulo="Vaciar mi lista" icono="cart-outline" variante="peligro" deshabilitado={lista.length === 0}
          onPress={() => confirmar('¿Vaciar tu lista?', 'Se quitarán todos los productos de tu lista.', 'Vaciar', vaciar)} />
        <Boton titulo="Borrar mi historial" icono="trash" variante="peligro" deshabilitado={historial.length === 0}
          onPress={() => confirmar('¿Borrar todo tu historial?', `Se borrarán ${historial.length} compras y no se pueden recuperar.`, 'Borrar', borrarHistorial)} />
      </Tarjeta>

      <Tarjeta estilo={{ gap: 6 }}>
        <Texto v="subtitulo">Políticas</Texto>
        <Boton titulo="Aviso de Privacidad" icono="shield-checkmark-outline" variante="enlace" onPress={abrirPrivacidad} estilo={{ justifyContent: 'flex-start' }} />
        <Boton titulo="Términos de uso" icono="document-text-outline" variante="enlace" onPress={abrirTerminos} estilo={{ justifyContent: 'flex-start' }} />
      </Tarjeta>

      <View style={{ gap: 4, alignItems: 'center', paddingVertical: 8 }}>
        <Texto v="chico" estilo={{ textAlign: 'center' }}>Despensa {Constants.expoConfig?.version ?? ''}</Texto>
        <Texto v="chico" estilo={{ textAlign: 'center', color: color.tenue }}>
          Precios de Profeco, programa Quién es Quién en los Precios (datos abiertos, CC BY 4.0). Despensa no es una app de Profeco ni del Gobierno de México.
        </Texto>
      </View>
    </Pantalla>
  );
}
