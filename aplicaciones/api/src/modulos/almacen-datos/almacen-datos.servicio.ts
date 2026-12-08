import { Injectable } from '@nestjs/common';
import { RespuestaAlmacenDatos, TablaEsquemaDw } from '@elite-retail/compartido';
import { ConexionDwServicio } from '../../base-datos/conexion-dw.servicio';

interface FilaBitacora {
  fecha_ejecucion: string;
  duracion_segundos: number;
  registros_fuente_totales: number;
  registros_cargados: number;
  registros_cuarentena: number;
  registros_saneados: number;
  indice_calidad_pct: number;
  resumen_reglas_json: string;
  benchmarks_json: string;
}

@Injectable()
export class AlmacenDatosServicio {
  constructor(private readonly dw: ConexionDwServicio) {}

  obtenerResumen(): RespuestaAlmacenDatos {
    const bitacora = this.dw.consultarUno<FilaBitacora>(
      'SELECT * FROM bitacora_etl ORDER BY id DESC LIMIT 1'
    );

    const contar = (tabla: string): number => {
      const fila = this.dw.consultarUno<{ total: number }>(`SELECT COUNT(*) AS total FROM ${tabla}`);
      return fila?.total ?? 0;
    };

    const totalVentasOlap =
      this.dw.consultarUno<{ total: number }>('SELECT COALESCE(SUM(transacciones), 0) AS total FROM cubo_mensual_olap')
        ?.total ?? 0;

    const tablas: TablaEsquemaDw[] = [
      {
        nombreTabla: 'hechos_ventas',
        tipo: 'Hechos',
        registros: Math.max(contar('hechos_ventas'), totalVentasOlap),
        descripcion: 'Tabla central de transacciones limpias 2025 con métricas de ingresos, COGS, utilidad y banderas de calidad.',
        llavePrimaria: 'transaccion_id',
        indices: ['idx_hechos_mes_tienda_cat', 'idx_hechos_cliente', 'idx_hechos_producto', 'idx_hechos_pago', 'idx_hechos_fecha'],
      },
      {
        nombreTabla: 'dim_fecha',
        tipo: 'Dimension',
        registros: contar('dim_fecha'),
        descripcion: 'Calendario fiscal 2025 con jerarquía año, trimestre, mes, día de semana y fin de semana.',
        llavePrimaria: 'fecha_clave',
        indices: ['PRIMARY KEY (fecha_clave)'],
      },
      {
        nombreTabla: 'dim_tienda',
        tipo: 'Dimension',
        registros: contar('dim_tienda'),
        descripcion: 'Catálogo de las 20 tiendas Elite Retail con formato comercial, región y superficie en pies cuadrados.',
        llavePrimaria: 'tienda_id',
        indices: ['idx_dim_tienda_region_formato'],
      },
      {
        nombreTabla: 'dim_producto',
        tipo: 'Dimension',
        registros: contar('dim_producto'),
        descripcion: 'Catálogo desnormalizado (producto + categoría + departamento) con costo, precio, margen y estado de catálogo.',
        llavePrimaria: 'producto_id',
        indices: ['idx_dim_producto_cat_activo'],
      },
      {
        nombreTabla: 'dim_proveedor',
        tipo: 'Dimension',
        registros: contar('dim_proveedor'),
        descripcion: 'Directorio de 100 proveedores con teléfonos normalizados, límite de crédito y condiciones de pago.',
        llavePrimaria: 'proveedor_id',
        indices: ['PRIMARY KEY (proveedor_id)'],
      },
      {
        nombreTabla: 'dim_cliente',
        tipo: 'Dimension',
        registros: contar('dim_cliente'),
        descripcion: 'Maestro saneado de 100,000 clientes con fechas de registro corregidas, rango etario y nivel de lealtad.',
        llavePrimaria: 'cliente_id',
        indices: ['idx_dim_cliente_lealtad_edad'],
      },
      {
        nombreTabla: 'dim_personal',
        tipo: 'Dimension',
        registros: contar('dim_personal'),
        descripcion: 'Registro de 500 colaboradores con tienda base, cargo, modalidad y fecha de contratación.',
        llavePrimaria: 'personal_id',
        indices: ['PRIMARY KEY (personal_id)'],
      },
      {
        nombreTabla: 'cubo_mensual_olap',
        tipo: 'Cubo Optimizado',
        registros: contar('cubo_mensual_olap'),
        descripcion: 'Cubo preagregado por mes × tienda × categoría × pago × lealtad para consultas instantáneas (< 20 ms).',
        llavePrimaria: 'Compuesta OLAP',
        indices: ['idx_cubo_olap_filtros', 'idx_cubo_olap_tienda'],
      },
      {
        nombreTabla: 'cubo_clientes_rfm',
        tipo: 'Cubo Optimizado',
        registros: contar('cubo_clientes_rfm'),
        descripcion: 'Matriz RFM precalculada por quintiles sobre los 100,000 clientes para segmentación instantánea.',
        llavePrimaria: 'cliente_id',
        indices: ['idx_cubo_rfm_segmento', 'idx_cubo_rfm_edad'],
      },
      {
        nombreTabla: 'cubo_proveedores',
        tipo: 'Cubo Optimizado',
        registros: contar('cubo_proveedores'),
        descripcion: 'Exposición consolidada de compras, COGS y límite de crédito por proveedor y plazo de pago.',
        llavePrimaria: 'proveedor_id',
        indices: ['idx_cubo_prov_plazo'],
      },
      {
        nombreTabla: 'cubo_estadistica_diaria',
        tipo: 'Cubo Optimizado',
        registros: contar('cubo_estadistica_diaria'),
        descripcion: 'Agregado diario por tienda, formato y región para pruebas ANOVA y análisis de dispersión.',
        llavePrimaria: 'Compuesta diaria',
        indices: ['idx_cubo_diaria_formato_region'],
      },
      {
        nombreTabla: 'cuarentena_etl',
        tipo: 'Auditoria',
        registros: contar('cuarentena_etl'),
        descripcion: 'Bóveda de aislamiento para registros corruptos, incompletos o con llaves inválidas rechazados antes de cargar.',
        llavePrimaria: 'id',
        indices: ['PRIMARY KEY (id)'],
      },
    ];

    return {
      estadoMotor: 'SQLite Nativo (WAL + Caché 64MB + MMAP 256MB)',
      archivoSqlite: 'datos/dw_elite_retail.sqlite',
      tamanoMb: this.dw.obtenerTamanoMb(),
      fechaUltimaCarga: bitacora?.fecha_ejecucion ?? new Date().toISOString(),
      duracionEtlSegundos: bitacora?.duracion_segundos ?? 0,
      registrosFuenteTotales: bitacora?.registros_fuente_totales ?? 0,
      registrosLimpiosCargados: bitacora?.registros_cargados ?? 0,
      registrosCuarentena: bitacora?.registros_cuarentena ?? 0,
      registrosSaneados: bitacora?.registros_saneados ?? 0,
      indiceCalidadDatosPct: bitacora?.indice_calidad_pct ?? 100,
      tablas,
      reglasLimpieza: bitacora ? JSON.parse(bitacora.resumen_reglas_json) : [],
      benchmarkOptimizacion: bitacora ? JSON.parse(bitacora.benchmarks_json) : [],
    };
  }
}
