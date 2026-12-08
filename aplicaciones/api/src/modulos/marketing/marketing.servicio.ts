import { Injectable } from '@nestjs/common';
import {
  ETIQUETAS_LEALTAD,
  ETIQUETAS_PAGO,
  RespuestaMarketing,
} from '@elite-retail/compartido';
import { ConexionDwServicio } from '../../base-datos/conexion-dw.servicio';

const ESTRATEGIAS_RFM: Record<string, string> = {
  Campeones: 'Acceso anticipado a lanzamientos, beneficios VIP exclusivos y programa de embajadores.',
  'Clientes Leales': 'Venta cruzada (cross-selling) en categorías de alto margen y acumulación acelerada de puntos.',
  'Leales Potenciales': 'Ofertas de segunda compra y membresía escalonada para consolidar hábito mensual.',
  'No Se Pueden Perder': 'Contacto prioritario de reactivación con bonos personalizados de alto valor.',
  'En Riesgo': 'Campaña automatizada de recuperación con cupones de vigencia limitada (14 días).',
  'Clientes Recientes': 'Secuencia de bienvenida (onboarding) destacando catálogo estrella y beneficios de lealtad.',
  'Necesitan Atención': 'Recordatorios de reposición y promociones en su categoría preferida.',
  'Hibernando / Perdidos': 'Campañas de bajo costo por correo electrónico o exclusión de inversión publicitaria paga.',
};

@Injectable()
export class MarketingServicio {
  private cacheMarketing: RespuestaMarketing | null = null;
  private versionCache = -1;

  constructor(private readonly dw: ConexionDwServicio) {}

