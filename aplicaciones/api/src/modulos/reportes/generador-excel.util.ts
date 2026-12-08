import ExcelJS from 'exceljs';
import { DatosPaqueteReportes } from './generador-pdf.util';

const FORMATO_USD = '$#,##0.00';
const FORMATO_INT = '#,##0';
const FORMATO_PCT = '0.00"%"';

function estilizarHoja(
  hoja: ExcelJS.Worksheet,
  tituloHoja: string,
  subtitulo: string,
  columnas: Array<{ header: string; key: string; width: number; numFmt?: string }>
): void {
  hoja.views = [{ state: 'frozen', ySplit: 4 }];
  hoja.mergeCells(1, 1, 1, columnas.length);
  const c1 = hoja.getCell(1, 1);
  c1.value = `ELITE RETAIL — ${tituloHoja}`;
  c1.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
  c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1C1917' } };
  c1.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  hoja.getRow(1).height = 28;

  hoja.mergeCells(2, 1, 2, columnas.length);
  const c2 = hoja.getCell(2, 1);
  c2.value = `${subtitulo} | Emitido: ${new Date().toLocaleString('es-ES')} | Moneda: USD ($)`;
  c2.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF475569' } };
  c2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAF8F5' } };
  hoja.getRow(2).height = 20;

  hoja.getRow(3).height = 8;

  const filaHeader = hoja.getRow(4);
  columnas.forEach((col, i) => {
    const celda = filaHeader.getCell(i + 1);
    celda.value = col.header;
    celda.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
    celda.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFC2410C' } };
    celda.alignment = { vertical: 'middle', horizontal: col.numFmt ? 'right' : 'left' };
    hoja.getColumn(i + 1).width = col.width;
  });
  filaHeader.height = 22;
}

function agregarFilasEstilizadas(
  hoja: ExcelJS.Worksheet,
  columnas: Array<{ key: string; numFmt?: string }>,
  filas: Array<Record<string, string | number>>
): void {
  filas.forEach((filaDatos, idx) => {
    const fila = hoja.addRow(columnas.map((c) => filaDatos[c.key] ?? ''));
    fila.height = 19;
    columnas.forEach((col, ci) => {
      const celda = fila.getCell(ci + 1);
      celda.font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
      if (col.numFmt) {
        celda.numFmt = col.numFmt;
        celda.alignment = { horizontal: 'right', vertical: 'middle' };
      } else {
        celda.alignment = { horizontal: 'left', vertical: 'middle' };
      }
      if (idx % 2 === 1) {
        celda.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAF8F5' } };
      }
      celda.border = {
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };
    });
  });
}

/**
 * Genera un libro Excel real (.xlsx) corporativo con formato, estilos y múltiples hojas.
 */
