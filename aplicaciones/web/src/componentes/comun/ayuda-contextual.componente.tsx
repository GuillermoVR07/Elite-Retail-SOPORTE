'use client';

import { useState } from 'react';
import { HelpCircle, X } from 'lucide-react';

interface PropiedadesAyuda {
  titulo: string;
  descripcion: string;
  formula?: string;
}

/**
 * Control de ayuda accesible en lenguaje claro para explicar cada indicador o modelo
 * a cualquier usuario no técnico, funcionando igual con mouse o toque en móvil.
 */
export function AyudaContextual({ titulo, descripcion, formula }: PropiedadesAyuda) {
  const [abierto, setAbierto] = useState(false);

  return (
    <div className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-label={`Explicación de ${titulo}`}
        aria-expanded={abierto}
        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-tinta-suave transition-colors hover:bg-slate-100 hover:text-corporativo-600 active:scale-95"
      >
        <HelpCircle className="h-4 w-4" strokeWidth={1.75} />
      </button>

      {abierto && (
        <div
          role="dialog"
          aria-label={titulo}
          className="absolute right-0 top-8 z-40 w-64 rounded-lg border border-borde bg-white p-3.5 text-left shadow-lg sm:w-72"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-semibold text-tinta-principal">{titulo}</p>
            <button
              type="button"
              onClick={() => setAbierto(false)}
              aria-label="Cerrar explicación"
              className="rounded p-0.5 text-tinta-suave hover:bg-slate-100 hover:text-tinta-principal"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-tinta-secundaria">{descripcion}</p>
          {formula && (
            <p className="mt-2 rounded bg-slate-50 px-2 py-1 font-mono text-[11px] text-corporativo-700">
              {formula}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
