'use client';

import {
  ETIQUETAS_FORMATO,
  ETIQUETAS_REGION,
  FiltrosGlobales,
  FORMATOS_TIENDA_VALIDOS,
  NOMBRES_MESES_ES,
  REGIONES_VALIDAS,
} from '@elite-retail/compartido';
import { Filter, RotateCcw } from 'lucide-react';

interface PropiedadesFiltros {
  filtros: FiltrosGlobales;
  alCambiar: (nuevos: FiltrosGlobales) => void;
  mostrarSoloActivos?: boolean;
}

const CATEGORIAS_OPCIONES = [
  { id: 1, nombre: 'Electrónica' },
  { id: 2, nombre: 'Electrodomésticos' },
  { id: 3, nombre: 'Muebles' },
  { id: 4, nombre: 'Indumentaria' },
  { id: 5, nombre: 'Calzado' },
  { id: 6, nombre: 'Juguetes' },
  { id: 7, nombre: 'Abarrotes' },
  { id: 8, nombre: 'Belleza' },
  { id: 9, nombre: 'Automotriz' },
  { id: 10, nombre: 'Deportes' },
];

export function BarraFiltrosBi({
  filtros,
  alCambiar,
  mostrarSoloActivos = true,
}: PropiedadesFiltros) {
  const tieneFiltrosActivos = Boolean(
    filtros.region ||
      filtros.formatoTienda ||
      filtros.categoriaId ||
      (filtros.mesInicio && filtros.mesInicio > 1) ||
      (filtros.mesFin && filtros.mesFin < 12) ||
      filtros.incluirDescontinuados === false
  );

  return (
    <section
      aria-label="Filtros del tablero"
      className="rounded-xl border border-borde bg-white p-4 shadow-sm"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-tinta-principal">
          <Filter className="h-4 w-4 text-corporativo-600" strokeWidth={1.75} />
          <span>Filtros de análisis (Año 2025)</span>
        </div>
        {tieneFiltrosActivos && (
          <button
            type="button"
            onClick={() => alCambiar({})}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-borde bg-slate-50 px-3 text-xs font-medium text-tinta-secundaria hover:bg-slate-100 hover:text-tinta-principal active:scale-[0.98]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Limpiar filtros
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <label className="flex flex-col gap-1 text-xs font-medium text-tinta-secundaria">
          <span>Desde mes</span>
          <select
            value={filtros.mesInicio ?? 1}
            onChange={(e) => alCambiar({ ...filtros, mesInicio: Number(e.target.value) })}
            className="min-h-[44px] rounded-lg border border-borde bg-white px-3 text-sm text-tinta-principal"
          >
            {Object.entries(NOMBRES_MESES_ES).map(([m, nombre]) => (
              <option key={m} value={m}>
                {nombre}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs font-medium text-tinta-secundaria">
          <span>Hasta mes</span>
          <select
            value={filtros.mesFin ?? 12}
            onChange={(e) => alCambiar({ ...filtros, mesFin: Number(e.target.value) })}
            className="min-h-[44px] rounded-lg border border-borde bg-white px-3 text-sm text-tinta-principal"
          >
            {Object.entries(NOMBRES_MESES_ES).map(([m, nombre]) => (
              <option key={m} value={m}>
                {nombre}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs font-medium text-tinta-secundaria">
          <span>Región</span>
          <select
            value={filtros.region ?? ''}
            onChange={(e) =>
              alCambiar({
                ...filtros,
                region: (e.target.value || undefined) as FiltrosGlobales['region'],
              })
            }
            className="min-h-[44px] rounded-lg border border-borde bg-white px-3 text-sm text-tinta-principal"
          >
            <option value="">Todas las regiones</option>
            {REGIONES_VALIDAS.map((r) => (
              <option key={r} value={r}>
                {ETIQUETAS_REGION[r]}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs font-medium text-tinta-secundaria">
          <span>Formato de tienda</span>
          <select
            value={filtros.formatoTienda ?? ''}
            onChange={(e) =>
              alCambiar({
                ...filtros,
                formatoTienda: (e.target.value || undefined) as FiltrosGlobales['formatoTienda'],
              })
            }
            className="min-h-[44px] rounded-lg border border-borde bg-white px-3 text-sm text-tinta-principal"
          >
            <option value="">Todos los formatos</option>
            {FORMATOS_TIENDA_VALIDOS.map((f) => (
              <option key={f} value={f}>
                {ETIQUETAS_FORMATO[f]}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs font-medium text-tinta-secundaria">
          <span>Categoría</span>
          <select
            value={filtros.categoriaId ?? ''}
            onChange={(e) =>
              alCambiar({
                ...filtros,
                categoriaId: e.target.value ? Number(e.target.value) : undefined,
              })
            }
            className="min-h-[44px] rounded-lg border border-borde bg-white px-3 text-sm text-tinta-principal"
          >
            <option value="">Todas las categorías</option>
            {CATEGORIAS_OPCIONES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </label>
      </div>

      {mostrarSoloActivos && (
        <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3">
          <input
            id="filtro-solo-activos"
            type="checkbox"
            checked={filtros.incluirDescontinuados === false}
            onChange={(e) =>
              alCambiar({
                ...filtros,
                incluirDescontinuados: e.target.checked ? false : undefined,
              })
            }
            className="h-4 w-4 rounded border-slate-300 text-corporativo-600"
          />
          <label htmlFor="filtro-solo-activos" className="text-xs text-tinta-secundaria">
            Excluir ventas históricas de los 212 productos descontinuados (is_active = 0)
          </label>
        </div>
      )}
    </section>
  );
}
