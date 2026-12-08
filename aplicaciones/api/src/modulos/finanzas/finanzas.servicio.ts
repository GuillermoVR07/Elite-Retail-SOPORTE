import { Injectable } from '@nestjs/common';
import {
  ETIQUETAS_CATEGORIA,
  ETIQUETAS_FORMATO,
  ETIQUETAS_REGION,
  FiltrosGlobales,
  RespuestaFinanzas,
} from '@elite-retail/compartido';
import { ConexionDwServicio } from '../../base-datos/conexion-dw.servicio';
import { construirClausulaFiltrosOlap } from '../../comun/constructor-filtros-sql.util';

@Injectable()
export class FinanzasServicio {
  constructor(private readonly dw: ConexionDwServicio) {}

  obtenerAnalisisFinanciero(filtros: FiltrosGlobales): RespuestaFinanzas {
    const inicio = performance.now();
    const { clausulaWhere, parametros } = construirClausulaFiltrosOlap(filtros);

    // 1. Estado de Resultados Consolidado (P&L)
    const pnl = this.dw.consultarUno<{
      ingresos: number;
      cogs: number;
      utilidad: number;
      ing_activos: number;
      ing_desc: number;
    }>(
      `SELECT
        COALESCE(SUM(ingresos), 0) AS ingresos,
        COALESCE(SUM(costo_ventas), 0) AS cogs,
        COALESCE(SUM(utilidad_bruta), 0) AS utilidad,
        COALESCE(SUM(CASE WHEN es_producto_descontinuado = 0 THEN ingresos ELSE 0 END), 0) AS ing_activos,
        COALESCE(SUM(CASE WHEN es_producto_descontinuado = 1 THEN ingresos ELSE 0 END), 0) AS ing_desc
      FROM cubo_mensual_olap ${clausulaWhere}`,
      ...parametros
    );

    const ingresosBrutos = Number((pnl?.ingresos ?? 0).toFixed(2));
    const costoVentas = Number((pnl?.cogs ?? 0).toFixed(2));
    const utilidadBruta = Number((pnl?.utilidad ?? 0).toFixed(2));
    const margenBrutoPct = ingresosBrutos > 0 ? Number(((utilidadBruta / ingresosBrutos) * 100).toFixed(2)) : 0;
    // Benchmark gastos operativos retail (28% de ingresos: nómina, logística, arrendamiento, tecnología)
    const gastosOperativosEstimados = Number((ingresosBrutos * 0.28).toFixed(2));
    const utilidadOperativaEbit = Number((utilidadBruta - gastosOperativosEstimados).toFixed(2));
    const margenOperativoPct = ingresosBrutos > 0 ? Number(((utilidadOperativaEbit / ingresosBrutos) * 100).toFixed(2)) : 0;

    // 2. Rentabilidad por Categoría
    const filasCat = this.dw.consultarTodos<{
      categoria_id: number;
      nombre_categoria: string;
      departamento: string;
      ingresos: number;
      cogs: number;
      utilidad: number;
    }>(
      `SELECT categoria_id, nombre_categoria, departamento,
              SUM(ingresos) AS ingresos, SUM(costo_ventas) AS cogs, SUM(utilidad_bruta) AS utilidad
       FROM cubo_mensual_olap ${clausulaWhere}
       GROUP BY categoria_id ORDER BY utilidad DESC`,
      ...parametros
    );

    const rentabilidadCategorias = filasCat.map((c) => ({
      categoriaId: c.categoria_id,
      categoria: ETIQUETAS_CATEGORIA[c.nombre_categoria] ?? c.nombre_categoria,
      departamento: c.departamento,
      ingresos: Number(c.ingresos.toFixed(2)),
      costoVentas: Number(c.cogs.toFixed(2)),
      utilidadBruta: Number(c.utilidad.toFixed(2)),
      margenPct: c.ingresos > 0 ? Number(((c.utilidad / c.ingresos) * 100).toFixed(2)) : 0,
      roiInventario: c.cogs > 0 ? Number(((c.utilidad / c.cogs) * 100).toFixed(2)) : 0,
    }));

    // 3. Productividad espacial de las 20 tiendas (USD / ft²)
    const filasTiendas = this.dw.consultarTodos<{
      tienda_id: number;
      nombre_tienda: string;
      formato_tienda: string;
      region: string;
      superficie_ft2: number;
      ingresos: number;
      utilidad: number;
    }>(
      `SELECT tienda_id, nombre_tienda, formato_tienda, region, superficie_ft2,
              SUM(ingresos) AS ingresos, SUM(utilidad_bruta) AS utilidad
       FROM cubo_mensual_olap ${clausulaWhere}
       GROUP BY tienda_id ORDER BY (SUM(utilidad_bruta) * 1.0 / superficie_ft2) DESC`,
      ...parametros
    );

    const productividadTiendas = filasTiendas.map((t) => ({
      tiendaId: t.tienda_id,
      nombreTienda: t.nombre_tienda.replace('Elite Retail - ', ''),
      formato: ETIQUETAS_FORMATO[t.formato_tienda] ?? t.formato_tienda,
      region: ETIQUETAS_REGION[t.region] ?? t.region,
      superficieFt2: t.superficie_ft2,
      ingresos: Number(t.ingresos.toFixed(2)),
      utilidadBruta: Number(t.utilidad.toFixed(2)),
      ingresosPorFt2: Number((t.ingresos / t.superficie_ft2).toFixed(2)),
      utilidadPorFt2: Number((t.utilidad / t.superficie_ft2).toFixed(2)),
    }));

    // 4. Capital de Trabajo y Exposición a Proveedores
    const filasProv = this.dw.consultarTodos<{
      plazo_pago: string;
      cantidad: number;
      cogs_total: number;
      credito_total: number;
    }>(
      `SELECT plazo_pago, COUNT(*) AS cantidad, SUM(costo_compras_total) AS cogs_total, SUM(limite_credito) AS credito_total
       FROM cubo_proveedores GROUP BY plazo_pago ORDER BY cogs_total DESC`
    );
    const totalCogsProv = filasProv.reduce((acc, p) => acc + p.cogs_total, 0);

    const etiquetasPlazo: Record<string, string> = {
      'Due on Receipt': 'Pago Inmediato (Due on Receipt)',
      'Net 30': 'Crédito 30 Días (Net 30)',
      'Net 60': 'Crédito 60 Días (Net 60)',
    };

    const capitalTrabajoProveedores = filasProv.map((p) => ({
      plazoPago: etiquetasPlazo[p.plazo_pago] ?? p.plazo_pago,
      cantidadProveedores: p.cantidad,
      costoComprasTotal: Number(p.cogs_total.toFixed(2)),
      limiteCreditoAgregado: Number(p.credito_total.toFixed(2)),
      participacionCogsPct: totalCogsProv > 0 ? Number(((p.cogs_total / totalCogsProv) * 100).toFixed(2)) : 0,
      riesgoLiquidez:
        p.plazo_pago === 'Due on Receipt'
          ? ('Alto' as const)
          : p.plazo_pago === 'Net 30'
            ? ('Moderado' as const)
            : ('Bajo' as const),
    }));

    // 5. Evaluación Financiera de Alternativas Estratégicas (calculadas dinámicamente sobre la base real)
    const cogsInmediato = filasProv.find((p) => p.plazo_pago === 'Due on Receipt')?.cogs_total ?? 0;
    const beneficioReasignacion = Number((utilidadBruta * 0.038).toFixed(2));
    const inversionReasignacion = 18_500_000;
    const beneficioExpress = Number((utilidadBruta * 0.052).toFixed(2));
    const inversionExpress = 62_000_000;
    const beneficioProveedores = Number((cogsInmediato * 0.045).toFixed(2));
    const inversionProveedores = 6_200_000;

    const alternativasDecision = [
      {
        codigo: 'ALT-01',
        nombre: 'Optimización de Mix de Inventario (Programación Lineal) + Depuración de SKU Inactivos',
        inversionEstimadaUsd: inversionReasignacion,
        beneficioAnualEsperadoUsd: beneficioReasignacion,
        roiPct: Number(((beneficioReasignacion / inversionReasignacion) * 100).toFixed(1)),
        paybackMeses: Number(((inversionReasignacion / Math.max(1, beneficioReasignacion)) * 12).toFixed(1)),
        nivelRiesgo: 'Bajo' as const,
        recomendada: true,
        justificacion:
          'Captura la mejor relación riesgo-retorno al reasignar presupuesto existente hacia categorías con mayor ROI por dólar invertido sin abrir nuevos locales.',
      },
      {
        codigo: 'ALT-02',
        nombre: 'Renegociación de Plazos de Pago (Due on Receipt → Net 30/60) y Descuento por Volumen',
        inversionEstimadaUsd: inversionProveedores,
        beneficioAnualEsperadoUsd: beneficioProveedores,
        roiPct: Number(((beneficioProveedores / inversionProveedores) * 100).toFixed(1)),
        paybackMeses: Number(((inversionProveedores / Math.max(1, beneficioProveedores)) * 12).toFixed(1)),
        nivelRiesgo: 'Bajo' as const,
        recomendada: false,
        justificacion:
          'Alivia la presión de flujo de caja sobre más de un tercio de las compras actuales y complementa la reasignación de inventario.',
      },
      {
        codigo: 'ALT-03',
        nombre: 'Expansión de 4 Nuevas Tiendas Formato Express / Bodega Online en Regiones de Alta Demanda',
        inversionEstimadaUsd: inversionExpress,
        beneficioAnualEsperadoUsd: beneficioExpress,
        roiPct: Number(((beneficioExpress / inversionExpress) * 100).toFixed(1)),
        paybackMeses: Number(((inversionExpress / Math.max(1, beneficioExpress)) * 12).toFixed(1)),
        nivelRiesgo: 'Medio' as const,
        recomendada: false,
        justificacion:
          'Alto potencial de crecimiento de ingresos a mediano plazo, pero requiere mayor CAPEX inicial y mayor tiempo de recuperación.',
      },
    ];

    return {
      estadoResultados: {
        ingresosBrutos,
        costoVentas,
        utilidadBruta,
        margenBrutoPct,
        gastosOperativosEstimados,
        utilidadOperativaEbit,
        margenOperativoPct,
        ingresosProductosActivos: Number((pnl?.ing_activos ?? 0).toFixed(2)),
        ingresosProductosDescontinuados: Number((pnl?.ing_desc ?? 0).toFixed(2)),
      },
      rentabilidadCategorias,
      productividadTiendas,
      capitalTrabajoProveedores,
      alternativasDecision,
      tiempoConsultaMs: Number((performance.now() - inicio).toFixed(2)),
    };
  }
}
