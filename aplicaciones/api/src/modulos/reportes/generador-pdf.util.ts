import PDFDocument from 'pdfkit';
import {
  RespuestaFinanzas,
  RespuestaListaPedidos,
  RespuestaMarketing,
  RespuestaOptimizacion,
  RespuestaResumenEjecutivo,
} from '@elite-retail/compartido';

export interface DatosPaqueteReportes {
  tipo: 'maestro' | 'finanzas' | 'marketing' | 'optimizacion' | 'pedidos';
  descripcionFiltros: string;
  ejecutivo?: RespuestaResumenEjecutivo;
  finanzas?: RespuestaFinanzas;
  marketing?: RespuestaMarketing;
  optimizacion?: RespuestaOptimizacion;
  pedidos?: RespuestaListaPedidos;
}

const fmtUsd = (n: number): string =>
  `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtUsdCompact = (n: number): string => {
  const abs = Math.abs(n);
  const s = n < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${s}$${(abs / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${s}$${(abs / 1_000_000).toFixed(2)}M`;
  return fmtUsd(n);
};

const fmtInt = (n: number): string => Math.round(n).toLocaleString('es-ES');

const TITULOS_PDF: Record<DatosPaqueteReportes['tipo'], { titulo: string; subtitulo: string }> = {
  maestro: {
    titulo: 'Informe Ejecutivo Maestro Integral',
    subtitulo: 'Consolidado Gerencial: KPIs Comerciales, Finanzas, Clientes RFM, Optimización de Stock y Pedidos',
  },
  finanzas: {
    titulo: 'Informe Financiero y Rentabilidad Comercial',
    subtitulo: 'Estado de Resultados (P&L), Rentabilidad por Categoría, Productividad Espacial y Proveedores',
  },
  marketing: {
    titulo: 'Informe de Clientes, Fidelización y Segmentación RFM',
    subtitulo: 'Análisis de 100,000 Clientes, Valor de Vida (CLV), Niveles de Lealtad y Oportunidades Comerciales',
  },
  optimizacion: {
    titulo: 'Informe de Optimización de Stock y Asignación de Compras',
    subtitulo: 'Plan Óptimo de Presupuesto por Categoría, Retorno Marginal y Análisis de Restricciones Operativas',
  },
  pedidos: {
    titulo: 'Informe Operativo de Pedidos E-commerce y Ventas Recientes',
    subtitulo: 'Registro de Órdenes de la Tienda Online y Auditoría de Últimas Transacciones Consolidadas',
  },
};

function dibujarEncabezado(doc: PDFKit.PDFDocument, titulo: string, subtitulo: string, filtros: string): void {
  doc.rect(0, 0, doc.page.width, 96).fill('#1C1917');
  doc.rect(0, 92, doc.page.width, 4).fill('#C2410C');
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(18).text('ELITE RETAIL', 40, 22);
  doc
    .fillColor('#FED7AA')
    .font('Helvetica')
    .fontSize(9)
    .text(`Emitido: ${new Date().toLocaleString('es-ES')}  |  Moneda: USD ($)`, 40, 26, {
      align: 'right',
      width: doc.page.width - 80,
    });
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(14).text(titulo, 40, 48);
  doc.fillColor('#E7E5E4').font('Helvetica').fontSize(8.5).text(subtitulo, 40, 68, {
    width: doc.page.width - 80,
  });

  doc.y = 108;
  doc
    .fillColor('#57534E')
    .font('Helvetica-Oblique')
    .fontSize(8.5)
    .text(`Alcance y filtros aplicados: ${filtros}`, 40, doc.y);
  doc.moveDown(0.7);
}

function dibujarSeccion(doc: PDFKit.PDFDocument, titulo: string): void {
  if (doc.y > doc.page.height - 130) {
    doc.addPage();
    doc.y = 45;
  }
  doc.moveDown(0.4);
  doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(11.5).text(titulo, 40, doc.y);
  const yLinea = doc.y + 2;
  doc.moveTo(40, yLinea).lineTo(doc.page.width - 40, yLinea).strokeColor('#CBD5E1').lineWidth(0.8).stroke();
  doc.y = yLinea + 8;
}

