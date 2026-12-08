'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ProductoTienda } from '@elite-retail/compartido';

export interface ItemCarrito {
  producto: ProductoTienda;
  cantidad: number;
}

interface ValorContextoCarrito {
  items: ItemCarrito[];
  drawerAbierto: boolean;
  totalUnidades: number;
  totalUsd: number;
  abrirDrawer: () => void;
  cerrarDrawer: () => void;
  agregarProducto: (producto: ProductoTienda, cantidad?: number) => void;
  actualizarCantidad: (productoId: number, cantidad: number) => void;
  quitarProducto: (productoId: number) => void;
  vaciarCarrito: () => void;
}

const CLAVE_STORAGE = 'elite-retail-carrito-v1';
const ContextoCarrito = createContext<ValorContextoCarrito | null>(null);

export function ProveedorCarrito({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ItemCarrito[]>([]);
  const [drawerAbierto, setDrawerAbierto] = useState(false);

  useEffect(() => {
    try {
      const guardado = window.localStorage.getItem(CLAVE_STORAGE);
      if (guardado) {
        const parseado = JSON.parse(guardado) as ItemCarrito[];
        if (Array.isArray(parseado)) setItems(parseado);
      }
    } catch {
      // ignorar si localStorage no está disponible
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CLAVE_STORAGE, JSON.stringify(items));
    } catch {
      // ignorar
    }
  }, [items]);

  const agregarProducto = useCallback((producto: ProductoTienda, cantidad = 1) => {
    setItems((prev) => {
      const existente = prev.find((i) => i.producto.productoId === producto.productoId);
      if (existente) {
        return prev.map((i) =>
          i.producto.productoId === producto.productoId
            ? { ...i, cantidad: Math.min(50, i.cantidad + cantidad) }
            : i
        );
      }
      return [...prev, { producto, cantidad: Math.min(50, Math.max(1, cantidad)) }];
    });
  }, []);

  const actualizarCantidad = useCallback((productoId: number, cantidad: number) => {
    if (cantidad <= 0) {
      setItems((prev) => prev.filter((i) => i.producto.productoId !== productoId));
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.producto.productoId === productoId ? { ...i, cantidad: Math.min(50, cantidad) } : i
      )
    );
  }, []);

  const quitarProducto = useCallback((productoId: number) => {
    setItems((prev) => prev.filter((i) => i.producto.productoId !== productoId));
  }, []);

  const vaciarCarrito = useCallback(() => {
    setItems([]);
  }, []);

  const valor = useMemo<ValorContextoCarrito>(() => {
    const totalUnidades = items.reduce((acc, i) => acc + i.cantidad, 0);
    const totalUsd = Number(
      items.reduce((acc, i) => acc + i.producto.precioVenta * i.cantidad, 0).toFixed(2)
    );
    return {
      items,
      drawerAbierto,
      totalUnidades,
      totalUsd,
      abrirDrawer: () => setDrawerAbierto(true),
      cerrarDrawer: () => setDrawerAbierto(false),
      agregarProducto,
      actualizarCantidad,
      quitarProducto,
      vaciarCarrito,
    };
  }, [items, drawerAbierto, agregarProducto, actualizarCantidad, quitarProducto, vaciarCarrito]);

  return <ContextoCarrito.Provider value={valor}>{children}</ContextoCarrito.Provider>;
}

export function useCarrito(): ValorContextoCarrito {
  const ctx = useContext(ContextoCarrito);
  if (!ctx) throw new Error('useCarrito debe usarse dentro de ProveedorCarrito');
  return ctx;
}
