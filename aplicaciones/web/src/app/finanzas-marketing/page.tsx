'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FiltrosGlobales, RespuestaFinanzas, RespuestaMarketing } from '@elite-retail/compartido';
import clsx from 'clsx';
import { Briefcase, CheckCircle2, Users } from 'lucide-react';
import { apiBi } from '@/servicios/api-bi.servicio';
import { BarraFiltrosBi } from '@/componentes/comun/barra-filtros-bi.componente';
import { EsqueletoTablero, EstadoError } from '@/componentes/comun/estados-ui.componente';
import {
  formatearEntero,
  formatearPorcentaje,
  formatearUsdCompacto,
  formatearUsdExacto,
} from '@/utilidades/formatos.util';

export default function PaginaFinanzasMarketing() {
  const [pestana, setPestana] = useState<'finanzas' | 'marketing'>('finanzas');
  const [filtros, setFiltros] = useState<FiltrosGlobales>({});
  const [finanzas, setFinanzas] = useState<RespuestaFinanzas | null>(null);
  const [marketing, setMarketing] = useState<RespuestaMarketing | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const [resFin, resMkt] = await Promise.all([
        apiBi.obtenerFinanzas(filtros),
        apiBi.obtenerMarketing(),
      ]);
      setFinanzas(resFin);
      setMarketing(resMkt);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar indicadores financieros y de clientes');
    } finally {
      setCargando(false);
    }
  }, [filtros]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-tinta-principal sm:text-3xl">
            Finanzas Corporativas y Cartera de Clientes
          </h2>
          <p className="mt-1 max-w-3xl text-sm text-tinta-secundaria">
            Rentabilidad consolidada (P&L), productividad por superficie, gestión de proveedores, segmentación RFM sobre 100,000 clientes y oportunidades comerciales.
          </p>
        </div>

        <div className="panel-scroll overflow-x-auto pb-1">
          <div
            role="tablist"
            aria-label="Vistas de Finanzas y Clientes"
            className="inline-flex min-w-max flex-nowrap items-center gap-1 rounded-xl border border-borde bg-white p-1.5 shadow-editorial"
          >
            <button
              type="button"
              role="tab"
              aria-selected={pestana === 'finanzas'}
              onClick={() => setPestana('finanzas')}
              className={clsx(
                'inline-flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-4 text-sm font-semibold transition-all active:scale-[0.98]',
                pestana === 'finanzas'
                  ? 'bg-corporativo-600 text-white shadow-sm'
                  : 'text-tinta-secundaria hover:bg-stone-100 hover:text-tinta-principal'
              )}
            >
              <Briefcase className="h-4 w-4 shrink-0" strokeWidth={1.85} />
              <span>Dirección Financiera</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={pestana === 'marketing'}
              onClick={() => setPestana('marketing')}
              className={clsx(
                'inline-flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-4 text-sm font-semibold transition-all active:scale-[0.98]',
                pestana === 'marketing'
                  ? 'bg-corporativo-600 text-white shadow-sm'
                  : 'text-tinta-secundaria hover:bg-stone-100 hover:text-tinta-principal'
              )}
            >
              <Users className="h-4 w-4 shrink-0" strokeWidth={1.85} />
              <span>Marketing y Clientes RFM</span>
            </button>
          </div>
        </div>
      </div>

      {pestana === 'finanzas' && <BarraFiltrosBi filtros={filtros} alCambiar={setFiltros} />}

      {error && <EstadoError mensaje={error} alReintentar={cargar} />}
      {cargando && !finanzas && <EsqueletoTablero />}

      {pestana === 'finanzas' && finanzas && (
        <div className="space-y-6">
          {/* P&L simplificado */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <article className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <span className="text-xs font-semibold text-tinta-secundaria">Ingresos Brutos</span>
              <p className="cifra-tabular mt-2 text-2xl font-bold text-tinta-principal">
                {formatearUsdCompacto(finanzas.estadoResultados.ingresosBrutos)}
              </p>
              <p className="cifra-tabular mt-1 text-xs text-tinta-suave">
                Catálogo activo: {formatearUsdCompacto(finanzas.estadoResultados.ingresosProductosActivos)}
              </p>
            </article>
            <article className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <span className="text-xs font-semibold text-tinta-secundaria">Costo de Ventas (COGS)</span>
              <p className="cifra-tabular mt-2 text-2xl font-bold text-tinta-principal">
                {formatearUsdCompacto(finanzas.estadoResultados.costoVentas)}
              </p>
              <p className="cifra-tabular mt-1 text-xs text-tinta-suave">
                Utilidad Bruta: {formatearUsdCompacto(finanzas.estadoResultados.utilidadBruta)}
              </p>
            </article>
            <article className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <span className="text-xs font-semibold text-tinta-secundaria">Utilidad Operativa (EBIT)</span>
              <p className="cifra-tabular mt-2 text-2xl font-bold text-emerald-700">
                {formatearUsdCompacto(finanzas.estadoResultados.utilidadOperativaEbit)}
              </p>
              <p className="cifra-tabular mt-1 text-xs text-emerald-700">
                Margen operativo: {formatearPorcentaje(finanzas.estadoResultados.margenOperativoPct)}
              </p>
            </article>
            <article className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <span className="text-xs font-semibold text-tinta-secundaria">Gastos Operativos (28%)</span>
              <p className="cifra-tabular mt-2 text-2xl font-bold text-tinta-principal">
                {formatearUsdCompacto(finanzas.estadoResultados.gastosOperativosEstimados)}
              </p>
              <p className="cifra-tabular mt-1 text-xs text-amber-700">
                SKU descontinuados: {formatearUsdCompacto(finanzas.estadoResultados.ingresosProductosDescontinuados)}
              </p>
            </article>
          </section>

          {/* Rentabilidad por categoría + Exposición a proveedores */}
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <div className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <h3 className="text-base font-semibold text-tinta-principal">
                Rentabilidad y ROI de Inventario por Categoría
              </h3>
              <p className="mb-4 text-xs text-tinta-suave">
                Utilidad generada por cada dólar invertido en costo de inventario (COGS)
              </p>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={finanzas.rentabilidadCategorias}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 16, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                    <XAxis type="number" unit="%" tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="categoria" width={118} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val: number) => [`${val}%`, 'ROI Inventario']} />
                    <Bar dataKey="roiInventario" fill="#0F766E" radius={[0, 5, 5, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <h3 className="text-base font-semibold text-tinta-principal">
                Capital de Trabajo y Plazos de Pago de Proveedores
              </h3>
              <p className="mb-4 text-xs text-tinta-suave">
                Exposición de los 100 proveedores según condiciones de crédito comercial
              </p>
              <div className="divide-y divide-slate-100">
                {finanzas.capitalTrabajoProveedores.map((p) => (
                  <div key={p.plazoPago} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-tinta-principal">{p.plazoPago}</span>
                      <span
                        className={clsx(
                          'rounded-full px-2.5 py-0.5 text-xs font-semibold',
                          p.riesgoLiquidez === 'Alto'
                            ? 'bg-red-50 text-red-700'
                            : p.riesgoLiquidez === 'Moderado'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-emerald-50 text-emerald-700'
                        )}
                      >
                        Riesgo liquidez: {p.riesgoLiquidez}
                      </span>
                    </div>
                    <div className="cifra-tabular mt-1.5 grid grid-cols-3 gap-2 text-xs text-tinta-secundaria">
                      <div>
                        <span className="block text-tinta-suave">Proveedores</span>
                        <strong className="text-tinta-principal">{p.cantidadProveedores}</strong>
                      </div>
                      <div>
                        <span className="block text-tinta-suave">Compras (COGS)</span>
                        <strong className="text-tinta-principal">{formatearUsdCompacto(p.costoComprasTotal)}</strong>
                      </div>
                      <div>
                        <span className="block text-tinta-suave">Peso COGS</span>
                        <strong className="text-tinta-principal">{formatearPorcentaje(p.participacionCogsPct, 1)}</strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Evaluación de alternativas de decisión financiera */}
          <section className="rounded-xl border border-borde bg-white p-5 shadow-sm">
            <h3 className="text-base font-semibold text-tinta-principal">
              Evaluación Financiera de Alternativas de Decisión
            </h3>
            <p className="mb-4 text-xs text-tinta-suave">
              Comparativa de retorno sobre inversión (ROI), periodo de recuperación (Payback) y nivel de riesgo
            </p>
            <div className="panel-scroll overflow-x-auto">
              <table className="w-full min-w-[740px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-borde text-xs font-semibold text-tinta-suave">
                    <th className="py-2.5 pr-3">Alternativa</th>
                    <th className="px-3 py-2.5 text-right">Inversión</th>
                    <th className="px-3 py-2.5 text-right">Beneficio Anual</th>
                    <th className="px-3 py-2.5 text-right">ROI</th>
                    <th className="px-3 py-2.5 text-right">Payback</th>
                    <th className="pl-3 py-2.5">Dictamen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {finanzas.alternativasDecision.map((a) => (
                    <tr key={a.codigo} className="align-top hover:bg-slate-50/70">
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-tinta-principal">
                          {a.codigo}: {a.nombre}
                        </p>
                        <p className="mt-0.5 text-xs text-tinta-secundaria">{a.justificacion}</p>
                      </td>
                      <td className="cifra-tabular px-3 py-3 text-right text-xs">{formatearUsdCompacto(a.inversionEstimadaUsd)}</td>
                      <td className="cifra-tabular px-3 py-3 text-right text-xs font-semibold text-emerald-700">
                        {formatearUsdCompacto(a.beneficioAnualEsperadoUsd)}
                      </td>
                      <td className="cifra-tabular px-3 py-3 text-right text-xs font-bold text-corporativo-700">
                        {a.roiPct}%
                      </td>
                      <td className="cifra-tabular px-3 py-3 text-right text-xs">{a.paybackMeses} meses</td>
                      <td className="pl-3 py-3">
                        {a.recomendada ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Recomendada
                          </span>
                        ) : (
                          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-tinta-secundaria">
                            Complementaria ({a.nivelRiesgo})
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Ranking completo de productividad por ft² de las 20 tiendas */}
          <section className="rounded-xl border border-borde bg-white p-5 shadow-sm">
            <h3 className="text-base font-semibold text-tinta-principal">
              Productividad Comercial de las 20 Tiendas (USD / ft²)
            </h3>
            <p className="mb-4 text-xs text-tinta-suave">
              Identificación de locales más eficientes y tiendas con superficie subutilizada
            </p>
            <div className="panel-scroll overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-borde text-xs font-semibold text-tinta-suave">
                    <th className="py-2.5 pr-3">Tienda</th>
                    <th className="px-3 py-2.5">Región</th>
                    <th className="px-3 py-2.5">Formato</th>
                    <th className="px-3 py-2.5 text-right">Superficie (ft²)</th>
                    <th className="px-3 py-2.5 text-right">Ingresos</th>
                    <th className="px-3 py-2.5 text-right">Ingresos / ft²</th>
                    <th className="pl-3 py-2.5 text-right">Utilidad / ft²</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {finanzas.productividadTiendas.map((t) => (
                    <tr key={t.tiendaId} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-3 font-medium text-tinta-principal">{t.nombreTienda}</td>
                      <td className="px-3 py-2.5 text-xs text-tinta-secundaria">{t.region}</td>
                      <td className="px-3 py-2.5 text-xs text-tinta-secundaria">{t.formato}</td>
                      <td className="cifra-tabular px-3 py-2.5 text-right text-xs">{formatearEntero(t.superficieFt2)}</td>
                      <td className="cifra-tabular px-3 py-2.5 text-right text-xs">{formatearUsdCompacto(t.ingresos)}</td>
                      <td className="cifra-tabular px-3 py-2.5 text-right text-xs font-medium">{formatearUsdExacto(t.ingresosPorFt2)}</td>
                      <td className="cifra-tabular pl-3 py-2.5 text-right text-xs font-semibold text-emerald-700">
                        {formatearUsdExacto(t.utilidadPorFt2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {pestana === 'marketing' && marketing && (
        <div className="space-y-6">
          {/* KPIs de Marketing */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <article className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <span className="text-xs font-semibold text-tinta-secundaria">Clientes Activos (2025)</span>
              <p className="cifra-tabular mt-2 text-2xl font-bold text-tinta-principal">
                {formatearEntero(marketing.kpisMarketing.clientesActivos)}
              </p>
              <p className="cifra-tabular mt-1 text-xs text-emerald-700">
                Activación: {formatearPorcentaje(marketing.kpisMarketing.tasaActivacionPct)}
              </p>
            </article>
            <article className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <span className="text-xs font-semibold text-tinta-secundaria">CLV Anual Promedio</span>
              <p className="cifra-tabular mt-2 text-2xl font-bold text-corporativo-700">
                {formatearUsdExacto(marketing.kpisMarketing.clvPromedioAnualUsd)}
              </p>
              <p className="mt-1 text-xs text-tinta-suave">Contribución bruta por cliente</p>
            </article>
            <article className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <span className="text-xs font-semibold text-tinta-secundaria">Frecuencia Anual Media</span>
              <p className="cifra-tabular mt-2 text-2xl font-bold text-tinta-principal">
                {marketing.kpisMarketing.frecuenciaPromedioAnual} compras
              </p>
              <p className="cifra-tabular mt-1 text-xs text-tinta-suave">
                Ticket: {formatearUsdExacto(marketing.kpisMarketing.ticketPromedioGlobal)}
              </p>
            </article>
            <article className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <span className="text-xs font-semibold text-tinta-secundaria">Segmento Alto Valor (RFM)</span>
              <p className="cifra-tabular mt-2 text-2xl font-bold text-emerald-700">
                {formatearPorcentaje(marketing.kpisMarketing.clientesAltoValorPct)}
              </p>
              <p className="mt-1 text-xs text-tinta-suave">Campeones + Clientes Leales</p>
            </article>
          </section>

          {/* Segmentación RFM */}
          <section className="rounded-xl border border-borde bg-white p-5 shadow-sm">
            <h3 className="text-base font-semibold text-tinta-principal">
              Segmentación Conductual RFM sobre 100,000 Clientes
            </h3>
            <p className="mb-4 text-xs text-tinta-suave">
              Clasificación por Recencia (días desde última compra), Frecuencia anual y Valor Monetario (quintiles exactos)
            </p>
            <div className="panel-scroll overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-borde text-xs font-semibold text-tinta-suave">
                    <th className="py-2.5 pr-3">Segmento RFM</th>
                    <th className="px-3 py-2.5 text-right">Clientes</th>
                    <th className="px-3 py-2.5 text-right">% Ingresos</th>
                    <th className="px-3 py-2.5 text-right">Frecuencia</th>
                    <th className="px-3 py-2.5 text-right">Recencia</th>
                    <th className="pl-3 py-2.5">Estrategia Comercial Sugerida</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {marketing.segmentacionRfm.map((s) => (
                    <tr key={s.segmento} className="align-top hover:bg-slate-50/70">
                      <td className="py-3 pr-3 font-semibold text-tinta-principal">
                        {s.segmento}
                        <span className="block text-[11px] font-normal text-tinta-suave">
                          {formatearPorcentaje(s.participacionClientesPct, 1)} de la base
                        </span>
                      </td>
                      <td className="cifra-tabular px-3 py-3 text-right text-xs font-medium">
                        {formatearEntero(s.clientes)}
                      </td>
                      <td className="cifra-tabular px-3 py-3 text-right text-xs font-semibold text-corporativo-700">
                        {formatearPorcentaje(s.participacionIngresosPct, 1)}
                        <span className="block font-normal text-tinta-suave">
                          {formatearUsdCompacto(s.ingresosTotales)}
                        </span>
                      </td>
                      <td className="cifra-tabular px-3 py-3 text-right text-xs">{s.frecuenciaMedia}x</td>
                      <td className="cifra-tabular px-3 py-3 text-right text-xs">{s.recenciaMediaDias} d</td>
                      <td className="pl-3 py-3 text-xs text-tinta-secundaria">{s.estrategiaSugerida}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Lealtad y Demografía */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <h3 className="mb-3 text-base font-semibold text-tinta-principal">
                Desempeño por Nivel de Lealtad
              </h3>
              <div className="panel-scroll overflow-x-auto">
                <table className="w-full min-w-[440px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-borde text-xs font-semibold text-tinta-suave">
                      <th className="py-2 pr-3">Nivel</th>
                      <th className="px-3 py-2 text-right">Clientes</th>
                      <th className="px-3 py-2 text-right">Ingresos</th>
                      <th className="pl-3 py-2 text-right">CLV Anual</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {marketing.porNivelLealtad.map((n) => (
                      <tr key={n.nivel}>
                        <td className="py-2.5 pr-3 font-medium text-tinta-principal">{n.nivel}</td>
                        <td className="cifra-tabular px-3 py-2.5 text-right text-xs">{formatearEntero(n.clientes)}</td>
                        <td className="cifra-tabular px-3 py-2.5 text-right text-xs">{formatearUsdCompacto(n.ingresos)}</td>
                        <td className="cifra-tabular pl-3 py-2.5 text-right text-xs font-semibold text-emerald-700">
                          {formatearUsdExacto(n.clvAnual)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <h3 className="mb-3 text-base font-semibold text-tinta-principal">
                Ingresos por Rango Etario
              </h3>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={marketing.demografiaEdad} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="rangoEdad" tick={{ fontSize: 11 }} />
                    <YAxis tickFormatter={(v: number) => formatearUsdCompacto(v)} tick={{ fontSize: 11 }} width={64} />
                    <Tooltip formatter={(val: number) => formatearUsdCompacto(val)} />
                    <Bar dataKey="ingresos" name="Ingresos" fill="#C2410C" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Oportunidades Comerciales */}
          <section className="rounded-xl border border-borde bg-white p-5 shadow-sm">
            <h3 className="mb-3 text-base font-semibold text-tinta-principal">
              Oportunidades Comerciales Identificadas
            </h3>
            <div className="divide-y divide-slate-100">
              {marketing.oportunidadesComerciales.map((o) => (
                <div key={o.titulo} className="flex flex-col gap-2 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h4 className="text-sm font-semibold text-tinta-principal">{o.titulo}</h4>
                    <p className="mt-0.5 text-xs text-tinta-suave">Público objetivo: {o.segmentoObjetivo}</p>
                    <p className="mt-1 text-xs text-tinta-secundaria">{o.accionConcreta}</p>
                  </div>
                  <div className="shrink-0 rounded-lg bg-corporativo-50 px-3.5 py-2 text-right">
                    <span className="block text-[11px] font-medium text-corporativo-700">Potencial estimado</span>
                    <span className="cifra-tabular text-base font-bold text-corporativo-900">
                      +{formatearUsdCompacto(o.potencialIngresosUsd)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
