// Descarga y guardado local de los datos por ciudad.
// En el teléfono los datos de la ciudad se guardan como archivo (pueden pesar varios MB);
// en la versión web se usa AsyncStorage (localStorage).
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import type { ArticuloLista, CiudadIndice, DatosCiudad, Indice } from './tipos';

// URL de GitHub Pages donde viven indice.json y ciudades/*.json.
// Se configura en app.json (expo.extra.datosUrl) o con EXPO_PUBLIC_DATOS_URL al desarrollar.
export function urlDatos(): string {
  const url = process.env.EXPO_PUBLIC_DATOS_URL || (Constants.expoConfig?.extra?.datosUrl as string | undefined) || '';
  return url.endsWith('/') ? url : url + '/';
}

async function obtenerJson<T>(ruta: string): Promise<T> {
  const base = urlDatos();
  if (base === '/') throw new Error('Falta configurar la URL de los datos (expo.extra.datosUrl en app.json).');
  const r = await fetch(base + ruta, { cache: 'no-store' } as RequestInit);
  if (!r.ok) throw new Error(`No se pudo descargar ${ruta} (HTTP ${r.status}).`);
  return (await r.json()) as T;
}

export const descargarIndice = () => obtenerJson<Indice>('indice.json');

const CLAVE_CIUDAD = 'despensa:ciudad'; // id de la ciudad elegida
const CLAVE_LISTA = 'despensa:lista';
const CLAVE_DATOS_WEB = 'despensa:datos';
const archivoCiudad = () => new File(Paths.document, 'ciudad.json');

export async function descargarCiudad(ciudad: CiudadIndice): Promise<DatosCiudad> {
  const datos = await obtenerJson<DatosCiudad>(ciudad.archivo);
  const texto = JSON.stringify(datos);
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(CLAVE_DATOS_WEB, texto);
  } else {
    const f = archivoCiudad();
    if (f.exists) f.delete();
    f.create();
    f.write(texto);
  }
  await AsyncStorage.setItem(CLAVE_CIUDAD, ciudad.id);
  return datos;
}

export async function cargarCiudadGuardada(): Promise<DatosCiudad | null> {
  const id = await AsyncStorage.getItem(CLAVE_CIUDAD);
  if (!id) return null;
  try {
    let texto: string | null;
    if (Platform.OS === 'web') texto = await AsyncStorage.getItem(CLAVE_DATOS_WEB);
    else {
      const f = archivoCiudad();
      texto = f.exists ? await f.text() : null;
    }
    if (!texto) return null;
    const datos = JSON.parse(texto) as DatosCiudad;
    return datos.id === id ? datos : null;
  } catch {
    return null;
  }
}

export async function cargarLista(): Promise<ArticuloLista[]> {
  const texto = await AsyncStorage.getItem(CLAVE_LISTA);
  return texto ? (JSON.parse(texto) as ArticuloLista[]) : [];
}

export const guardarLista = (lista: ArticuloLista[]) => AsyncStorage.setItem(CLAVE_LISTA, JSON.stringify(lista));
