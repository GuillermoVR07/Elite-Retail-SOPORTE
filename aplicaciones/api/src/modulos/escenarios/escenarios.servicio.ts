import { Injectable } from '@nestjs/common';
import {
  EntradaSimulacionEscenario,
  RespuestaEscenarios,
  ResultadoEscenario,
} from '@elite-retail/compartido';
import { ConexionDwServicio } from '../../base-datos/conexion-dw.servicio';
import { construirClausulaFiltrosOlap } from '../../comun/constructor-filtros-sql.util';

@Injectable()
export class EscenariosServicio {
  constructor(private readonly dw: ConexionDwServicio) {}

  simular(entrada: EntradaSimulacionEscenario): RespuestaEscenarios {
    const { clausulaWhere, parametros } = construirClausulaFiltrosOlap({
      region: entrada.region,
      formatoTienda: entrada.formatoTienda,
      categoriaId: entrada.categoriaId,
    });

    const base = this.dw.consultarUno<{
      ingresos: number;
      costo: number;
      unidades: number;
    }>(
      `SELECT COALESCE(SUM(ingresos), 0) AS ingresos, COALESCE(SUM(costo_ventas), 0) AS costo, COALESCE(SUM(unidades), 0) AS unidades
       FROM cubo_mensual_olap ${clausulaWhere}`,
      ...parametros
    );

    const ingresosBase = base?.ingresos ?? 0;
    const costoBase = base?.costo ?? 0;
    const unidadesBase = base?.unidades ?? 1;
    const precioMedioBase = ingresosBase / Math.max(1, unidadesBase);
    const costoMedioBase = costoBase / Math.max(1, unidadesBase);
    const gastosFijosBase = ingresosBase * (entrada.tasaGastoOperativoPct / 100);
    const ebitdaBase = ingresosBase - costoBase - gastosFijosBase;

    const evaluarEscenario = (
      nombre: string,
      descripcion: string,
      varPrecioPct: number,
      varCostoPct: number,
      varDemandaExogenaPct: number
    ): ResultadoEscenario => {
      // Efecto combinado de demanda exógena + elasticidad precio-demanda
      const efectoElasticidadPct = varPrecioPct * entrada.elasticidadPrecio;
      const factorVolumen = Math.max(0.15, 1 + (varDemandaExogenaPct + efectoElasticidadPct) / 100);
      const unidadesProy = Math.round(unidadesBase * factorVolumen);
      const precioProy = precioMedioBase * (1 + varPrecioPct / 100);
      const costoProy = costoMedioBase * (1 + varCostoPct / 100);

      const ingresos = Number((unidadesProy * precioProy).toFixed(2));
      const costoVentas = Number((unidadesProy * costoProy).toFixed(2));
      const utilidadBruta = Number((ingresos - costoVentas).toFixed(2));
      // 70% del gasto operativo es fijo (alquiler, nómina base) y 30% variable con volumen
      const gastosOperativos = Number((gastosFijosBase * (0.7 + 0.3 * factorVolumen)).toFixed(2));
      const ebitdaEstimado = Number((utilidadBruta - gastosOperativos).toFixed(2));
      const deltaEbitdaUsd = Number((ebitdaEstimado - ebitdaBase).toFixed(2));
      const deltaEbitdaPct = ebitdaBase !== 0 ? Number(((deltaEbitdaUsd / Math.abs(ebitdaBase)) * 100).toFixed(2)) : 0;

      return {
        nombre,
        descripcion,
        ingresos,
        costoVentas,
        utilidadBruta,
        gastosOperativos,
        ebitdaEstimado,
        margenBrutoPct: ingresos > 0 ? Number(((utilidadBruta / ingresos) * 100).toFixed(2)) : 0,
        margenOperativoPct: ingresos > 0 ? Number(((ebitdaEstimado / ingresos) * 100).toFixed(2)) : 0,
        deltaEbitdaUsd,
        deltaEbitdaPct,
        unidadesProyectadas: unidadesProy,
      };
    };

    const escenarioBase = evaluarEscenario('Escenario Base 2025', 'Operación histórica real sin cambios en precios ni costos.', 0, 0, 0);
    const conservador = evaluarEscenario(
      'Conservador (Inflación de Costos)',
      'Aumento de +8% en costos de proveedores y contracción de -5% en demanda.',
      0,
      8,
      -5
    );
    const optimista = evaluarEscenario(
      'Optimista (Eficiencia + Crecimiento)',
      'Ajuste selectivo de +4% en precio, negociación -5% en costos y +6% en volumen.',
      4,
      -5,
      6
    );
    const personalizado = evaluarEscenario(
      'Escenario Personalizado (What-If)',
      `Precio ${entrada.variacionPrecioPct >= 0 ? '+' : ''}${entrada.variacionPrecioPct}%, Costo ${entrada.variacionCostoPct >= 0 ? '+' : ''}${entrada.variacionCostoPct}%, Demanda ${entrada.variacionDemandaPct >= 0 ? '+' : ''}${entrada.variacionDemandaPct}%.`,
      entrada.variacionPrecioPct,
      entrada.variacionCostoPct,
      entrada.variacionDemandaPct
    );

    // Curva de sensibilidad precio vs EBITDA (-15% a +15%)
    const pasosPrecio = [-15, -10, -5, 0, 5, 10, 15];
    const sensibilidadPrecioMargen = pasosPrecio.map((p) => {
      const res = evaluarEscenario('', '', p, entrada.variacionCostoPct, entrada.variacionDemandaPct);
      return {
        variacionPrecioPct: p,
        ingresos: res.ingresos,
        ebitda: res.ebitdaEstimado,
      };
    });

    const interpretacionEjecutiva =
      personalizado.deltaEbitdaUsd >= 0
        ? `Con los parámetros simulados, el EBITDA estimado mejora en USD $${personalizado.deltaEbitdaUsd.toLocaleString('en-US')} (+${personalizado.deltaEbitdaPct}%), alcanzando un margen operativo de ${personalizado.margenOperativoPct}%.`
        : `Alerta financiera: el escenario simulado reduce el EBITDA en USD $${Math.abs(personalizado.deltaEbitdaUsd).toLocaleString('en-US')} (${personalizado.deltaEbitdaPct}%). Se recomienda compensar mediante reducción de costos o ajuste gradual de precios.`;

    return {
      parametrosAplicados: {
        variacionPrecioPct: entrada.variacionPrecioPct,
        variacionCostoPct: entrada.variacionCostoPct,
        variacionDemandaPct: entrada.variacionDemandaPct,
        elasticidadPrecio: entrada.elasticidadPrecio,
        tasaGastoOperativoPct: entrada.tasaGastoOperativoPct,
      },
      escenarios: [escenarioBase, conservador, optimista, personalizado],
      sensibilidadPrecioMargen,
      interpretacionEjecutiva,
    };
  }
}
