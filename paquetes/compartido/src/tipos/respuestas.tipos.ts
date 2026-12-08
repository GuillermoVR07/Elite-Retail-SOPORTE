/**
 * Contratos de respuesta tipados para todos los módulos del sistema BI Elite Retail.
 */

export interface KpiEjecutivo {
  ingresosTotales: number;
  costoVentas: number;
  utilidadBruta: number;
  margenBrutoPct: number;
  totalTransacciones: number;
  totalUnidades: number;
  ticketPromedio: number;
  clientesUnicos: number;
  ventasProductosDescontinuadosPct: number;
}

export interface SerieMensual {
  mes: number;
  nombreMes: string;
  ingresos: number;
  costoVentas: number;
  utilidadBruta: number;
  margenPct: number;
  transacciones: number;
  unidades: number;
}

export interface ResumenDimension {
  clave: string;
  etiqueta: string;
  ingresos: number;
  utilidadBruta: number;
  margenPct: number;
  unidades: number;
  transacciones: number;
  participacionPct: number;
}

export interface RecomendacionEjecutiva {
  id: string;
  prioridad: 'Alta' | 'Media' | 'Estrategica';
  area: 'Finanzas' | 'Marketing' | 'Operaciones' | 'Calidad de Datos' | 'Optimizacion';
  titulo: string;
  diagnostico: string;
  accionRecomendada: string;
  impactoEstimado: string;
}

export interface RespuestaResumenEjecutivo {
  kpis: KpiEjecutivo;
  serieMensual: SerieMensual[];
  porRegion: ResumenDimension[];
  porFormato: ResumenDimension[];
  porMetodoPago: ResumenDimension[];
  topCategorias: ResumenDimension[];
  topTiendas: Array<{
    tiendaId: number;
    nombreTienda: string;
    region: string;
    formato: string;
    superficieFt2: number;
    ingresos: number;
    utilidadBruta: number;
    margenPct: number;
    ingresosPorFt2: number;
  }>;
  recomendaciones: RecomendacionEjecutiva[];
  tiempoConsultaMs: number;
}

export interface TablaEsquemaDw {
  nombreTabla: string;
  tipo: 'Hechos' | 'Dimension' | 'Cubo Optimizado' | 'Auditoria';
  registros: number;
  descripcion: string;
  llavePrimaria: string;
  indices: string[];
}

export interface ReglaLimpiezaAuditoria {
  codigo: string;
  entidad: string;
  problemaDetectado: string;
  registrosAfectados: number;
  accionCorrectiva: string;
  impactoEmpresa: string;
}

export interface RespuestaAlmacenDatos {
  estadoMotor: string;
  archivoSqlite: string;
  tamanoMb: number;
  fechaUltimaCarga: string;
  duracionEtlSegundos: number;
  registrosFuenteTotales: number;
  registrosLimpiosCargados: number;
  registrosCuarentena: number;
  registrosSaneados: number;
  indiceCalidadDatosPct: number;
  tablas: TablaEsquemaDw[];
  reglasLimpieza: ReglaLimpiezaAuditoria[];
  benchmarkOptimizacion: Array<{
    consulta: string;
    sinIndiceEstimadoMs: number;
    conCuboEIndiceMs: number;
    mejoraFactor: string;
  }>;
}

export interface EstadisticoDescriptivo {
  variable: string;
  unidad: string;
  n: number;
  media: number;
  desviacionEstandar: number;
  minimo: number;
  p25: number;
  mediana: number;
  p75: number;
  maximo: number;
  iqr: number;
  coeficienteVariacionPct: number;
}

export interface RespuestaEstadistica {
  descriptivos: EstadisticoDescriptivo[];
  distribucionCantidad: Array<{ cantidad: number; transacciones: number; porcentaje: number }>;
  correlaciones: Array<{
    variableX: string;
    variableY: string;
    coeficienteR: number;
    rCuadrado: number;
    interpretacion: string;
  }>;
  anovaFormato: {
    estadisticoF: number;
    gradosLibertadEntre: number;
    gradosLibertadDentro: number;
    valorP: number;
    significativo: boolean;
    grupos: Array<{ grupo: string; n: number; mediaIngreso: number; desviacion: number }>;
    interpretacion: string;
  };
  anovaRegion: {
    estadisticoF: number;
    gradosLibertadEntre: number;
    gradosLibertadDentro: number;
    valorP: number;
    significativo: boolean;
    grupos: Array<{ grupo: string; n: number; mediaIngreso: number; desviacion: number }>;
    interpretacion: string;
  };
  chiCuadradoPagoLealtad: {
    estadisticoChi2: number;
    gradosLibertad: number;
    valorP: number;
    independiente: boolean;
    interpretacion: string;
    matriz: Array<{ nivelLealtad: string; creditCard: number; cash: number; points: number; digitalWallet: number }>;
  };
  tendenciaLinealMensual: {
    pendienteMensualUsd: number;
    interceptoUsd: number;
    rCuadrado: number;
    proyeccionEnero2026Usd: number;
    interpretacion: string;
    puntos: Array<{ mes: number; nombreMes: string; realUsd: number; tendenciaUsd: number }>;
  };
  tiempoConsultaMs: number;
}

export interface ResultadoEscenario {
  nombre: string;
  descripcion: string;
  ingresos: number;
  costoVentas: number;
  utilidadBruta: number;
  gastosOperativos: number;
  ebitdaEstimado: number;
  margenBrutoPct: number;
  margenOperativoPct: number;
  deltaEbitdaUsd: number;
  deltaEbitdaPct: number;
  unidadesProyectadas: number;
}

