// Perfil guardado solo en el teléfono: nombre y tamaño de letra.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type TamanoLetra = 'normal' | 'grande' | 'muy-grande';
export const ESCALAS: Record<TamanoLetra, number> = { normal: 1, grande: 1.15, 'muy-grande': 1.32 };

type Perfil = { nombre: string; tamano: TamanoLetra };
type EstadoPerfil = Perfil & {
  escala: number;
  listo: boolean;
  guardar: (cambios: Partial<Perfil>) => void;
};

const CLAVE = 'despensa:perfil';
const INICIAL: Perfil = { nombre: '', tamano: 'grande' };
const Contexto = createContext<EstadoPerfil | null>(null);

export function PerfilProvider({ children }: { children: ReactNode }) {
  const [perfil, setPerfil] = useState<Perfil>(INICIAL);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(CLAVE)
      .then((t) => { if (t) setPerfil({ ...INICIAL, ...(JSON.parse(t) as Partial<Perfil>) }); })
      .finally(() => setListo(true));
  }, []);

  const guardar = (cambios: Partial<Perfil>) =>
    setPerfil((p) => {
      const nuevo = { ...p, ...cambios };
      AsyncStorage.setItem(CLAVE, JSON.stringify(nuevo));
      return nuevo;
    });

  return <Contexto.Provider value={{ ...perfil, escala: ESCALAS[perfil.tamano], listo, guardar }}>{children}</Contexto.Provider>;
}

export function usePerfil() {
  const v = useContext(Contexto);
  if (!v) throw new Error('usePerfil debe usarse dentro de PerfilProvider');
  return v;
}
