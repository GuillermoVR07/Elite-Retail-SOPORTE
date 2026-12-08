'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  EntradaCrearProducto,
  ProductoTienda,
  RespuestaCatalogo,
  RespuestaClientes,
  RespuestaDirectorioOperativo,
} from '@elite-retail/compartido';
import clsx from 'clsx';
import { Building2, Check, Package, Plus, Search, Users, X } from 'lucide-react';
import { apiBi } from '@/servicios/api-bi.servicio';
import { EsqueletoTablero, EstadoError } from '@/componentes/comun/estados-ui.componente';
import { formatearEntero, formatearUsdCompacto, formatearUsdExacto } from '@/utilidades/formatos.util';

export default function PaginaGestionOperativa() {
  const [pestana, setPestana] = useState<'inventario' | 'clientes' | 'directorio'>('inventario');

  // Inventario
  const [busqProd, setBusqProd] = useState('');
  const [soloActivos, setSoloActivos] = useState(false);
  const [pagProd, setPagProd] = useState(1);
  const [catalogo, setCatalogo] = useState<RespuestaCatalogo | null>(null);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [precioEdit, setPrecioEdit] = useState('');
  const [reposEdit, setReposEdit] = useState('');
  const [mostrarNuevo, setMostrarNuevo] = useState(false);
  const [nuevoProd, setNuevoProd] = useState<EntradaCrearProducto>({
    nombreProducto: '',
    codigoSku: '',
    categoriaId: 1,
    proveedorId: 1,
    costoUnitario: 120,
    precioVenta: 499,
    pesoKg: 4.5,
    nivelReposicion: 30,
    marca: 'Elite Line',
    color: 'Azul',
    material: 'Aluminio',
  });
  const [mensajeOk, setMensajeOk] = useState<string | null>(null);

  // Clientes
  const [busqCli, setBusqCli] = useState('');
  const [lealtadCli, setLealtadCli] = useState('');
  const [pagCli, setPagCli] = useState(1);
  const [clientes, setClientes] = useState<RespuestaClientes | null>(null);

  // Directorio
  const [directorio, setDirectorio] = useState<RespuestaDirectorioOperativo | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cargarCatalogo = useCallback(async () => {
    setError(null);
    try {
      const res = await apiBi.consultarCatalogo({
        busqueda: busqProd.trim() || undefined,
        soloActivos,
        pagina: pagProd,
        limite: 12,
        ordenarPor: 'nombre_asc',
      });
      setCatalogo(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar inventario');
    }
  }, [busqProd, soloActivos, pagProd]);

  const cargarClientes = useCallback(async () => {
    setError(null);
    try {
      const res = await apiBi.consultarClientes({
        busqueda: busqCli.trim() || undefined,
        nivelLealtad: (lealtadCli || undefined) as 'Bronze' | 'Silver' | 'Gold' | 'Platinum' | undefined,
        pagina: pagCli,
        limite: 15,
      });
      setClientes(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar clientes');
    }
  }, [busqCli, lealtadCli, pagCli]);

  useEffect(() => {
    if (pestana === 'inventario') void cargarCatalogo();
  }, [pestana, cargarCatalogo]);

  useEffect(() => {
    if (pestana === 'clientes') void cargarClientes();
  }, [pestana, cargarClientes]);

  useEffect(() => {
    if (pestana === 'directorio' && !directorio) {
      apiBi
        .obtenerDirectorio()
        .then(setDirectorio)
        .catch((e) => setError(e instanceof Error ? e.message : 'Error al cargar directorio'));
    }
  }, [pestana, directorio]);

  const guardarEdicion = async (prod: ProductoTienda) => {
    try {
      await apiBi.actualizarProducto(prod.productoId, {
        precioVenta: Number(precioEdit),
        nivelReposicion: Number(reposEdit),
      });
      setEditandoId(null);
      setMensajeOk(`Producto #${prod.productoId} actualizado en SQLite.`);
      void cargarCatalogo();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo actualizar');
    }
  };

  const alternarActivo = async (prod: ProductoTienda) => {
    try {
      await apiBi.actualizarProducto(prod.productoId, { estaActivo: !prod.estaActivo });
      setMensajeOk(`Estado de "${prod.nombreProducto}" actualizado en SQLite.`);
      void cargarCatalogo();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cambiar el estado');
    }
  };

  const crearProductoNuevo = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const creado = await apiBi.crearProducto(nuevoProd);
      setMostrarNuevo(false);
      setMensajeOk(`Producto "${creado.nombreProducto}" (#${creado.productoId}) creado en SQLite y publicado en la tienda.`);
      setNuevoProd({ ...nuevoProd, nombreProducto: '', codigoSku: '' });
      void cargarCatalogo();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el producto');
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-tinta-principal sm:text-3xl">
            Gestión Operativa de Elite Retail
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-tinta-secundaria">
            Administración en vivo del catálogo (2,000 SKU con escritura en SQLite), base de 100,000 clientes y directorio de 20 tiendas y 100 proveedores.
          </p>
        </div>

        {/* Barra de pestañas en una sola fila limpia (sin saltos de línea rotos) */}
        <div className="panel-scroll overflow-x-auto pb-1">
          <div
            role="tablist"
            aria-label="Módulos de gestión operativa"
            className="inline-flex min-w-max flex-nowrap items-center gap-1 rounded-xl border border-borde bg-white p-1.5 shadow-editorial"
          >
            {[
              { id: 'inventario', label: 'Inventario y SKU', icono: Package },
              { id: 'clientes', label: 'Clientes (100k)', icono: Users },
              { id: 'directorio', label: 'Tiendas y Proveedores', icono: Building2 },
            ].map((tab) => {
              const Icono = tab.icono;
              const activa = pestana === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activa}
                  onClick={() => setPestana(tab.id as typeof pestana)}
                  className={clsx(
                    'inline-flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-4 text-sm font-semibold transition-all active:scale-[0.98]',
                    activa
                      ? 'bg-corporativo-600 text-white shadow-sm'
                      : 'text-tinta-secundaria hover:bg-stone-100 hover:text-tinta-principal'
                  )}
                >
                  <Icono className="h-4 w-4 shrink-0" strokeWidth={1.85} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {mensajeOk && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
          <span>{mensajeOk}</span>
          <button type="button" onClick={() => setMensajeOk(null)} aria-label="Cerrar aviso">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && <EstadoError mensaje={error} alReintentar={() => (pestana === 'inventario' ? void cargarCatalogo() : void cargarClientes())} />}

      {/* PESTAÑA 1: INVENTARIO Y CATÁLOGO */}
      {pestana === 'inventario' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-xl border border-borde bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-3">
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={busqProd}
                  onChange={(e) => {
                    setBusqProd(e.target.value);
                    setPagProd(1);
                  }}
                  placeholder="Buscar por nombre, SKU o marca..."
                  className="min-h-[44px] w-full rounded-lg border border-borde pl-9 pr-3 text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-tinta-secundaria">
                <input
                  type="checkbox"
                  checked={soloActivos}
                  onChange={(e) => {
                    setSoloActivos(e.target.checked);
                    setPagProd(1);
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-corporativo-600"
                />
                Solo catálogo activo
              </label>
            </div>
            <button
              type="button"
              onClick={() => setMostrarNuevo((v) => !v)}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-corporativo-600 px-4 text-xs font-semibold text-white hover:bg-corporativo-700"
            >
              <Plus className="h-4 w-4" />
              Nuevo Producto
            </button>
          </div>

          {mostrarNuevo && (
            <form onSubmit={crearProductoNuevo} className="rounded-xl border border-corporativo-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-sm font-bold text-tinta-principal">Registrar Nuevo Producto en SQLite</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  required
                  placeholder="Nombre del producto"
                  value={nuevoProd.nombreProducto}
                  onChange={(e) => setNuevoProd({ ...nuevoProd, nombreProducto: e.target.value })}
                  className="min-h-[44px] rounded-lg border border-borde px-3 text-sm"
                />
                <input
                  required
                  placeholder="Código SKU (ej. ER-9901)"
                  value={nuevoProd.codigoSku}
                  onChange={(e) => setNuevoProd({ ...nuevoProd, codigoSku: e.target.value })}
                  className="min-h-[44px] rounded-lg border border-borde px-3 text-sm"
                />
                <input
                  required
                  placeholder="Marca"
                  value={nuevoProd.marca}
                  onChange={(e) => setNuevoProd({ ...nuevoProd, marca: e.target.value })}
                  className="min-h-[44px] rounded-lg border border-borde px-3 text-sm"
                />
                <select
                  value={nuevoProd.categoriaId}
                  onChange={(e) => setNuevoProd({ ...nuevoProd, categoriaId: Number(e.target.value) })}
                  className="min-h-[44px] rounded-lg border border-borde bg-white px-3 text-sm"
                >
                  <option value={1}>Electrónica</option>
                  <option value={2}>Electrodomésticos</option>
                  <option value={3}>Muebles</option>
                  <option value={4}>Indumentaria</option>
                  <option value={5}>Calzado</option>
                  <option value={6}>Juguetes</option>
                  <option value={7}>Abarrotes</option>
                  <option value={8}>Belleza</option>
                  <option value={9}>Automotriz</option>
                  <option value={10}>Deportes</option>
                </select>
                <label className="text-xs text-tinta-suave">
                  Costo unitario (USD)
                  <input
                    required
                    type="number"
                    step="0.01"
                    value={nuevoProd.costoUnitario}
                    onChange={(e) => setNuevoProd({ ...nuevoProd, costoUnitario: Number(e.target.value) })}
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-borde px-3 text-sm text-tinta-principal"
                  />
                </label>
                <label className="text-xs text-tinta-suave">
                  Precio venta (USD)
                  <input
                    required
                    type="number"
                    step="0.01"
                    value={nuevoProd.precioVenta}
                    onChange={(e) => setNuevoProd({ ...nuevoProd, precioVenta: Number(e.target.value) })}
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-borde px-3 text-sm text-tinta-principal"
                  />
                </label>
                <label className="text-xs text-tinta-suave">
                  Nivel de reposición
                  <input
                    required
                    type="number"
                    value={nuevoProd.nivelReposicion}
                    onChange={(e) => setNuevoProd({ ...nuevoProd, nivelReposicion: Number(e.target.value) })}
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-borde px-3 text-sm text-tinta-principal"
                  />
                </label>
                <div className="flex items-end gap-2">
                  <button
                    type="submit"
                    className="min-h-[44px] flex-1 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Guardar en BD
                  </button>
                  <button
                    type="button"
                    onClick={() => setMostrarNuevo(false)}
                    className="min-h-[44px] rounded-lg border border-borde px-3 text-xs text-tinta-secundaria"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </form>
          )}

          {!catalogo ? (
            <EsqueletoTablero />
          ) : (
            <div className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <div className="panel-scroll overflow-x-auto">
                <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-borde text-xs font-semibold text-tinta-suave">
                      <th className="py-2.5 pr-3">Producto / SKU</th>
                      <th className="px-3 py-2.5">Categoría</th>
                      <th className="px-3 py-2.5 text-right">Costo</th>
                      <th className="px-3 py-2.5 text-right">Precio</th>
                      <th className="px-3 py-2.5 text-right">Margen</th>
                      <th className="px-3 py-2.5 text-right">Reposición</th>
                      <th className="px-3 py-2.5">Estado</th>
                      <th className="pl-3 py-2.5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {catalogo.productos.map((p) => {
                      const editando = editandoId === p.productoId;
                      return (
                        <tr key={p.productoId} className="hover:bg-slate-50/70">
                          <td className="py-2.5 pr-3">
                            <p className="font-medium text-tinta-principal">{p.nombreProducto}</p>
                            <p className="font-mono text-[11px] text-tinta-suave">
                              #{p.productoId} · {p.codigoSku} · {p.marca}
                            </p>
                          </td>
                          <td className="px-3 py-2.5 text-xs text-tinta-secundaria">{p.nombreCategoria}</td>
                          <td className="cifra-tabular px-3 py-2.5 text-right text-xs">{formatearUsdExacto(p.costoUnitario)}</td>
                          <td className="cifra-tabular px-3 py-2.5 text-right text-xs font-semibold">
                            {editando ? (
                              <input
                                type="number"
                                step="0.01"
                                value={precioEdit}
                                onChange={(e) => setPrecioEdit(e.target.value)}
                                className="w-24 rounded border border-corporativo-600 px-2 py-1 text-right text-xs"
                              />
                            ) : (
                              formatearUsdExacto(p.precioVenta)
                            )}
                          </td>
                          <td className="cifra-tabular px-3 py-2.5 text-right text-xs text-emerald-700">{p.margenPct}%</td>
                          <td className="cifra-tabular px-3 py-2.5 text-right text-xs">
                            {editando ? (
                              <input
                                type="number"
                                value={reposEdit}
                                onChange={(e) => setReposEdit(e.target.value)}
                                className="w-16 rounded border border-corporativo-600 px-2 py-1 text-right text-xs"
                              />
                            ) : (
                              `${p.nivelReposicion} u.`
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            <button
                              type="button"
                              onClick={() => void alternarActivo(p)}
                              className={clsx(
                                'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                                p.estaActivo
                                  ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                  : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                              )}
                            >
                              {p.estaActivo ? 'Activo' : 'Descontinuado'}
                            </button>
                          </td>
                          <td className="pl-3 py-2.5 text-right">
                            {editando ? (
                              <div className="inline-flex gap-1">
                                <button
                                  type="button"
                                  onClick={() => void guardarEdicion(p)}
                                  className="inline-flex h-8 items-center gap-1 rounded bg-emerald-600 px-2.5 text-xs font-semibold text-white"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  Guardar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditandoId(null)}
                                  className="inline-flex h-8 items-center rounded border border-borde px-2 text-xs"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditandoId(p.productoId);
                                  setPrecioEdit(String(p.precioVenta));
                                  setReposEdit(String(p.nivelReposicion));
                                }}
                                className="rounded-md border border-borde px-2.5 py-1 text-xs font-medium text-tinta-principal hover:bg-slate-100"
                              >
                                Editar
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <button
                  type="button"
                  disabled={catalogo.pagina <= 1}
                  onClick={() => setPagProd((p) => Math.max(1, p - 1))}
                  className="min-h-[38px] rounded-lg border border-borde px-3 text-xs font-medium disabled:opacity-40"
                >
                  Anterior
                </button>
                <span className="cifra-tabular text-xs text-tinta-suave">
                  Página {catalogo.pagina} de {catalogo.totalPaginas} ({formatearEntero(catalogo.totalProductos)} SKU)
                </span>
                <button
                  type="button"
                  disabled={catalogo.pagina >= catalogo.totalPaginas}
                  onClick={() => setPagProd((p) => Math.min(catalogo.totalPaginas, p + 1))}
                  className="min-h-[38px] rounded-lg border border-borde px-3 text-xs font-medium disabled:opacity-40"
                >
                  Siguiente
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* PESTAÑA 2: CLIENTES */}
      {pestana === 'clientes' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-borde bg-white p-4 shadow-sm sm:grid-cols-3">
            <div className="relative sm:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={busqCli}
                onChange={(e) => {
                  setBusqCli(e.target.value);
                  setPagCli(1);
                }}
                placeholder="Buscar entre 100,000 clientes por nombre, correo, ciudad o ID..."
                className="min-h-[44px] w-full rounded-lg border border-borde pl-9 pr-3 text-sm"
              />
            </div>
            <select
              value={lealtadCli}
              onChange={(e) => {
                setLealtadCli(e.target.value);
                setPagCli(1);
              }}
              className="min-h-[44px] rounded-lg border border-borde bg-white px-3 text-sm"
            >
              <option value="">Todos los niveles de lealtad</option>
              <option value="Platinum">Platino</option>
              <option value="Gold">Oro</option>
              <option value="Silver">Plata</option>
              <option value="Bronze">Bronce</option>
            </select>
          </div>

          {!clientes ? (
            <EsqueletoTablero />
          ) : (
            <div className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <div className="panel-scroll overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-borde text-xs font-semibold text-tinta-suave">
                      <th className="py-2.5 pr-3">Cliente</th>
                      <th className="px-3 py-2.5">Contacto / Ciudad</th>
                      <th className="px-3 py-2.5">Lealtad</th>
                      <th className="px-3 py-2.5">Segmento RFM</th>
                      <th className="px-3 py-2.5 text-right">Compras</th>
                      <th className="pl-3 py-2.5 text-right">Gasto Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {clientes.clientes.map((c) => (
                      <tr key={c.clienteId} className="hover:bg-slate-50/70">
                        <td className="py-2.5 pr-3">
                          <p className="font-medium text-tinta-principal">{c.nombreCompleto}</p>
                          <p className="font-mono text-[11px] text-tinta-suave">ID #{c.clienteId} · Edad {c.rangoEdad}</p>
                        </td>
                        <td className="px-3 py-2.5 text-xs text-tinta-secundaria">
                          <p>{c.correo}</p>
                          <p className="text-[11px] text-tinta-suave">{c.ciudad} · {c.telefono}</p>
                        </td>
                        <td className="px-3 py-2.5 text-xs font-semibold text-corporativo-700">{c.nivelLealtad}</td>
                        <td className="px-3 py-2.5 text-xs text-tinta-principal">{c.segmentoRfm}</td>
                        <td className="cifra-tabular px-3 py-2.5 text-right text-xs">{c.frecuenciaCompras}</td>
                        <td className="cifra-tabular pl-3 py-2.5 text-right text-xs font-semibold text-emerald-700">
                          {formatearUsdExacto(c.gastoTotalUsd)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <button
                  type="button"
                  disabled={clientes.pagina <= 1}
                  onClick={() => setPagCli((p) => Math.max(1, p - 1))}
                  className="min-h-[38px] rounded-lg border border-borde px-3 text-xs font-medium disabled:opacity-40"
                >
                  Anterior
                </button>
                <span className="cifra-tabular text-xs text-tinta-suave">
                  Página {clientes.pagina} de {formatearEntero(clientes.totalPaginas)} ({formatearEntero(clientes.totalClientes)} clientes)
                </span>
                <button
                  type="button"
                  disabled={clientes.pagina >= clientes.totalPaginas}
                  onClick={() => setPagCli((p) => Math.min(clientes.totalPaginas, p + 1))}
                  className="min-h-[38px] rounded-lg border border-borde px-3 text-xs font-medium disabled:opacity-40"
                >
                  Siguiente
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* PESTAÑA 3: TIENDAS Y PROVEEDORES */}
      {pestana === 'directorio' && (
        !directorio ? (
          <EsqueletoTablero />
        ) : (
          <div className="space-y-6">
            <section className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-base font-semibold text-tinta-principal">
                Red de 20 Sucursales Elite Retail
              </h2>
              <div className="panel-scroll overflow-x-auto">
                <table className="w-full min-w-[660px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-borde text-xs font-semibold text-tinta-suave">
                      <th className="py-2.5 pr-3">Sucursal</th>
                      <th className="px-3 py-2.5">Formato</th>
                      <th className="px-3 py-2.5">Región</th>
                      <th className="px-3 py-2.5 text-right">Apertura</th>
                      <th className="px-3 py-2.5 text-right">Superficie</th>
                      <th className="pl-3 py-2.5 text-right">Ingresos 2025</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {directorio.tiendas.map((t) => (
                      <tr key={t.tiendaId} className="hover:bg-slate-50/70">
                        <td className="py-2.5 pr-3 font-medium text-tinta-principal">{t.nombreTienda}</td>
                        <td className="px-3 py-2.5 text-xs text-tinta-secundaria">{t.formato}</td>
                        <td className="px-3 py-2.5 text-xs text-tinta-secundaria">{t.region}</td>
                        <td className="cifra-tabular px-3 py-2.5 text-right text-xs">{t.anioApertura}</td>
                        <td className="cifra-tabular px-3 py-2.5 text-right text-xs">{formatearEntero(t.superficieFt2)} ft²</td>
                        <td className="cifra-tabular pl-3 py-2.5 text-right text-xs font-semibold text-tinta-principal">
                          {formatearUsdCompacto(t.ingresosHistoricosUsd)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-base font-semibold text-tinta-principal">
                Directorio de Proveedores ({directorio.proveedores.length})
              </h2>
              <div className="panel-scroll overflow-x-auto">
                <table className="w-full min-w-[740px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-borde text-xs font-semibold text-tinta-suave">
                      <th className="py-2.5 pr-3">Empresa</th>
                      <th className="px-3 py-2.5">Contacto / País</th>
                      <th className="px-3 py-2.5">Plazo Pago</th>
                      <th className="px-3 py-2.5 text-right">SKU Activos</th>
                      <th className="pl-3 py-2.5 text-right">Límite Crédito</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {directorio.proveedores.slice(0, 25).map((p) => (
                      <tr key={p.proveedorId} className="hover:bg-slate-50/70">
                        <td className="py-2.5 pr-3 font-medium text-tinta-principal">{p.nombreEmpresa}</td>
                        <td className="px-3 py-2.5 text-xs text-tinta-secundaria">
                          {p.personaContacto} · {p.pais}
                        </td>
                        <td className="px-3 py-2.5 text-xs font-medium text-corporativo-700">{p.plazoPago}</td>
                        <td className="cifra-tabular px-3 py-2.5 text-right text-xs">{p.productosCatalogo}</td>
                        <td className="cifra-tabular pl-3 py-2.5 text-right text-xs font-semibold">
                          {formatearUsdExacto(p.limiteCredito)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )
      )}
    </div>
  );
}