export interface RespuestaEscenarios {
  parametrosAplicados: {
    variacionPrecioPct: number;
    variacionCostoPct: number;
    variacionDemandaPct: number;
    elasticidadPrecio: number;
    tasaGastoOperativoPct: number;
  };
  escenarios: ResultadoEscenario[];
  sensibilidadPrecioMargen: Array<{
    variacionPrecioPct: number;
    ingresos: number;
    ebitda: number;
  }>;
  interpretacionEjecutiva: string;
}

export interface RespuestaFinanzas {
  estadoResultados: {
    ingresosBrutos: number;
    costoVentas: number;
    utilidadBruta: number;
    margenBrutoPct: number;
    gastosOperativosEstimados: number;
    utilidadOperativaEbit: number;
    margenOperativoPct: number;
    ingresosProductosActivos: number;
    ingresosProductosDescontinuados: number;
  };
  rentabilidadCategorias: Array<{
    categoriaId: number;
    categoria: string;
    departamento: string;
    ingresos: number;
    costoVentas: number;
    utilidadBruta: number;
    margenPct: number;
    roiInventario: number;
  }>;
  productividadTiendas: Array<{
    tiendaId: number;
    nombreTienda: string;
    formato: string;
    region: string;
    superficieFt2: number;
    ingresos: number;
    utilidadBruta: number;
    ingresosPorFt2: number;
    utilidadPorFt2: number;
  }>;
  capitalTrabajoProveedores: Array<{
    plazoPago: string;
    cantidadProveedores: number;
    costoComprasTotal: number;
    limiteCreditoAgregado: number;
    participacionCogsPct: number;
    riesgoLiquidez: 'Bajo' | 'Moderado' | 'Alto';
  }>;
  alternativasDecision: Array<{
    codigo: string;
    nombre: string;
    inversionEstimadaUsd: number;
    beneficioAnualEsperadoUsd: number;
    roiPct: number;
    paybackMeses: number;
    nivelRiesgo: 'Bajo' | 'Medio' | 'Alto';
    recomendada: boolean;
    justificacion: string;
  }>;
  tiempoConsultaMs: number;
}

export interface RespuestaMarketing {
  kpisMarketing: {
    clientesActivos: number;
    clientesTotalesRegistrados: number;
    tasaActivacionPct: number;
    frecuenciaPromedioAnual: number;
    ticketPromedioGlobal: number;
    clvPromedioAnualUsd: number;
    clientesAltoValorPct: number;
  };
  segmentacionRfm: Array<{
    segmento: string;
    clientes: number;
    participacionClientesPct: number;
    ingresosTotales: number;
    participacionIngresosPct: number;
    frecuenciaMedia: number;
    recenciaMediaDias: number;
    ticketMedio: number;
    estrategiaSugerida: string;
  }>;
  porNivelLealtad: Array<{
    nivel: string;
    clientes: number;
    ingresos: number;
    utilidadBruta: number;
    ticketPromedio: number;
    frecuenciaMedia: number;
    clvAnual: number;
  }>;
  demografiaEdad: Array<{
    rangoEdad: string;
    clientes: number;
    ingresos: number;
    ticketPromedio: number;
  }>;
  porMetodoPago: Array<{
    metodoPago: string;
    transacciones: number;
    ingresos: number;
    participacionPct: number;
  }>;
  oportunidadesComerciales: Array<{
    titulo: string;
    segmentoObjetivo: string;
    potencialIngresosUsd: number;
    accionConcreta: string;
  }>;
  tiempoConsultaMs: number;
}

export interface AsignacionCategoriaOptima {
  categoriaId: number;
  categoria: string;
  unidadesBase: number;
  unidadesOptimas: number;
  variacionUnidadesPct: number;
  inversionBaseUsd: number;
  inversionOptimaUsd: number;
  utilidadBaseUsd: number;
  utilidadOptimaUsd: number;
  margenPorDolarInvertido: number;
  estadoTope: 'En Piso Mínimo' | 'Intermedio' | 'En Techo Demanda';
}

export interface RestriccionOptimizacion {
  nombre: string;
  unidad: string;
  limiteDisponible: number;
  usoOptimo: number;
  holgura: number;
  porcentajeUso: number;
  esActiva: boolean;
}

export interface RespuestaOptimizacion {
  estadoSolver: 'Optimo' | 'Factible Ajustado';
  metodoMatematico: string;
  funcionObjetivoDescripcion: string;
  resumenComparativo: {
    inversionBaseUsd: number;
    inversionOptimaUsd: number;
    utilidadBaseUsd: number;
    utilidadOptimaUsd: number;
    utilidadIncrementalUsd: number;
    mejoraPorcentualPct: number;
    roiBasePct: number;
    roiOptimoPct: number;
  };
  asignacionPorCategoria: AsignacionCategoriaOptima[];
  restricciones: RestriccionOptimizacion[];
  alternativaSeleccionada: {
    titulo: string;
    resumenEjecutivo: string;
    pasosImplementacion: string[];
  };
  tiempoResolucionMs: number;
}

export interface RespuestaExplorador {
  agruparPor: string;
  pagina: number;
  limite: number;
  totalFilas: number;
  totalPaginas: number;
  totalesGenerales: {
    ingresos: number;
    costoVentas: number;
    utilidadBruta: number;
    margenPct: number;
    unidades: number;
    transacciones: number;
  };
  filas: Array<{
    clave: string;
    etiqueta: string;
    subtitulo: string;
    transacciones: number;
    unidades: number;
    ingresos: number;
    costoVentas: number;
    utilidadBruta: number;
    margenPct: number;
    ticketPromedio: number;
    participacionPct: number;
  }>;
  tiempoConsultaMs: number;
}
