import {
  ConsultaCatalogo,
  ConsultaClientes,
  ConsultaExplorador,
  EntradaActualizarProducto,
  EntradaCrearPedido,
  EntradaCrearProducto,
  EntradaSimulacionEscenario,
  FiltrosGlobales,
  ParametrosOptimizacion,
  PedidoRegistrado,
  ProductoTienda,
  RespuestaAlmacenDatos,
  RespuestaCatalogo,
  RespuestaClientes,
  RespuestaDirectorioOperativo,
  RespuestaEscenarios,
  RespuestaEstadistica,
  RespuestaExplorador,
  RespuestaFinanzas,
  RespuestaListaPedidos,
  RespuestaMarketing,
  RespuestaOptimizacion,
  RespuestaResumenEjecutivo,
} from '@elite-retail/compartido';

const BASE_API = '/api/v1';

function construirQuery(params: Record<string, string | number | boolean | undefined>): string {
  const sp = new URLSearchParams();
  for (const [clave, valor] of Object.entries(params)) {
    if (valor !== undefined && valor !== '') {
      sp.set(clave, String(valor));
    }
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

async function solicitarJson<T>(ruta: string, opciones?: RequestInit): Promise<T> {
  const respuesta = await fetch(`${BASE_API}${ruta}`, {
    ...opciones,
    headers: {
      'Content-Type': 'application/json',
      ...(opciones?.headers ?? {}),
    },
    cache: 'no-store',
  });

  if (!respuesta.ok) {
    let detalle = `Error HTTP ${respuesta.status}`;
    try {
      const cuerpo = (await respuesta.json()) as { mensaje?: string; message?: string };
      if (cuerpo.mensaje) detalle = cuerpo.mensaje;
      else if (cuerpo.message) detalle = cuerpo.message;
    } catch {
      // mantener mensaje por defecto
    }
    throw new Error(detalle);
  }
  return (await respuesta.json()) as T;
}

export const apiBi = {
  // --- Módulos E-commerce y Operativos ---
  consultarCatalogo(params: Partial<ConsultaCatalogo>): Promise<RespuestaCatalogo> {
    return solicitarJson(`/tienda/catalogo${construirQuery(params)}`);
  },

  obtenerProducto(id: number): Promise<{ producto: ProductoTienda; relacionados: ProductoTienda[] }> {
    return solicitarJson(`/tienda/productos/${id}`);
  },

  crearProducto(entrada: EntradaCrearProducto): Promise<ProductoTienda> {
    return solicitarJson('/tienda/productos', {
      method: 'POST',
      body: JSON.stringify(entrada),
    });
  },

  actualizarProducto(id: number, entrada: EntradaActualizarProducto): Promise<ProductoTienda> {
    return solicitarJson(`/tienda/productos/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(entrada),
    });
  },

  listarPedidos(): Promise<RespuestaListaPedidos> {
    return solicitarJson('/tienda/pedidos');
  },

  registrarPedido(entrada: EntradaCrearPedido): Promise<PedidoRegistrado> {
    return solicitarJson('/tienda/pedidos', {
      method: 'POST',
      body: JSON.stringify(entrada),
    });
  },

  consultarClientes(params: Partial<ConsultaClientes>): Promise<RespuestaClientes> {
    return solicitarJson(`/tienda/clientes${construirQuery(params)}`);
  },

  obtenerDirectorio(): Promise<RespuestaDirectorioOperativo> {
    return solicitarJson('/tienda/directorio');
  },

  // --- Módulos del Panel Gerencial y Reportería ---
  obtenerResumenEjecutivo(filtros: FiltrosGlobales): Promise<RespuestaResumenEjecutivo> {
    return solicitarJson(`/resumen-ejecutivo${construirQuery(filtros)}`);
  },

  obtenerAlmacenDatos(): Promise<RespuestaAlmacenDatos> {
    return solicitarJson('/almacen-datos/resumen');
  },

  obtenerEstadistica(): Promise<RespuestaEstadistica> {
    return solicitarJson('/estadistica/eda');
  },

  simularEscenario(entrada: EntradaSimulacionEscenario): Promise<RespuestaEscenarios> {
    return solicitarJson('/escenarios/simular', {
      method: 'POST',
      body: JSON.stringify(entrada),
    });
  },

  obtenerFinanzas(filtros: FiltrosGlobales): Promise<RespuestaFinanzas> {
    return solicitarJson(`/finanzas/resumen${construirQuery(filtros)}`);
  },

  obtenerMarketing(): Promise<RespuestaMarketing> {
    return solicitarJson('/marketing/resumen');
  },

  resolverOptimizacion(params: ParametrosOptimizacion): Promise<RespuestaOptimizacion> {
    return solicitarJson('/optimizacion/resolver', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  consultarExplorador(params: Partial<ConsultaExplorador>): Promise<RespuestaExplorador> {
    return solicitarJson(`/explorador/consultar${construirQuery(params)}`);
  },

  obtenerUrlExportacionCsv(params: Partial<ConsultaExplorador>): string {
    return `${BASE_API}/explorador/exportar${construirQuery(params)}`;
  },

  obtenerCatalogoReportes(): Promise<
    Array<{
      tipo: 'maestro' | 'finanzas' | 'marketing' | 'optimizacion' | 'pedidos';
      titulo: string;
      categoria: string;
      descripcion: string;
      seccionesIncluidas: string[];
      formatos: Array<'pdf' | 'xlsx'>;
    }>
  > {
    return solicitarJson('/reportes/catalogo');
  },

  obtenerUrlDescargaReporte(
    tipo: 'maestro' | 'finanzas' | 'marketing' | 'optimizacion' | 'pedidos',
    formato: 'pdf' | 'xlsx',
    filtros: FiltrosGlobales = {}
  ): string {
    return `${BASE_API}/reportes/descargar${construirQuery({ ...filtros, tipo, formato })}`;
  },
};
