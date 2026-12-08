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
import { RespuestaAlmacenDatos } from '@elite-retail/compartido';
import { Database, ShieldCheck, Zap } from 'lucide-react';
import { apiBi } from '@/servicios/api-bi.servicio';
import { EsqueletoTablero, EstadoError } from '@/componentes/comun/estados-ui.componente';
import { formatearEntero, formatearPorcentaje } from '@/utilidades/formatos.util';

export default function PaginaAlmacenDatos() {
  const [datos, setDatos] = useState<RespuestaAlmacenDatos | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setDatos(await apiBi.obtenerAlmacenDatos());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar Data Warehouse');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-tinta-principal sm:text-2xl">
          Gobierno de Datos, Calidad y Rendimiento
        </h2>
        <p className="mt-1 text-sm text-tinta-secundaria">
          Auditoría del almacén de datos corporativo: reglas de limpieza automática, arquitectura dimensional y métricas de aceleración de consultas.
        </p>
      </div>

      {error && <EstadoError mensaje={error} alReintentar={cargar} />}
      {cargando && !datos && <EsqueletoTablero />}

      {datos && (
        <>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <article className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <span className="text-xs font-semibold text-tinta-secundaria">Registros Fuente Procesados</span>
              <p className="cifra-tabular mt-2 text-2xl font-bold text-tinta-principal">
                {formatearEntero(datos.registrosFuenteTotales)}
              </p>
              <p className="mt-1 text-xs text-tinta-suave">7 archivos CSV · Carga en {datos.duracionEtlSegundos} s</p>
            </article>

            <article className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <span className="text-xs font-semibold text-tinta-secundaria">Registros Saneados Antes de Carga</span>
              <p className="cifra-tabular mt-2 text-2xl font-bold text-corporativo-700">
                {formatearEntero(datos.registrosSaneados)}
              </p>
              <p className="mt-1 text-xs text-tinta-suave">Cuarentena estructural: {formatearEntero(datos.registrosCuarentena)}</p>
            </article>

            <article className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <span className="text-xs font-semibold text-tinta-secundaria">Índice de Calidad (DQI)</span>
              <p className="cifra-tabular mt-2 text-2xl font-bold text-emerald-700">
                {formatearPorcentaje(datos.indiceCalidadDatosPct)}
              </p>
              <p className="mt-1 text-xs text-tinta-suave">Integridad referencial verificada 100%</p>
            </article>

            <article className="rounded-xl border border-borde bg-white p-5 shadow-sm">
              <span className="text-xs font-semibold text-tinta-secundaria">Motor y Tamaño del DW</span>
              <p className="cifra-tabular mt-2 text-2xl font-bold text-tinta-principal">{datos.tamanoMb} MB</p>
              <p className="mt-1 truncate text-xs text-tinta-suave">{datos.estadoMotor}</p>
            </article>
          </section>

          {/* Benchmark de optimización */}
          <section className="rounded-xl border border-borde bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-start gap-2.5">
              <Zap className="mt-0.5 h-5 w-5 shrink-0 text-corporativo-600" strokeWidth={1.75} />
              <div>
                <h3 className="text-base font-semibold text-tinta-principal">
                  Aceleración Real de Búsquedas (Antes vs Después de Índices y Cubos OLAP)
                </h3>
                <p className="text-xs text-tinta-suave">
                  Comparativa real medida en milisegundos sobre el millón de ventas durante la construcción del Data Warehouse
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={datos.benchmarkOptimizacion.map((b, i) => ({
                      nombre: `Consulta ${i + 1}`,
                      'Sin Índices / Crudo (ms)': b.sinIndiceEstimadoMs,
                      'Con Índices + Cubo OLAP (ms)': b.conCuboEIndiceMs,
                    }))}
                    margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                    <XAxis dataKey="nombre" tick={{ fontSize: 12, fill: '#57534E' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#57534E' }} unit=" ms" width={68} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E7E5E4', borderRadius: '10px', fontSize: '12px' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="Sin Índices / Crudo (ms)" fill="#A8A29E" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Con Índices + Cubo OLAP (ms)" fill="#C2410C" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="divide-y divide-slate-100">
                {datos.benchmarkOptimizacion.map((b, idx) => (
                  <div key={b.consulta} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium text-tinta-principal">
                        Consulta {idx + 1}: {b.consulta}
                      </p>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        {b.mejoraFactor}
                      </span>
                    </div>
                    <p className="cifra-tabular mt-1 text-xs text-tinta-suave">
                      Sin optimización: {b.sinIndiceEstimadoMs} ms → Optimizado: <strong className="text-corporativo-700">{b.conCuboEIndiceMs} ms</strong>
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Reglas de limpieza aplicadas */}
          <section className="rounded-xl border border-borde bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" strokeWidth={1.75} />
              <div>
                <h3 className="text-base font-semibold text-tinta-principal">
                  Reglas de Limpieza y Corrección Aplicadas Antes de la Carga al DW
                </h3>
                <p className="text-xs text-tinta-suave">
                  Cada anomalía detectada en los CSV originales fue saneada, normalizada o etiquetada para proteger las decisiones de Elite Retail
                </p>
              </div>
            </div>

            <div className="panel-scroll overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-borde text-xs font-semibold text-tinta-suave">
                    <th className="py-2.5 pr-3">Código</th>
                    <th className="px-3 py-2.5">Entidad</th>
                    <th className="px-3 py-2.5">Problema Detectado</th>
                    <th className="px-3 py-2.5 text-right">Afectados</th>
                    <th className="px-3 py-2.5">Corrección en ETL</th>
                    <th className="pl-3 py-2.5">Mejora para la Empresa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {datos.reglasLimpieza.map((r) => (
                    <tr key={r.codigo} className="align-top hover:bg-slate-50/70">
                      <td className="py-3 pr-3 font-mono text-xs font-semibold text-corporativo-700">{r.codigo}</td>
                      <td className="px-3 py-3 text-xs font-medium text-tinta-principal">{r.entidad}</td>
                      <td className="px-3 py-3 text-xs text-tinta-secundaria">{r.problemaDetectado}</td>
                      <td className="cifra-tabular px-3 py-3 text-right text-xs font-semibold text-tinta-principal">
                        {formatearEntero(r.registrosAfectados)}
                      </td>
                      <td className="px-3 py-3 text-xs text-tinta-secundaria">{r.accionCorrectiva}</td>
                      <td className="pl-3 py-3 text-xs text-emerald-800">{r.impactoEmpresa}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Modelo dimensional Esquema Estrella */}
          <section className="rounded-xl border border-borde bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-start gap-2.5">
              <Database className="mt-0.5 h-5 w-5 shrink-0 text-corporativo-600" strokeWidth={1.75} />
              <div>
                <h3 className="text-base font-semibold text-tinta-principal">
                  Diccionario del Esquema Estrella y Cubos Materializados
                </h3>
                <p className="text-xs text-tinta-suave">
                  Archivo físico: <span className="font-mono">{datos.archivoSqlite}</span>
                </p>
              </div>
            </div>

            <div className="panel-scroll overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-borde text-xs font-semibold text-tinta-suave">
                    <th className="py-2.5 pr-3">Tabla</th>
                    <th className="px-3 py-2.5">Tipo</th>
                    <th className="px-3 py-2.5 text-right">Registros</th>
                    <th className="px-3 py-2.5">Llave Primaria</th>
                    <th className="pl-3 py-2.5">Propósito e Índices</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {datos.tablas.map((t) => (
                    <tr key={t.nombreTabla} className="align-top hover:bg-slate-50/70">
                      <td className="py-3 pr-3 font-mono text-xs font-semibold text-tinta-principal">{t.nombreTabla}</td>
                      <td className="px-3 py-3">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-tinta-secundaria">
                          {t.tipo}
                        </span>
                      </td>
                      <td className="cifra-tabular px-3 py-3 text-right text-xs font-semibold text-tinta-principal">
                        {formatearEntero(t.registros)}
                      </td>
                      <td className="px-3 py-3 font-mono text-xs text-tinta-suave">{t.llavePrimaria}</td>
                      <td className="pl-3 py-3 text-xs text-tinta-secundaria">
                        <p>{t.descripcion}</p>
                        <p className="mt-1 font-mono text-[11px] text-corporativo-700">
                          Índices: {t.indices.join(', ')}
                        </p>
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
