'use client';

import { useCallback, useEffect, useState } from 'react';
import { FiltrosGlobales } from '@elite-retail/compartido';
import { CheckCircle2, FileSpreadsheet, FileText } from 'lucide-react';
import { apiBi } from '@/servicios/api-bi.servicio';
import { BarraFiltrosBi } from '@/componentes/comun/barra-filtros-bi.componente';
import { EsqueletoTablero, EstadoError } from '@/componentes/comun/estados-ui.componente';

interface ItemReporte {
  tipo: 'maestro' | 'finanzas' | 'marketing' | 'optimizacion' | 'pedidos';
  titulo: string;
  categoria: string;
  descripcion: string;
  seccionesIncluidas: string[];
  formatos: Array<'pdf' | 'xlsx'>;
}

export default function PaginaCentroReportes() {
  const [filtros, setFiltros] = useState<FiltrosGlobales>({});
  const [reportes, setReportes] = useState<ItemReporte[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setReportes(await apiBi.obtenerCatalogoReportes());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar catálogo de reportes');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const maestro = reportes.find((r) => r.tipo === 'maestro');
  const individuales = reportes.filter((r) => r.tipo !== 'maestro');

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-tinta-principal sm:text-2xl">
          Centro de Reportes Corporativos (PDF y Excel)
        </h2>
        <p className="mt-1 text-sm text-tinta-secundaria">
          Descarga informes gerenciales explícitos listos para directorio en formato PDF corporativo o libros de Excel (`.xlsx`) multi-hoja con los filtros activos.
        </p>
      </div>

      <BarraFiltrosBi filtros={filtros} alCambiar={setFiltros} />

      {error && <EstadoError mensaje={error} alReintentar={cargar} />}
      {cargando && reportes.length === 0 && <EsqueletoTablero />}

      {maestro && (
        <section className="rounded-2xl border border-corporativo-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="max-w-3xl">
              <span className="inline-flex rounded-full bg-corporativo-50 px-3 py-1 text-xs font-semibold text-corporativo-700">
                {maestro.categoria} · Consolidado Completo
              </span>
              <h3 className="mt-2.5 text-lg font-bold text-tinta-principal sm:text-xl">
                {maestro.titulo}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-tinta-secundaria">
                {maestro.descripcion}
              </p>
              <ul className="mt-3 grid grid-cols-1 gap-1.5 text-xs text-tinta-secundaria sm:grid-cols-2">
                {maestro.seccionesIncluidas.map((sec) => (
                  <li key={sec} className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{sec}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row lg:flex-col">
              <a
                href={apiBi.obtenerUrlDescargaReporte('maestro', 'pdf', filtros)}
                download
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-corporativo-600 px-5 text-sm font-semibold text-white transition-transform hover:bg-corporativo-700 active:scale-[0.98]"
              >
                <FileText className="h-4 w-4" />
                Descargar PDF Maestro
              </a>
              <a
                href={apiBi.obtenerUrlDescargaReporte('maestro', 'xlsx', filtros)}
                download
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-5 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
              >
                <FileSpreadsheet className="h-4 w-4" />
                Descargar Excel (.xlsx)
              </a>
            </div>
          </div>
        </section>
      )}

      {individuales.length > 0 && (
        <section aria-label="Reportes especializados por área" className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {individuales.map((rep) => (
            <article
              key={rep.tipo}
              className="flex flex-col justify-between rounded-xl border border-borde bg-white p-5 shadow-sm"
            >
              <div>
                <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-tinta-secundaria">
                  {rep.categoria}
                </span>
                <h3 className="mt-2 text-base font-bold text-tinta-principal">{rep.titulo}</h3>
                <p className="mt-1.5 text-sm text-tinta-secundaria">{rep.descripcion}</p>
                <ul className="mt-3 space-y-1 text-xs text-tinta-suave">
                  {rep.seccionesIncluidas.map((sec) => (
                    <li key={sec} className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-corporativo-600" />
                      <span>{sec}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                <a
                  href={apiBi.obtenerUrlDescargaReporte(rep.tipo, 'pdf', filtros)}
                  download
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg bg-tinta-principal px-3.5 text-xs font-semibold text-white transition-transform hover:bg-slate-800 active:scale-[0.98]"
                >
                  <FileText className="h-4 w-4" />
                  Exportar PDF
                </a>
                <a
                  href={apiBi.obtenerUrlDescargaReporte(rep.tipo, 'xlsx', filtros)}
                  download
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  Exportar Excel (.xlsx)
                </a>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
