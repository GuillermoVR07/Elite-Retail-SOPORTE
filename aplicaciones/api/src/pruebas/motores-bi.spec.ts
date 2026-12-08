import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  esquemaFiltrosGlobales,
  esquemaParametrosOptimizacion,
  esquemaSimulacionEscenario,
} from '@elite-retail/compartido';
import { ConexionDwServicio } from '../base-datos/conexion-dw.servicio';
import {
  calcularEdadYRango,
  clasificarSegmentoRfm,
  esFechaIsoValida,
  normalizarCorreo,
  normalizarTelefono,
  parsearLineaCsv,
} from '../etl/limpieza-datos.util';
import {
  calcularAnovaUnFactor,
  calcularCorrelacionPearson,
  calcularRegresionLineal,
} from '../modulos/estadistica/matematicas-estadisticas.util';
import { resolverSimplexMaximizacion } from '../modulos/optimizacion/solver-programacion-lineal.util';
import { AlmacenDatosServicio } from '../modulos/almacen-datos/almacen-datos.servicio';
import { ResumenEjecutivoServicio } from '../modulos/resumen-ejecutivo/resumen-ejecutivo.servicio';
import { EstadisticaServicio } from '../modulos/estadistica/estadistica.servicio';
import { EscenariosServicio } from '../modulos/escenarios/escenarios.servicio';
import { FinanzasServicio } from '../modulos/finanzas/finanzas.servicio';
import { MarketingServicio } from '../modulos/marketing/marketing.servicio';
import { OptimizacionServicio } from '../modulos/optimizacion/optimizacion.servicio';
import { ExploradorServicio } from '../modulos/explorador/explorador.servicio';
import { TiendaServicio } from '../modulos/ecommerce/tienda.servicio';
import { ReportesServicio } from '../modulos/reportes/reportes.servicio';

describe('Fase 2 — Limpieza previa de datos y sanitización', () => {
  it('parsea correctamente líneas CSV con comas dentro de comillas', () => {
    const campos = parsearLineaCsv('4,"Mcclure, Ward and Lee",Courtney Velasquez,Net 30');
    expect(campos).toEqual(['4', 'Mcclure, Ward and Lee', 'Courtney Velasquez', 'Net 30']);
  });

  it('normaliza teléfonos sucios y marca valores vacíos como NO_REGISTRADO', () => {
    expect(normalizarTelefono('(965)277-9606x146')).toEqual({
      valorLimpio: '9652779606 ext.146',
      fueModificado: true,
    });
    expect(normalizarTelefono('   ')).toEqual({
      valorLimpio: 'NO_REGISTRADO',
      fueModificado: true,
    });
  });

  it('valida correos, fechas ISO imposibles y edades fuera de rango', () => {
    expect(normalizarCorreo('basura-sin-arroba').valido).toBe(false);
    expect(esFechaIsoValida('2025-02-30')).toBe(false);
    expect(esFechaIsoValida('2025-12-30')).toBe(true);
    expect(calcularEdadYRango('2020-01-01').esValida).toBe(false);
    expect(calcularEdadYRango('1990-05-15').rangoEdad).toBe('35-44');
    expect(clasificarSegmentoRfm(5, 5, 5)).toBe('Campeones');
  });
});

