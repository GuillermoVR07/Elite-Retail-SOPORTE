import { FiltrosGlobales } from '@elite-retail/compartido';

/**
 * Construye cláusulas WHERE 100% parametrizadas para consultar cubo_mensual_olap.
 * Previene inyección SQL al separar completamente valores de usuario y sintaxis SQL.
 */
export function construirClausulaFiltrosOlap(
  filtros: FiltrosGlobales,
  alias = ''
): { clausulaWhere: string; parametros: Array<string | number> } {
  const prefijo = alias ? `${alias}.` : '';
  const condiciones: string[] = [];
  const parametros: Array<string | number> = [];

  const mesInicio = filtros.mesInicio ?? 1;
  const mesFin = filtros.mesFin ?? 12;
  const inicioReal = Math.min(mesInicio, mesFin);
  const finReal = Math.max(mesInicio, mesFin);

  condiciones.push(`${prefijo}mes >= ? AND ${prefijo}mes <= ?`);
  parametros.push(inicioReal, finReal);

  if (filtros.region) {
    condiciones.push(`${prefijo}region = ?`);
    parametros.push(filtros.region);
  }
  if (filtros.formatoTienda) {
    condiciones.push(`${prefijo}formato_tienda = ?`);
    parametros.push(filtros.formatoTienda);
  }
  if (filtros.categoriaId) {
    condiciones.push(`${prefijo}categoria_id = ?`);
    parametros.push(filtros.categoriaId);
  }
  if (filtros.metodoPago) {
    condiciones.push(`${prefijo}metodo_pago = ?`);
    parametros.push(filtros.metodoPago);
  }
  if (filtros.nivelLealtad) {
    condiciones.push(`${prefijo}nivel_lealtad = ?`);
    parametros.push(filtros.nivelLealtad);
  }
  if (filtros.incluirDescontinuados === false) {
    condiciones.push(`${prefijo}es_producto_descontinuado = 0`);
  }

  return {
    clausulaWhere: condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '',
    parametros,
  };
}
