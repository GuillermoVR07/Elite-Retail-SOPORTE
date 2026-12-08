'use client';

import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';

export function EsqueletoTablero() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Cargando datos del tablero">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-xl border border-borde bg-white p-5">
            <div className="h-3 w-28 rounded bg-slate-200" />
            <div className="mt-4 h-7 w-36 rounded bg-slate-200" />
            <div className="mt-3 h-3 w-24 rounded bg-slate-100" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-xl border border-borde bg-white p-5" />
        <div className="h-72 animate-pulse rounded-xl border border-borde bg-white p-5" />
      </div>
    </div>
  );
}

export function EstadoError({
  mensaje,
  alReintentar,
}: {
  mensaje: string;
  alReintentar: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50/70 p-5 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" strokeWidth={1.75} />
        <div>
          <h2 className="text-sm font-semibold text-red-900">
            No se pudieron cargar los datos del servidor BI
          </h2>
          <p className="mt-1 text-sm text-red-800">
            {mensaje}. Verifica que el servicio API esté disponible e intenta nuevamente.
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={alReintentar}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-transform hover:bg-red-700 active:scale-[0.98]"
      >
        <RefreshCw className="h-4 w-4" />
        Reintentar
      </button>
    </div>
  );
}

export function EstadoVacio({
  titulo,
  descripcion,
  alLimpiar,
}: {
  titulo: string;
  descripcion: string;
  alLimpiar?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-borde bg-white px-6 py-12 text-center">
      <Inbox className="h-9 w-9 text-slate-400" strokeWidth={1.5} />
      <h3 className="mt-3 text-base font-semibold text-tinta-principal">{titulo}</h3>
      <p className="mt-1 max-w-md text-sm text-tinta-secundaria">{descripcion}</p>
      {alLimpiar && (
        <button
          type="button"
          onClick={alLimpiar}
          className="mt-4 min-h-[44px] rounded-lg border border-borde bg-slate-50 px-4 py-2 text-sm font-medium text-tinta-principal hover:bg-slate-100 active:scale-[0.98]"
        >
          Restablecer filtros
        </button>
      )}
    </div>
  );
}
