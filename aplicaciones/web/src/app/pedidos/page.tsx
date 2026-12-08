'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { RespuestaListaPedidos } from '@elite-retail/compartido';
import { LayoutDashboard, Printer, ReceiptText, Store } from 'lucide-react';
import { apiBi } from '@/servicios/api-bi.servicio';
import { EsqueletoTablero, EstadoError } from '@/componentes/comun/estados-ui.componente';
import { formatearEntero, formatearUsdExacto } from '@/utilidades/formatos.util';

export default function PaginaPedidos() {
  const [datos, setDatos] = useState<RespuestaListaPedidos | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setDatos(await apiBi.listarPedidos());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar pedidos');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-tinta-principal sm:text-2xl">
            Historial de Pedidos y Comprobantes
          </h1>
          <p className="mt-1 text-sm text-tinta-secundaria">
            Órdenes registradas desde el E-commerce (persistidas en SQLite y sincronizadas con el Data Warehouse BI) junto con las últimas transacciones de la base histórica.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-corporativo-600 px-4 text-xs font-semibold text-white hover:bg-corporativo-700"
          >
            <Store className="h-4 w-4" />
            Nueva Compra
          </Link>
          <Link
            href="/bi"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-borde bg-white px-4 text-xs font-semibold text-tinta-principal hover:bg-slate-50"
          >
            <LayoutDashboard className="h-4 w-4 text-corporativo-600" />
            Ver en Panel BI
          </Link>
        </div>
      </div>

      {error && <EstadoError mensaje={error} alReintentar={cargar} />}
      {cargando && !datos && <EsqueletoTablero />}

      {datos && (
        <>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <article className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <span className="text-xs font-semibold text-tinta-secundaria">Pedidos Registrados en Tienda Online</span>
              <p className="cifra-tabular mt-2 text-2xl font-bold text-tinta-principal">
                {formatearEntero(datos.totalPedidosEcommerce)}
              </p>
            </article>
            <article className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <span className="text-xs font-semibold text-tinta-secundaria">Facturación Nueva (E-commerce)</span>
              <p className="cifra-tabular mt-2 text-2xl font-bold text-emerald-700">
                {formatearUsdExacto(datos.montoTotalEcommerceUsd)}
              </p>
            </article>
            <article className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <span className="text-xs font-semibold text-tinta-secundaria">Sincronización con Data Warehouse</span>
              <p className="mt-2 text-base font-bold text-corporativo-700">Activa en tiempo real</p>
              <p className="mt-0.5 text-xs text-tinta-suave">Cada compra actualiza `hechos_ventas` y `cubo_mensual_olap`</p>
            </article>
          </section>

          {/* Pedidos del E-commerce */}
          <section className="rounded-xl border border-borde bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-tinta-principal">
                Órdenes Realizadas en el E-commerce
              </h2>
              {datos.pedidosEcommerce.length > 0 && (
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-borde bg-slate-50 px-3 text-xs font-medium text-tinta-principal hover:bg-slate-100"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Imprimir comprobantes
                </button>
              )}
            </div>

            {datos.pedidosEcommerce.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <ReceiptText className="h-9 w-9 text-slate-300" strokeWidth={1.5} />
                <p className="mt-2 text-sm font-semibold text-tinta-principal">
                  Aún no hay pedidos nuevos desde el carrito
                </p>
                <p className="mt-1 max-w-md text-xs text-tinta-secundaria">
                  Agrega productos en la Tienda Online y confirma una compra para ver aquí su comprobante y observar cómo se actualiza el Panel BI al instante.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {datos.pedidosEcommerce.map((p) => (
                  <article key={p.pedidoId} className="rounded-xl border border-borde bg-slate-50/50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-borde pb-3">
                      <div>
                        <span className="font-mono text-sm font-bold text-corporativo-700">{p.pedidoId}</span>
                        <span className="ml-2 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          {p.estado}
                        </span>
                        <p className="mt-0.5 text-xs text-tinta-suave">
                          {new Date(p.fechaIso).toLocaleString('es-ES')} · Cliente: <strong className="text-tinta-principal">{p.nombreCliente}</strong> ({p.nivelLealtad}) · Sucursal: {p.nombreTienda} ({p.region}) · Pago: {p.metodoPago}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="block text-[11px] text-tinta-suave">{p.totalUnidades} unidades</span>
                        <span className="cifra-tabular text-base font-bold text-tinta-principal">
                          {formatearUsdExacto(p.totalUsd)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 divide-y divide-slate-200/70">
                      {p.lineas.map((l) => (
                        <div key={l.transaccionId} className="flex items-center justify-between gap-3 py-2 text-xs">
                          <div className="flex items-center gap-2.5">
                            <img src={l.imagenUrl} alt={l.categoria} className="h-9 w-11 rounded border border-borde object-cover" />
                            <div>
                              <p className="font-medium text-tinta-principal">{l.nombreProducto}</p>
                              <p className="text-[11px] text-tinta-suave">
                                SKU {l.codigoSku} · TXN DW #{l.transaccionId}
                              </p>
                            </div>
                          </div>
                          <div className="cifra-tabular text-right">
                            <span className="text-tinta-suave">
                              {l.cantidad} × {formatearUsdExacto(l.precioUnitario)}
                            </span>
                            <p className="font-semibold text-tinta-principal">{formatearUsdExacto(l.subtotal)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Últimas transacciones en hechos_ventas */}
          <section className="rounded-xl border border-borde bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-base font-semibold text-tinta-principal">
              Últimas 15 Transacciones en la Tabla de Hechos (`hechos_ventas`)
            </h2>
            <div className="panel-scroll overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-borde text-xs font-semibold text-tinta-suave">
                    <th className="py-2.5 pr-3">ID TXN</th>
                    <th className="px-3 py-2.5">Fecha</th>
                    <th className="px-3 py-2.5">Cliente</th>
                    <th className="px-3 py-2.5">Producto</th>
                    <th className="px-3 py-2.5">Sucursal</th>
                    <th className="px-3 py-2.5 text-right">Cant.</th>
                    <th className="pl-3 py-2.5 text-right">Total (USD)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {datos.ultimasTransaccionesHistoricas.map((t) => (
                    <tr key={t.transaccionId} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-3 font-mono text-xs font-semibold text-corporativo-700">
                        #{t.transaccionId}
                      </td>
                      <td className="cifra-tabular px-3 py-2.5 text-xs text-tinta-suave">{t.fechaIso}</td>
                      <td className="px-3 py-2.5 text-xs font-medium text-tinta-principal">{t.nombreCliente}</td>
                      <td className="max-w-[220px] truncate px-3 py-2.5 text-xs text-tinta-secundaria">
                        {t.nombreProducto}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-tinta-secundaria">{t.nombreTienda}</td>
                      <td className="cifra-tabular px-3 py-2.5 text-right text-xs">{t.cantidad}</td>
                      <td className="cifra-tabular pl-3 py-2.5 text-right text-xs font-semibold text-tinta-principal">
                        {formatearUsdExacto(t.totalUsd)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
