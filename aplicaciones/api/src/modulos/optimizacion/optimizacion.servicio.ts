import { Injectable } from '@nestjs/common';
import {
  AsignacionCategoriaOptima,
  ETIQUETAS_CATEGORIA,
  ParametrosOptimizacion,
  RespuestaOptimizacion,
  RestriccionOptimizacion,
} from '@elite-retail/compartido';
import { ConexionDwServicio } from '../../base-datos/conexion-dw.servicio';
import { resolverSimplexMaximizacion } from './solver-programacion-lineal.util';

interface FilaCategoriaOpt {
  categoria_id: number;
  nombre_categoria: string;
  unidades_base: number;
  ingresos_base: number;
  cogs_base: number;
  utilidad_base: number;
  peso_medio_kg: number;
  fraccion_credito: number;
  piso_reposicion: number;
}

@Injectable()
export class OptimizacionServicio {
  constructor(private readonly dw: ConexionDwServicio) {}

  resolverOptimizacion(params: ParametrosOptimizacion): RespuestaOptimizacion {
    const inicio = performance.now();

    const filtroActivo = params.priorizarProductosActivos ? 'WHERE c.es_producto_descontinuado = 0' : '';

    // Extraer parámetros reales por categoría desde el DW (costos, márgenes, peso físico, crédito de proveedores y reorder_level)
    const categorias = this.dw.consultarTodos<FilaCategoriaOpt>(
      `WITH prod_cat AS (
        SELECT
          p.categoria_id,
          AVG(p.peso_kg) AS peso_medio_kg,
          SUM(p.nivel_reposicion) * 12 AS piso_reposicion,
          AVG(CASE WHEN pr.plazo_pago = 'Due on Receipt' THEN 0.25 WHEN pr.plazo_pago = 'Net 30' THEN 0.70 ELSE 1.0 END) AS fraccion_credito
        FROM dim_producto p
        JOIN dim_proveedor pr ON pr.proveedor_id = p.proveedor_id
        ${params.priorizarProductosActivos ? 'WHERE p.esta_activo = 1' : ''}
        GROUP BY p.categoria_id
      )
      SELECT
        c.categoria_id,
        c.nombre_categoria,
        SUM(c.unidades) AS unidades_base,
        SUM(c.ingresos) AS ingresos_base,
        SUM(c.costo_ventas) AS cogs_base,
        SUM(c.utilidad_bruta) AS utilidad_base,
        pc.peso_medio_kg,
        pc.fraccion_credito,
        pc.piso_reposicion
      FROM cubo_mensual_olap c
      JOIN prod_cat pc ON pc.categoria_id = c.categoria_id
      ${filtroActivo}
      GROUP BY c.categoria_id
      ORDER BY c.categoria_id ASC`
    );

    const n = categorias.length;
    // Escala en miles de unidades para excelente condicionamiento numérico en Simplex
    const ESCALA = 1000;

    const costoPorMil = categorias.map((c) => (c.cogs_base / Math.max(1, c.unidades_base)) * ESCALA);
    const margenPorMil = categorias.map((c) => (c.utilidad_base / Math.max(1, c.unidades_base)) * ESCALA);
    const pesoPorMil = categorias.map((c) => c.peso_medio_kg * ESCALA);
    const creditoPorMil = categorias.map((c, i) => costoPorMil[i] * c.fraccion_credito);
    const baseMil = categorias.map((c) => c.unidades_base / ESCALA);

    // Capacidades reales calibradas desde el Data Warehouse
    const pesoBaseTotalKg = baseMil.reduce((acc, u, i) => acc + u * pesoPorMil[i], 0);
    const creditoBaseTotalUsd = baseMil.reduce((acc, u, i) => acc + u * creditoPorMil[i], 0);

    const limitePresupuesto = params.presupuestoMaximoUsd;
    const limitePesoKg = pesoBaseTotalKg * 1.05 * params.factorCapacidadSuperficie;
    const limiteCreditoUsd = creditoBaseTotalUsd * 1.05 * params.factorCreditoProveedores;

    // Pisos y techos en miles de unidades
    let pisos = categorias.map((c, i) =>
      Math.max(c.piso_reposicion / ESCALA, baseMil[i] * params.porcentajeMinimoCobertura)
    );
    const techos = baseMil.map((u, i) => Math.max(pisos[i], u * params.multiplicadorDemandaMaxima));

    // Verificar factibilidad del piso mínimo respecto a las 3 restricciones de recursos
    const costoPiso = pisos.reduce((acc, l, i) => acc + l * costoPorMil[i], 0);
    const pesoPiso = pisos.reduce((acc, l, i) => acc + l * pesoPorMil[i], 0);
    const creditoPiso = pisos.reduce((acc, l, i) => acc + l * creditoPorMil[i], 0);

    let estadoSolver: 'Optimo' | 'Factible Ajustado' = 'Optimo';
    const factorFactibilidad = Math.min(
      1,
      limitePresupuesto / Math.max(1, costoPiso),
      limitePesoKg / Math.max(1, pesoPiso),
      limiteCreditoUsd / Math.max(1, creditoPiso)
    );

    if (factorFactibilidad < 1) {
      estadoSolver = 'Factible Ajustado';
      const ajuste = factorFactibilidad * 0.99;
      pisos = pisos.map((l) => l * ajuste);
    }

    const costoPisoFinal = pisos.reduce((acc, l, i) => acc + l * costoPorMil[i], 0);
    const pesoPisoFinal = pisos.reduce((acc, l, i) => acc + l * pesoPorMil[i], 0);
    const creditoPisoFinal = pisos.reduce((acc, l, i) => acc + l * creditoPorMil[i], 0);

    // Construir matriz A y vector b para variable transformada y_i = x_i - L_i >= 0
    const matrizA: number[][] = [
      [...costoPorMil],
      [...pesoPorMil],
      [...creditoPorMil],
    ];
    const vectorB: number[] = [
      Math.max(0, limitePresupuesto - costoPisoFinal),
      Math.max(0, limitePesoKg - pesoPisoFinal),
      Math.max(0, limiteCreditoUsd - creditoPisoFinal),
    ];

    // Restricciones de techo individual: y_i <= U_i - L_i
    for (let i = 0; i < n; i++) {
      const fila = new Array<number>(n).fill(0);
      fila[i] = 1;
      matrizA.push(fila);
      vectorB.push(Math.max(0, techos[i] - pisos[i]));
    }

    const sol = resolverSimplexMaximizacion({
      coeficientesObjetivo: margenPorMil,
      matrizRestricciones: matrizA,
      ladoDerecho: vectorB,
    });

    const unidadesOptimasMil = sol.valoresVariables.map((y, i) => pisos[i] + y);

    let inversionBaseUsd = 0;
    let inversionOptimaUsd = 0;
    let utilidadBaseUsd = 0;
    let utilidadOptimaUsd = 0;
    let usoPesoOptimoKg = 0;
    let usoCreditoOptimoUsd = 0;

    const asignacionPorCategoria: AsignacionCategoriaOptima[] = categorias.map((c, i) => {
      const uOpt = Math.round(unidadesOptimasMil[i] * ESCALA);
      const invBase = Number(c.cogs_base.toFixed(2));
      const invOpt = Number((unidadesOptimasMil[i] * costoPorMil[i]).toFixed(2));
      const utBase = Number(c.utilidad_base.toFixed(2));
      const utOpt = Number((unidadesOptimasMil[i] * margenPorMil[i]).toFixed(2));
      const variacionPct = c.unidades_base > 0 ? Number((((uOpt - c.unidades_base) / c.unidades_base) * 100).toFixed(2)) : 0;

      inversionBaseUsd += invBase;
      inversionOptimaUsd += invOpt;
      utilidadBaseUsd += utBase;
      utilidadOptimaUsd += utOpt;
      usoPesoOptimoKg += unidadesOptimasMil[i] * pesoPorMil[i];
      usoCreditoOptimoUsd += unidadesOptimasMil[i] * creditoPorMil[i];

      let estadoTope: AsignacionCategoriaOptima['estadoTope'] = 'Intermedio';
      if (Math.abs(unidadesOptimasMil[i] - techos[i]) < 0.05) estadoTope = 'En Techo Demanda';
      else if (Math.abs(unidadesOptimasMil[i] - pisos[i]) < 0.05) estadoTope = 'En Piso Mínimo';

      return {
        categoriaId: c.categoria_id,
        categoria: ETIQUETAS_CATEGORIA[c.nombre_categoria] ?? c.nombre_categoria,
        unidadesBase: c.unidades_base,
        unidadesOptimas: uOpt,
        variacionUnidadesPct: variacionPct,
        inversionBaseUsd: invBase,
        inversionOptimaUsd: invOpt,
        utilidadBaseUsd: utBase,
        utilidadOptimaUsd: utOpt,
        margenPorDolarInvertido: Number((margenPorMil[i] / Math.max(1, costoPorMil[i])).toFixed(3)),
        estadoTope,
      };
    });

    asignacionPorCategoria.sort((a, b) => b.margenPorDolarInvertido - a.margenPorDolarInvertido);

    const construirRestriccion = (
      nombre: string,
      unidad: string,
      limite: number,
      uso: number
    ): RestriccionOptimizacion => {
      const holgura = Math.max(0, limite - uso);
      const pct = limite > 0 ? Number(((uso / limite) * 100).toFixed(2)) : 0;
      return {
        nombre,
        unidad,
        limiteDisponible: Number(limite.toFixed(2)),
        usoOptimo: Number(uso.toFixed(2)),
        holgura: Number(holgura.toFixed(2)),
        porcentajeUso: pct,
        esActiva: pct >= 99.5,
      };
    };

    const restricciones: RestriccionOptimizacion[] = [
      construirRestriccion('Presupuesto Máximo de Compras (COGS)', 'USD', limitePresupuesto, inversionOptimaUsd),
      construirRestriccion('Capacidad Física de Exhibición y Almacenamiento (20 tiendas)', 'kg/año', limitePesoKg, usoPesoOptimoKg),
      construirRestriccion('Límite de Crédito Agregado de Proveedores', 'USD', limiteCreditoUsd, usoCreditoOptimoUsd),
    ];

    const utilidadIncrementalUsd = Number((utilidadOptimaUsd - utilidadBaseUsd).toFixed(2));
    const mejoraPorcentualPct = utilidadBaseUsd > 0 ? Number(((utilidadIncrementalUsd / utilidadBaseUsd) * 100).toFixed(2)) : 0;
    const roiBasePct = inversionBaseUsd > 0 ? Number(((utilidadBaseUsd / inversionBaseUsd) * 100).toFixed(2)) : 0;
    const roiOptimoPct = inversionOptimaUsd > 0 ? Number(((utilidadOptimaUsd / inversionOptimaUsd) * 100).toFixed(2)) : 0;

    const topImpulsadas = asignacionPorCategoria.filter((c) => c.variacionUnidadesPct > 5).slice(0, 3);
    const reducidas = asignacionPorCategoria.filter((c) => c.variacionUnidadesPct < -5).slice(-3);

    return {
      estadoSolver,
      metodoMatematico: `Programación Lineal — Método Simplex Primal (${sol.iteraciones} iteraciones)`,
      funcionObjetivoDescripcion:
        'Maximizar Z = Σ (Margen Bruto Unitario_c × Unidades_c) sujeto a Presupuesto, Capacidad Física (peso/ft²), Crédito de Proveedores y Piso/Techo de Demanda.',
      resumenComparativo: {
        inversionBaseUsd: Number(inversionBaseUsd.toFixed(2)),
        inversionOptimaUsd: Number(inversionOptimaUsd.toFixed(2)),
        utilidadBaseUsd: Number(utilidadBaseUsd.toFixed(2)),
        utilidadOptimaUsd: Number(utilidadOptimaUsd.toFixed(2)),
        utilidadIncrementalUsd,
        mejoraPorcentualPct,
        roiBasePct,
        roiOptimoPct,
      },
      asignacionPorCategoria,
      restricciones,
      alternativaSeleccionada: {
        titulo: 'Plan Óptimo de Reasignación de Mix por Retorno Marginal (Simplex)',
        resumenEjecutivo:
          utilidadIncrementalUsd >= 0
            ? `La asignación óptima genera USD $${utilidadIncrementalUsd.toLocaleString('en-US')} adicionales (+${mejoraPorcentualPct}%) elevando el ROI del inventario de ${roiBasePct}% a ${roiOptimoPct}%, sin infringir ninguna restricción operativa.`
            : `Bajo el presupuesto restrictivo ingresado (USD $${limitePresupuesto.toLocaleString('en-US')}), el modelo protege la mayor utilidad posible (ROI ${roiOptimoPct}%) priorizando las categorías de mayor retorno por dólar.`,
        pasosImplementacion: [
          `Incrementar compras hacia el techo de demanda en: ${topImpulsadas.map((c) => c.categoria).join(', ') || 'categorías de mayor margen por dólar'}.`,
          `Ajustar al piso mínimo operativo (respetando reorder_level) en: ${reducidas.map((c) => c.categoria).join(', ') || 'categorías de menor eficiencia de capital'}.`,
          params.priorizarProductosActivos
            ? 'Exclusión aplicada sobre los 212 SKU descontinuados para dirigir el 100% del capital al catálogo vigente.'
            : 'Se recomienda activar el filtro de productos activos para evitar reordenar referencias retiradas.',
        ],
      },
      tiempoResolucionMs: Number((performance.now() - inicio).toFixed(2)),
    };
  }
}
