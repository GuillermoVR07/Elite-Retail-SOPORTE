'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CATALOGO_KPIS, FiltrosGlobales, RespuestaResumenEjecutivo } from '@elite-retail/compartido';
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  FileText,
} from 'lucide-react';
import Link from 'next/link';
import { apiBi } from '@/servicios/api-bi.servicio';
import { BarraFiltrosBi } from '@/componentes/comun/barra-filtros-bi.componente';
import { AyudaContextual } from '@/componentes/comun/ayuda-contextual.componente';
import { EsqueletoTablero, EstadoError } from '@/componentes/comun/estados-ui.componente';
import {
  formatearEntero,
  formatearPorcentaje,
  formatearUsdCompacto,
  formatearUsdExacto,
} from '@/utilidades/formatos.util';

const COLORES_PAGO = ['#C2410C', '#0F766E', '#B45309', '#44403C'];

export default function PaginaDashboardEjecutivo() {
  const [filtros, setFiltros] = useState<FiltrosGlobales>({});
  const [datos, setDatos] = useState<RespuestaResumenEjecutivo | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const res = await apiBi.obtenerResumenEjecutivo(filtros);
      setDatos(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error inesperado');
    } finally {
      setCargando(false);
    }
  }, [filtros]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const kpiIngresos = CATALOGO_KPIS[0];
  const kpiUtilidad = CATALOGO_KPIS[1];
  const kpiTicket = CATALOGO_KPIS[3];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-tinta-principal sm:text-2xl">
            Dashboard Ejecutivo — Elite Retail
          </h2>
          <p className="mt-1 text-sm text-tinta-secundaria">
            Indicadores clave de desempeño, evolución comercial, rentabilidad por categoría y medios de pago actualizados en tiempo real.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {datos && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-borde bg-white px-3 py-1.5 text-xs text-tinta-suave">
              <Clock className="h-3.5 w-3.5 text-emerald-600" />
              <span className="cifra-tabular">{datos.tiempoConsultaMs} ms</span>
            </span>
          )}
          <a
            href={apiBi.obtenerUrlDescargaReporte('maestro', 'pdf', filtros)}
            download
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-corporativo-600 px-3.5 text-xs font-semibold text-white transition-transform hover:bg-corporativo-700 active:scale-[0.98]"
          >
            <FileText className="h-4 w-4" />
            Informe PDF
          </a>
          <a
            href={apiBi.obtenerUrlDescargaReporte('maestro', 'xlsx', filtros)}
            download
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Excel (.xlsx)
          </a>
        </div>
      </div>

      <BarraFiltrosBi filtros={filtros} alCambiar={setFiltros} />

      {error && <EstadoError mensaje={error} alReintentar={cargar} />}
      {cargando && !datos && <EsqueletoTablero />}

      {datos && (
        <>
          {/* Franja de indicadores ejecutivos principales */}
          <section
            aria-label="Indicadores clave de desempeño"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <article className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-tinta-secundaria">Ingresos Brutos</span>
                <AyudaContextual
                  titulo={kpiIngresos.nombre}
                  descripcion={kpiIngresos.descripcionSimple}
                  formula={kpiIngresos.formula}
                />
              </div>
              <p className="cifra-tabular mt-2 text-2xl font-bold tracking-tight text-tinta-principal sm:text-3xl">
                {formatearUsdCompacto(datos.kpis.ingresosTotales)}
              </p>
              <p className="cifra-tabular mt-1.5 text-xs text-tinta-suave">
                {formatearEntero(datos.kpis.totalUnidades)} unidades · COGS {formatearUsdCompacto(datos.kpis.costoVentas)}
              </p>
            </article>

            <article className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-tinta-secundaria">Utilidad Bruta y Margen</span>
                <AyudaContextual
                  titulo={kpiUtilidad.nombre}
                  descripcion={kpiUtilidad.descripcionSimple}
                  formula={kpiUtilidad.formula}
                />
              </div>
              <p className="cifra-tabular mt-2 text-2xl font-bold tracking-tight text-tinta-principal sm:text-3xl">
                {formatearUsdCompacto(datos.kpis.utilidadBruta)}
              </p>
              <p className="cifra-tabular mt-1.5 text-xs font-medium text-emerald-700">
                Margen bruto: {formatearPorcentaje(datos.kpis.margenBrutoPct)}
              </p>
            </article>

            <article className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-tinta-secundaria">Ticket Promedio</span>
                <AyudaContextual
                  titulo={kpiTicket.nombre}
                  descripcion={kpiTicket.descripcionSimple}
                  formula={kpiTicket.formula}
                />
              </div>
              <p className="cifra-tabular mt-2 text-2xl font-bold tracking-tight text-tinta-principal sm:text-3xl">
                {formatearUsdExacto(datos.kpis.ticketPromedio)}
              </p>
              <p className="cifra-tabular mt-1.5 text-xs text-tinta-suave">
                {formatearEntero(datos.kpis.totalTransacciones)} transacciones registradas
              </p>
            </article>

            <article className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-tinta-secundaria">Cartera Activa y Catálogo</span>
                <AyudaContextual
                  titulo="Cobertura de clientes y catálogo"
                  descripcion="Clientes únicos activos y proporción de ventas históricas asociadas a SKU descontinuados."
                />
              </div>
              <p className="cifra-tabular mt-2 text-2xl font-bold tracking-tight text-tinta-principal sm:text-3xl">
                {formatearEntero(datos.kpis.clientesUnicos)}
              </p>
              <p className="cifra-tabular mt-1.5 text-xs text-amber-700">
                {formatearPorcentaje(datos.kpis.ventasProductosDescontinuadosPct)} en SKU descontinuados
              </p>
            </article>
          </section>

          {/* Fila 1 de gráficos: Evolución Mensual + Medios de Pago (Donut) */}
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <div className="rounded-xl border border-borde bg-white p-5 shadow-sm xl:col-span-2">
              <div className="mb-4">
                <h3 className="text-base font-semibold text-tinta-principal">
                  Evolución Mensual de Ingresos y Utilidad Bruta
                </h3>
                <p className="text-xs text-tinta-suave">
                  Comparativo mensual en USD según los filtros activos
                </p>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={datos.serieMensual} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                    <XAxis
                      dataKey="nombreMes"
                      tick={{ fontSize: 11, fill: '#57534E' }}
                      tickFormatter={(v: string) => v.slice(0, 3)}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#57534E' }}
                      tickFormatter={(v: number) => formatearUsdCompacto(v)}
                      width={64}
                    />
                    <Tooltip
                      formatter={(val: number, name: string) => [
                        formatearUsdCompacto(val),
                        name === 'ingresos' ? 'Ingresos Brutos' : 'Utilidad Bruta',
                      ]}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E7E5E4',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: '12px' }}
                      formatter={(val: string) => (val === 'ingresos' ? 'Ingresos Brutos' : 'Utilidad Bruta')}
                    />
                    <Area
                      type="monotone"
                      dataKey="ingresos"
                      stroke="#C2410C"
                      strokeWidth={2.2}
                      fill="#FFEDD5"
                      fillOpacity={0.7}
                    />
                    <Area
                      type="monotone"
                      dataKey="utilidadBruta"
                      stroke="#0F766E"
                      strokeWidth={2.2}
                      fill="#CCFBF1"
                      fillOpacity={0.65}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <h3 className="text-base font-semibold text-tinta-principal">Distribución de Medios de Pago</h3>
              <p className="mb-3 text-xs text-tinta-suave">Participación de facturación por método de cobro</p>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={datos.porMetodoPago}
                      dataKey="ingresos"
                      nameKey="etiqueta"
                      innerRadius={52}
                      outerRadius={80}
                      paddingAngle={3}
                    >
                      {datos.porMetodoPago.map((entry, idx) => (
                        <Cell key={entry.clave} fill={COLORES_PAGO[idx % COLORES_PAGO.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val: number) => formatearUsdCompacto(val)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 space-y-1.5">
                {datos.porMetodoPago.map((m, idx) => (
                  <div key={m.clave} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-tinta-secundaria">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: COLORES_PAGO[idx % COLORES_PAGO.length] }}
                      />
                      {m.etiqueta}
                    </span>
                    <span className="cifra-tabular font-semibold text-tinta-principal">
                      {formatearPorcentaje(m.participacionPct, 1)} · {formatearUsdCompacto(m.ingresos)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Fila 2 de gráficos: Top 10 Categorías (Ingresos vs Utilidad) + Regiones */}
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <div className="rounded-xl border border-borde bg-white p-5 shadow-sm xl:col-span-2">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-tinta-principal">
                    Top 10 Categorías — Ingresos vs Utilidad Bruta
                  </h3>
                  <p className="text-xs text-tinta-suave">
                    Contribución comercial y rentabilidad de cada línea de producto
                  </p>
                </div>
                <Link
                  href="/reportes"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-corporativo-600 hover:underline"
                >
                  Centro de Reportes
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={datos.topCategorias} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                    <XAxis
                      dataKey="etiqueta"
                      tick={{ fontSize: 11, fill: '#57534E' }}
                      interval={0}
                      angle={-18}
                      textAnchor="end"
                      height={54}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#57534E' }}
                      tickFormatter={(v: number) => formatearUsdCompacto(v)}
                      width={64}
                    />
                    <Tooltip
                      formatter={(val: number, name: string) => [
                        formatearUsdCompacto(val),
                        name === 'ingresos' ? 'Ingresos' : 'Utilidad Bruta',
                      ]}
                      contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E7E5E4', borderRadius: '10px', fontSize: '12px' }}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: '12px' }}
                      formatter={(val: string) => (val === 'ingresos' ? 'Ingresos Brutos' : 'Utilidad Bruta')}
                    />
                    <Bar dataKey="ingresos" fill="#C2410C" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="utilidadBruta" fill="#0F766E" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <h3 className="text-base font-semibold text-tinta-principal">Ingresos por Región</h3>
              <p className="mb-4 text-xs text-tinta-suave">Desempeño comercial en las 5 regiones</p>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={datos.porRegion}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 8, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" horizontal={false} />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 11, fill: '#57534E' }}
                      tickFormatter={(v: number) => formatearUsdCompacto(v)}
                    />
                    <YAxis
                      type="category"
                      dataKey="etiqueta"
                      tick={{ fontSize: 12, fill: '#1C1917' }}
                      width={68}
                    />
                    <Tooltip
                      formatter={(val: number) => [formatearUsdCompacto(val), 'Ingresos']}
                      contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E7E5E4', borderRadius: '10px', fontSize: '12px' }}
                    />
                    <Bar dataKey="ingresos" fill="#C2410C" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Formatos y ranking de productividad por tienda */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <h3 className="text-base font-semibold text-tinta-principal">Participación por Formato</h3>
              <p className="mb-4 text-xs text-tinta-suave">Supermercado, Tienda Express y Bodega Online</p>
              <div className="divide-y divide-slate-100">
                {datos.porFormato.map((f) => (
                  <div key={f.clave} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-tinta-principal">{f.etiqueta}</span>
                      <span className="cifra-tabular font-semibold text-corporativo-700">
                        {formatearPorcentaje(f.participacionPct, 1)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-corporativo-600"
                        style={{ width: `${Math.min(100, f.participacionPct)}%` }}
                      />
                    </div>
                    <div className="cifra-tabular mt-1 flex justify-between text-xs text-tinta-suave">
                      <span>{formatearUsdCompacto(f.ingresos)}</span>
                      <span>Margen {formatearPorcentaje(f.margenPct, 1)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-borde bg-white p-5 shadow-sm lg:col-span-2">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-tinta-principal">
                    Sucursales Líderes en Productividad Espacial (USD / ft²)
                  </h3>
                  <p className="text-xs text-tinta-suave">
                    Ordenadas por ingresos generados por cada pie cuadrado disponible
                  </p>
                </div>
                <Link
                  href="/finanzas-marketing"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-corporativo-600 hover:underline"
                >
                  Ver análisis financiero completo
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="panel-scroll overflow-x-auto">
                <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-borde text-xs font-semibold text-tinta-suave">
                      <th className="py-2.5 pr-3">Sucursal</th>
                      <th className="px-3 py-2.5">Formato</th>
                      <th className="px-3 py-2.5 text-right">Superficie</th>
                      <th className="px-3 py-2.5 text-right">Ingresos</th>
                      <th className="pl-3 py-2.5 text-right">USD / ft²</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {datos.topTiendas.map((t) => (
                      <tr key={t.tiendaId} className="hover:bg-slate-50/70">
                        <td className="py-2.5 pr-3 font-medium text-tinta-principal">
                          {t.nombreTienda}
                          <span className="ml-2 text-xs font-normal text-tinta-suave">({t.region})</span>
                        </td>
                        <td className="px-3 py-2.5 text-xs text-tinta-secundaria">{t.formato}</td>
                        <td className="cifra-tabular px-3 py-2.5 text-right text-xs text-tinta-secundaria">
                          {formatearEntero(t.superficieFt2)} ft²
                        </td>
                        <td className="cifra-tabular px-3 py-2.5 text-right font-medium text-tinta-principal">
                          {formatearUsdCompacto(t.ingresos)}
                        </td>
                        <td className="cifra-tabular pl-3 py-2.5 text-right font-semibold text-emerald-700">
                          {formatearUsdExacto(t.ingresosPorFt2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* Recomendaciones ejecutivas accionables */}
          <section className="rounded-xl border border-borde bg-white p-5 shadow-sm">
            <div className="mb-4">
              <h3 className="text-base font-semibold text-tinta-principal">
                Recomendaciones Estratégicas de Dirección
              </h3>
              <p className="text-xs text-tinta-suave">
                Iniciativas prioritarias generadas automáticamente a partir del comportamiento comercial y financiero actual
              </p>
            </div>
            <div className="divide-y divide-slate-100">
              {datos.recomendaciones.map((rec) => (
                <div key={rec.id} className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0 md:flex-row md:items-start md:justify-between">
                  <div className="max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-corporativo-600" strokeWidth={1.75} />
                      <h4 className="text-sm font-semibold text-tinta-principal">{rec.titulo}</h4>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-tinta-secundaria">
                        {rec.area} · Prioridad {rec.prioridad}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-tinta-secundaria">{rec.diagnostico}</p>
                    <p className="mt-1 text-xs font-medium text-tinta-principal">
                      Acción recomendada: <span className="font-normal text-tinta-secundaria">{rec.accionRecomendada}</span>
                    </p>
                  </div>
                  <div className="shrink-0 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-900 md:max-w-xs">
                    <span className="font-semibold">Impacto esperado:</span> {rec.impactoEstimado}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
