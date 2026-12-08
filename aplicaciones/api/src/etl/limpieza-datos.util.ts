/**
 * Utilidades puras de limpieza, validación y normalización previa a la carga del Data Warehouse (Fase 2).
 * Garantizan que ningún registro corrupto, incompleto o con basura sintáctica ingrese a las tablas limpias.
 */

const REGEX_FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/;
const REGEX_CORREO_BASICO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Parsea una línea CSV respetando campos entrecomillados con comas internas.
 */
export function parsearLineaCsv(linea: string): string[] {
  const resultado: string[] = [];
  let actual = '';
  let dentroComillas = false;

  for (let i = 0; i < linea.length; i++) {
    const ch = linea[i];
    if (ch === '"') {
      if (dentroComillas && linea[i + 1] === '"') {
        actual += '"';
        i++;
      } else {
        dentroComillas = !dentroComillas;
      }
    } else if (ch === ',' && !dentroComillas) {
      resultado.push(actual.trim());
      actual = '';
    } else {
      actual += ch;
    }
  }
  resultado.push(actual.trim());
  return resultado;
}

/**
 * Limpia espacios múltiples, saltos de línea incrustados y caracteres de control.
 */
export function limpiarTexto(valor: string | undefined | null): string {
  if (!valor) return '';
  return valor
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Normaliza teléfonos heterogéneos eliminando extensiones corruptas o ruido visual.
 * Devuelve un formato compacto legible para auditoría y CRM.
 */
export function normalizarTelefono(valor: string | undefined | null): {
  valorLimpio: string;
  fueModificado: boolean;
} {
  const original = limpiarTexto(valor);
  if (!original) {
    return { valorLimpio: 'NO_REGISTRADO', fueModificado: true };
  }
  // Separar extensión si existe (ej: x146)
  const [principal, extension] = original.split(/x/i);
  const digitos = principal.replace(/[^\d+]/g, '');
  const normalizado = extension ? `${digitos} ext.${extension.replace(/\D/g, '')}` : digitos;
  const valorLimpio = normalizado.length >= 7 ? normalizado : 'NO_REGISTRADO';
  return {
    valorLimpio,
    fueModificado: valorLimpio !== original,
  };
}

/**
 * Valida y normaliza correos electrónicos a minúsculas.
 */
export function normalizarCorreo(valor: string | undefined | null): {
  correo: string;
  valido: boolean;
} {
  const limpio = limpiarTexto(valor).toLowerCase();
  if (!REGEX_CORREO_BASICO.test(limpio)) {
    return { correo: 'sin-correo@eliteretail.local', valido: false };
  }
  return { correo: limpio, valido: true };
}

/**
 * Valida que una fecha en formato YYYY-MM-DD sea real y parseable.
 */
export function esFechaIsoValida(fecha: string): boolean {
  if (!REGEX_FECHA_ISO.test(fecha)) return false;
  const [anio, mes, dia] = fecha.split('-').map(Number);
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return false;
  const d = new Date(Date.UTC(anio, mes - 1, dia));
  return d.getUTCFullYear() === anio && d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia;
}

/**
 * Convierte YYYY-MM-DD a clave entera YYYYMMDD para llave primaria rápida en dim_fecha.
 */
export function fechaIsoAClave(fechaIso: string): number {
  return Number(fechaIso.replace(/-/g, ''));
}

/**
 * Calcula la edad al cierre fiscal 2025-12-31 y clasifica en rango demográfico.
 */
export function calcularEdadYRango(fechaNacimiento: string): {
  edad: number;
  rangoEdad: string;
  esValida: boolean;
} {
  if (!esFechaIsoValida(fechaNacimiento)) {
    return { edad: 0, rangoEdad: 'No especificado', esValida: false };
  }
  const anioNac = Number(fechaNacimiento.slice(0, 4));
  const edad = 2025 - anioNac;
  if (edad < 15 || edad > 105) {
    return { edad, rangoEdad: 'Fuera de rango', esValida: false };
  }
  let rangoEdad = '65+';
  if (edad < 25) rangoEdad = '18-24';
  else if (edad < 35) rangoEdad = '25-34';
  else if (edad < 45) rangoEdad = '35-44';
  else if (edad < 55) rangoEdad = '45-54';
  else if (edad < 65) rangoEdad = '55-64';

  return { edad, rangoEdad, esValida: true };
}

/**
 * Diferencia en días entre dos fechas ISO (fechaFin - fechaInicio).
 */
export function diferenciaDiasIso(fechaInicio: string, fechaFin: string): number {
  const t1 = Date.parse(`${fechaInicio}T00:00:00Z`);
  const t2 = Date.parse(`${fechaFin}T00:00:00Z`);
  return Math.max(0, Math.round((t2 - t1) / 86_400_000));
}

/**
 * Clasifica un cliente en un segmento RFM accionable según sus puntajes R, F y M (escala 1-5).
 */
export function clasificarSegmentoRfm(r: number, f: number, m: number): string {
  if (r >= 4 && f >= 4 && m >= 4) return 'Campeones';
  if (r >= 3 && f >= 4) return 'Clientes Leales';
  if (r >= 4 && f >= 2 && m >= 3) return 'Leales Potenciales';
  if (r <= 2 && f >= 4 && m >= 4) return 'No Se Pueden Perder';
  if (r <= 2 && (f >= 3 || m >= 3)) return 'En Riesgo';
  if (r >= 4 && f <= 2) return 'Clientes Recientes';
  if (r === 3 && f <= 3) return 'Necesitan Atención';
  return 'Hibernando / Perdidos';
}
