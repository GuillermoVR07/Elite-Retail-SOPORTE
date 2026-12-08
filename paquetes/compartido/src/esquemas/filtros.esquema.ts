import { z } from 'zod';

/**
 * Regiones geográficas válidas registradas en el maestro de tiendas de Elite Retail.
 */
export const REGIONES_VALIDAS = ['North', 'South', 'East', 'West', 'Central'] as const;

/**
 * Formatos comerciales de tienda presentes en el negocio.
 */
export const FORMATOS_TIENDA_VALIDOS = ['Supermarket', 'Express', 'Online Warehouse'] as const;

/**
 * Métodos de pago aceptados en las transacciones.
 */
export const METODOS_PAGO_VALIDOS = ['Credit Card', 'Cash', 'Points', 'Digital Wallet'] as const;

/**
 * Niveles del programa de fidelización de clientes.
 */
export const NIVELES_LEALTAD_VALIDOS = ['Bronze', 'Silver', 'Gold', 'Platinum'] as const;

/**
 * Etiquetas en español para presentar valores del dataset al usuario final.
 */
export const ETIQUETAS_REGION: Record<string, string> = {
  North: 'Norte',
  South: 'Sur',
  East: 'Este',
  West: 'Oeste',
  Central: 'Centro',
};

export const ETIQUETAS_FORMATO: Record<string, string> = {
  Supermarket: 'Supermercado',
  Express: 'Tienda Express',
  'Online Warehouse': 'Bodega Online',
};

export const ETIQUETAS_PAGO: Record<string, string> = {
  'Credit Card': 'Tarjeta de Crédito',
  Cash: 'Efectivo',
  Points: 'Puntos de Lealtad',
  'Digital Wallet': 'Billetera Digital',
};

export const ETIQUETAS_LEALTAD: Record<string, string> = {
  Bronze: 'Bronce',
  Silver: 'Plata',
  Gold: 'Oro',
  Platinum: 'Platino',
};

export const ETIQUETAS_CATEGORIA: Record<string, string> = {
  Electronics: 'Electrónica',
  'Home Appliances': 'Electrodomésticos',
  Furniture: 'Muebles',
  Clothing: 'Indumentaria',
  Footwear: 'Calzado',
  Toys: 'Juguetes',
  Groceries: 'Abarrotes',
  Beauty: 'Belleza',
  Automotive: 'Automotriz',
  Sports: 'Deportes',
};

export const NOMBRES_MESES_ES: Record<number, string> = {
  1: 'Enero',
  2: 'Febrero',
  3: 'Marzo',
  4: 'Abril',
  5: 'Mayo',
  6: 'Junio',
  7: 'Julio',
  8: 'Agosto',
  9: 'Septiembre',
  10: 'Octubre',
  11: 'Noviembre',
  12: 'Diciembre',
};

/**
 * Esquema Zod para los filtros globales compartidos entre los módulos BI.
 */
export const esquemaFiltrosGlobales = z.object({
  mesInicio: z.coerce.number().int().min(1).max(12).optional(),
  mesFin: z.coerce.number().int().min(1).max(12).optional(),
  region: z.enum(REGIONES_VALIDAS).optional(),
  formatoTienda: z.enum(FORMATOS_TIENDA_VALIDOS).optional(),
  categoriaId: z.coerce.number().int().min(1).max(10).optional(),
  metodoPago: z.enum(METODOS_PAGO_VALIDOS).optional(),
  nivelLealtad: z.enum(NIVELES_LEALTAD_VALIDOS).optional(),
  incluirDescontinuados: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((v) => v === true || v === 'true')
    .optional(),
});

export type FiltrosGlobales = z.infer<typeof esquemaFiltrosGlobales>;

/**
 * Esquema Zod para el Explorador Multidimensional OLAP con paginación y ordenamiento seguro.
 */
export const esquemaConsultaExplorador = esquemaFiltrosGlobales.extend({
  agruparPor: z
    .enum(['mes', 'region', 'formato_tienda', 'categoria', 'tienda', 'metodo_pago', 'nivel_lealtad'])
    .default('categoria'),
  ordenarPor: z
    .enum(['ingresos', 'utilidad', 'margen_pct', 'unidades', 'transacciones', 'ticket_promedio'])
    .default('ingresos'),
  direccion: z.enum(['asc', 'desc']).default('desc'),
  busqueda: z.string().trim().max(80).optional(),
  pagina: z.coerce.number().int().min(1).default(1),
  limite: z.coerce.number().int().min(5).max(100).default(15),
});

export type ConsultaExplorador = z.infer<typeof esquemaConsultaExplorador>;

/**
 * Esquema Zod para la descarga de reportes corporativos en PDF y Excel (.xlsx).
 */
export const TIPOS_REPORTE_VALIDOS = [
  'maestro',
  'finanzas',
  'marketing',
  'optimizacion',
  'pedidos',
] as const;

export const esquemaSolicitudReporte = esquemaFiltrosGlobales.extend({
  tipo: z.enum(TIPOS_REPORTE_VALIDOS).default('maestro'),
  formato: z.enum(['pdf', 'xlsx']).default('pdf'),
});

export type SolicitudReporte = z.infer<typeof esquemaSolicitudReporte>;
