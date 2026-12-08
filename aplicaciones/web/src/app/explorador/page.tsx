'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  ConsultaExplorador,
  FiltrosGlobales,
  RespuestaExplorador,
} from '@elite-retail/compartido';
import { Download, Search } from 'lucide-react';
import { apiBi } from '@/servicios/api-bi.servicio';
import { BarraFiltrosBi } from '@/componentes/comun/barra-filtros-bi.componente';
import { EsqueletoTablero, EstadoError, EstadoVacio } from '@/componentes/comun/estados-ui.componente';
import {
  formatearEntero,
  formatearPorcentaje,
  formatearUsdCompacto,
  formatearUsdExacto,
} from '@/utilidades/formatos.util';

export default function PaginaExploradorOlap() {
  const [filtros, setFiltros] = useState<FiltrosGlobales>({});
  const [agruparPor, setAgruparPor] = useState<ConsultaExplorador['agruparPor']>('tienda');
  const [ordenarPor, setOrdenarPor] = useState<ConsultaExplorador['ordenarPor']>('ingresos');
  const [direccion, setDireccion] = useState<ConsultaExplorador['direccion']>('desc');
  const [busqueda, setBusqueda] = useState('');
  const [pagina, setPagina] = useState(1);

  const [datos, setDatos] = useState<RespuestaExplorador | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const parametrosConsulta: Partial<ConsultaExplorador> = {
    ...filtros,
    agruparPor,
    ordenarPor,
    direccion,
    busqueda: busqueda.trim() || undefined,
    pagina,
    limite: 15,
  };

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const res = await apiBi.consultarExplorador({
        ...filtros,
        agruparPor,
        ordenarPor,
        direccion,
        busqueda: busqueda.trim() || undefined,
        pagina,
        limite: 15,
      });
      setDatos(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al consultar explorador OLAP');
    } finally {
      setCargando(false);
    }
  }, [filtros, agruparPor, ordenarPor, direccion, busqueda, pagina]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-tinta-principal sm:text-2xl">
            Explorador Dinámico de Datos
          </h2>
          <p className="mt-1 text-sm text-tinta-secundaria">
            Cruce multidimensional por sucursal, categoría, región, formato, método de pago o lealtad con búsqueda instantánea y exportación directa.
          </p>
        </div>
        <a
          href={apiBi.obtenerUrlExportacionCsv(parametrosConsulta)}
          download
          className="inline-flex min-h-[44px] items-center justify-center gap-2 self-start rounded-lg bg-corporativo-600 px-4 text-sm font-semibold text-white transition-transform hover:bg-corporativo-700 active:scale-[0.98] sm:self-auto"
        >
          <Download className="h-4 w-4" />
          Exportar CSV
        </a>
      </div>

      <BarraFiltrosBi
        filtros={filtros}
        alCambiar={(f) => {
          setFiltros(f);
          setPagina(1);
        }}
      />

      {/* Controles de dimensión y ordenamiento */}
      <section className="rounded-xl border border-borde bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex flex-col gap-1 text-xs font-medium text-tinta-secundaria">
            <span>Agrupar tabla por</span>
            <select
              value={agruparPor}
              onChange={(e) => {
                setAgruparPor(e.target.value as ConsultaExplorador['agruparPor']);
                setPagina(1);
              }}
              className="min-h-[44px] rounded-lg border border-borde bg-white px-3 text-sm text-tinta-principal"
            >
              <option value="tienda">Tienda (20 locales)</option>
              <option value="categoria">Categoría de Producto</option>
              <option value="mes">Mes del Año 2025</option>
              <option value="region">Región Geográfica</option>
              <option value="formato_tienda">Formato de Tienda</option>
              <option value="metodo_pago">Método de Pago</option>
              <option value="nivel_lealtad">Nivel de Lealtad</option>
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-tinta-secundaria">
            <span>Ordenar por métrica</span>
            <select
              value={ordenarPor}
              onChange={(e) => setOrdenarPor(e.target.value as ConsultaExplorador['ordenarPor'])}
              className="min-h-[44px] rounded-lg border border-borde bg-white px-3 text-sm text-tinta-principal"
            >
              <option value="ingresos">Ingresos Brutos</option>
              <option value="utilidad">Utilidad Bruta</option>
              <option value="margen_pct">Margen Bruto (%)</option>
              <option value="unidades">Unidades Vendidas</option>
              <option value="transacciones">Transacciones</option>
              <option value="ticket_promedio">Ticket Promedio</option>
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-tinta-secundaria">
            <span>Sentido</span>
            <select
              value={direccion}
              onChange={(e) => setDireccion(e.target.value as ConsultaExplorador['direccion'])}
              className="min-h-[44px] rounded-lg border border-borde bg-white px-3 text-sm text-tinta-principal"
            >
              <option value="desc">Mayor a menor</option>
              <option value="asc">Menor a mayor</option>
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-tinta-secundaria">
            <span>Buscar en resultados</span>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={busqueda}
                onChange={(e) => {
                  setBusqueda(e.target.value);
                  setPagina(1);
                }}
                placeholder="Ej. Norte, Electrónica..."
                className="min-h-[44px] w-full rounded-lg border border-borde bg-white pl-9 pr-3 text-sm text-tinta-principal"
              />
            </div>
          </label>
        </div>
      </section>

      {error && <EstadoError mensaje={error} alReintentar={cargar} />}
      {cargando && !datos && <EsqueletoTablero />}

      {datos && datos.filas.length === 0 && (
        <EstadoVacio
          titulo="No hay resultados con los filtros seleccionados"
          descripcion="Intenta limpiar el texto de búsqueda o ampliar el rango de meses, región o categoría."
          alLimpiar={() => {
            setFiltros({});
            setBusqueda('');
            setPagina(1);
          }}
        />
      )}

      {datos && datos.filas.length > 0 && (
        <section className="rounded-xl border border-borde bg-white p-5 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-tinta-suave">
            <span>
              Mostrando <strong className="text-tinta-principal">{datos.filas.length}</strong> de{' '}
              <strong className="text-tinta-principal">{datos.totalFilas}</strong> agrupaciones
            </span>
            <span className="cifra-tabular">Tiempo de consulta: {datos.tiempoConsultaMs} ms</span>
          </div>

          <div className="panel-scroll overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-borde text-xs font-semibold text-tinta-suave">
                  <th className="py-2.5 pr-3">Dimensión</th>
                  <th className="px-3 py-2.5 text-right">Transacciones</th>
                  <th className="px-3 py-2.5 text-right">Unidades</th>
                  <th className="px-3 py-2.5 text-right">Ingresos (USD)</th>
                  <th className="px-3 py-2.5 text-right">Utilidad Bruta</th>
                  <th className="px-3 py-2.5 text-right">Margen</th>
                  <th className="px-3 py-2.5 text-right">Ticket Prom.</th>
                  <th className="pl-3 py-2.5 text-right">Part.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {datos.filas.map((f) => (
                  <tr key={f.clave} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3">
                      <p className="font-medium text-tinta-principal">{f.etiqueta}</p>
                      <p className="text-[11px] text-tinta-suave">{f.subtitulo}</p>
                    </td>
                    <td className="cifra-tabular px-3 py-2.5 text-right text-xs">{formatearEntero(f.transacciones)}</td>
                    <td className="cifra-tabular px-3 py-2.5 text-right text-xs">{formatearEntero(f.unidades)}</td>
                    <td className="cifra-tabular px-3 py-2.5 text-right text-xs font-semibold text-tinta-principal">
                      {formatearUsdCompacto(f.ingresos)}
                    </td>
                    <td className="cifra-tabular px-3 py-2.5 text-right text-xs font-medium text-emerald-700">
                      {formatearUsdCompacto(f.utilidadBruta)}
                    </td>
                    <td className="cifra-tabular px-3 py-2.5 text-right text-xs">{formatearPorcentaje(f.margenPct, 1)}</td>
                    <td className="cifra-tabular px-3 py-2.5 text-right text-xs">{formatearUsdExacto(f.ticketPromedio)}</td>
                    <td className="cifra-tabular pl-3 py-2.5 text-right text-xs font-semibold text-corporativo-700">
                      {formatearPorcentaje(f.participacionPct, 1)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-borde bg-slate-50/80 font-semibold text-tinta-principal">
                  <td className="py-3 pr-3 text-xs">Total Selección</td>
                  <td className="cifra-tabular px-3 py-3 text-right text-xs">
                    {formatearEntero(datos.totalesGenerales.transacciones)}
                  </td>
                  <td className="cifra-tabular px-3 py-3 text-right text-xs">
                    {formatearEntero(datos.totalesGenerales.unidades)}
                  </td>
                  <td className="cifra-tabular px-3 py-3 text-right text-xs">
                    {formatearUsdCompacto(datos.totalesGenerales.ingresos)}
                  </td>
                  <td className="cifra-tabular px-3 py-3 text-right text-xs text-emerald-700">
                    {formatearUsdCompacto(datos.totalesGenerales.utilidadBruta)}
                  </td>
                  <td className="cifra-tabular px-3 py-3 text-right text-xs">
                    {formatearPorcentaje(datos.totalesGenerales.margenPct, 1)}
                  </td>
                  <td className="px-3 py-3 text-right text-xs">—</td>
                  <td className="cifra-tabular pl-3 py-3 text-right text-xs">100.0%</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {datos.totalPaginas > 1 && (
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
              <button
                type="button"
                disabled={datos.pagina <= 1}
                onClick={() => setPagina((p) => Math.max(1, p - 1))}
                className="min-h-[40px] rounded-lg border border-borde px-3.5 text-xs font-medium text-tinta-principal disabled:opacity-40"
              >
                Anterior
              </button>
              <span className="cifra-tabular text-xs text-tinta-secundaria">
                Página {datos.pagina} de {datos.totalPaginas}
              </span>
              <button
                type="button"
                disabled={datos.pagina >= datos.totalPaginas}
                onClick={() => setPagina((p) => Math.min(datos.totalPaginas, p + 1))}
                className="min-h-[40px] rounded-lg border border-borde px-3.5 text-xs font-medium text-tinta-principal disabled:opacity-40"
              >
                Siguiente
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
