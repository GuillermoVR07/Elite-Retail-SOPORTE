import { Injectable } from '@nestjs/common';
import {
  ETIQUETAS_CATEGORIA,
  ETIQUETAS_FORMATO,
  ETIQUETAS_PAGO,
  ETIQUETAS_REGION,
  FiltrosGlobales,
  NOMBRES_MESES_ES,
  RecomendacionEjecutiva,
  RespuestaResumenEjecutivo,
} from '@elite-retail/compartido';
import { ConexionDwServicio } from '../../base-datos/conexion-dw.servicio';
import { construirClausulaFiltrosOlap } from '../../comun/constructor-filtros-sql.util';

@Injectable()
export class ResumenEjecutivoServicio {
  constructor(private readonly dw: ConexionDwServicio) {}

  obtenerResumen(filtros: FiltrosGlobales): RespuestaResumenEjecutivo {
    const inicio = performance.now();
    const { clausulaWhere, parametros } = construirClausulaFiltrosOlap(filtros);

    const kpiFila = this.dw.consultarUno<{
      ingresos: number;
      costo: number;
      utilidad: number;
      transacciones: number;
      unidades: number;
      ingresos_descontinuados: number;
    }>(
      `SELECT
        COALESCE(SUM(ingresos), 0) AS ingresos,
        COALESCE(SUM(costo_ventas), 0) AS costo,
        COALESCE(SUM(utilidad_bruta), 0) AS utilidad,
        COALESCE(SUM(transacciones), 0) AS transacciones,
        COALESCE(SUM(unidades), 0) AS unidades,
        COALESCE(SUM(CASE WHEN es_producto_descontinuado = 1 THEN ingresos ELSE 0 END), 0) AS ingresos_descontinuados
      FROM cubo_mensual_olap ${clausulaWhere}`,
      ...parametros
    );

    const clientesFila = this.dw.consultarUno<{ total: number }>(
      'SELECT COUNT(*) AS total FROM cubo_clientes_rfm'
    );

    const ingresosTotales = Number((kpiFila?.ingresos ?? 0).toFixed(2));
    const costoVentas = Number((kpiFila?.costo ?? 0).toFixed(2));
    const utilidadBruta = Number((kpiFila?.utilidad ?? 0).toFixed(2));
    const totalTransacciones = kpiFila?.transacciones ?? 0;
    const totalUnidades = kpiFila?.unidades ?? 0;
    const margenBrutoPct = ingresosTotales > 0 ? Number(((utilidadBruta / ingresosTotales) * 100).toFixed(2)) : 0;
    const ticketPromedio = totalTransacciones > 0 ? Number((ingresosTotales / totalTransacciones).toFixed(2)) : 0;
    const ventasProductosDescontinuadosPct =
      ingresosTotales > 0 ? Number((((kpiFila?.ingresos_descontinuados ?? 0) / ingresosTotales) * 100).toFixed(2)) : 0;

    // Serie mensual
    const filasMes = this.dw.consultarTodos<{
      mes: number;
      ingresos: number;
      costo: number;
      utilidad: number;
      transacciones: number;
      unidades: number;
    }>(
      `SELECT mes, SUM(ingresos) AS ingresos, SUM(costo_ventas) AS costo, SUM(utilidad_bruta) AS utilidad,
              SUM(transacciones) AS transacciones, SUM(unidades) AS unidades
       FROM cubo_mensual_olap ${clausulaWhere}
       GROUP BY mes ORDER BY mes ASC`,
      ...parametros
    );

    const serieMensual = filasMes.map((f) => ({
      mes: f.mes,
      nombreMes: NOMBRES_MESES_ES[f.mes] ?? `Mes ${f.mes}`,
      ingresos: Number(f.ingresos.toFixed(2)),
      costoVentas: Number(f.costo.toFixed(2)),
      utilidadBruta: Number(f.utilidad.toFixed(2)),
      margenPct: f.ingresos > 0 ? Number(((f.utilidad / f.ingresos) * 100).toFixed(2)) : 0,
      transacciones: f.transacciones,
      unidades: f.unidades,
    }));

    // Por región
    const filasRegion = this.dw.consultarTodos<{
      clave: string;
      ingresos: number;
      utilidad: number;
      unidades: number;
      transacciones: number;
    }>(
      `SELECT region AS clave, SUM(ingresos) AS ingresos, SUM(utilidad_bruta) AS utilidad,
              SUM(unidades) AS unidades, SUM(transacciones) AS transacciones
       FROM cubo_mensual_olap ${clausulaWhere}
       GROUP BY region ORDER BY ingresos DESC`,
      ...parametros
    );

    const porRegion = filasRegion.map((f) => ({
      clave: f.clave,
      etiqueta: ETIQUETAS_REGION[f.clave] ?? f.clave,
      ingresos: Number(f.ingresos.toFixed(2)),
      utilidadBruta: Number(f.utilidad.toFixed(2)),
      margenPct: f.ingresos > 0 ? Number(((f.utilidad / f.ingresos) * 100).toFixed(2)) : 0,
      unidades: f.unidades,
      transacciones: f.transacciones,
      participacionPct: ingresosTotales > 0 ? Number(((f.ingresos / ingresosTotales) * 100).toFixed(2)) : 0,
    }));

    // Por formato
    const filasFormato = this.dw.consultarTodos<{
      clave: string;
      ingresos: number;
      utilidad: number;
      unidades: number;
      transacciones: number;
    }>(
      `SELECT formato_tienda AS clave, SUM(ingresos) AS ingresos, SUM(utilidad_bruta) AS utilidad,
              SUM(unidades) AS unidades, SUM(transacciones) AS transacciones
       FROM cubo_mensual_olap ${clausulaWhere}
       GROUP BY formato_tienda ORDER BY ingresos DESC`,
      ...parametros
    );

    const porFormato = filasFormato.map((f) => ({
      clave: f.clave,
      etiqueta: ETIQUETAS_FORMATO[f.clave] ?? f.clave,
      ingresos: Number(f.ingresos.toFixed(2)),
      utilidadBruta: Number(f.utilidad.toFixed(2)),
      margenPct: f.ingresos > 0 ? Number(((f.utilidad / f.ingresos) * 100).toFixed(2)) : 0,
      unidades: f.unidades,
      transacciones: f.transacciones,
      participacionPct: ingresosTotales > 0 ? Number(((f.ingresos / ingresosTotales) * 100).toFixed(2)) : 0,
    }));

    // Por método de pago
    const filasPago = this.dw.consultarTodos<{
      clave: string;
      ingresos: number;
      utilidad: number;
      unidades: number;
      transacciones: number;
    }>(
      `SELECT metodo_pago AS clave, SUM(ingresos) AS ingresos, SUM(utilidad_bruta) AS utilidad,
              SUM(unidades) AS unidades, SUM(transacciones) AS transacciones
       FROM cubo_mensual_olap ${clausulaWhere}
       GROUP BY metodo_pago ORDER BY ingresos DESC`,
      ...parametros
    );

    const porMetodoPago = filasPago.map((f) => ({
      clave: f.clave,
      etiqueta: ETIQUETAS_PAGO[f.clave] ?? f.clave,
      ingresos: Number(f.ingresos.toFixed(2)),
      utilidadBruta: Number(f.utilidad.toFixed(2)),
      margenPct: f.ingresos > 0 ? Number(((f.utilidad / f.ingresos) * 100).toFixed(2)) : 0,
      unidades: f.unidades,
      transacciones: f.transacciones,
      participacionPct: ingresosTotales > 0 ? Number(((f.ingresos / ingresosTotales) * 100).toFixed(2)) : 0,
    }));

    // Top categorías
    const filasCat = this.dw.consultarTodos<{
      clave: string;
      ingresos: number;
      utilidad: number;
      unidades: number;
      transacciones: number;
    }>(
      `SELECT nombre_categoria AS clave, SUM(ingresos) AS ingresos, SUM(utilidad_bruta) AS utilidad,
              SUM(unidades) AS unidades, SUM(transacciones) AS transacciones
       FROM cubo_mensual_olap ${clausulaWhere}
       GROUP BY nombre_categoria ORDER BY utilidad DESC`,
      ...parametros
    );

    const topCategorias = filasCat.map((f) => ({
      clave: f.clave,
      etiqueta: ETIQUETAS_CATEGORIA[f.clave] ?? f.clave,
      ingresos: Number(f.ingresos.toFixed(2)),
      utilidadBruta: Number(f.utilidad.toFixed(2)),
      margenPct: f.ingresos > 0 ? Number(((f.utilidad / f.ingresos) * 100).toFixed(2)) : 0,
      unidades: f.unidades,
      transacciones: f.transacciones,
      participacionPct: ingresosTotales > 0 ? Number(((f.ingresos / ingresosTotales) * 100).toFixed(2)) : 0,
    }));

    // Top tiendas por productividad espacial
    const filasTiendas = this.dw.consultarTodos<{
      tienda_id: number;
      nombre_tienda: string;
      region: string;
      formato_tienda: string;
      superficie_ft2: number;
      ingresos: number;
      utilidad: number;
    }>(
      `SELECT tienda_id, nombre_tienda, region, formato_tienda, superficie_ft2,
              SUM(ingresos) AS ingresos, SUM(utilidad_bruta) AS utilidad
       FROM cubo_mensual_olap ${clausulaWhere}
       GROUP BY tienda_id ORDER BY (SUM(ingresos) * 1.0 / superficie_ft2) DESC LIMIT 8`,
      ...parametros
    );

    const topTiendas = filasTiendas.map((t) => ({
      tiendaId: t.tienda_id,
      nombreTienda: t.nombre_tienda.replace('Elite Retail - ', ''),
      region: ETIQUETAS_REGION[t.region] ?? t.region,
      formato: ETIQUETAS_FORMATO[t.formato_tienda] ?? t.formato_tienda,
      superficieFt2: t.superficie_ft2,
      ingresos: Number(t.ingresos.toFixed(2)),
      utilidadBruta: Number(t.utilidad.toFixed(2)),
      margenPct: t.ingresos > 0 ? Number(((t.utilidad / t.ingresos) * 100).toFixed(2)) : 0,
      ingresosPorFt2: Number((t.ingresos / t.superficie_ft2).toFixed(2)),
    }));

    // Recomendaciones ejecutivas dinámicas basadas en los datos filtrados
    const categoriaLider = topCategorias[0];
    const tiendaMasEficiente = topTiendas[0];
    const regionLider = porRegion[0];

    const recomendaciones: RecomendacionEjecutiva[] = [
      {
        id: 'REC-01',
        prioridad: 'Alta',
        area: 'Optimizacion',
        titulo: `Reasignar presupuesto hacia ${categoriaLider?.etiqueta ?? 'categorías líderes'} con Programación Lineal`,
        diagnostico: `${categoriaLider?.etiqueta ?? 'La categoría líder'} aporta ${categoriaLider?.participacionPct ?? 0}% de los ingresos con un margen bruto de ${categoriaLider?.margenPct ?? 0}%.`,
        accionRecomendada:
          'Ejecutar el plan de Optimización de Stock priorizando productos activos con mayor retorno por dólar invertido.',
        impactoEstimado: 'Incremento directo en utilidad neta anual sin exceder presupuesto ni superficie física.',
      },
      {
        id: 'REC-02',
        prioridad: 'Alta',
        area: 'Calidad de Datos',
        titulo: 'Depurar catálogo descontinuado de la planeación comercial 2026',
        diagnostico: `Un ${ventasProductosDescontinuadosPct}% de la facturación analizada corresponde a 212 SKU marcados como descontinuados (is_active = 0).`,
        accionRecomendada: 'Activar el filtro "Solo catálogo activo" al presupuestar compras y liquidar remanentes sin reordenar a proveedores.',
        impactoEstimado: 'Evita inmovilizar capital de trabajo en referencias retiradas del mercado.',
      },
      {
        id: 'REC-03',
        prioridad: 'Estrategica',
        area: 'Finanzas',
        titulo: `Replicar modelo espacial de ${tiendaMasEficiente?.nombreTienda ?? 'tiendas líderes'}`,
        diagnostico: `La tienda más productiva alcanza USD $${(tiendaMasEficiente?.ingresosPorFt2 ?? 0).toLocaleString('en-US')} por ft², superando ampliamente a locales de mayor metraje.`,
        accionRecomendada: 'Priorizar formatos compactos de alta rotación (Express / Bodega Online) y renegociar plazos "Due on Receipt" hacia "Net 30/60".',
        impactoEstimado: 'Mejora de liquidez de corto plazo y mayor retorno sobre activos físicos.',
      },
      {
        id: 'REC-04',
        prioridad: 'Media',
        area: 'Marketing',
        titulo: `Campaña de retención RFM enfocada en clientes En Riesgo y región ${regionLider?.etiqueta ?? 'principal'}`,
        diagnostico: `La base de ${(clientesFila?.total ?? 0).toLocaleString('es-ES')} clientes activos mantiene un ticket promedio de USD $${ticketPromedio.toLocaleString('en-US')}.`,
        accionRecomendada: 'Activar cupones dirigidos por nivel de lealtad y convertir compradores ocasionales en clientes recurrentes mediante puntos.',
        impactoEstimado: 'Aumento estimado del 4%–7% en frecuencia anual y CLV del segmento medio.',
      },
    ];

    return {
      kpis: {
        ingresosTotales,
        costoVentas,
        utilidadBruta,
        margenBrutoPct,
        totalTransacciones,
        totalUnidades,
        ticketPromedio,
        clientesUnicos: clientesFila?.total ?? 0,
        ventasProductosDescontinuadosPct,
      },
      serieMensual,
      porRegion,
      porFormato,
      porMetodoPago,
      topCategorias,
      topTiendas,
      recomendaciones,
      tiempoConsultaMs: Number((performance.now() - inicio).toFixed(2)),
    };
  }
}
