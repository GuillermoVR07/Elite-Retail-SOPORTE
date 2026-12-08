import { z } from 'zod';
import { FORMATOS_TIENDA_VALIDOS, REGIONES_VALIDAS } from './filtros.esquema';

/**
 * Esquema Zod para el Simulador de Escenarios Empresariales (Fase 3 - Modelización Empresarial I).
 * Permite evaluar sensibilidad What-If sobre las cifras reales 2025 de Elite Retail.
 */
export const esquemaSimulacionEscenario = z.object({
  variacionPrecioPct: z.coerce.number().min(-40).max(50).default(0),
  variacionCostoPct: z.coerce.number().min(-35).max(50).default(0),
  variacionDemandaPct: z.coerce.number().min(-50).max(60).default(0),
  elasticidadPrecio: z.coerce.number().min(-3).max(0).default(-0.8),
  tasaGastoOperativoPct: z.coerce.number().min(5).max(60).default(28),
  region: z.enum(REGIONES_VALIDAS).optional(),
  formatoTienda: z.enum(FORMATOS_TIENDA_VALIDOS).optional(),
  categoriaId: z.coerce.number().int().min(1).max(10).optional(),
});

export type EntradaSimulacionEscenario = z.infer<typeof esquemaSimulacionEscenario>;