export async function generarReporteExcelBuffer(datos: DatosPaqueteReportes): Promise<Buffer> {
  const libro = new ExcelJS.Workbook();
  libro.creator = 'Elite Retail Plataforma Gerencial';
  libro.created = new Date();

  // 1. Resumen Ejecutivo + Mensual
  if (datos.ejecutivo) {
    const k = datos.ejecutivo.kpis;
    const hKpi = libro.addWorksheet('Resumen Ejecutivo');
    const colsKpi = [
      { header: 'Indicador Corporativo', key: 'ind', width: 38 },
      { header: 'Valor', key: 'val', width: 24, numFmt: FORMATO_USD },
      { header: 'Unidad / Observación', key: 'obs', width: 34 },
    ];
    estilizarHoja(hKpi, 'Resumen Ejecutivo de KPIs', datos.descripcionFiltros, colsKpi);
    agregarFilasEstilizadas(hKpi, colsKpi, [
      { ind: 'Ingresos Brutos Totales', val: k.ingresosTotales, obs: 'USD ($)' },
      { ind: 'Costo de Ventas (COGS)', val: k.costoVentas, obs: 'USD ($)' },
      { ind: 'Utilidad Bruta', val: k.utilidadBruta, obs: `Margen Bruto: ${k.margenBrutoPct}%` },
      { ind: 'Ticket Promedio', val: k.ticketPromedio, obs: 'USD ($) por transacción' },
      { ind: 'Total Transacciones', val: k.totalTransacciones, obs: 'Órdenes registradas' },
      { ind: 'Total Unidades Vendidas', val: k.totalUnidades, obs: 'Unidades físicas' },
      { ind: 'Clientes Activos Únicos', val: k.clientesUnicos, obs: 'Base comercial activa' },
    ]);

    const hMes = libro.addWorksheet('Evolucion Mensual');
    const colsMes = [
      { header: 'Mes', key: 'mes', width: 16 },
      { header: 'Transacciones', key: 'tx', width: 16, numFmt: FORMATO_INT },
      { header: 'Unidades', key: 'u', width: 16, numFmt: FORMATO_INT },
      { header: 'Ingresos (USD)', key: 'ing', width: 22, numFmt: FORMATO_USD },
      { header: 'Costo Ventas (USD)', key: 'cogs', width: 22, numFmt: FORMATO_USD },
      { header: 'Utilidad Bruta (USD)', key: 'ut', width: 22, numFmt: FORMATO_USD },
      { header: 'Margen (%)', key: 'm', width: 14, numFmt: FORMATO_PCT },
    ];
    estilizarHoja(hMes, 'Evolución Mensual de Ventas', datos.descripcionFiltros, colsMes);
    agregarFilasEstilizadas(
      hMes,
      colsMes,
      datos.ejecutivo.serieMensual.map((m) => ({
        mes: m.nombreMes,
        tx: m.transacciones,
        u: m.unidades,
        ing: m.ingresos,
        cogs: m.costoVentas,
        ut: m.utilidadBruta,
        m: m.margenPct,
      }))
    );
  }

  // 2. Finanzas: Categorías, Productividad Tiendas y Proveedores
  if (datos.finanzas) {
    const hCat = libro.addWorksheet('Finanzas Categorias');
    const colsCat = [
      { header: 'Categoría', key: 'cat', width: 24 },
      { header: 'Departamento', key: 'dep', width: 18 },
      { header: 'Ingresos (USD)', key: 'ing', width: 22, numFmt: FORMATO_USD },
      { header: 'COGS (USD)', key: 'cogs', width: 22, numFmt: FORMATO_USD },
      { header: 'Utilidad Bruta (USD)', key: 'ut', width: 22, numFmt: FORMATO_USD },
      { header: 'Margen (%)', key: 'm', width: 14, numFmt: FORMATO_PCT },
      { header: 'ROI Inventario (%)', key: 'roi', width: 18, numFmt: FORMATO_PCT },
    ];
    estilizarHoja(hCat, 'Rentabilidad por Categoría', datos.descripcionFiltros, colsCat);
    agregarFilasEstilizadas(
      hCat,
      colsCat,
      datos.finanzas.rentabilidadCategorias.map((c) => ({
        cat: c.categoria,
        dep: c.departamento,
        ing: c.ingresos,
        cogs: c.costoVentas,
        ut: c.utilidadBruta,
        m: c.margenPct,
        roi: c.roiInventario,
      }))
    );

    const hTiendas = libro.addWorksheet('Productividad Tiendas');
    const colsTiendas = [
      { header: 'Sucursal', key: 'nombre', width: 28 },
      { header: 'Formato', key: 'formato', width: 18 },
      { header: 'Región', key: 'region', width: 14 },
      { header: 'Superficie (ft²)', key: 'ft2', width: 16, numFmt: FORMATO_INT },
      { header: 'Ingresos (USD)', key: 'ing', width: 22, numFmt: FORMATO_USD },
      { header: 'Utilidad Bruta (USD)', key: 'ut', width: 22, numFmt: FORMATO_USD },
      { header: 'Ingresos / ft²', key: 'ingFt2', width: 18, numFmt: FORMATO_USD },
      { header: 'Utilidad / ft²', key: 'utFt2', width: 18, numFmt: FORMATO_USD },
    ];
    estilizarHoja(hTiendas, 'Productividad Comercial por Sucursal (20 Tiendas)', datos.descripcionFiltros, colsTiendas);
    agregarFilasEstilizadas(
      hTiendas,
      colsTiendas,
      datos.finanzas.productividadTiendas.map((t) => ({
        nombre: t.nombreTienda,
        formato: t.formato,
        region: t.region,
        ft2: t.superficieFt2,
        ing: t.ingresos,
        ut: t.utilidadBruta,
        ingFt2: t.ingresosPorFt2,
        utFt2: t.utilidadPorFt2,
      }))
    );

    const hProv = libro.addWorksheet('Capital Trabajo Proveedores');
    const colsProv = [
      { header: 'Condición de Pago', key: 'plazo', width: 32 },
      { header: 'Proveedores', key: 'cant', width: 15, numFmt: FORMATO_INT },
      { header: 'Compras COGS (USD)', key: 'cogs', width: 22, numFmt: FORMATO_USD },
      { header: 'Límite Crédito (USD)', key: 'cred', width: 22, numFmt: FORMATO_USD },
      { header: 'Participación COGS (%)', key: 'pct', width: 22, numFmt: FORMATO_PCT },
      { header: 'Riesgo Liquidez', key: 'riesgo', width: 18 },
    ];
    estilizarHoja(hProv, 'Exposición Financiera de Proveedores', datos.descripcionFiltros, colsProv);
    agregarFilasEstilizadas(
      hProv,
      colsProv,
      datos.finanzas.capitalTrabajoProveedores.map((p) => ({
        plazo: p.plazoPago,
        cant: p.cantidadProveedores,
        cogs: p.costoComprasTotal,
        cred: p.limiteCreditoAgregado,
        pct: p.participacionCogsPct,
        riesgo: p.riesgoLiquidez,
      }))
    );
  }

  // 3. Marketing RFM
  if (datos.marketing) {
    const hRfm = libro.addWorksheet('Clientes RFM');
    const colsRfm = [
      { header: 'Segmento RFM', key: 'seg', width: 24 },
      { header: 'Clientes', key: 'cli', width: 14, numFmt: FORMATO_INT },
      { header: '% Base', key: 'pctC', width: 12, numFmt: FORMATO_PCT },
      { header: 'Ingresos (USD)', key: 'ing', width: 22, numFmt: FORMATO_USD },
      { header: '% Ingresos', key: 'pctI', width: 14, numFmt: FORMATO_PCT },
      { header: 'Frecuencia Media', key: 'frec', width: 18 },
      { header: 'Recencia (días)', key: 'rec', width: 16 },
      { header: 'Estrategia Sugerida', key: 'est', width: 52 },
    ];
    estilizarHoja(hRfm, 'Segmentación Conductual RFM (100,000 Clientes)', datos.descripcionFiltros, colsRfm);
    agregarFilasEstilizadas(
      hRfm,
      colsRfm,
      datos.marketing.segmentacionRfm.map((s) => ({
        seg: s.segmento,
        cli: s.clientes,
        pctC: s.participacionClientesPct,
        ing: s.ingresosTotales,
        pctI: s.participacionIngresosPct,
        frec: s.frecuenciaMedia,
        rec: s.recenciaMediaDias,
        est: s.estrategiaSugerida,
      }))
    );
  }

  // 4. Optimización de Stock
  if (datos.optimizacion) {
    const hOpt = libro.addWorksheet('Optimizacion Stock');
    const colsOpt = [
      { header: 'Categoría', key: 'cat', width: 22 },
      { header: 'Retorno por $1', key: 'ret', width: 16, numFmt: FORMATO_USD },
      { header: 'Unidades Base', key: 'ub', width: 16, numFmt: FORMATO_INT },
      { header: 'Unidades Óptimas', key: 'uo', width: 18, numFmt: FORMATO_INT },
      { header: 'Ajuste (%)', key: 'var', width: 14, numFmt: FORMATO_PCT },
      { header: 'Inversión Óptima (USD)', key: 'inv', width: 22, numFmt: FORMATO_USD },
      { header: 'Utilidad Óptima (USD)', key: 'ut', width: 22, numFmt: FORMATO_USD },
      { header: 'Estado Restricción', key: 'est', width: 22 },
    ];
    estilizarHoja(hOpt, 'Asignación Óptima de Inventario y Compras', datos.descripcionFiltros, colsOpt);
    agregarFilasEstilizadas(
      hOpt,
      colsOpt,
      datos.optimizacion.asignacionPorCategoria.map((c) => ({
        cat: c.categoria,
        ret: c.margenPorDolarInvertido,
        ub: c.unidadesBase,
        uo: c.unidadesOptimas,
        var: c.variacionUnidadesPct,
        inv: c.inversionOptimaUsd,
        ut: c.utilidadOptimaUsd,
        est: c.estadoTope,
      }))
    );
  }

  // 5. Pedidos E-commerce y Ventas
  if (datos.pedidos) {
    const hPed = libro.addWorksheet('Pedidos Ecommerce');
    const colsPed = [
      { header: 'Pedido / TXN', key: 'id', width: 18 },
      { header: 'Origen', key: 'orig', width: 16 },
      { header: 'Fecha', key: 'fecha', width: 22 },
      { header: 'Cliente', key: 'cli', width: 24 },
      { header: 'Sucursal', key: 'tienda', width: 24 },
      { header: 'Método Pago', key: 'pago', width: 20 },
      { header: 'Unidades', key: 'unid', width: 12, numFmt: FORMATO_INT },
      { header: 'Total (USD)', key: 'tot', width: 18, numFmt: FORMATO_USD },
    ];
    estilizarHoja(hPed, 'Pedidos E-commerce y Últimas Ventas', datos.descripcionFiltros, colsPed);
    const filasPedidos = [
      ...datos.pedidos.pedidosEcommerce.map((p) => ({
        id: p.pedidoId,
        orig: 'Tienda Online',
        fecha: p.fechaIso.slice(0, 19).replace('T', ' '),
        cli: p.nombreCliente,
        tienda: p.nombreTienda,
        pago: p.metodoPago,
        unid: p.totalUnidades,
        tot: p.totalUsd,
      })),
      ...datos.pedidos.ultimasTransaccionesHistoricas.map((t) => ({
        id: `#${t.transaccionId}`,
        orig: 'Histórico OLTP',
        fecha: t.fechaIso,
        cli: t.nombreCliente,
        tienda: t.nombreTienda,
        pago: t.metodoPago,
        unid: t.cantidad,
        tot: t.totalUsd,
      })),
    ];
    agregarFilasEstilizadas(hPed, colsPed, filasPedidos);
  }

  const arrayBuffer = await libro.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