  obtenerAnalisisMarketing(): RespuestaMarketing {
    const versionActual = this.dw.obtenerVersionDatos();
    if (this.cacheMarketing && this.versionCache === versionActual) {
      return { ...this.cacheMarketing, tiempoConsultaMs: 0.5 };
    }
    const inicio = performance.now();

    const totalesClientes = this.dw.consultarUno<{ registrados: number }>(
      'SELECT COUNT(*) AS registrados FROM dim_cliente'
    );

    const resumenRfmGlobal = this.dw.consultarUno<{
      activos: number;
      total_frecuencia: number;
      total_ingresos: number;
      total_utilidad: number;
      alto_valor: number;
    }>(
      `SELECT
        COUNT(*) AS activos,
        COALESCE(SUM(frecuencia), 0) AS total_frecuencia,
        COALESCE(SUM(valor_monetario), 0) AS total_ingresos,
        COALESCE(SUM(utilidad_generada), 0) AS total_utilidad,
        COALESCE(SUM(CASE WHEN segmento_rfm IN ('Campeones', 'Clientes Leales') THEN 1 ELSE 0 END), 0) AS alto_valor
      FROM cubo_clientes_rfm`
    );

    const clientesActivos = resumenRfmGlobal?.activos ?? 1;
    const clientesTotalesRegistrados = totalesClientes?.registrados ?? clientesActivos;
    const totalIngresos = resumenRfmGlobal?.total_ingresos ?? 0;
    const totalFrecuencia = resumenRfmGlobal?.total_frecuencia ?? 1;
    const totalUtilidad = resumenRfmGlobal?.total_utilidad ?? 0;

    // 1. Segmentación RFM detallada
    const filasRfm = this.dw.consultarTodos<{
      segmento_rfm: string;
      clientes: number;
      ingresos: number;
      frec_media: number;
      rec_media: number;
    }>(
      `SELECT
        segmento_rfm,
        COUNT(*) AS clientes,
        SUM(valor_monetario) AS ingresos,
        AVG(frecuencia) AS frec_media,
        AVG(recencia_dias) AS rec_media
      FROM cubo_clientes_rfm
      GROUP BY segmento_rfm
      ORDER BY ingresos DESC`
    );

    const segmentacionRfm = filasRfm.map((s) => ({
      segmento: s.segmento_rfm,
      clientes: s.clientes,
      participacionClientesPct: Number(((s.clientes / clientesActivos) * 100).toFixed(2)),
      ingresosTotales: Number(s.ingresos.toFixed(2)),
      participacionIngresosPct: totalIngresos > 0 ? Number(((s.ingresos / totalIngresos) * 100).toFixed(2)) : 0,
      frecuenciaMedia: Number(s.frec_media.toFixed(2)),
      recenciaMediaDias: Number(s.rec_media.toFixed(1)),
      ticketMedio: Number((s.ingresos / Math.max(1, s.clientes * s.frec_media)).toFixed(2)),
      estrategiaSugerida: ESTRATEGIAS_RFM[s.segmento_rfm] ?? 'Seguimiento comercial dirigido.',
    }));

    // 2. Por Nivel de Lealtad
    const filasLealtad = this.dw.consultarTodos<{
      nivel_lealtad: string;
      clientes: number;
      ingresos: number;
      utilidad: number;
      frec_total: number;
    }>(
      `SELECT nivel_lealtad, COUNT(*) AS clientes, SUM(valor_monetario) AS ingresos,
              SUM(utilidad_generada) AS utilidad, SUM(frecuencia) AS frec_total
       FROM cubo_clientes_rfm
       GROUP BY nivel_lealtad ORDER BY ingresos DESC`
    );

    const porNivelLealtad = filasLealtad.map((l) => ({
      nivel: ETIQUETAS_LEALTAD[l.nivel_lealtad] ?? l.nivel_lealtad,
      clientes: l.clientes,
      ingresos: Number(l.ingresos.toFixed(2)),
      utilidadBruta: Number(l.utilidad.toFixed(2)),
      ticketPromedio: Number((l.ingresos / Math.max(1, l.frec_total)).toFixed(2)),
      frecuenciaMedia: Number((l.frec_total / Math.max(1, l.clientes)).toFixed(2)),
      clvAnual: Number((l.utilidad / Math.max(1, l.clientes)).toFixed(2)),
    }));

    // 3. Demografía por Rango de Edad
    const filasEdad = this.dw.consultarTodos<{
      rango_edad: string;
      clientes: number;
      ingresos: number;
      frec_total: number;
    }>(
      `SELECT rango_edad, COUNT(*) AS clientes, SUM(valor_monetario) AS ingresos, SUM(frecuencia) AS frec_total
       FROM cubo_clientes_rfm
       GROUP BY rango_edad ORDER BY rango_edad ASC`
    );

    const demografiaEdad = filasEdad.map((e) => ({
      rangoEdad: e.rango_edad,
      clientes: e.clientes,
      ingresos: Number(e.ingresos.toFixed(2)),
      ticketPromedio: Number((e.ingresos / Math.max(1, e.frec_total)).toFixed(2)),
    }));

    // 4. Por Método de Pago
    const filasPago = this.dw.consultarTodos<{
      metodo_pago: string;
      tx: number;
      ingresos: number;
    }>(
      `SELECT metodo_pago, SUM(transacciones) AS tx, SUM(ingresos) AS ingresos
       FROM cubo_mensual_olap GROUP BY metodo_pago ORDER BY ingresos DESC`
    );
    const totalIngPago = filasPago.reduce((acc, p) => acc + p.ingresos, 0);

    const porMetodoPago = filasPago.map((p) => ({
      metodoPago: ETIQUETAS_PAGO[p.metodo_pago] ?? p.metodo_pago,
      transacciones: p.tx,
      ingresos: Number(p.ingresos.toFixed(2)),
      participacionPct: totalIngPago > 0 ? Number(((p.ingresos / totalIngPago) * 100).toFixed(2)) : 0,
    }));

    // 5. Oportunidades comerciales cuantificadas
    const enRiesgo = segmentacionRfm.find((s) => s.segmento === 'En Riesgo');
    const noPerder = segmentacionRfm.find((s) => s.segmento === 'No Se Pueden Perder');
    const recientes = segmentacionRfm.find((s) => s.segmento === 'Clientes Recientes');
    const campeones = segmentacionRfm.find((s) => s.segmento === 'Campeones');

    const oportunidadesComerciales = [
      {
        titulo: 'Programa de Rescate de Clientes "En Riesgo" y "No Se Pueden Perder"',
        segmentoObjetivo: `${((enRiesgo?.clientes ?? 0) + (noPerder?.clientes ?? 0)).toLocaleString('es-ES')} clientes`,
        potencialIngresosUsd: Number((((enRiesgo?.ingresosTotales ?? 0) + (noPerder?.ingresosTotales ?? 0)) * 0.12).toFixed(2)),
        accionConcreta:
          'Desplegar campaña de reactivación con bonos de puntos canjeables en Billetera Digital para recuperar al menos 1 compra adicional anual.',
      },
      {
        titulo: 'Aceleración de Segunda Compra en Clientes Recientes y Potenciales',
        segmentoObjetivo: `${(recientes?.clientes ?? 0).toLocaleString('es-ES')} clientes recientes`,
        potencialIngresosUsd: Number(((recientes?.ingresosTotales ?? 0) * 0.18).toFixed(2)),
        accionConcreta:
          'Implementar paquetes (bundles) combinando categorías de alta frecuencia con artículos de margen superior al 75%.',
      },
      {
        titulo: 'Monetización VIP del Segmento Campeones',
        segmentoObjetivo: `${(campeones?.clientes ?? 0).toLocaleString('es-ES')} clientes Campeones`,
        potencialIngresosUsd: Number(((campeones?.ingresosTotales ?? 0) * 0.06).toFixed(2)),
        accionConcreta:
          'Crear nivel exclusivo de beneficios por volumen en canales Online Warehouse y Express para elevar el ticket promedio un 6%.',
      },
    ];

    const resultado: RespuestaMarketing = {
      kpisMarketing: {
        clientesActivos,
        clientesTotalesRegistrados,
        tasaActivacionPct: Number(((clientesActivos / Math.max(1, clientesTotalesRegistrados)) * 100).toFixed(2)),
        frecuenciaPromedioAnual: Number((totalFrecuencia / clientesActivos).toFixed(2)),
        ticketPromedioGlobal: Number((totalIngresos / Math.max(1, totalFrecuencia)).toFixed(2)),
        clvPromedioAnualUsd: Number((totalUtilidad / clientesActivos).toFixed(2)),
        clientesAltoValorPct: Number((((resumenRfmGlobal?.alto_valor ?? 0) / clientesActivos) * 100).toFixed(2)),
      },
      segmentacionRfm,
      porNivelLealtad,
      demografiaEdad,
      porMetodoPago,
      oportunidadesComerciales,
      tiempoConsultaMs: Number((performance.now() - inicio).toFixed(2)),
    };
    this.cacheMarketing = resultado;
    this.versionCache = versionActual;
    return resultado;
  }
}
