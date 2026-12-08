import { z } from 'zod';
import { METODOS_PAGO_VALIDOS } from './filtros.esquema';

/**
 * Mapa de imagen local estática por ID de categoría (100% offline en public/imagenes/categorias/).
 */
export const IMAGENES_CATEGORIA: Record<number, string> = {
  1: '/imagenes/categorias/electronica.svg',
  2: '/imagenes/categorias/electrodomesticos.svg',
  3: '/imagenes/categorias/muebles.svg',
  4: '/imagenes/categorias/indumentaria.svg',
  5: '/imagenes/categorias/calzado.svg',
  6: '/imagenes/categorias/juguetes.svg',
  7: '/imagenes/categorias/abarrotes.svg',
  8: '/imagenes/categorias/belleza.svg',
  9: '/imagenes/categorias/automotriz.svg',
  10: '/imagenes/categorias/deportes.svg',
};

/**
 * Filtros validados con Zod para el catálogo E-commerce de los 2,000 productos.
 */
export const esquemaConsultaCatalogo = z.object({
  busqueda: z.string().trim().max(100).optional(),
  categoriaId: z.coerce.number().int().min(1).max(10).optional(),
  marca: z.string().trim().max(80).optional(),
  precioMin: z.coerce.number().min(0).max(50000).optional(),
  precioMax: z.coerce.number().min(0).max(50000).optional(),
  soloActivos: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((v) => v === true || v === 'true')
    .optional(),
  ordenarPor: z
    .enum(['mas_vendidos', 'precio_asc', 'precio_desc', 'margen_desc', 'nombre_asc'])
    .default('mas_vendidos'),
  pagina: z.coerce.number().int().min(1).default(1),
  limite: z.coerce.number().int().min(6).max(48).default(12),
});

export type ConsultaCatalogo = z.infer<typeof esquemaConsultaCatalogo>;

/**
 * Validación Zod para registrar una compra real desde el Checkout del E-commerce.
 */
export const esquemaItemCarrito = z.object({
  productoId: z.coerce.number().int().positive(),
  cantidad: z.coerce.number().int().min(1).max(50),
});

export const esquemaCrearPedido = z.object({
  clienteId: z.coerce.number().int().positive(),
  tiendaId: z.coerce.number().int().min(1).max(20),
  metodoPago: z.enum(METODOS_PAGO_VALIDOS),
  notasEntrega: z.string().trim().max(240).optional(),
  items: z.array(esquemaItemCarrito).min(1).max(25),
});

export type EntradaCrearPedido = z.infer<typeof esquemaCrearPedido>;

/**
 * Validación Zod para crear o actualizar un producto en el módulo de Gestión de Inventario.
 */
export const esquemaCrearProducto = z.object({
  nombreProducto: z.string().trim().min(3).max(120),
  codigoSku: z.string().trim().min(3).max(40),
  categoriaId: z.coerce.number().int().min(1).max(10),
  proveedorId: z.coerce.number().int().min(1).max(100),
  costoUnitario: z.coerce.number().positive().max(20000),
  precioVenta: z.coerce.number().positive().max(50000),
  pesoKg: z.coerce.number().positive().max(500).default(5),
  nivelReposicion: z.coerce.number().int().min(1).max(1000).default(25),
  marca: z.string().trim().min(2).max(80),
  color: z.string().trim().min(2).max(40).default('Neutro'),
  material: z.string().trim().min(2).max(40).default('Estándar'),
});

export type EntradaCrearProducto = z.infer<typeof esquemaCrearProducto>;

export const esquemaActualizarProducto = z.object({
  precioVenta: z.coerce.number().positive().max(50000).optional(),
  costoUnitario: z.coerce.number().positive().max(20000).optional(),
  nivelReposicion: z.coerce.number().int().min(1).max(1000).optional(),
  estaActivo: z.boolean().optional(),
});

export type EntradaActualizarProducto = z.infer<typeof esquemaActualizarProducto>;

/**
 * Validación Zod para buscar clientes (100,000 registros) o pedidos.
 */
export const esquemaConsultaClientes = z.object({
  busqueda: z.string().trim().max(80).optional(),
  nivelLealtad: z.enum(['Bronze', 'Silver', 'Gold', 'Platinum']).optional(),
  segmentoRfm: z.string().trim().max(40).optional(),
  pagina: z.coerce.number().int().min(1).default(1),
  limite: z.coerce.number().int().min(5).max(50).default(15),
});

export type ConsultaClientes = z.infer<typeof esquemaConsultaClientes>;
