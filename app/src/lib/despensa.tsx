import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { cargarCiudadGuardada, cargarLista, descargarCiudad, guardarLista } from './almacen';
import { claveProducto, indexar, type IndiceCiudad } from './comparar';
import type { ArticuloLista, CiudadIndice, DatosCiudad, Producto } from './tipos';

type Estado = {
  listo: boolean; // terminó de leer lo guardado en el teléfono
  datos: DatosCiudad | null;
  idx: IndiceCiudad | null;
  lista: ArticuloLista[];
  elegirCiudad: (c: CiudadIndice) => Promise<void>;
  agregar: (p: Producto) => void;
  cambiarCantidad: (clave: string, delta: number) => void;
  quitar: (clave: string) => void;
  alternarEquivalentes: (clave: string) => void;
  reemplazar: (clave: string, p: Producto) => void;
  vaciar: () => void;
};

const Contexto = createContext<Estado | null>(null);

const nuevoArticulo = (p: Producto, cantidad = 1, equivalentes = true): ArticuloLista => ({
  clave: claveProducto(p), producto: p.p, presentacion: p.pr, marca: p.m, cantidad, equivalentes,
});

export function DespensaProvider({ children }: { children: ReactNode }) {
  const [listo, setListo] = useState(false);
  const [datos, setDatos] = useState<DatosCiudad | null>(null);
  const [lista, setLista] = useState<ArticuloLista[]>([]);

  useEffect(() => {
    Promise.all([cargarCiudadGuardada(), cargarLista()])
      .then(([d, l]) => { setDatos(d); setLista(l); })
      .finally(() => setListo(true));
  }, []);

  const actualizarLista = useCallback((f: (l: ArticuloLista[]) => ArticuloLista[]) => {
    setLista((anterior) => {
      const nueva = f(anterior);
      guardarLista(nueva);
      return nueva;
    });
  }, []);

  const idx = useMemo(() => (datos ? indexar(datos) : null), [datos]);

  const valor: Estado = {
    listo,
    datos,
    idx,
    lista,
    elegirCiudad: async (c) => setDatos(await descargarCiudad(c)),
    agregar: (p) => {
      const clave = claveProducto(p);
      actualizarLista((l) =>
        l.some((a) => a.clave === clave)
          ? l.map((a) => (a.clave === clave ? { ...a, cantidad: a.cantidad + 1 } : a))
          : [...l, nuevoArticulo(p)],
      );
    },
    cambiarCantidad: (clave, delta) =>
      actualizarLista((l) => l.map((a) => (a.clave === clave ? { ...a, cantidad: Math.max(1, a.cantidad + delta) } : a))),
    quitar: (clave) => actualizarLista((l) => l.filter((a) => a.clave !== clave)),
    alternarEquivalentes: (clave) =>
      actualizarLista((l) => l.map((a) => (a.clave === clave ? { ...a, equivalentes: a.equivalentes === false } : a))),
    reemplazar: (clave, p) =>
      actualizarLista((l) => {
        const anterior = l.find((a) => a.clave === clave);
        const nuevo = nuevoArticulo(p, 1, anterior?.equivalentes !== false);
        return l.filter((a) => a.clave !== nuevo.clave).map((a) => (a.clave === clave ? nuevo : a));
      }),
    vaciar: () => actualizarLista(() => []),
  };

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useDespensa() {
  const v = useContext(Contexto);
  if (!v) throw new Error('useDespensa debe usarse dentro de DespensaProvider');
  return v;
}