describe('Fase 3 y 5 — Motores Matemáticos (Estadística y Simplex LP)', () => {
  it('calcula correlación de Pearson, regresión lineal y ANOVA exactos', () => {
    const corr = calcularCorrelacionPearson([1, 2, 3, 4], [2, 4, 6, 8]);
    expect(corr.r).toBe(1);
    const reg = calcularRegresionLineal([1, 2, 3, 4], [3, 5, 7, 9]);
    expect(reg.pendiente).toBe(2);
    expect(reg.intercepto).toBe(1);
    const anova = calcularAnovaUnFactor({
      A: [10, 11, 12, 10, 11],
      B: [50, 51, 52, 50, 51],
    });
    expect(anova.significativo).toBe(true);
    expect(anova.valorP).toBeLessThan(0.01);
  });

  it('resuelve un problema clásico de Programación Lineal al óptimo exacto', () => {
    // Max 3x + 2y s.a. x + y <= 4, x <= 2, y <= 3 => óptimo x=2, y=2, Z=10
    const sol = resolverSimplexMaximizacion({
      coeficientesObjetivo: [3, 2],
      matrizRestricciones: [
        [1, 1],
        [1, 0],
        [0, 1],
      ],
      ladoDerecho: [4, 2, 3],
    });
    expect(sol.optimo).toBe(true);
    expect(sol.valoresVariables[0]).toBeCloseTo(2, 6);
    expect(sol.valoresVariables[1]).toBeCloseTo(2, 6);
    expect(sol.valorObjetivo).toBeCloseTo(10, 6);
  });
});

describe('Seguridad y Contratos Zod', () => {
  it('rechaza parámetros malformados o fuera de rango', () => {
    expect(esquemaFiltrosGlobales.safeParse({ mesInicio: 15 }).success).toBe(false);
    expect(esquemaFiltrosGlobales.safeParse({ region: "North' OR 1=1--" }).success).toBe(false);
    expect(esquemaSimulacionEscenario.safeParse({ variacionPrecioPct: 999 }).success).toBe(false);
    expect(esquemaParametrosOptimizacion.safeParse({ presupuestoMaximoUsd: -100 }).success).toBe(false);
  });
});

