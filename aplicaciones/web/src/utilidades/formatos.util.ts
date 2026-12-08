/**
 * Utilidades de formateo financiero y numérico en español con moneda USD ($).
 */

export function formatearUsdCompacto(valor: number): string {
  const signo = valor < 0 ? '-' : '';
  const abs = Math.abs(valor);
  if (abs >= 1_000_000_000) {
    return `${signo}$${(abs / 1_000_000_000).toFixed(2)}B`;
  }
  if (abs >= 1_000_000) {
    return `${signo}$${(abs / 1_000_000).toFixed(2)}M`;
  }
  if (abs >= 1_000) {
    return `${signo}$${(abs / 1_000).toFixed(1)}K`;
  }
  return `${signo}$${abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatearUsdExacto(valor: number): string {
  const signo = valor < 0 ? '-' : '';
  const abs = Math.abs(valor);
  return `${signo}$${abs.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatearEntero(valor: number): string {
  return Math.round(valor).toLocaleString('es-ES');
}

export function formatearPorcentaje(valor: number, decimales = 2): string {
  return `${valor.toFixed(decimales)}%`;
}
