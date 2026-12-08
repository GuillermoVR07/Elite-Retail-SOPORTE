'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ParametrosOptimizacion, RespuestaOptimizacion } from '@elite-retail/compartido';
import { CheckCircle2, Play, RotateCcw } from 'lucide-react';
import { apiBi } from '@/servicios/api-bi.servicio';
import { EsqueletoTablero, EstadoError } from '@/componentes/comun/estados-ui.componente';
import { AyudaContextual } from '@/componentes/comun/ayuda-contextual.componente';
import {
  formatearEntero,
  formatearPorcentaje,
  formatearUsdCompacto,
} from '@/utilidades/formatos.util';

const PARAMS_DEFECTO: ParametrosOptimizacion = {
  presupuestoMaximoUsd: 2_100_000_000,
  factorCapacidadSuperficie: 1.0,
  factorCreditoProveedores: 1.0,
  multiplicadorDemandaMaxima: 1.2,
  porcentajeMinimoCobertura: 0.65,
  priorizarProductosActivos: true,
};

export default function PaginaOptimizacion() {
  const [params, setParams] = useState<ParametrosOptimizacion>(PARAMS_DEFECTO);
  const [datos, setDatos] = useState<RespuestaOptimizacion | null>(null);
  const [cargando, setCargando] = useState(true);
  const [calculando, setCalculando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resolver = useCallback(async (p: ParametrosOptimizacion) => {
    setCalculando(true);
    setError(null);
    try {
      const res = await apiBi.resolverOptimizacion(p);
      setDatos(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al ejecutar solver lineal');
    } finally {
      setCargando(false);
      setCalculando(false);
    }
  }, []);

  useEffect(() => {
    void resolver(PARAMS_DEFECTO);
  }, [resolver]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-tinta-principal sm:text-2xl">
          Optimización de Stock y Presupuesto de Compras
        </h2>
        <p className="mt-1 text-sm text-tinta-secundaria">
          Maximización de utilidad bruta mediante reasignación óptima del presupuesto por categoría sujeta a restricciones reales de capital, capacidad física, crédito de proveedores y stock mínimo.
        </p>
      </div>

      {error && <EstadoError mensaje={error} alReintentar={() => void resolver(params)} />}
      {cargando && !datos && <EsqueletoTablero />}

      {datos && (
        <>
          {/* Panel de parámetros y resumen del óptimo */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-borde bg-white p-5 shadow-sm lg:col-span-4">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-semibold text-tinta-principal">
                  Restricciones del Modelo
                </h3>
                <AyudaContextual
                  titulo="Modelo de Programación Lineal"
                  descripcion={datos.funcionObjetivoDescripcion}
                  formula="Max Z = Σ (m_c · x_c)  s.a.  A·x ≤ b"
                />
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-tinta-secundaria">Presupuesto Máximo de Compras</span>
                    <span className="cifra-tabular font-semibold text-corporativo-700">
                      {formatearUsdCompacto(params.presupuestoMaximoUsd)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1_200_000_000}
                    max={2_600_000_000}
                    step={50_000_000}
                    value={params.presupuestoMaximoUsd}
                    onChange={(e) => setParams({ ...params, presupuestoMaximoUsd: Number(e.target.value) })}
                    className="mt-1.5 w-full accent-corporativo-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-tinta-secundaria">Capacidad Física de Tiendas (ft² / peso)</span>
                    <span className="cifra-tabular font-semibold text-corporativo-700">
                      {Math.round(params.factorCapacidadSuperficie * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.7}
                    max={1.4}
                    step={0.05}
                    value={params.factorCapacidadSuperficie}
                    onChange={(e) => setParams({ ...params, factorCapacidadSuperficie: Number(e.target.value) })}
                    className="mt-1.5 w-full accent-corporativo-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-tinta-secundaria">Capacidad de Crédito de Proveedores</span>
                    <span className="cifra-tabular font-semibold text-corporativo-700">
                      {Math.round(params.factorCreditoProveedores * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.7}
                    max={1.5}
                    step={0.05}
                    value={params.factorCreditoProveedores}
                    onChange={(e) => setParams({ ...params, factorCreditoProveedores: Number(e.target.value) })}
                    className="mt-1.5 w-full accent-corporativo-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs font-medium text-tinta-secundaria">
                    <span>Piso mínimo (%)</span>
                    <input
                      type="number"
                      min={20}
                      max={95}
                      step={5}
                      value={Math.round(params.porcentajeMinimoCobertura * 100)}
                      onChange={(e) =>
                        setParams({ ...params, porcentajeMinimoCobertura: Math.min(1, Math.max(0.2, Number(e.target.value) / 100)) })
                      }
                      className="mt-1 min-h-[44px] w-full rounded-lg border border-borde px-3 text-sm text-tinta-principal"
                    />
                  </label>
                  <label className="text-xs font-medium text-tinta-secundaria">
                    <span>Techo demanda (%)</span>
                    <input
                      type="number"
                      min={100}
                      max={180}
                      step={5}
                      value={Math.round(params.multiplicadorDemandaMaxima * 100)}
                      onChange={(e) =>
                        setParams({ ...params, multiplicadorDemandaMaxima: Math.min(1.8, Math.max(0.8, Number(e.target.value) / 100)) })
                      }
                      className="mt-1 min-h-[44px] w-full rounded-lg border border-borde px-3 text-sm text-tinta-principal"
                    />
                  </label>
                </div>

                <label className="flex items-center gap-2 pt-1 text-xs text-tinta-secundaria">
                  <input
                    type="checkbox"
                    checked={params.priorizarProductosActivos}
                    onChange={(e) => setParams({ ...params, priorizarProductosActivos: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-corporativo-600"
                  />
                  <span>Optimizar únicamente sobre catálogo activo (excluir 212 SKU descontinuados)</span>
                </label>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    disabled={calculando}
                    onClick={() => void resolver(params)}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-corporativo-600 px-4 text-sm font-semibold text-white hover:bg-corporativo-700 active:scale-[0.98] disabled:opacity-60"
                  >
                    <Play className="h-4 w-4" />
                    {calculando ? 'Calculando óptimo...' : 'Resolver con Simplex'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setParams(PARAMS_DEFECTO);
                      void resolver(PARAMS_DEFECTO);
                    }}
                    aria-label="Restablecer parámetros de optimización"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-borde bg-slate-50 px-3 text-tinta-secundaria hover:bg-slate-100"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-5 lg:col-span-8">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <article className="rounded-xl border border-borde bg-white p-4 shadow-sm">
                  <span className="text-xs font-semibold text-tinta-secundaria">Utilidad Óptima (LP)</span>
                  <p className="cifra-tabular mt-1.5 text-2xl font-bold text-tinta-principal">
                    {formatearUsdCompacto(datos.resumenComparativo.utilidadOptimaUsd)}
                  </p>
                  <p className="cifra-tabular mt-1 text-xs text-tinta-suave">
                    Base: {formatearUsdCompacto(datos.resumenComparativo.utilidadBaseUsd)}
                  </p>
                </article>

                <article className="rounded-xl border border-borde bg-white p-4 shadow-sm">
                  <span className="text-xs font-semibold text-tinta-secundaria">Ganancia Incremental</span>
                  <p
                    className={`cifra-tabular mt-1.5 text-2xl font-bold ${
                      datos.resumenComparativo.utilidadIncrementalUsd >= 0 ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {datos.resumenComparativo.utilidadIncrementalUsd >= 0 ? '+' : ''}
                    {formatearUsdCompacto(datos.resumenComparativo.utilidadIncrementalUsd)}
                  </p>
                  <p className="cifra-tabular mt-1 text-xs text-tinta-suave">
                    Variación: {datos.resumenComparativo.mejoraPorcentualPct >= 0 ? '+' : ''}
                    {formatearPorcentaje(datos.resumenComparativo.mejoraPorcentualPct)}
                  </p>
                </article>

                <article className="rounded-xl border border-borde bg-white p-4 shadow-sm">
                  <span className="text-xs font-semibold text-tinta-secundaria">ROI del Inventario</span>
                  <p className="cifra-tabular mt-1.5 text-2xl font-bold text-corporativo-700">
                    {datos.resumenComparativo.roiOptimoPct}%
                  </p>
                  <p className="cifra-tabular mt-1 text-xs text-tinta-suave">
                    Antes: {datos.resumenComparativo.roiBasePct}% · {datos.tiempoResolucionMs} ms
                  </p>
                </article>
              </div>

              {/* Alternativa seleccionada */}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-emerald-700" strokeWidth={1.75} />
                    <h3 className="text-sm font-bold text-emerald-950">{datos.alternativaSeleccionada.titulo}</h3>
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-800">
                    {datos.estadoSolver} · {datos.metodoMatematico}
                  </span>
                </div>
                <p className="mt-2 text-sm text-emerald-900">{datos.alternativaSeleccionada.resumenEjecutivo}</p>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-emerald-900">
                  {datos.alternativaSeleccionada.pasosImplementacion.map((paso) => (
                    <li key={paso}>{paso}</li>
                  ))}
                </ul>
              </div>

              {/* Estado de restricciones y holguras */}
              <div className="rounded-xl border border-borde bg-white p-5 shadow-sm">
                <h3 className="mb-3 text-base font-semibold text-tinta-principal">
                  Uso de Restricciones y Análisis de Holguras
                </h3>
                <div className="space-y-3.5">
                  {datos.restricciones.map((r) => (
                    <div key={r.nombre}>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-tinta-principal">{r.nombre}</span>
                        <span className="cifra-tabular font-semibold text-tinta-secundaria">
                          {formatearPorcentaje(r.porcentajeUso, 1)}{' '}
                          <span className={r.esActiva ? 'text-amber-700' : 'text-emerald-700'}>
                            ({r.esActiva ? 'Restricción Activa / Tope' : 'Con Holgura'})
                          </span>
                        </span>
                      </div>
                      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${r.esActiva ? 'bg-amber-500' : 'bg-corporativo-600'}`}
                          style={{ width: `${Math.min(100, r.porcentajeUso)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Comparativa visual Base vs Óptimo */}
          <section className="rounded-xl border border-borde bg-white p-5 shadow-sm">
            <h3 className="text-base font-semibold text-tinta-principal">
              Asignación Óptima vs Mix Histórico por Categoría
            </h3>
            <p className="mb-4 text-xs text-tinta-suave">
              Comparación de utilidad esperada (USD) priorizando categorías con mayor margen por dólar invertido
            </p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={datos.asignacionPorCategoria} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                  <XAxis dataKey="categoria" tick={{ fontSize: 11 }} interval={0} angle={-15} textAnchor="end" height={54} />
                  <YAxis tickFormatter={(v: number) => formatearUsdCompacto(v)} tick={{ fontSize: 11 }} width={64} />
                  <Tooltip formatter={(val: number) => formatearUsdCompacto(val)} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="utilidadBaseUsd" name="Utilidad Histórica" fill="#A8A29E" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="utilidadOptimaUsd" name="Utilidad Óptima (Simplex)" fill="#C2410C" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="panel-scroll mt-5 overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-borde text-xs font-semibold text-tinta-suave">
                    <th className="py-2.5 pr-3">Categoría</th>
                    <th className="px-3 py-2.5 text-right">Retorno / $1</th>
                    <th className="px-3 py-2.5 text-right">Unidades Base</th>
                    <th className="px-3 py-2.5 text-right">Unidades Óptimas</th>
                    <th className="px-3 py-2.5 text-right">Ajuste</th>
                    <th className="px-3 py-2.5 text-right">Inversión Óptima</th>
                    <th className="pl-3 py-2.5">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {datos.asignacionPorCategoria.map((c) => (
                    <tr key={c.categoriaId} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-3 font-medium text-tinta-principal">{c.categoria}</td>
                      <td className="cifra-tabular px-3 py-2.5 text-right text-xs font-semibold text-corporativo-700">
                        ${c.margenPorDolarInvertido.toFixed(2)}
                      </td>
                      <td className="cifra-tabular px-3 py-2.5 text-right text-xs">{formatearEntero(c.unidadesBase)}</td>
                      <td className="cifra-tabular px-3 py-2.5 text-right text-xs font-semibold text-tinta-principal">
                        {formatearEntero(c.unidadesOptimas)}
                      </td>
                      <td
                        className={`cifra-tabular px-3 py-2.5 text-right text-xs font-semibold ${
                          c.variacionUnidadesPct >= 0 ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {c.variacionUnidadesPct >= 0 ? '+' : ''}
                        {formatearPorcentaje(c.variacionUnidadesPct, 1)}
                      </td>
                      <td className="cifra-tabular px-3 py-2.5 text-right text-xs">
                        {formatearUsdCompacto(c.inversionOptimaUsd)}
                      </td>
                      <td className="pl-3 py-2.5 text-xs text-tinta-secundaria">{c.estadoTope}</td>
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
