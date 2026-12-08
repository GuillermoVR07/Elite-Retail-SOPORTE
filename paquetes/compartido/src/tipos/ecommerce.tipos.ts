/**
 * Tipos de respuesta del sistema E-commerce y Módulos Operativos de Elite Retail.
 */

export interface ProductoTienda {
  productoId: number;
  nombreProducto: string;
  codigoSku: string;
  categoriaId: number;
  nombreCategoria: string;
  departamento: string;
  proveedorId: number;
  nombreProveedor: string;
  costoUnitario: number;
  precioVenta: number;
  margenPct: number;
  pesoKg: number;
  estaActivo: boolean;
  estadoCatalogo: string;
  nivelReposicion: number;
  marca: string;
  color: string;
  material: string;
  imagenUrl: string;
  unidadesVendidasHistoricas: number;
}

export interface RespuestaCatalogo {
  pagina: number;
  limite: number;
  totalProductos: number;
  totalPaginas: number;
  productos: ProductoTienda[];
  categoriasDisponibles: Array<{
    categoriaId: number;
    nombre: string;
    cantidadProductos: number;
    imagenUrl: string;
  }>;
  marcasDestacadas: string[];
  tiempoConsultaMs: number;
}

export interface LineaPedidoDetalle {
  transaccionId: number;
  productoId: number;
  nombreProducto: string;
  codigoSku: string;
  categoria: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  imagenUrl: string;
}

export interface PedidoRegistrado {
  pedidoId: string;
  origen: 'Ecommerce' | 'Historico OLTP';
  fechaIso: string;
  clienteId: number;
  nombreCliente: string;
  nivelLealtad: string;
  tiendaId: number;
  nombreTienda: string;
  region: string;
  metodoPago: string;
  totalUnidades: number;
  totalUsd: number;
  utilidadEstimadaUsd: number;
  notasEntrega: string;
  estado: 'Completado';
  lineas: LineaPedidoDetalle[];
}

export interface RespuestaListaPedidos {
  totalPedidosEcommerce: number;
  montoTotalEcommerceUsd: number;
  pedidosEcommerce: PedidoRegistrado[];
  ultimasTransaccionesHistoricas: Array<{
    transaccionId: number;
    fechaIso: string;
    nombreCliente: string;
    nombreProducto: string;
    nombreTienda: string;
    metodoPago: string;
    cantidad: number;
    totalUsd: number;
  }>;
}

export interface ClienteResumen {
  clienteId: number;
  nombreCompleto: string;
  correo: string;
  telefono: string;
  ciudad: string;
  nivelLealtad: string;
  rangoEdad: string;
  segmentoRfm: string;
  frecuenciaCompras: number;
  gastoTotalUsd: number;
  ultimaCompraFecha: string;
}

export interface RespuestaClientes {
  pagina: number;
  limite: number;
  totalClientes: number;
  totalPaginas: number;
  clientes: ClienteResumen[];
}

export interface RespuestaDirectorioOperativo {
  tiendas: Array<{
    tiendaId: number;
    nombreTienda: string;
    formato: string;
    region: string;
    anioApertura: number;
    superficieFt2: number;
    ingresosHistoricosUsd: number;
  }>;
  proveedores: Array<{
    proveedorId: number;
    nombreEmpresa: string;
    personaContacto: string;
    correo: string;
    telefono: string;
    pais: string;
    plazoPago: string;
    limiteCredito: number;
    productosCatalogo: number;
  }>;
}
