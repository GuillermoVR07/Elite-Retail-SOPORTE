import { Injectable } from '@nestjs/common';
import {
  esquemaParametrosOptimizacion,
  ETIQUETAS_FORMATO,
  ETIQUETAS_REGION,
  NOMBRES_MESES_ES,
  SolicitudReporte,
} from '@elite-retail/compartido';
import { TiendaServicio } from '../ecommerce/tienda.servicio';
import { FinanzasServicio } from '../finanzas/finanzas.servicio';
import { MarketingServicio } from '../marketing/marketing.servicio';
import { OptimizacionServicio } from '../optimizacion/optimizacion.servicio';
import { ResumenEjecutivoServicio } from '../resumen-ejecutivo/resumen-ejecutivo.servicio';
import { generarReporteExcelBuffer } from './generador-excel.util';
import { DatosPaqueteReportes, generarReportePdfBuffer } from './generador-pdf.util';

export interface ItemCatalogoReporte {
  tipo: 'maestro' | 'finanzas' | 'marketing' | 'optimizacion' | 'pedidos';
  titulo: string;
  categoria: string;
  descripcion: string;
  seccionesIncluidas: string[];
  formatos: Array<'pdf' | 'xlsx'>;
}

@Injectable()
export class ReportesServicio {
  constructor(
    private readonly ejecutivo: ResumenEjecutivoServicio,
    private readonly finanzas: FinanzasServicio,
    private readonly marketing: MarketingServicio,
    private readonly optimizacion: OptimizacionServicio,
    private readonly tienda: TiendaServicio
  ) {}

  obtenerCatalogo(): ItemCatalogoReporte[] {
    return [
      {
        tipo: 'maestro',
        titulo: 'Reporte Maestro Integral de Dirección',
        categoria: 'Dirección General',
        descripcion:
          'Documento ejecutivo completo con KPIs globales, evolución mensual, estado de resultados, rentabilidad por categoría y sucursal, segmentación RFM, plan óptimo de compras y pedidos recientes.',
        seccionesIncluidas: [
          'KPIs Ejecutivos y Serie Mensual',
          'P&L, Categorías, 20 Tiendas y Proveedores',
          'Segmentación RFM (100,000 Clientes)',
          'Plan Óptimo de Stock y Pedidos Online',
        ],
        formatos: ['pdf', 'xlsx'],
      },
      {
        tipo: 'finanzas',
        titulo: 'Reporte Financiero y Rentabilidad Comercial',
        categoria: 'Dirección Financiera',
        descripcion:
          'Estado de Resultados consolidado (P&L), margen bruto y ROI de inventario por categoría, ranking de productividad por pie cuadrado (USD/ft²) y exposición de capital de trabajo por plazo de proveedores.',
        seccionesIncluidas: [
          'Estado de Resultados (P&L)',
          'ROI por Categoría',
          'Productividad Espacial (20 Sucursales)',
          'Plazos de Pago de Proveedores',
        ],
        formatos: ['pdf', 'xlsx'],
      },
      {
        tipo: 'marketing',
        titulo: 'Reporte de Cartera de Clientes y Marketing RFM',
        categoria: 'Marketing y CRM',
        descripcion:
          'Diagnóstico integral de los 100,000 clientes: tasa de activación, valor de vida anual (CLV), tabla completa de segmentos RFM y estrategias sugeridas de retención y crecimiento.',
        seccionesIncluidas: [
          'KPIs de Clientes y CLV Anual',
          'Segmentación Conductual RFM',
          'Frecuencia y Recencia por Segmento',
          'Estrategias Comerciales Sugeridas',
        ],
        formatos: ['pdf', 'xlsx'],
      },
      {
        tipo: 'optimizacion',
        titulo: 'Reporte de Optimización de Stock y Compras',
        categoria: 'Operaciones y Abastecimiento',
        descripcion:
          'Comparativa entre el mix histórico y la asignación óptima calculada por el motor matemático, detallando retorno por dólar invertido, ajuste de unidades y estado de restricciones.',
        seccionesIncluidas: [
          'Utilidad Base vs Utilidad Óptima',
          'Asignación por Categoría y Retorno/$1',
          'Análisis de Restricciones y Holguras',
        ],
        formatos: ['pdf', 'xlsx'],
      },
      {
        tipo: 'pedidos',
        titulo: 'Reporte de Pedidos E-commerce y Ventas Recientes',
        categoria: 'Canal Digital y Ventas',
        descripcion:
          'Listado explícito de todas las órdenes registradas desde la tienda online junto con las últimas transacciones sincronizadas en la tabla de hechos corporativa.',
        seccionesIncluidas: [
          'Resumen de Facturación Tienda Online',
          'Detalle de Órdenes E-commerce',
          'Últimas Transacciones Consolidadas',
        ],
        formatos: ['pdf', 'xlsx'],
      },
    ];
  }

  private describirFiltros(solicitud: SolicitudReporte): string {
    const partes: string[] = [];
    const mIni = solicitud.mesInicio ?? 1;
    const mFin = solicitud.mesFin ?? 12;
    partes.push(`Periodo: ${NOMBRES_MESES_ES[mIni]} a ${NOMBRES_MESES_ES[mFin]} 2025`);
    if (solicitud.region) partes.push(`Región: ${ETIQUETAS_REGION[solicitud.region]}`);
    if (solicitud.formatoTienda) partes.push(`Formato: ${ETIQUETAS_FORMATO[solicitud.formatoTienda]}`);
    if (solicitud.incluirDescontinuados === false) partes.push('Solo catálogo activo');
    return partes.join(' · ');
  }

  async generarArchivo(
    solicitud: SolicitudReporte
  ): Promise<{ buffer: Buffer; nombreArchivo: string; tipoContenido: string }> {
    const paquete: DatosPaqueteReportes = {
      tipo: solicitud.tipo,
      descripcionFiltros: this.describirFiltros(solicitud),
    };

    if (solicitud.tipo === 'maestro') {
      paquete.ejecutivo = this.ejecutivo.obtenerResumen(solicitud);
      paquete.finanzas = this.finanzas.obtenerAnalisisFinanciero(solicitud);
      paquete.marketing = this.marketing.obtenerAnalisisMarketing();
      paquete.optimizacion = this.optimizacion.resolverOptimizacion(esquemaParametrosOptimizacion.parse({}));
      paquete.pedidos = this.tienda.listarPedidos();
    } else if (solicitud.tipo === 'finanzas') {
      paquete.finanzas = this.finanzas.obtenerAnalisisFinanciero(solicitud);
    } else if (solicitud.tipo === 'marketing') {
      paquete.marketing = this.marketing.obtenerAnalisisMarketing();
    } else if (solicitud.tipo === 'optimizacion') {
      paquete.optimizacion = this.optimizacion.resolverOptimizacion(esquemaParametrosOptimizacion.parse({}));
    } else if (solicitud.tipo === 'pedidos') {
      paquete.pedidos = this.tienda.listarPedidos();
    }

    const fechaSufijo = new Date().toISOString().slice(0, 10);
    if (solicitud.formato === 'xlsx') {
      const buffer = await generarReporteExcelBuffer(paquete);
      return {
        buffer,
        nombreArchivo: `elite-retail-reporte-${solicitud.tipo}-${fechaSufijo}.xlsx`,
        tipoContenido: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      };
    }

    const buffer = await generarReportePdfBuffer(paquete);
    return {
      buffer,
      nombreArchivo: `elite-retail-reporte-${solicitud.tipo}-${fechaSufijo}.pdf`,
      tipoContenido: 'application/pdf',
    };
  }
}
