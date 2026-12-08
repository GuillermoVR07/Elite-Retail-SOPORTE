'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ConsultaCatalogo, ProductoTienda, RespuestaCatalogo } from '@elite-retail/compartido';
import {
  ArrowRight,
  Check,
  Eye,
  LayoutDashboard,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { apiBi } from '@/servicios/api-bi.servicio';
import { useCarrito } from '@/contextos/carrito.contexto';
import { EsqueletoTablero, EstadoError, EstadoVacio } from '@/componentes/comun/estados-ui.componente';
import { formatearEntero, formatearUsdExacto } from '@/utilidades/formatos.util';

export default function PaginaTiendaEcommerce() {
  const { agregarProducto, abrirDrawer } = useCarrito();

  const [busqueda, setBusqueda] = useState('');
  const [categoriaId, setCategoriaId] = useState<number | undefined>(undefined);
  const [ordenarPor, setOrdenarPor] = useState<ConsultaCatalogo['ordenarPor']>('mas_vendidos');
  const [precioMax, setPrecioMax] = useState<number | undefined>(undefined);
  const [pagina, setPagina] = useState(1);

  const [catalogo, setCatalogo] = useState<RespuestaCatalogo | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [agregadoReciente, setAgregadoReciente] = useState<number | null>(null);

  // Detalle de producto en panel lateral
  const [detalleAbierto, setDetalleAbierto] = useState<{
    producto: ProductoTienda;
    relacionados: ProductoTienda[];
  } | null>(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);

  const cargarCatalogo = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const res = await apiBi.consultarCatalogo({
        busqueda: busqueda.trim() || undefined,
        categoriaId,
        ordenarPor,
        precioMax,
        soloActivos: true,
        pagina,
        limite: 12,
      });
      setCatalogo(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar catálogo');
    } finally {
      setCargando(false);
    }
  }, [busqueda, categoriaId, ordenarPor, precioMax, pagina]);

  useEffect(() => {
    const t = setTimeout(() => {
      void cargarCatalogo();
    }, 150);
    return () => clearTimeout(t);
  }, [cargarCatalogo]);

  const manejarAgregar = (producto: ProductoTienda) => {
    agregarProducto(producto, 1);
    setAgregadoReciente(producto.productoId);
    setTimeout(() => {
      setAgregadoReciente((actual) => (actual === producto.productoId ? null : actual));
    }, 1200);
  };

  const abrirDetalle = async (productoId: number) => {
    setCargandoDetalle(true);
    try {
      const res = await apiBi.obtenerProducto(productoId);
      setDetalleAbierto(res);
    } catch {
      // ignorar si falla
    } finally {
      setCargandoDetalle(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Portada comercial editorial */}
      <section className="rounded-2xl border border-borde bg-white p-6 shadow-editorial sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <h1 className="text-2xl font-bold tracking-tight text-tinta-principal sm:text-3xl">
              Tienda Online Elite Retail
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-tinta-secundaria sm:text-base">
              Catálogo oficial de Elite Retail con más de 1,780 productos activos en 10 categorías. Explora artículos, agrega al carrito y realiza pedidos con confirmación inmediata y sincronización en vivo con nuestras 20 sucursales.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href="#catalogo-productos"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-corporativo-600 px-5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-corporativo-700 active:scale-[0.98]"
              >
                Explorar catálogo
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                href="/bi"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-borde bg-lienzo px-5 text-sm font-semibold text-tinta-principal transition-colors hover:border-stone-300 hover:bg-stone-100"
              >
                <LayoutDashboard className="h-4 w-4 text-corporativo-600" />
                Panel Gerencial
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2">
            <div className="rounded-xl border border-borde bg-lienzo px-4 py-3">
              <span className="text-[11px] font-medium text-tinta-suave">Catálogo Activo</span>
              <p className="cifra-tabular mt-0.5 text-lg font-bold text-tinta-principal">1,788+ SKU</p>
            </div>
            <div className="rounded-xl border border-borde bg-lienzo px-4 py-3">
              <span className="text-[11px] font-medium text-tinta-suave">Sucursales</span>
              <p className="cifra-tabular mt-0.5 text-lg font-bold text-tinta-principal">20 Tiendas</p>
            </div>
            <div className="rounded-xl border border-borde bg-lienzo px-4 py-3">
              <span className="text-[11px] font-medium text-tinta-suave">Base Clientes</span>
              <p className="cifra-tabular mt-0.5 text-lg font-bold text-tinta-principal">100,000</p>
            </div>
            <div className="rounded-xl border border-borde bg-lienzo px-4 py-3">
              <span className="text-[11px] font-medium text-tinta-suave">Sincronización</span>
              <p className="mt-0.5 text-sm font-bold text-jade-700">En tiempo real</p>
            </div>
          </div>
        </div>
      </section>

      {/* Carrusel / Grilla de las 10 Categorías con imágenes locales */}
      {catalogo && catalogo.categoriasDisponibles.length > 0 && (
        <section aria-label="Categorías de productos">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-tinta-principal">Comprar por Categoría</h2>
            {categoriaId && (
              <button
                type="button"
                onClick={() => {
                  setCategoriaId(undefined);
                  setPagina(1);
                }}
                className="text-xs font-semibold text-corporativo-600 hover:underline"
              >
                Ver todas las categorías
              </button>
            )}
          </div>

          <div className="panel-scroll -mx-4 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0 lg:grid-cols-10">
            {catalogo.categoriasDisponibles.map((cat) => {
              const seleccionada = categoriaId === cat.categoriaId;
              return (
                <button
                  key={cat.categoriaId}
                  type="button"
                  onClick={() => {
                    setCategoriaId(seleccionada ? undefined : cat.categoriaId);
                    setPagina(1);
                  }}
                  className={`group flex w-28 shrink-0 flex-col overflow-hidden rounded-xl border text-left transition-all sm:w-auto ${
                    seleccionada
                      ? 'border-corporativo-600 bg-corporativo-50/60 ring-1 ring-corporativo-600'
                      : 'border-borde bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-slate-50">
                    <img
                      src={cat.imagenUrl}
                      alt={cat.nombre}
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-2">
                    <p className="truncate text-xs font-semibold text-tinta-principal">{cat.nombre}</p>
                    <p className="cifra-tabular text-[11px] text-tinta-suave">{cat.cantidadProductos} SKU</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Barra de búsqueda y filtros del catálogo */}
      <section id="catalogo-productos" className="rounded-xl border border-borde bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                setPagina(1);
              }}
              placeholder="Buscar producto, marca, material o SKU..."
              className="min-h-[44px] w-full rounded-lg border border-borde bg-white pl-9 pr-3 text-sm text-tinta-principal"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              aria-label="Filtrar por precio máximo"
              value={precioMax ?? ''}
              onChange={(e) => {
                setPrecioMax(e.target.value ? Number(e.target.value) : undefined);
                setPagina(1);
              }}
              className="min-h-[44px] w-full rounded-lg border border-borde bg-white px-3 text-sm text-tinta-principal"
            >
              <option value="">Cualquier precio</option>
              <option value="600">Hasta USD $600</option>
              <option value="800">Hasta USD $800</option>
              <option value="1000">Hasta USD $1,000</option>
            </select>
          </div>

          <div className="lg:col-span-3">
            <div className="relative">
              <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                aria-label="Ordenar productos"
                value={ordenarPor}
                onChange={(e) => {
                  setOrdenarPor(e.target.value as ConsultaCatalogo['ordenarPor']);
                  setPagina(1);
                }}
                className="min-h-[44px] w-full rounded-lg border border-borde bg-white pl-9 pr-3 text-sm text-tinta-principal"
              >
                <option value="mas_vendidos">Más vendidos</option>
                <option value="precio_asc">Precio: menor a mayor</option>
                <option value="precio_desc">Precio: mayor a menor</option>
                <option value="margen_desc">Mayor rentabilidad</option>
                <option value="nombre_asc">Nombre (A-Z)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end text-xs text-tinta-suave lg:col-span-1">
            {catalogo && (
              <span className="cifra-tabular whitespace-nowrap font-medium">
                {formatearEntero(catalogo.totalProductos)} prod.
              </span>
            )}
          </div>
        </div>
      </section>

      {error && <EstadoError mensaje={error} alReintentar={cargarCatalogo} />}
      {cargando && !catalogo && <EsqueletoTablero />}

      {catalogo && catalogo.productos.length === 0 && (
        <EstadoVacio
          titulo="No encontramos productos con esos filtros"
          descripcion="Prueba quitando el tope de precio o cambiando la búsqueda."
          alLimpiar={() => {
            setBusqueda('');
            setCategoriaId(undefined);
            setPrecioMax(undefined);
            setPagina(1);
          }}
        />
      )}

      {/* Grilla de productos */}
      {catalogo && catalogo.productos.length > 0 && (
        <>
          <section
            aria-label="Listado de productos"
            className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {catalogo.productos.map((prod) => {
              const recienAgregado = agregadoReciente === prod.productoId;
              return (
                <article
                  key={prod.productoId}
                  className="flex flex-col overflow-hidden rounded-2xl border border-borde bg-white shadow-editorial transition-all duration-200 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-editorial-hover"
                >
                  <button
                    type="button"
                    onClick={() => void abrirDetalle(prod.productoId)}
                    className="group relative aspect-[4/3] w-full overflow-hidden bg-slate-50 text-left"
                  >
                    <img
                      src={prod.imagenUrl}
                      alt={prod.nombreProducto}
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-tinta-principal shadow-sm">
                      {prod.nombreCategoria}
                    </span>
                    <span className="cifra-tabular absolute bottom-2.5 right-2.5 rounded-md bg-slate-900/75 px-2 py-0.5 text-[11px] font-medium text-white">
                      {formatearEntero(prod.unidadesVendidasHistoricas)} vend.
                    </span>
                  </button>

                  <div className="flex flex-1 flex-col p-4">
                    <p className="truncate text-[11px] font-medium text-tinta-suave">
                      {prod.marca} · SKU {prod.codigoSku}
                    </p>
                    <h3 className="mt-1 line-clamp-2 text-sm font-bold leading-snug text-tinta-principal">
                      {prod.nombreProducto}
                    </h3>
                    <p className="mt-1 text-xs text-tinta-secundaria">
                      {prod.material} · Color {prod.color}
                    </p>

                    <div className="mt-auto pt-4">
                      <div className="flex items-baseline justify-between">
                        <span className="cifra-tabular text-lg font-bold text-tinta-principal">
                          {formatearUsdExacto(prod.precioVenta)}
                        </span>
                        <span className="text-[11px] font-medium text-emerald-700">Disponible</span>
                      </div>

                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => manejarAgregar(prod)}
                          className={`inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-all active:scale-[0.98] ${
                            recienAgregado
                              ? 'bg-emerald-600 text-white'
                              : 'bg-corporativo-600 text-white hover:bg-corporativo-700'
                          }`}
                        >
                          {recienAgregado ? (
                            <>
                              <Check className="h-4 w-4" />
                              Agregado
                            </>
                          ) : (
                            <>
                              <Plus className="h-4 w-4" />
                              Agregar
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => void abrirDetalle(prod.productoId)}
                          aria-label={`Ver ficha de ${prod.nombreProducto}`}
                          className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-borde bg-slate-50 px-3 text-tinta-secundaria hover:bg-slate-100 hover:text-tinta-principal"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>

          {/* Paginación */}
          {catalogo.totalPaginas > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-borde bg-white px-4 py-3">
              <button
                type="button"
                disabled={catalogo.pagina <= 1}
                onClick={() => setPagina((p) => Math.max(1, p - 1))}
                className="min-h-[42px] rounded-lg border border-borde px-4 text-xs font-semibold text-tinta-principal hover:bg-slate-50 disabled:opacity-40"
              >
                Anterior
              </button>
              <span className="cifra-tabular text-xs font-medium text-tinta-secundaria">
                Página {catalogo.pagina} de {catalogo.totalPaginas} ({formatearEntero(catalogo.totalProductos)} productos)
              </span>
              <button
                type="button"
                disabled={catalogo.pagina >= catalogo.totalPaginas}
                onClick={() => setPagina((p) => Math.min(catalogo.totalPaginas, p + 1))}
                className="min-h-[42px] rounded-lg border border-borde px-4 text-xs font-semibold text-tinta-principal hover:bg-slate-50 disabled:opacity-40"
              >
                Siguiente
              </button>
            </div>
          )}
        </>
      )}

      {/* Panel lateral de Ficha de Producto */}
      {(detalleAbierto || cargandoDetalle) && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Ficha de producto">
          <div className="fixed inset-0 bg-slate-900/45" onClick={() => setDetalleAbierto(null)} />
          <div className="panel-scroll relative z-10 flex h-full w-full max-w-lg flex-col overflow-y-auto bg-white shadow-2xl safe-area-top safe-area-bottom">
            <div className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-borde bg-white px-5">
              <h2 className="text-base font-bold text-tinta-principal">Ficha de Producto</h2>
              <button
                type="button"
                onClick={() => setDetalleAbierto(null)}
                aria-label="Cerrar ficha"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-tinta-secundaria hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {detalleAbierto && (
              <div className="space-y-5 p-5">
                <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-borde bg-slate-50">
                  <img
                    src={detalleAbierto.producto.imagenUrl}
                    alt={detalleAbierto.producto.nombreProducto}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div>
                  <p className="text-xs font-semibold text-corporativo-600">
                    {detalleAbierto.producto.nombreCategoria} · {detalleAbierto.producto.marca}
                  </p>
                  <h3 className="mt-1 text-xl font-bold text-tinta-principal">
                    {detalleAbierto.producto.nombreProducto}
                  </h3>
                  <p className="cifra-tabular mt-2 text-2xl font-bold text-tinta-principal">
                    {formatearUsdExacto(detalleAbierto.producto.precioVenta)}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-xl border border-borde bg-slate-50/70 p-4 text-xs">
                  <div>
                    <span className="text-tinta-suave">Código SKU</span>
                    <p className="font-mono font-semibold text-tinta-principal">{detalleAbierto.producto.codigoSku}</p>
                  </div>
                  <div>
                    <span className="text-tinta-suave">Proveedor</span>
                    <p className="font-semibold text-tinta-principal">{detalleAbierto.producto.nombreProveedor}</p>
                  </div>
                  <div>
                    <span className="text-tinta-suave">Material / Color</span>
                    <p className="font-semibold text-tinta-principal">
                      {detalleAbierto.producto.material} · {detalleAbierto.producto.color}
                    </p>
                  </div>
                  <div>
                    <span className="text-tinta-suave">Peso / Nivel Reposición</span>
                    <p className="cifra-tabular font-semibold text-tinta-principal">
                      {detalleAbierto.producto.pesoKg} kg · Mín. {detalleAbierto.producto.nivelReposicion} u.
                    </p>
                  </div>
                  <div>
                    <span className="text-tinta-suave">Ventas Históricas</span>
                    <p className="cifra-tabular font-semibold text-tinta-principal">
                      {formatearEntero(detalleAbierto.producto.unidadesVendidasHistoricas)} unidades
                    </p>
                  </div>
                  <div>
                    <span className="text-tinta-suave">Margen Comercial</span>
                    <p className="cifra-tabular font-semibold text-emerald-700">
                      {detalleAbierto.producto.margenPct}%
                    </p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      agregarProducto(detalleAbierto.producto, 1);
                      setDetalleAbierto(null);
                      abrirDrawer();
                    }}
                    className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg bg-corporativo-600 px-4 text-sm font-semibold text-white hover:bg-corporativo-700"
                  >
                    <Plus className="h-4 w-4" />
                    Agregar y ver carrito
                  </button>
                </div>

                {detalleAbierto.relacionados.length > 0 && (
                  <div className="border-t border-borde pt-4">
                    <h4 className="mb-3 text-sm font-bold text-tinta-principal">
                      Productos relacionados en {detalleAbierto.producto.nombreCategoria}
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                      {detalleAbierto.relacionados.map((rel) => (
                        <button
                          key={rel.productoId}
                          type="button"
                          onClick={() => void abrirDetalle(rel.productoId)}
                          className="rounded-lg border border-borde p-2.5 text-left hover:bg-slate-50"
                        >
                          <p className="truncate text-xs font-semibold text-tinta-principal">{rel.nombreProducto}</p>
                          <p className="cifra-tabular mt-1 text-xs font-bold text-corporativo-700">
                            {formatearUsdExacto(rel.precioVenta)}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
