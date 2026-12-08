'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ClienteResumen,
  ETIQUETAS_PAGO,
  METODOS_PAGO_VALIDOS,
  PedidoRegistrado,
  RespuestaDirectorioOperativo,
} from '@elite-retail/compartido';
import {
  ArrowRight,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useCarrito } from '@/contextos/carrito.contexto';
import { apiBi } from '@/servicios/api-bi.servicio';
import { formatearUsdExacto } from '@/utilidades/formatos.util';

export function DrawerCarrito() {
  const {
    items,
    drawerAbierto,
    totalUnidades,
    totalUsd,
    cerrarDrawer,
    actualizarCantidad,
    quitarProducto,
    vaciarCarrito,
  } = useCarrito();

  const [paso, setPaso] = useState<'carrito' | 'checkout' | 'comprobante'>('carrito');
  const [tiendas, setTiendas] = useState<RespuestaDirectorioOperativo['tiendas']>([]);
  const [clientesSugeridos, setClientesSugeridos] = useState<ClienteResumen[]>([]);
  const [busquedaCliente, setBusquedaCliente] = useState('');

  const [clienteId, setClienteId] = useState<number>(50001);
  const [tiendaId, setTiendaId] = useState<number>(1);
  const [metodoPago, setMetodoPago] = useState<(typeof METODOS_PAGO_VALIDOS)[number]>('Credit Card');
  const [notasEntrega, setNotasEntrega] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [errorCheckout, setErrorCheckout] = useState<string | null>(null);
  const [pedidoConfirmado, setPedidoConfirmado] = useState<PedidoRegistrado | null>(null);

  useEffect(() => {
    if (!drawerAbierto) return;
    if (tiendas.length === 0) {
      apiBi
        .obtenerDirectorio()
        .then((d) => setTiendas(d.tiendas))
        .catch(() => {});
    }
  }, [drawerAbierto, tiendas.length]);

  useEffect(() => {
    if (!drawerAbierto || paso !== 'checkout') return;
    const temporizador = setTimeout(() => {
      apiBi
        .consultarClientes({ busqueda: busquedaCliente.trim() || undefined, limite: 8, pagina: 1 })
        .then((res) => {
          setClientesSugeridos(res.clientes);
          if (res.clientes.length > 0 && !res.clientes.some((c) => c.clienteId === clienteId)) {
            setClienteId(res.clientes[0].clienteId);
          }
        })
        .catch(() => {});
    }, 200);
    return () => clearTimeout(temporizador);
  }, [drawerAbierto, paso, busquedaCliente, clienteId]);

  if (!drawerAbierto) return null;

  const confirmarCompra = async () => {
    setEnviando(true);
    setErrorCheckout(null);
    try {
      const pedido = await apiBi.registrarPedido({
        clienteId,
        tiendaId,
        metodoPago,
        notasEntrega: notasEntrega.trim() || undefined,
        items: items.map((i) => ({
          productoId: i.producto.productoId,
          cantidad: i.cantidad,
        })),
      });
      setPedidoConfirmado(pedido);
      vaciarCarrito();
      setPaso('comprobante');
    } catch (e) {
      setErrorCheckout(e instanceof Error ? e.message : 'No se pudo registrar el pedido.');
    } finally {
      setEnviando(false);
    }
  };

  const manejarCerrar = () => {
    if (paso === 'comprobante') {
      setPaso('carrito');
      setPedidoConfirmado(null);
    }
    cerrarDrawer();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Carrito de compras">
      <div className="fixed inset-0 bg-slate-900/45" onClick={manejarCerrar} />

      <div className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl safe-area-top safe-area-bottom">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-borde px-5">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-corporativo-600" strokeWidth={1.75} />
            <h2 className="text-base font-bold text-tinta-principal">
              {paso === 'carrito' && `Tu Carrito (${totalUnidades})`}
              {paso === 'checkout' && 'Finalizar Compra (SQLite)'}
              {paso === 'comprobante' && 'Pedido Confirmado'}
            </h2>
          </div>
          <button
            type="button"
            onClick={manejarCerrar}
            aria-label="Cerrar carrito"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-tinta-secundaria hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="panel-scroll flex-1 overflow-y-auto p-5">
          {paso === 'carrito' && items.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <ShoppingBag className="h-10 w-10 text-slate-300" strokeWidth={1.5} />
              <p className="mt-3 text-sm font-semibold text-tinta-principal">Tu carrito está vacío</p>
              <p className="mt-1 text-xs text-tinta-secundaria">
                Explora los 2,000 productos de Elite Retail y agrega artículos para registrar una orden real en el sistema.
              </p>
            </div>
          )}

          {paso === 'carrito' && items.length > 0 && (
            <div className="divide-y divide-slate-100">
              {items.map(({ producto, cantidad }) => (
                <div key={producto.productoId} className="flex gap-3.5 py-4 first:pt-0">
                  <img
                    src={producto.imagenUrl}
                    alt={producto.nombreCategoria}
                    className="h-16 w-20 shrink-0 rounded-lg border border-borde object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-tinta-principal">
                      {producto.nombreProducto}
                    </p>
                    <p className="text-xs text-tinta-suave">
                      {producto.nombreCategoria} · SKU {producto.codigoSku}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-lg border border-borde">
                        <button
                          type="button"
                          onClick={() => actualizarCantidad(producto.productoId, cantidad - 1)}
                          aria-label="Reducir cantidad"
                          className="inline-flex h-8 w-8 items-center justify-center text-tinta-secundaria hover:bg-slate-50"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="cifra-tabular w-8 text-center text-xs font-semibold">
                          {cantidad}
                        </span>
                        <button
                          type="button"
                          onClick={() => actualizarCantidad(producto.productoId, cantidad + 1)}
                          aria-label="Aumentar cantidad"
                          className="inline-flex h-8 w-8 items-center justify-center text-tinta-secundaria hover:bg-slate-50"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="cifra-tabular text-sm font-bold text-tinta-principal">
                          {formatearUsdExacto(producto.precioVenta * cantidad)}
                        </span>
                        <button
                          type="button"
                          onClick={() => quitarProducto(producto.productoId)}
                          aria-label="Eliminar producto"
                          className="inline-flex h-8 w-8 items-center justify-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {paso === 'checkout' && (
            <div className="space-y-4">
              <div className="rounded-lg border border-corporativo-100 bg-corporativo-50/70 p-3 text-xs text-corporativo-900">
                Esta compra se guardará de forma real en <strong>SQLite</strong> (`ordenes_ecommerce`, `hechos_ventas` y cubos OLAP), actualizando al instante los reportes del Panel BI.
              </div>

              <div>
                <label className="block text-xs font-semibold text-tinta-principal">
                  1. Seleccionar Cliente (base de 100,000 clientes)
                </label>
                <input
                  type="search"
                  value={busquedaCliente}
                  onChange={(e) => setBusquedaCliente(e.target.value)}
                  placeholder="Buscar cliente por nombre, correo o ID..."
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-borde px-3 text-sm text-tinta-principal"
                />
                <select
                  value={clienteId}
                  onChange={(e) => setClienteId(Number(e.target.value))}
                  className="mt-2 min-h-[44px] w-full rounded-lg border border-borde bg-white px-3 text-sm text-tinta-principal"
                >
                  {clientesSugeridos.map((c) => (
                    <option key={c.clienteId} value={c.clienteId}>
                      #{c.clienteId} — {c.nombreCompleto} ({c.nivelLealtad})
                    </option>
                  ))}
                  {clientesSugeridos.length === 0 && (
                    <option value={50001}>#50001 — Dan Stewart (Plata)</option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-tinta-principal">
                  2. Sucursal de despacho (20 tiendas Elite Retail)
                </label>
                <select
                  value={tiendaId}
                  onChange={(e) => setTiendaId(Number(e.target.value))}
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-borde bg-white px-3 text-sm text-tinta-principal"
                >
                  {tiendas.map((t) => (
                    <option key={t.tiendaId} value={t.tiendaId}>
                      {t.nombreTienda} ({t.formato} · {t.region})
                    </option>
                  ))}
                  {tiendas.length === 0 && <option value={1}>East Jamesbury (Supermercado · Oeste)</option>}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-tinta-principal">
                  3. Método de pago
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {METODOS_PAGO_VALIDOS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMetodoPago(m)}
                      className={`min-h-[44px] rounded-lg border px-3 text-xs font-semibold transition-colors ${
                        metodoPago === m
                          ? 'border-corporativo-600 bg-corporativo-50 text-corporativo-700'
                          : 'border-borde bg-white text-tinta-secundaria hover:bg-slate-50'
                      }`}
                    >
                      {ETIQUETAS_PAGO[m]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-tinta-principal">
                  4. Notas de entrega (opcional)
                </label>
                <input
                  type="text"
                  value={notasEntrega}
                  onChange={(e) => setNotasEntrega(e.target.value)}
                  placeholder="Ej. Retiro en tienda Express o envío prioritario"
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-borde px-3 text-sm text-tinta-principal"
                />
              </div>

              {errorCheckout && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {errorCheckout}
                </div>
              )}
            </div>
          )}

          {paso === 'comprobante' && pedidoConfirmado && (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-center">
                <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" strokeWidth={1.75} />
                <h3 className="mt-2 text-base font-bold text-emerald-950">
                  ¡Orden {pedidoConfirmado.pedidoId} registrada!
                </h3>
                <p className="mt-1 text-xs text-emerald-800">
                  Guardada en SQLite y sincronizada en tiempo real con el Data Warehouse BI.
                </p>
              </div>

              <div className="space-y-2 rounded-xl border border-borde bg-slate-50/70 p-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-tinta-suave">Cliente</span>
                  <span className="font-semibold text-tinta-principal">
                    {pedidoConfirmado.nombreCliente} ({pedidoConfirmado.nivelLealtad})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-tinta-suave">Sucursal</span>
                  <span className="font-semibold text-tinta-principal">
                    {pedidoConfirmado.nombreTienda} ({pedidoConfirmado.region})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-tinta-suave">Pago</span>
                  <span className="font-semibold text-tinta-principal">{pedidoConfirmado.metodoPago}</span>
                </div>
                <div className="flex justify-between border-t border-borde pt-2 text-sm">
                  <span className="font-semibold text-tinta-principal">Total Pagado</span>
                  <span className="cifra-tabular font-bold text-corporativo-700">
                    {formatearUsdExacto(pedidoConfirmado.totalUsd)}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Link
                  href="/pedidos"
                  onClick={manejarCerrar}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-corporativo-600 px-4 text-sm font-semibold text-white hover:bg-corporativo-700"
                >
                  Ver Historial de Pedidos
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/bi"
                  onClick={manejarCerrar}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-borde bg-white px-4 text-sm font-semibold text-tinta-principal hover:bg-slate-50"
                >
                  Ver impacto en vivo en el Panel BI
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Pie de acciones del drawer */}
        {paso !== 'comprobante' && items.length > 0 && (
          <div className="shrink-0 border-t border-borde bg-white p-5">
            <div className="mb-3 flex items-center justify-between text-sm">
              <span className="text-tinta-secundaria">Total ({totalUnidades} u.)</span>
              <span className="cifra-tabular text-lg font-bold text-tinta-principal">
                {formatearUsdExacto(totalUsd)}
              </span>
            </div>

            {paso === 'carrito' ? (
              <button
                type="button"
                onClick={() => setPaso('checkout')}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-corporativo-600 px-4 text-sm font-semibold text-white transition-transform hover:bg-corporativo-700 active:scale-[0.98]"
              >
                Continuar al Checkout
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPaso('carrito')}
                  className="min-h-[46px] rounded-lg border border-borde px-4 text-sm font-medium text-tinta-secundaria hover:bg-slate-50"
                >
                  Volver
                </button>
                <button
                  type="button"
                  disabled={enviando}
                  onClick={() => void confirmarCompra()}
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-transform hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-60"
                >
                  {enviando ? 'Guardando en SQLite...' : 'Confirmar Compra'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