describe('Integración completa sobre Data Warehouse SQLite real (1,000,000 ventas)', () => {
  let dw: ConexionDwServicio;

  beforeAll(() => {
    dw = new ConexionDwServicio();
  });

  afterAll(() => {
    dw.onModuleDestroy();
  });

  it('verifica integridad de carga y optimización del Data Warehouse (Fase 2)', () => {
    const servicio = new AlmacenDatosServicio(dw);
    const res = servicio.obtenerResumen();
    expect(res.registrosCuarentena).toBe(0);
    expect(res.registrosSaneados).toBeGreaterThan(90_000);
    expect(res.tablas.find((t) => t.nombreTabla === 'hechos_ventas')?.registros).toBeGreaterThanOrEqual(1_000_000);
    expect(res.benchmarkOptimizacion.length).toBeGreaterThanOrEqual(3);
  });

  it('calcula Resumen Ejecutivo BI en tiempo sub-segundo con cuadre exacto (Fase 1 y 6)', () => {
    const servicio = new ResumenEjecutivoServicio(dw);
    const res = servicio.obtenerResumen({});
    expect(res.kpis.totalTransacciones).toBeGreaterThanOrEqual(1_000_000);
    expect(res.kpis.ingresosTotales).toBeGreaterThan(8_600_000_000);
    expect(res.serieMensual).toHaveLength(12);
    expect(res.recomendaciones.length).toBeGreaterThanOrEqual(4);
    expect(res.tiempoConsultaMs).toBeLessThan(1000);
  });

  it('ejecuta análisis estadístico real y simulador What-If (Fase 3)', () => {
    const est = new EstadisticaServicio(dw).obtenerAnalisisEstadistico();
    expect(est.descriptivos.length).toBeGreaterThanOrEqual(5);
    expect(est.distribucionCantidad).toHaveLength(20);
    expect(est.tendenciaLinealMensual.puntos).toHaveLength(12);

    const esc = new EscenariosServicio(dw).simular(
      esquemaSimulacionEscenario.parse({ variacionPrecioPct: 5, variacionCostoPct: -3, variacionDemandaPct: 2 })
    );
    expect(esc.escenarios).toHaveLength(4);
    expect(esc.escenarios[3].ebitdaEstimado).toBeGreaterThan(esc.escenarios[0].ebitdaEstimado);
  });

  it('ejecuta Dirección Financiera y Segmentación RFM de Marketing (Fase 4)', () => {
    const fin = new FinanzasServicio(dw).obtenerAnalisisFinanciero({});
    expect(fin.rentabilidadCategorias).toHaveLength(10);
    expect(fin.productividadTiendas).toHaveLength(20);
    expect(fin.capitalTrabajoProveedores).toHaveLength(3);

    const mkt = new MarketingServicio(dw).obtenerAnalisisMarketing();
    expect(mkt.kpisMarketing.clientesTotalesRegistrados).toBe(100_000);
    expect(mkt.segmentacionRfm.length).toBeGreaterThanOrEqual(5);
  });

  it('resuelve la Optimización Lineal respetando todas las restricciones reales (Fase 5)', () => {
    const opt = new OptimizacionServicio(dw).resolverOptimizacion(
      esquemaParametrosOptimizacion.parse({})
    );
    expect(opt.asignacionPorCategoria).toHaveLength(10);
    for (const r of opt.restricciones) {
      expect(r.usoOptimo).toBeLessThanOrEqual(r.limiteDisponible + 1);
    }
    expect(opt.resumenComparativo.roiOptimoPct).toBeGreaterThanOrEqual(opt.resumenComparativo.roiBasePct);
  });

  it('consulta y exporta CSV desde el Explorador OLAP (Fase 6)', () => {
    const exp = new ExploradorServicio(dw);
    const res = exp.consultar({
      agruparPor: 'categoria',
      ordenarPor: 'ingresos',
      direccion: 'desc',
      pagina: 1,
      limite: 15,
    });
    expect(res.totalFilas).toBe(10);
    const csv = exp.exportarCsv({
      agruparPor: 'categoria',
      ordenarPor: 'ingresos',
      direccion: 'desc',
      pagina: 1,
      limite: 15,
    });
    expect(csv).toContain('Ingresos_USD');
  });

  it('consulta catálogo E-commerce, ficha de producto, clientes y directorio operativo', () => {
    const tienda = new TiendaServicio(dw);
    const cat = tienda.consultarCatalogo({
      soloActivos: true,
      ordenarPor: 'mas_vendidos',
      pagina: 1,
      limite: 12,
    });
    expect(cat.productos).toHaveLength(12);
    expect(cat.categoriasDisponibles).toHaveLength(10);

    const detalle = tienda.obtenerProductoPorId(cat.productos[0].productoId);
    expect(detalle.producto.productoId).toBe(cat.productos[0].productoId);
    expect(detalle.relacionados.length).toBeGreaterThan(0);

    const clientes = tienda.consultarClientes({ pagina: 1, limite: 10 });
    expect(clientes.totalClientes).toBe(100_000);

    const dir = tienda.obtenerDirectorioOperativo();
    expect(dir.tiendas).toHaveLength(20);
    expect(dir.proveedores).toHaveLength(100);
  });

  it('genera reportes corporativos válidos en PDF (%PDF-) y Excel (.xlsx PK)', async () => {
    const reportes = new ReportesServicio(
      new ResumenEjecutivoServicio(dw),
      new FinanzasServicio(dw),
      new MarketingServicio(dw),
      new OptimizacionServicio(dw),
      new TiendaServicio(dw)
    );
    expect(reportes.obtenerCatalogo()).toHaveLength(5);

    const pdf = await reportes.generarArchivo({ tipo: 'maestro', formato: 'pdf' });
    expect(pdf.tipoContenido).toBe('application/pdf');
    expect(pdf.buffer.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(pdf.buffer.length).toBeGreaterThan(3000);

    const xlsx = await reportes.generarArchivo({ tipo: 'maestro', formato: 'xlsx' });
    expect(xlsx.tipoContenido).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    expect(xlsx.buffer.subarray(0, 2).toString('ascii')).toBe('PK');
    expect(xlsx.buffer.length).toBeGreaterThan(5000);
  });
});
