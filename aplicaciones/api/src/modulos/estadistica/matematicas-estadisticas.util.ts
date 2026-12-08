/**
 * Utilidades matemáticas y estadísticas puras para la Fase 3 (Métodos Estadísticos IV).
 * Todas las funciones son determinísticas y verificables mediante pruebas unitarias.
 */

export function calcularMedia(valores: number[]): number {
  if (valores.length === 0) return 0;
  return valores.reduce((acc, v) => acc + v, 0) / valores.length;
}

export function calcularDesviacionEstandar(valores: number[]): number {
  if (valores.length <= 1) return 0;
  const media = calcularMedia(valores);
  const varianza =
    valores.reduce((acc, v) => acc + (v - media) ** 2, 0) / (valores.length - 1);
  return Math.sqrt(varianza);
}

export function calcularPercentil(ordenados: number[], p: number): number {
  if (ordenados.length === 0) return 0;
  const idx = (ordenados.length - 1) * p;
  const bajo = Math.floor(idx);
  const alto = Math.ceil(idx);
  if (bajo === alto) return ordenados[bajo];
  return ordenados[bajo] + (ordenados[alto] - ordenados[bajo]) * (idx - bajo);
}

/**
 * Coeficiente de correlación lineal de Pearson (r) y coeficiente de determinación (R²).
 */
export function calcularCorrelacionPearson(x: number[], y: number[]): { r: number; r2: number } {
  const n = Math.min(x.length, y.length);
  if (n < 2) return { r: 0, r2: 0 };
  const mx = calcularMedia(x.slice(0, n));
  const my = calcularMedia(y.slice(0, n));
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - mx;
    const dy = y[i] - my;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const den = Math.sqrt(denX * denY);
  const r = den === 0 ? 0 : num / den;
  return {
    r: Number(r.toFixed(4)),
    r2: Number((r * r).toFixed(4)),
  };
}

/**
 * Regresión lineal simple por Mínimos Cuadrados Ordinarios (OLS): y = intercepto + pendiente * x.
 */
export function calcularRegresionLineal(
  x: number[],
  y: number[]
): { pendiente: number; intercepto: number; rCuadrado: number } {
  const n = Math.min(x.length, y.length);
  if (n < 2) return { pendiente: 0, intercepto: 0, rCuadrado: 0 };
  const mx = calcularMedia(x.slice(0, n));
  const my = calcularMedia(y.slice(0, n));
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < n; i++) {
    sxy += (x[i] - mx) * (y[i] - my);
    sxx += (x[i] - mx) ** 2;
  }
  const pendiente = sxx === 0 ? 0 : sxy / sxx;
  const intercepto = my - pendiente * mx;
  const { r2 } = calcularCorrelacionPearson(x, y);
  return {
    pendiente: Number(pendiente.toFixed(2)),
    intercepto: Number(intercepto.toFixed(2)),
    rCuadrado: r2,
  };
}

/**
 * Aproximación de la función de distribución acumulada normal estándar Φ(z) (Abramowitz & Stegun 7.1.26).
 */
function cdfNormalEstandar(z: number): number {
  const signo = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const erf = 1 - (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t) * Math.exp(-x * x);
  return 0.5 * (1 + signo * erf);
}

/**
 * Aproximación de p-valor para Chi-cuadrado usando la transformación de Wilson-Hilferty.
 */
export function aproximarPValorChiCuadrado(chi2: number, gl: number): number {
  if (gl <= 0 || chi2 <= 0) return 1;
  const z = (Math.pow(chi2 / gl, 1 / 3) - (1 - 2 / (9 * gl))) / Math.sqrt(2 / (9 * gl));
  const p = 1 - cdfNormalEstandar(z);
  return Number(Math.max(0, Math.min(1, p)).toFixed(4));
}

/**
 * Aproximación de p-valor para estadístico F de ANOVA (Paulson / Wilson-Hilferty).
 */
export function aproximarPValorF(f: number, d1: number, d2: number): number {
  if (f <= 0 || d1 <= 0 || d2 <= 0) return 1;
  const a = 2 / (9 * d1);
  const b = 2 / (9 * d2);
  const num = (1 - b) * Math.pow(f, 1 / 3) - (1 - a);
  const den = Math.sqrt(b * Math.pow(f, 2 / 3) + a);
  if (den === 0) return 1;
  const z = num / den;
  const p = 1 - cdfNormalEstandar(z);
  return Number(Math.max(0, Math.min(1, p)).toFixed(4));
}

/**
 * Análisis de Varianza (ANOVA) de un factor sobre múltiples grupos numéricos.
 */
export function calcularAnovaUnFactor(grupos: Record<string, number[]>): {
  estadisticoF: number;
  glEntre: number;
  glDentro: number;
  valorP: number;
  significativo: boolean;
  resumenGrupos: Array<{ grupo: string; n: number; media: number; desviacion: number }>;
} {
  const entradas = Object.entries(grupos).filter(([, vals]) => vals.length > 0);
  const k = entradas.length;
  const todos = entradas.flatMap(([, vals]) => vals);
  const nTotal = todos.length;
  if (k < 2 || nTotal <= k) {
    return {
      estadisticoF: 0,
      glEntre: 0,
      glDentro: 0,
      valorP: 1,
      significativo: false,
      resumenGrupos: [],
    };
  }

  const mediaGlobal = calcularMedia(todos);
  let ssEntre = 0;
  let ssDentro = 0;
  const resumenGrupos = entradas.map(([grupo, vals]) => {
    const media = calcularMedia(vals);
    const desviacion = calcularDesviacionEstandar(vals);
    ssEntre += vals.length * (media - mediaGlobal) ** 2;
    ssDentro += vals.reduce((acc, v) => acc + (v - media) ** 2, 0);
    return {
      grupo,
      n: vals.length,
      media: Number(media.toFixed(2)),
      desviacion: Number(desviacion.toFixed(2)),
    };
  });

  const glEntre = k - 1;
  const glDentro = nTotal - k;
  const msEntre = ssEntre / glEntre;
  const msDentro = ssDentro / glDentro;
  const estadisticoF = msDentro === 0 ? 0 : Number((msEntre / msDentro).toFixed(4));
  const valorP = aproximarPValorF(estadisticoF, glEntre, glDentro);

  return {
    estadisticoF,
    glEntre,
    glDentro,
    valorP,
    significativo: valorP < 0.05,
    resumenGrupos,
  };
}
