'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  EntradaSimulacionEscenario,
  RespuestaEscenarios,
  RespuestaEstadistica,
} from '@elite-retail/compartido';
import { Play, RotateCcw } from 'lucide-react';
import { apiBi } from '@/servicios/api-bi.servicio';
import { EsqueletoTablero, EstadoError } from '@/componentes/comun/estados-ui.componente';
import { AyudaContextual } from '@/componentes/comun/ayuda-contextual.componente';
import {
  formatearEntero,
  formatearPorcentaje,
  formatearUsdCompacto,
} from '@/utilidades/formatos.util';

const PARAMETROS_INICIALES: EntradaSimulacionEscenario = {
  variacionPrecioPct: 3,
  variacionCostoPct: -2,
  variacionDemandaPct: 4,
  elasticidadPrecio: -0.8,
  tasaGastoOperativoPct: 28,
};

export default function PaginaEstadisticaEscenarios() {
  const [eda, setEda] = useState<RespuestaEstadistica | null>(null);
  const [escenarios, setEscenarios] = useState<RespuestaEscenarios | null>(null);
  const [params, setParams] = useState<EntradaSimulacionEscenario>(PARAMETROS_INICIALES);
  const [cargando, setCargando] = useState(true);
  const [simulando, setSimulando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cargarInicial = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const [resEda, resEsc] = await Promise.all([
        apiBi.obtenerEstadistica(),
        apiBi.simularEscenario(PARAMETROS_INICIALES),
      ]);
      setEda(resEda);
      setEscenarios(resEsc);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar análisis estadístico');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargarInicial();
  }, [cargarInicial]);

  const ejecutarSimulacion = async (nuevosParams = params) => {
    setSimulando(true);
    setError(null);
    try {
      const res = await apiBi.simularEscenario(nuevosParams);
      setEscenarios(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al simular escenario');
    } finally {
      setSimulando(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-tinta-principal sm:text-2xl">
          Analítica Comercial y Simulador de Escenarios
        </h2>
        <p className="mt-1 text-sm text-tinta-secundaria">
          Estadística descriptiva, correlaciones, pruebas de hipótesis entre sucursales, proyección mensual y simulador financiero de sensibilidad What-If.
        </p>
      </div>

      {error && <EstadoError mensaje={error} alReintentar={cargarInicial} />}
      {cargando && !eda && <EsqueletoTablero />}

      {eda && escenarios && (
        <>
          {/* Simulador interactivo What-If */}
          <section className="rounded-xl border border-borde bg-white p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-tinta-principal">
                  Simulador de Escenarios Financieros (What-If)
                </h3>
                <p className="text-xs text-tinta-suave">
                  Ajusta precio, costos de proveedores, demanda y elasticidad para proyectar el impacto real sobre el EBITDA 2026
                </p>
              </div>
              <AyudaContextual
                titulo="¿Cómo funciona el simulador What-If?"
                descripcion="Aplica cambios porcentuales sobre las ventas reales de 2025 considerando elasticidad precio-demanda (si subes el precio, el volumen ajusta según la elasticidad) y estructura de gastos fijos/variables."
              />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-4">
                <div>
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-tinta-secundaria">Variación de Precio de Venta</span>
                    <span className="cifra-tabular font-semibold text-corporativo-700">
                      {params.variacionPrecioPct >= 0 ? '+' : ''}
                      {params.variacionPrecioPct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-20}
                    max={25}
                    step={1}
                    value={params.variacionPrecioPct}
                    onChange={(e) => setParams({ ...params, variacionPrecioPct: Number(e.target.value) })}
                    className="mt-1.5 w-full accent-corporativo-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-tinta-secundaria">Variación de Costo Unitario (COGS)</span>
                    <span className="cifra-tabular font-semibold text-corporativo-700">
                      {params.variacionCostoPct >= 0 ? '+' : ''}
                      {params.variacionCostoPct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-20}
                    max={25}
                    step={1}
                    value={params.variacionCostoPct}
                    onChange={(e) => setParams({ ...params, variacionCostoPct: Number(e.target.value) })}
                    className="mt-1.5 w-full accent-corporativo-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-tinta-secundaria">Crecimiento Exógeno de Demanda</span>
                    <span className="cifra-tabular font-semibold text-corporativo-700">
                      {params.variacionDemandaPct >= 0 ? '+' : ''}
                      {params.variacionDemandaPct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-25}
                    max={30}
                    step={1}
                    value={params.variacionDemandaPct}
                    onChange={(e) => setParams({ ...params, variacionDemandaPct: Number(e.target.value) })}
                    className="mt-1.5 w-full accent-corporativo-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs font-medium text-tinta-secundaria">
                    <span>Elasticidad Precio</span>
                    <input
                      type="number"
                      step={0.1}
                      min={-3}
                      max={0}
                      value={params.elasticidadPrecio}
                      onChange={(e) => setParams({ ...params, elasticidadPrecio: Number(e.target.value) })}
                      className="mt-1 min-h-[44px] w-full rounded-lg border border-borde px-3 text-sm text-tinta-principal"
                    />
                  </label>
                  <label className="text-xs font-medium text-tinta-secundaria">
                    <span>Gasto Operativo (%)</span>
                    <input
                      type="number"
                      step={1}
                      min={10}
                      max={50}
                      value={params.tasaGastoOperativoPct}
                      onChange={(e) => setParams({ ...params, tasaGastoOperativoPct: Number(e.target.value) })}
                      className="mt-1 min-h-[44px] w-full rounded-lg border border-borde px-3 text-sm text-tinta-principal"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={simulando}
                    onClick={() => void ejecutarSimulacion()}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-corporativo-600 px-4 text-sm font-semibold text-white transition-transform hover:bg-corporativo-700 active:scale-[0.98] disabled:opacity-60"
                  >
                    <Play className="h-4 w-4" />
                    {simulando ? 'Simulando...' : 'Simular escenario'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setParams(PARAMETROS_INICIALES);
                      void ejecutarSimulacion(PARAMETROS_INICIALES);
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-borde bg-slate-50 px-3 text-tinta-secundaria hover:bg-slate-100"
                    aria-label="Restablecer parámetros"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-4 lg:col-span-8">
                <div className="rounded-lg border border-corporativo-100 bg-corporativo-50/60 p-3.5 text-sm text-tinta-principal">
                  {escenarios.interpretacionEjecutiva}
                </div>

                <div className="panel-scroll overflow-x-auto">
                  <table className="w-full min-w-[580px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-borde text-xs font-semibold text-tinta-suave">
                        <th className="py-2 pr-3">Escenario</th>
                        <th className="px-3 py-2 text-right">Ingresos</th>
                        <th className="px-3 py-2 text-right">Utilidad Bruta</th>
                        <th className="px-3 py-2 text-right">EBITDA Estimado</th>
                        <th className="pl-3 py-2 text-right">Delta vs Base</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {escenarios.escenarios.map((e) => (
                        <tr key={e.nombre} className="hover:bg-slate-50/70">
                          <td className="py-2.5 pr-3">
                            <p className="font-semibold text-tinta-principal">{e.nombre}</p>
                            <p className="text-xs text-tinta-suave">{e.descripcion}</p>
                          </td>
                          <td className="cifra-tabular px-3 py-2.5 text-right font-medium">{formatearUsdCompacto(e.ingresos)}</td>
                          <td className="cifra-tabular px-3 py-2.5 text-right">{formatearUsdCompacto(e.utilidadBruta)}</td>
                          <td className="cifra-tabular px-3 py-2.5 text-right font-semibold text-tinta-principal">
                            {formatearUsdCompacto(e.ebitdaEstimado)}
                          </td>
                          <td
                            className={`cifra-tabular pl-3 py-2.5 text-right font-semibold ${
                              e.deltaEbitdaUsd >= 0 ? 'text-emerald-700' : 'text-red-600'
                            }`}
                          >
                            {e.deltaEbitdaUsd >= 0 ? '+' : ''}
                            {formatearPorcentaje(e.deltaEbitdaPct, 2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={escenarios.sensibilidadPrecioMargen} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="variacionPrecioPct" tickFormatter={(v: number) => `${v > 0 ? '+' : ''}${v}%`} tick={{ fontSize: 11 }} />
                      <YAxis tickFormatter={(v: number) => formatearUsdCompacto(v)} tick={{ fontSize: 11 }} width={64} />
                      <Tooltip
                        formatter={(val: number, name: string) => [
                          formatearUsdCompacto(val),
                          name === 'ebitda' ? 'EBITDA Estimado' : 'Ingresos',
                        ]}
                        labelFormatter={(l: number) => `Variación de precio: ${l > 0 ? '+' : ''}${l}%`}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Line type="monotone" dataKey="ingresos" name="Ingresos" stroke="#C2410C" strokeWidth={2.2} />
                      <Line type="monotone" dataKey="ebitda" name="EBITDA Estimado" stroke="#0F766E" strokeWidth={2.2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </section>

          {/* Tendencia lineal y Distribución de cantidad */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <h3 className="text-base font-semibold text-tinta-principal">
                Regresión Lineal Mensual y Proyección Enero 2026
              </h3>
              <p className="mt-1 text-xs text-tinta-suave">
                Proyección Ene 2026: <strong className="text-corporativo-700">{formatearUsdCompacto(eda.tendenciaLinealMensual.proyeccionEnero2026Usd)}</strong> · R² = {eda.tendenciaLinealMensual.rCuadrado}
              </p>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={eda.tendenciaLinealMensual.puntos} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="nombreMes" tickFormatter={(v: string) => v.slice(0, 3)} tick={{ fontSize: 11 }} />
                    <YAxis tickFormatter={(v: number) => formatearUsdCompacto(v)} tick={{ fontSize: 11 }} width={64} />
                    <Tooltip formatter={(val: number) => formatearUsdCompacto(val)} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Line type="monotone" dataKey="realUsd" name="Ingreso Real" stroke="#C2410C" strokeWidth={2.2} />
                    <Line type="monotone" dataKey="tendenciaUsd" name="Tendencia OLS" stroke="#B45309" strokeDasharray="5 5" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-3 text-xs text-tinta-secundaria">{eda.tendenciaLinealMensual.interpretacion}</p>
            </div>

            <div className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <h3 className="text-base font-semibold text-tinta-principal">
                Distribución de Cantidades por Transacción (1M ventas)
              </h3>
              <p className="mt-1 text-xs text-tinta-suave">
                Frecuencia exacta por volumen de unidades compradas en cada orden (1 a 20 unidades)
              </p>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={eda.distribucionCantidad} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="cantidad" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} width={56} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} />
                    <Tooltip formatter={(val: number) => [formatearEntero(val), 'Transacciones']} />
                    <Bar dataKey="transacciones" fill="#C2410C" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-3 text-xs text-tinta-secundaria">
                Distribución uniforme estable (~5% por cada nivel de cantidad entre 1 y 20 unidades), sin presencia de valores atípicos extremos que distorsionen la media.
              </p>
            </div>
          </section>

          {/* Pruebas estadísticas formales: Correlaciones, ANOVA y Chi-Cuadrado */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <h3 className="text-base font-semibold text-tinta-principal">
                Pruebas ANOVA de Un Factor (Ingreso Diario por Tienda)
              </h3>
              <div className="mt-4 space-y-4">
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-tinta-principal">Por Formato Comercial</span>
                    <span className="font-mono text-xs text-corporativo-700">
                      F({eda.anovaFormato.gradosLibertadEntre}, {eda.anovaFormato.gradosLibertadDentro}) = {eda.anovaFormato.estadisticoF} · p = {eda.anovaFormato.valorP}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-tinta-secundaria">{eda.anovaFormato.interpretacion}</p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-tinta-principal">Por Región Geográfica</span>
                    <span className="font-mono text-xs text-corporativo-700">
                      F({eda.anovaRegion.gradosLibertadEntre}, {eda.anovaRegion.gradosLibertadDentro}) = {eda.anovaRegion.estadisticoF} · p = {eda.anovaRegion.valorP}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-tinta-secundaria">{eda.anovaRegion.interpretacion}</p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-tinta-principal">
                      Prueba Chi-Cuadrado (Método de Pago vs Lealtad)
                    </span>
                    <span className="font-mono text-xs text-corporativo-700">
                      χ²({eda.chiCuadradoPagoLealtad.gradosLibertad}) = {eda.chiCuadradoPagoLealtad.estadisticoChi2} · p = {eda.chiCuadradoPagoLealtad.valorP}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-tinta-secundaria">{eda.chiCuadradoPagoLealtad.interpretacion}</p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <h3 className="text-base font-semibold text-tinta-principal">
                Análisis de Correlación de Pearson (r y R²)
              </h3>
              <div className="mt-4 divide-y divide-slate-100">
                {eda.correlaciones.map((c) => (
                  <div key={`${c.variableX}-${c.variableY}`} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-tinta-principal">
                        {c.variableX} vs {c.variableY}
                      </p>
                      <span className="font-mono text-xs font-semibold text-corporativo-700">
                        r = {c.coeficienteR} · R² = {c.rCuadrado}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-tinta-secundaria">{c.interpretacion}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Tabla de Estadísticos Descriptivos */}
          <section className="rounded-xl border border-borde bg-white p-5 shadow-sm">
            <h3 className="mb-3 text-base font-semibold text-tinta-principal">
              Tabla de Estadística Descriptiva (EDA)
            </h3>
            <div className="panel-scroll overflow-x-auto">
              <table className="w-full min-w-[740px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-borde text-xs font-semibold text-tinta-suave">
                    <th className="py-2.5 pr-3">Variable Analizada</th>
                    <th className="px-3 py-2.5 text-right">n</th>
                    <th className="px-3 py-2.5 text-right">Media</th>
                    <th className="px-3 py-2.5 text-right">Desv. Est.</th>
                    <th className="px-3 py-2.5 text-right">P25</th>
                    <th className="px-3 py-2.5 text-right">Mediana</th>
                    <th className="px-3 py-2.5 text-right">P75</th>
                    <th className="pl-3 py-2.5 text-right">CV (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {eda.descriptivos.map((d) => (
                    <tr key={d.variable} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-3 font-medium text-tinta-principal">
                        {d.variable} <span className="text-xs font-normal text-tinta-suave">({d.unidad})</span>
                      </td>
                      <td className="cifra-tabular px-3 py-2.5 text-right text-xs">{formatearEntero(d.n)}</td>
                      <td className="cifra-tabular px-3 py-2.5 text-right text-xs font-medium">{d.media.toLocaleString('en-US')}</td>
                      <td className="cifra-tabular px-3 py-2.5 text-right text-xs">{d.desviacionEstandar.toLocaleString('en-US')}</td>
                      <td className="cifra-tabular px-3 py-2.5 text-right text-xs">{d.p25.toLocaleString('en-US')}</td>
                      <td className="cifra-tabular px-3 py-2.5 text-right text-xs font-medium">{d.mediana.toLocaleString('en-US')}</td>
                      <td className="cifra-tabular px-3 py-2.5 text-right text-xs">{d.p75.toLocaleString('en-US')}</td>
                      <td className="cifra-tabular pl-3 py-2.5 text-right text-xs">{formatearPorcentaje(d.coeficienteVariacionPct, 1)}</td>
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
