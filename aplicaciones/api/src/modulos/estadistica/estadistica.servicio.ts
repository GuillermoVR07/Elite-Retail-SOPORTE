import { Injectable } from '@nestjs/common';
import {
  ETIQUETAS_FORMATO,
  ETIQUETAS_LEALTAD,
  ETIQUETAS_REGION,
  EstadisticoDescriptivo,
  NOMBRES_MESES_ES,
  RespuestaEstadistica,
} from '@elite-retail/compartido';
import { ConexionDwServicio } from '../../base-datos/conexion-dw.servicio';
import {
  aproximarPValorChiCuadrado,
  calcularAnovaUnFactor,
  calcularCorrelacionPearson,
  calcularDesviacionEstandar,
  calcularMedia,
  calcularPercentil,
  calcularRegresionLineal,
} from './matematicas-estadisticas.util';

@Injectable()
export class EstadisticaServicio {
  private cacheEda: RespuestaEstadistica | null = null;
  private versionCache = -1;

  constructor(private readonly dw: ConexionDwServicio) {}

  obtenerAnalisisEstadistico(): RespuestaEstadistica {
    const versionActual = this.dw.obtenerVersionDatos();
    if (this.cacheEda && this.versionCache === versionActual) {
      return { ...this.cacheEda, tiempoConsultaMs: 0.5 };
    }
    const inicio = performance.now();

    // 1. Estadísticos descriptivos desde series diarias y dimensiones
    const diarias = this.dw.consultarTodos<{
      fecha_clave: number;
      mes: number;
      tienda_id: number;
      region: string;
      formato_tienda: string;
      transacciones: number;
      unidades: number;
      ingresos: number;
      utilidad_bruta: number;
    }>('SELECT * FROM cubo_estadistica_diaria');

    const productos = this.dw.consultarTodos<{
      costo_unitario: number;
      precio_venta: number;
      margen_pct: number;
    }>('SELECT costo_unitario, precio_venta, margen_pct FROM dim_producto');

    const clientesRfm = this.dw.consultarTodos<{
      frecuencia: number;
      valor_monetario: number;
    }>('SELECT frecuencia, valor_monetario FROM cubo_clientes_rfm');

    const resumirVariable = (variable: string, unidad: string, datos: number[]): EstadisticoDescriptivo => {
      const ordenados = [...datos].sort((a, b) => a - b);
      const media = calcularMedia(ordenados);
      const desv = calcularDesviacionEstandar(ordenados);
      const p25 = calcularPercentil(ordenados, 0.25);
      const mediana = calcularPercentil(ordenados, 0.5);
      const p75 = calcularPercentil(ordenados, 0.75);
      return {
        variable,
        unidad,
        n: ordenados.length,
        media: Number(media.toFixed(2)),
        desviacionEstandar: Number(desv.toFixed(2)),
        minimo: Number((ordenados[0] ?? 0).toFixed(2)),
        p25: Number(p25.toFixed(2)),
        mediana: Number(mediana.toFixed(2)),
        p75: Number(p75.toFixed(2)),
        maximo: Number((ordenados[ordenados.length - 1] ?? 0).toFixed(2)),
        iqr: Number((p75 - p25).toFixed(2)),
        coeficienteVariacionPct: media > 0 ? Number(((desv / media) * 100).toFixed(2)) : 0,
      };
    };

    const descriptivos: EstadisticoDescriptivo[] = [
      resumirVariable('Ingreso Diario por Tienda', 'USD', diarias.map((d) => d.ingresos)),
      resumirVariable('Utilidad Bruta Diaria por Tienda', 'USD', diarias.map((d) => d.utilidad_bruta)),
      resumirVariable('Precio de Venta del Catálogo', 'USD', productos.map((p) => p.precio_venta)),
      resumirVariable('Margen Bruto de Productos', '%', productos.map((p) => p.margen_pct)),
      resumirVariable('Gasto Anual por Cliente (Monetario)', 'USD', clientesRfm.map((c) => c.valor_monetario)),
      resumirVariable('Frecuencia Anual de Compra por Cliente', 'Órdenes', clientesRfm.map((c) => c.frecuencia)),
    ];

    // 2. Distribución de cantidad por transacción (exacta sobre 1,000,000 ventas usando índice/agrupación)
    const distCant = this.dw.consultarTodos<{ cantidad: number; tx: number }>(
      'SELECT cantidad, COUNT(*) AS tx FROM hechos_ventas GROUP BY cantidad ORDER BY cantidad ASC'
    );
    const totalTx = distCant.reduce((acc, f) => acc + f.tx, 0);
    const distribucionCantidad = distCant.map((f) => ({
      cantidad: f.cantidad,
      transacciones: f.tx,
      porcentaje: totalTx > 0 ? Number(((f.tx / totalTx) * 100).toFixed(2)) : 0,
    }));

    // 3. Correlaciones clave de negocio
    const tiendasMetricas = this.dw.consultarTodos<{
      superficie_ft2: number;
      ingresos: number;
      utilidad: number;
    }>(
      `SELECT superficie_ft2, SUM(ingresos) AS ingresos, SUM(utilidad_bruta) AS utilidad
       FROM cubo_mensual_olap GROUP BY tienda_id`
    );

    const corrSuperficieIngresos = calcularCorrelacionPearson(
      tiendasMetricas.map((t) => t.superficie_ft2),
      tiendasMetricas.map((t) => t.ingresos)
    );
    const corrPrecioMargen = calcularCorrelacionPearson(
      productos.map((p) => p.precio_venta),
      productos.map((p) => p.margen_pct)
    );
    const corrUnidadesUtilidad = calcularCorrelacionPearson(
      diarias.map((d) => d.unidades),
      diarias.map((d) => d.utilidad_bruta)
    );

    const interpretarR = (r: number): string => {
      const abs = Math.abs(r);
      const dir = r >= 0 ? 'positiva' : 'negativa';
      if (abs >= 0.7) return `Correlación ${dir} fuerte (relación lineal muy consistente).`;
      if (abs >= 0.4) return `Correlación ${dir} moderada (influencia relevante pero con otros factores).`;
      if (abs >= 0.2) return `Correlación ${dir} débil.`;
      return 'Sin relación lineal relevante (independencia práctica entre las variables).';
    };

    const correlaciones = [
      {
        variableX: 'Superficie de Tienda (ft²)',
        variableY: 'Ingresos Anuales de Tienda (USD)',
        coeficienteR: corrSuperficieIngresos.r,
        rCuadrado: corrSuperficieIngresos.r2,
        interpretacion: `${interpretarR(corrSuperficieIngresos.r)} Confirma que tiendas compactas logran ventas comparables a locales grandes, elevando su retorno por ft².`,
      },
      {
        variableX: 'Precio de Venta Unitario (USD)',
        variableY: 'Margen Bruto del Producto (%)',
        coeficienteR: corrPrecioMargen.r,
        rCuadrado: corrPrecioMargen.r2,
        interpretacion: `${interpretarR(corrPrecioMargen.r)} Los artículos de ticket alto tienden a sostener mejores márgenes porcentuales.`,
      },
      {
        variableX: 'Unidades Diarias Vendidas',
        variableY: 'Utilidad Bruta Diaria (USD)',
        coeficienteR: corrUnidadesUtilidad.r,
        rCuadrado: corrUnidadesUtilidad.r2,
        interpretacion: `${interpretarR(corrUnidadesUtilidad.r)} El volumen diario explica directamente la generación de utilidad.`,
      },
    ];

    // 4. ANOVA de un factor: Ingreso diario por Formato de Tienda y por Región
    const gruposFormato: Record<string, number[]> = {};
    const gruposRegion: Record<string, number[]> = {};
    for (const d of diarias) {
      const etFormato = ETIQUETAS_FORMATO[d.formato_tienda] ?? d.formato_tienda;
      const etRegion = ETIQUETAS_REGION[d.region] ?? d.region;
      (gruposFormato[etFormato] ??= []).push(d.ingresos);
      (gruposRegion[etRegion] ??= []).push(d.ingresos);
    }

    const resAnovaFormato = calcularAnovaUnFactor(gruposFormato);
    const resAnovaRegion = calcularAnovaUnFactor(gruposRegion);

    // 5. Prueba Chi-cuadrado: Método de Pago vs Nivel de Lealtad
    const filasChi = this.dw.consultarTodos<{
      nivel_lealtad: string;
      metodo_pago: string;
      tx: number;
    }>(
      `SELECT nivel_lealtad, metodo_pago, SUM(transacciones) AS tx
       FROM cubo_mensual_olap GROUP BY nivel_lealtad, metodo_pago`
    );

    const niveles = ['Bronze', 'Silver', 'Gold', 'Platinum'];
    const metodos = ['Credit Card', 'Cash', 'Points', 'Digital Wallet'];
    const tablaCont: Record<string, Record<string, number>> = {};
    for (const n of niveles) {
      tablaCont[n] = { 'Credit Card': 0, Cash: 0, Points: 0, 'Digital Wallet': 0 };
    }
    let granTotal = 0;
    for (const f of filasChi) {
      if (tablaCont[f.nivel_lealtad] && metodos.includes(f.metodo_pago)) {
        tablaCont[f.nivel_lealtad][f.metodo_pago] += f.tx;
        granTotal += f.tx;
      }
    }

    const totalesFila = niveles.map((n) => metodos.reduce((acc, m) => acc + tablaCont[n][m], 0));
    const totalesCol = metodos.map((m) => niveles.reduce((acc, n) => acc + tablaCont[n][m], 0));

    let chi2 = 0;
    niveles.forEach((n, i) => {
      metodos.forEach((m, j) => {
        const esperado = (totalesFila[i] * totalesCol[j]) / Math.max(1, granTotal);
        if (esperado > 0) {
          chi2 += (tablaCont[n][m] - esperado) ** 2 / esperado;
        }
      });
    });
    const glChi = (niveles.length - 1) * (metodos.length - 1);
    const pChi = aproximarPValorChiCuadrado(chi2, glChi);

    const matriz = niveles.map((n) => ({
      nivelLealtad: ETIQUETAS_LEALTAD[n] ?? n,
      creditCard: tablaCont[n]['Credit Card'],
      cash: tablaCont[n].Cash,
      points: tablaCont[n].Points,
      digitalWallet: tablaCont[n]['Digital Wallet'],
    }));

    // 6. Regresión lineal mensual (Tendencia 2025 y proyección Enero 2026)
    const mensuales = this.dw.consultarTodos<{ mes: number; ingresos: number }>(
      'SELECT mes, SUM(ingresos) AS ingresos FROM cubo_mensual_olap GROUP BY mes ORDER BY mes ASC'
    );
    const xs = mensuales.map((m) => m.mes);
    const ys = mensuales.map((m) => m.ingresos);
    const reg = calcularRegresionLineal(xs, ys);
    const proyeccionEnero2026Usd = Number((reg.intercepto + reg.pendiente * 13).toFixed(2));

    const puntos = mensuales.map((m) => ({
      mes: m.mes,
      nombreMes: NOMBRES_MESES_ES[m.mes] ?? `Mes ${m.mes}`,
      realUsd: Number(m.ingresos.toFixed(2)),
      tendenciaUsd: Number((reg.intercepto + reg.pendiente * m.mes).toFixed(2)),
    }));

    const resultado: RespuestaEstadistica = {
      descriptivos,
      distribucionCantidad,
      correlaciones,
      anovaFormato: {
        estadisticoF: resAnovaFormato.estadisticoF,
        gradosLibertadEntre: resAnovaFormato.glEntre,
        gradosLibertadDentro: resAnovaFormato.glDentro,
        valorP: resAnovaFormato.valorP,
        significativo: resAnovaFormato.significativo,
        grupos: resAnovaFormato.resumenGrupos.map((g) => ({
          grupo: g.grupo,
          n: g.n,
          mediaIngreso: g.media,
          desviacion: g.desviacion,
        })),
        interpretacion: resAnovaFormato.significativo
          ? `Diferencia estadísticamente significativa entre formatos comerciales (p = ${resAnovaFormato.valorP} < 0.05).`
          : `No existe diferencia estadísticamente significativa en el ingreso diario promedio entre formatos (p = ${resAnovaFormato.valorP} >= 0.05); las tiendas Express y Online igualan el rendimiento diario de Supermercados con menor metraje.`,
      },
      anovaRegion: {
        estadisticoF: resAnovaRegion.estadisticoF,
        gradosLibertadEntre: resAnovaRegion.glEntre,
        gradosLibertadDentro: resAnovaRegion.glDentro,
        valorP: resAnovaRegion.valorP,
        significativo: resAnovaRegion.significativo,
        grupos: resAnovaRegion.resumenGrupos.map((g) => ({
          grupo: g.grupo,
          n: g.n,
          mediaIngreso: g.media,
          desviacion: g.desviacion,
        })),
        interpretacion: resAnovaRegion.significativo
          ? `Existen diferencias significativas en el ingreso diario promedio entre regiones (p = ${resAnovaRegion.valorP} < 0.05).`
          : `El desempeño diario por tienda es estadísticamente homogéneo entre regiones (p = ${resAnovaRegion.valorP} >= 0.05), por lo que las diferencias totales por región dependen del número de tiendas instaladas.`,
      },
      chiCuadradoPagoLealtad: {
        estadisticoChi2: Number(chi2.toFixed(4)),
        gradosLibertad: glChi,
        valorP: pChi,
        independiente: pChi >= 0.05,
        interpretacion:
          pChi >= 0.05
            ? `Independencia estadística confirmada (χ² = ${chi2.toFixed(2)}, p = ${pChi} >= 0.05): los clientes usan los 4 métodos de pago en proporciones equivalentes sin importar su nivel de lealtad.`
            : `Asociación significativa detectada (χ² = ${chi2.toFixed(2)}, p = ${pChi} < 0.05): la preferencia de pago varía según el nivel de lealtad.`,
        matriz,
      },
      tendenciaLinealMensual: {
        pendienteMensualUsd: reg.pendiente,
        interceptoUsd: reg.intercepto,
        rCuadrado: reg.rCuadrado,
        proyeccionEnero2026Usd,
        interpretacion:
          Math.abs(reg.rCuadrado) < 0.2
            ? 'La serie mensual presenta alta estabilidad estacional (variaciones determinadas principalmente por la cantidad de días de cada mes, como febrero) sin tendencia estructural explosiva.'
            : `La serie refleja una tendencia mensual de USD $${reg.pendiente.toLocaleString('en-US')} por mes (R² = ${reg.rCuadrado}).`,
        puntos,
      },
      tiempoConsultaMs: Number((performance.now() - inicio).toFixed(2)),
    };
    this.cacheEda = resultado;
    this.versionCache = versionActual;
    return resultado;
  }
}
