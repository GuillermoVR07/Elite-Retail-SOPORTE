import { z } from 'zod';

/**
 * Esquema Zod para el Solver de Programación Lineal (Fase 5 - Optimización Empresarial I).
 * Modela la asignación óptima de inversión/inventario por categoría sujeta a restricciones reales del negocio.
 */
export const esquemaParametrosOptimizacion = z.object({
  presupuestoMaximoUsd: z.coerce.number().min(100_000_000).max(5_000_000_000).default(2_100_000_000),
  factorCapacidadSuperficie: z.coerce.number().min(0.5).max(2.0).default(1.0),
  factorCreditoProveedores: z.coerce.number().min(0.5).max(2.5).default(1.0),
  multiplicadorDemandaMaxima: z.coerce.number().min(0.8).max(1.8).default(1.2),
  porcentajeMinimoCobertura: z.coerce.number().min(0.2).max(1.0).default(0.65),
  priorizarProductosActivos: z.boolean().default(true),
});

export type ParametrosOptimizacion = z.infer<typeof esquemaParametrosOptimizacion>;