function dibujarTarjetasKpi(
  doc: PDFKit.PDFDocument,
  tarjetas: Array<{ etiqueta: string; valor: string; detalle?: string }>
): void {
  if (doc.y > doc.page.height - 110) {
    doc.addPage();
    doc.y = 45;
  }
  const anchoUtil = doc.page.width - 80;
  const cols = Math.min(4, tarjetas.length);
  const espacio = 8;
  const anchoCard = (anchoUtil - espacio * (cols - 1)) / cols;
  const yInicio = doc.y;

  tarjetas.slice(0, cols).forEach((t, idx) => {
    const x = 40 + idx * (anchoCard + espacio);
    doc.roundedRect(x, yInicio, anchoCard, 54, 4).fillAndStroke('#F8FAFC', '#E2E8F0');
    doc.fillColor('#475569').font('Helvetica-Bold').fontSize(7.5).text(t.etiqueta, x + 8, yInicio + 8, {
      width: anchoCard - 16,
    });
    doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(12).text(t.valor, x + 8, yInicio + 21, {
      width: anchoCard - 16,
    });
    if (t.detalle) {
      doc.fillColor('#64748B').font('Helvetica').fontSize(7).text(t.detalle, x + 8, yInicio + 39, {
        width: anchoCard - 16,
      });
    }
  });
  doc.y = yInicio + 64;
}

function dibujarTabla(
  doc: PDFKit.PDFDocument,
  columnas: Array<{ titulo: string; ancho: number; alinear?: 'left' | 'right' }>,
  filas: string[][]
): void {
  const margenX = 40;
  const altoFila = 19;

  const pintarCabecera = (): void => {
    const y = doc.y;
    const anchoTotal = columnas.reduce((a, c) => a + c.ancho, 0);
    doc.rect(margenX, y, anchoTotal, altoFila).fill('#C2410C');
    let x = margenX;
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(8);
    for (const col of columnas) {
      doc.text(col.titulo, x + 4, y + 5, {
        width: col.ancho - 8,
        align: col.alinear ?? 'left',
        lineBreak: false,
      });
      x += col.ancho;
    }
    doc.y = y + altoFila;
  };

  if (doc.y > doc.page.height - 90) {
    doc.addPage();
    doc.y = 45;
  }
  pintarCabecera();

  filas.forEach((fila, idx) => {
    if (doc.y > doc.page.height - 55) {
      doc.addPage();
      doc.y = 45;
      pintarCabecera();
    }
    const y = doc.y;
    const anchoTotal = columnas.reduce((a, c) => a + c.ancho, 0);
    if (idx % 2 === 1) {
      doc.rect(margenX, y, anchoTotal, altoFila).fill('#FAF8F5');
    }
    doc.moveTo(margenX, y + altoFila).lineTo(margenX + anchoTotal, y + altoFila).strokeColor('#E2E8F0').lineWidth(0.5).stroke();

    let x = margenX;
    doc.fillColor('#0F172A').font('Helvetica').fontSize(7.8);
    fila.forEach((celda, ci) => {
      const col = columnas[ci];
      doc.text(celda, x + 4, y + 5, {
        width: col.ancho - 8,
        align: col.alinear ?? 'left',
        lineBreak: false,
        ellipsis: true,
      });
      x += col.ancho;
    });
    doc.y = y + altoFila;
  });
  doc.moveDown(0.6);
}

/**
 * Genera un documento PDF corporativo explícito y profesional en memoria (Buffer).
 */
