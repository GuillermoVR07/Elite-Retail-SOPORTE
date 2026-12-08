/**
 * Catálogo oficial de Indicadores Clave de Desempeño (KPIs) — Fase 1 (Proyecto Integrador I).
 * Centralizado en el paquete compartido para garantizar coherencia entre documentación, API y tooltips del Frontend.
 */
export interface DefinicionKpi {
  codigo: string;
  nombre: string;
  formula: string;
  unidad: 'USD' | 'Porcentaje' | 'Entero' | 'USD/ft²' | 'Ratio';
  faseAcademica: string;
  descripcionSimple: string;
  metaReferencia: string;
}

export const CATALOGO_KPIS: DefinicionKpi[] = [
  {
    codigo: 'KPI-01',
    nombre: 'Ingresos Brutos Totales',
    formula: 'SUM(cantidad × precio_venta)',
    unidad: 'USD',
    faseAcademica: 'Fase 1 y Fase 4 (Finanzas)',
    descripcionSimple: 'Total facturado por las ventas realizadas en las 20 tiendas de Elite Retail.',
    metaReferencia: 'Sostener crecimiento mensual positivo y evitar concentración > 25% en una sola región.',
  },
  {
    codigo: 'KPI-02',
    nombre: 'Utilidad Bruta',
    formula: 'Ingresos Brutos − Costo de Ventas (COGS)',
    unidad: 'USD',
    faseAcademica: 'Fase 1 y Fase 4 (Finanzas)',
    descripcionSimple: 'Ganancia directa obtenida después de descontar el costo unitario de adquisición de los productos.',
    metaReferencia: 'Maximizar contribución total optimizando el mix hacia categorías de mayor retorno.',
  },
  {
    codigo: 'KPI-03',
    nombre: 'Margen Bruto (%)',
    formula: '(Utilidad Bruta / Ingresos Brutos) × 100',
    unidad: 'Porcentaje',
    faseAcademica: 'Fase 1 y Fase 4 (Finanzas)',
    descripcionSimple: 'Porcentaje de cada dólar vendido que queda como ganancia bruta antes de gastos operativos.',
    metaReferencia: 'Mantener >= 72% consolidado y detectar categorías por debajo del promedio corporativo.',
  },
  {
    codigo: 'KPI-04',
    nombre: 'Ticket Promedio',
    formula: 'Ingresos Brutos / Total de Transacciones',
    unidad: 'USD',
    faseAcademica: 'Fase 1 y Fase 4 (Marketing)',
    descripcionSimple: 'Valor promedio que gasta un cliente cada vez que realiza una compra.',
    metaReferencia: 'Superar USD $8,500 por orden mediante estrategias de venta cruzada y fidelización.',
  },
  {
    codigo: 'KPI-05',
    nombre: 'Productividad por Pie Cuadrado',
    formula: 'Ingresos de la Tienda / Superficie (ft²)',
    unidad: 'USD/ft²',
    faseAcademica: 'Fase 4 (Finanzas) y Fase 5 (Optimización)',
    descripcionSimple: 'Mide cuánto dinero genera cada pie cuadrado de espacio físico comercial o bodega.',
    metaReferencia: 'Identificar tiendas subutilizadas y priorizar inventario en locales de mayor eficiencia espacial.',
  },
  {
    codigo: 'KPI-06',
    nombre: 'Valor de Vida del Cliente (CLV)',
    formula: 'Ticket Promedio × Frecuencia Anual × Margen Bruto',
    unidad: 'USD',
    faseAcademica: 'Fase 4 (Marketing)',
    descripcionSimple: 'Contribución bruta promedio generada por cada cliente activo durante el horizonte anual.',
    metaReferencia: 'Retener segmentos Campeones y Leales y migrar clientes En Riesgo con campañas focalizadas.',
  },
  {
    codigo: 'KPI-07',
    nombre: 'Índice de Calidad de Datos (DQI)',
    formula: '(Registros sin Anomalías / Total Registros Procesados) × 100',
    unidad: 'Porcentaje',
    faseAcademica: 'Fase 2 (Data Warehousing)',
    descripcionSimple: 'Porcentaje de registros que cumplieron todas las reglas de integridad y consistencia temporal.',
    metaReferencia: 'Corregir o aislar el 100% de errores estructurales antes de la carga al Data Warehouse.',
  },
  {
    codigo: 'KPI-08',
    nombre: 'Utilidad Incremental por Optimización',
    formula: 'Utilidad Óptima (LP) − Utilidad del Mix Base',
    unidad: 'USD',
    faseAcademica: 'Fase 5 (Optimización Empresarial)',
    descripcionSimple: 'Ganancia adicional que Elite Retail puede capturar reasignando su presupuesto de inventario con Programación Lineal.',
    metaReferencia: 'Capturar una mejora positiva respetando límites de presupuesto, espacio y crédito de proveedores.',
  },
];