export function generarReportePdfBuffer(datos: DatosPaqueteReportes): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 40, bufferPages: true });
    const fragmentos: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => fragmentos.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(fragmentos)));
    doc.on('error', reject);

    const meta = TITULOS_PDF[datos.tipo];
    dibujarEncabezado(doc, meta.titulo, meta.subtitulo, datos.descripcionFiltros);

    // 1. BLOQUE EJECUTIVO (Maestro)
    if (datos.ejecutivo) {
      const k = datos.ejecutivo.kpis;
      dibujarSeccion(doc, '1. Indicadores Clave de Desempeño (KPIs Corporativos)');
      dibujarTarjetasKpi(doc, [
        { etiqueta: 'Ingresos Brutos', valor: fmtUsdCompact(k.ingresosTotales), detalle: `${fmtInt(k.totalUnidades)} unidades` },
        { etiqueta: 'Utilidad Bruta', valor: fmtUsdCompact(k.utilidadBruta), detalle: `Margen: ${k.margenBrutoPct}%` },
        { etiqueta: 'Ticket Promedio', valor: fmtUsd(k.ticketPromedio), detalle: `${fmtInt(k.totalTransacciones)} txns` },
        { etiqueta: 'Clientes Activos', valor: fmtInt(k.clientesUnicos), detalle: `${k.ventasProductosDescontinuadosPct}% SKU inactivos` },
      ]);

      dibujarSeccion(doc, 'Evolución Mensual de Ingresos y Rentabilidad');
      dibujarTabla(
        doc,
        [
          { titulo: 'Mes', ancho: 95 },
          { titulo: 'Transacciones', ancho: 85, alinear: 'right' },
          { titulo: 'Unidades', ancho: 85, alinear: 'right' },
          { titulo: 'Ingresos (USD)', ancho: 95, alinear: 'right' },
          { titulo: 'Utilidad (USD)', ancho: 95, alinear: 'right' },
          { titulo: 'Margen', ancho: 60, alinear: 'right' },
        ],
        datos.ejecutivo.serieMensual.map((m) => [
          m.nombreMes,
          fmtInt(m.transacciones),
          fmtInt(m.unidades),
          fmtUsdCompact(m.ingresos),
          fmtUsdCompact(m.utilidadBruta),
          `${m.margenPct}%`,
        ])
      );

      dibujarSeccion(doc, 'Desempeño por Categoría de Producto');
      dibujarTabla(
        doc,
        [
          { titulo: 'Categoría', ancho: 135 },
          { titulo: 'Unidades', ancho: 85, alinear: 'right' },
          { titulo: 'Ingresos (USD)', ancho: 105, alinear: 'right' },
          { titulo: 'Utilidad (USD)', ancho: 105, alinear: 'right' },
          { titulo: 'Margen', ancho: 45, alinear: 'right' },
          { titulo: 'Part.', ancho: 40, alinear: 'right' },
        ],
        datos.ejecutivo.topCategorias.map((c) => [
          c.etiqueta,
          fmtInt(c.unidades),
          fmtUsdCompact(c.ingresos),
          fmtUsdCompact(c.utilidadBruta),
          `${c.margenPct}%`,
          `${c.participacionPct}%`,
        ])
      );
    }

    // 2. BLOQUE FINANZAS
    if (datos.finanzas) {
      const er = datos.finanzas.estadoResultados;
      dibujarSeccion(doc, 'Estado de Resultados Consolidado (P&L)');
      dibujarTarjetasKpi(doc, [
        { etiqueta: 'Ingresos Brutos', valor: fmtUsdCompact(er.ingresosBrutos), detalle: `Activos: ${fmtUsdCompact(er.ingresosProductosActivos)}` },
        { etiqueta: 'Costo Ventas (COGS)', valor: fmtUsdCompact(er.costoVentas), detalle: `Utilidad: ${fmtUsdCompact(er.utilidadBruta)}` },
        { etiqueta: 'Gastos Operativos', valor: fmtUsdCompact(er.gastosOperativosEstimados), detalle: 'Benchmark 28%' },
        { etiqueta: 'EBIT Estimado', valor: fmtUsdCompact(er.utilidadOperativaEbit), detalle: `Margen Op.: ${er.margenOperativoPct}%` },
      ]);

      dibujarSeccion(doc, 'Rentabilidad y ROI de Inventario por Categoría');
      dibujarTabla(
        doc,
        [
          { titulo: 'Categoría', ancho: 120 },
          { titulo: 'Ingresos', ancho: 95, alinear: 'right' },
          { titulo: 'COGS', ancho: 95, alinear: 'right' },
          { titulo: 'Utilidad Bruta', ancho: 95, alinear: 'right' },
          { titulo: 'Margen', ancho: 55, alinear: 'right' },
          { titulo: 'ROI Inv.', ancho: 55, alinear: 'right' },
        ],
        datos.finanzas.rentabilidadCategorias.map((c) => [
          c.categoria,
          fmtUsdCompact(c.ingresos),
          fmtUsdCompact(c.costoVentas),
          fmtUsdCompact(c.utilidadBruta),
          `${c.margenPct}%`,
          `${c.roiInventario}%`,
        ])
      );

      dibujarSeccion(doc, 'Productividad Comercial por Sucursal (Top 10 por USD/ft²)');
      dibujarTabla(
        doc,
        [
          { titulo: 'Sucursal', ancho: 135 },
          { titulo: 'Formato', ancho: 85 },
          { titulo: 'Región', ancho: 60 },
          { titulo: 'Superficie', ancho: 65, alinear: 'right' },
          { titulo: 'Ingresos', ancho: 85, alinear: 'right' },
          { titulo: 'USD / ft²', ancho: 85, alinear: 'right' },
        ],
        datos.finanzas.productividadTiendas.slice(0, 10).map((t) => [
          t.nombreTienda,
          t.formato,
          t.region,
          `${fmtInt(t.superficieFt2)} ft²`,
          fmtUsdCompact(t.ingresos),
          fmtUsd(t.ingresosPorFt2),
        ])
      );

      dibujarSeccion(doc, 'Capital de Trabajo y Plazos de Pago de Proveedores');
      dibujarTabla(
        doc,
        [
          { titulo: 'Condición de Pago', ancho: 185 },
          { titulo: 'Proveedores', ancho: 75, alinear: 'right' },
          { titulo: 'Compras COGS', ancho: 105, alinear: 'right' },
          { titulo: 'Peso COGS', ancho: 70, alinear: 'right' },
          { titulo: 'Riesgo Liquidez', ancho: 80 },
        ],
        datos.finanzas.capitalTrabajoProveedores.map((p) => [
          p.plazoPago,
          String(p.cantidadProveedores),
          fmtUsdCompact(p.costoComprasTotal),
          `${p.participacionCogsPct}%`,
          p.riesgoLiquidez,
        ])
      );
    }

    // 3. BLOQUE MARKETING RFM
    if (datos.marketing) {
      const km = datos.marketing.kpisMarketing;
      dibujarSeccion(doc, 'Indicadores de Cartera de Clientes y Marketing');
      dibujarTarjetasKpi(doc, [
        { etiqueta: 'Clientes Activos', valor: fmtInt(km.clientesActivos), detalle: `Activación: ${km.tasaActivacionPct}%` },
        { etiqueta: 'CLV Bruto Anual', valor: fmtUsd(km.clvPromedioAnualUsd), detalle: 'Por cliente activo' },
        { etiqueta: 'Frecuencia Media', valor: `${km.frecuenciaPromedioAnual}x / año`, detalle: `Ticket: ${fmtUsd(km.ticketPromedioGlobal)}` },
        { etiqueta: 'Alto Valor (RFM)', valor: `${km.clientesAltoValorPct}%`, detalle: 'Campeones + Leales' },
      ]);

      dibujarSeccion(doc, 'Segmentación Conductual RFM (100,000 Clientes)');
      dibujarTabla(
        doc,
        [
          { titulo: 'Segmento RFM', ancho: 125 },
          { titulo: 'Clientes', ancho: 65, alinear: 'right' },
          { titulo: '% Base', ancho: 50, alinear: 'right' },
          { titulo: 'Ingresos', ancho: 90, alinear: 'right' },
          { titulo: '% Ing.', ancho: 50, alinear: 'right' },
          { titulo: 'Frec. / Rec.', ancho: 135, alinear: 'right' },
        ],
        datos.marketing.segmentacionRfm.map((s) => [
          s.segmento,
          fmtInt(s.clientes),
          `${s.participacionClientesPct}%`,
          fmtUsdCompact(s.ingresosTotales),
          `${s.participacionIngresosPct}%`,
          `${s.frecuenciaMedia}x · ${s.recenciaMediaDias} días`,
        ])
      );
    }

    // 4. BLOQUE OPTIMIZACIÓN DE STOCK
    if (datos.optimizacion) {
      const ro = datos.optimizacion.resumenComparativo;
      dibujarSeccion(doc, 'Plan Óptimo de Asignación de Compras e Inventario');
      dibujarTarjetasKpi(doc, [
        { etiqueta: 'Utilidad Base', valor: fmtUsdCompact(ro.utilidadBaseUsd), detalle: `ROI: ${ro.roiBasePct}%` },
        { etiqueta: 'Utilidad Óptima', valor: fmtUsdCompact(ro.utilidadOptimaUsd), detalle: `ROI: ${ro.roiOptimoPct}%` },
        { etiqueta: 'Ganancia Adicional', valor: `+${fmtUsdCompact(ro.utilidadIncrementalUsd)}`, detalle: `+${ro.mejoraPorcentualPct}%` },
        { etiqueta: 'Inversión Óptima', valor: fmtUsdCompact(ro.inversionOptimaUsd), detalle: datos.optimizacion.estadoSolver },
      ]);

      dibujarTabla(
        doc,
        [
          { titulo: 'Categoría', ancho: 115 },
          { titulo: 'Retorno/$1', ancho: 65, alinear: 'right' },
          { titulo: 'Unid. Base', ancho: 80, alinear: 'right' },
          { titulo: 'Unid. Óptimas', ancho: 85, alinear: 'right' },
          { titulo: 'Ajuste', ancho: 55, alinear: 'right' },
          { titulo: 'Estado Restricción', ancho: 115 },
        ],
        datos.optimizacion.asignacionPorCategoria.map((c) => [
          c.categoria,
          `$${c.margenPorDolarInvertido.toFixed(2)}`,
          fmtInt(c.unidadesBase),
          fmtInt(c.unidadesOptimas),
          `${c.variacionUnidadesPct >= 0 ? '+' : ''}${c.variacionUnidadesPct}%`,
          c.estadoTope,
        ])
      );
    }

    // 5. BLOQUE PEDIDOS E-COMMERCE
    if (datos.pedidos) {
      dibujarSeccion(doc, 'Pedidos Registrados en la Tienda Online y Últimas Ventas');
      dibujarTarjetasKpi(doc, [
        { etiqueta: 'Pedidos E-commerce', valor: fmtInt(datos.pedidos.totalPedidosEcommerce), detalle: 'Registrados en vivo' },
        { etiqueta: 'Monto E-commerce', valor: fmtUsd(datos.pedidos.montoTotalEcommerceUsd), detalle: 'Sincronizado en SQLite' },
        { etiqueta: 'Últimas Ventas', valor: String(datos.pedidos.ultimasTransaccionesHistoricas.length), detalle: 'Auditoría inmediata' },
      ]);

      if (datos.pedidos.pedidosEcommerce.length > 0) {
        dibujarTabla(
          doc,
          [
            { titulo: 'Orden', ancho: 85 },
            { titulo: 'Cliente', ancho: 120 },
            { titulo: 'Sucursal', ancho: 105 },
            { titulo: 'Pago', ancho: 85 },
            { titulo: 'Unid.', ancho: 40, alinear: 'right' },
            { titulo: 'Total (USD)', ancho: 80, alinear: 'right' },
          ],
          datos.pedidos.pedidosEcommerce.slice(0, 20).map((p) => [
            p.pedidoId,
            p.nombreCliente,
            p.nombreTienda,
            p.metodoPago,
            String(p.totalUnidades),
            fmtUsd(p.totalUsd),
          ])
        );
      }

      dibujarTabla(
        doc,
        [
          { titulo: 'ID TXN', ancho: 75 },
          { titulo: 'Fecha', ancho: 70 },
          { titulo: 'Cliente', ancho: 105 },
          { titulo: 'Producto', ancho: 120 },
          { titulo: 'Cant.', ancho: 40, alinear: 'right' },
          { titulo: 'Total (USD)', ancho: 105, alinear: 'right' },
        ],
        datos.pedidos.ultimasTransaccionesHistoricas.map((t) => [
          `#${t.transaccionId}`,
          t.fechaIso,
          t.nombreCliente,
          t.nombreProducto,
          String(t.cantidad),
          fmtUsd(t.totalUsd),
        ])
      );
    }

    // Numeración de páginas corporativa
    const rango = doc.bufferedPageRange();
    for (let i = 0; i < rango.count; i++) {
      doc.switchToPage(i);
      doc
        .fillColor('#64748B')
        .font('Helvetica')
        .fontSize(7.5)
        .text(
          `Elite Retail — Informe Corporativo Generado Automáticamente  |  Página ${i + 1} de ${rango.count}`,
          40,
          doc.page.height - 28,
          { align: 'center', width: doc.page.width - 80 }
        );
    }

    doc.end();
  });
}
