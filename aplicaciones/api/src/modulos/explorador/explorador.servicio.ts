import { Injectable } from '@nestjs/common';
import {
  ConsultaExplorador,
  ETIQUETAS_CATEGORIA,
  ETIQUETAS_FORMATO,
  ETIQUETAS_LEALTAD,
  ETIQUETAS_PAGO,
  ETIQUETAS_REGION,
  NOMBRES_MESES_ES,
  RespuestaExplorador,
} from '@elite-retail/compartido';
import { ConexionDwServicio } from '../../base-datos/conexion-dw.servicio';
import { construirClausulaFiltrosOlap } from '../../comun/constructor-filtros-sql.util';

const MAPA_AGRUPACION: Record<ConsultaExplorador['agruparPor'], { colClave: string; colSub: string }> = {
  mes: { colClave: 'mes', colSub: "'Año Fiscal 2025'" },
  region: { colClave: 'region', colSub: "'Región Comercial'" },
  formato_tienda: { colClave: 'formato_tienda', colSub: "'Formato de Tienda'" },
  categoria: { colClave: 'nombre_categoria', colSub: 'departamento' },
  tienda: { colClave: 'nombre_tienda', colSub: "region || ' · ' || formato_tienda" },
  metodo_pago: { colClave: 'metodo_pago', colSub: "'Medio de Pago'" },
  nivel_lealtad: { colClave: 'nivel_lealtad', colSub: "'Programa de Fidelización'" },
};

const MAPA_ORDEN: Record<ConsultaExplorador['ordenarPor'], string> = {
  ingresos: 'ingresos',
  utilidad: 'utilidad_bruta',
  margen_pct: 'margen_pct',
  unidades: 'unidades',
  transacciones: 'transacciones',
  ticket_promedio: 'ticket_promedio',
};

@Injectable()
export class ExploradorServicio {
  constructor(private readonly dw: ConexionDwServicio) {}

  private traducirEtiqueta(agruparPor: ConsultaExplorador['agruparPor'], clave: string): string {
    switch (agruparPor) {
      case 'mes':
        return NOMBRES_MESES_ES[Number(clave)] ?? `Mes ${clave}`;
      case 'region':
        return ETIQUETAS_REGION[clave] ?? clave;
      case 'formato_tienda':
        return ETIQUETAS_FORMATO[clave] ?? clave;
      case 'categoria':
        return ETIQUETAS_CATEGORIA[clave] ?? clave;
      case 'metodo_pago':
        return ETIQUETAS_PAGO[clave] ?? clave;
      case 'nivel_lealtad':
        return ETIQUETAS_LEALTAD[clave] ?? clave;
      case 'tienda':
        return clave.replace('Elite Retail - ', '');
      default:
        return clave;
    }
  }

  consultar(params: ConsultaExplorador): RespuestaExplorador {
    const inicio = performance.now();
    const { clausulaWhere, parametros } = construirClausulaFiltrosOlap(params);
    const { colClave, colSub } = MAPA_AGRUPACION[params.agruparPor];
    const colOrden = MAPA_ORDEN[params.ordenarPor];
    const direccion = params.direccion === 'asc' ? 'ASC' : 'DESC';

    const todasFilas = this.dw.consultarTodos<{
      clave: string | number;
      subtitulo: string;
      transacciones: number;
      unidades: number;
      ingresos: number;
      costo_ventas: number;
      utilidad_bruta: number;
      margen_pct: number;
      ticket_promedio: number;
    }>(
      `SELECT
        ${colClave} AS clave,
        ${colSub} AS subtitulo,
        SUM(transacciones) AS transacciones,
        SUM(unidades) AS unidades,
        ROUND(SUM(ingresos), 2) AS ingresos,
        ROUND(SUM(costo_ventas), 2) AS costo_ventas,
        ROUND(SUM(utilidad_bruta), 2) AS utilidad_bruta,
        CASE WHEN SUM(ingresos) > 0 THEN ROUND((SUM(utilidad_bruta) / SUM(ingresos)) * 100, 2) ELSE 0 END AS margen_pct,
        CASE WHEN SUM(transacciones) > 0 THEN ROUND(SUM(ingresos) / SUM(transacciones), 2) ELSE 0 END AS ticket_promedio
      FROM cubo_mensual_olap
      ${clausulaWhere}
      GROUP BY ${colClave}
      ORDER BY ${colOrden} ${direccion}`,
      ...parametros
    );

    const textoBusqueda = params.busqueda?.toLowerCase() ?? '';
    const filtradas = todasFilas
      .map((f) => {
        const claveStr = String(f.clave);
        return {
          ...f,
          claveStr,
          etiqueta: this.traducirEtiqueta(params.agruparPor, claveStr),
        };
      })
      .filter((f) =>
        textoBusqueda
          ? f.etiqueta.toLowerCase().includes(textoBusqueda) ||
            String(f.subtitulo).toLowerCase().includes(textoBusqueda)
          : true
      );

    const totales = filtradas.reduce(
      (acc, f) => ({
        ingresos: acc.ingresos + f.ingresos,
        costoVentas: acc.costoVentas + f.costo_ventas,
        utilidadBruta: acc.utilidadBruta + f.utilidad_bruta,
        unidades: acc.unidades + f.unidades,
        transacciones: acc.transacciones + f.transacciones,
      }),
      { ingresos: 0, costoVentas: 0, utilidadBruta: 0, unidades: 0, transacciones: 0 }
    );

    const totalFilas = filtradas.length;
    const totalPaginas = Math.max(1, Math.ceil(totalFilas / params.limite));
    const paginaSegura = Math.min(params.pagina, totalPaginas);
    const offset = (paginaSegura - 1) * params.limite;
    const paginaFilas = filtradas.slice(offset, offset + params.limite);

    return {
      agruparPor: params.agruparPor,
      pagina: paginaSegura,
      limite: params.limite,
      totalFilas,
      totalPaginas,
      totalesGenerales: {
        ingresos: Number(totales.ingresos.toFixed(2)),
        costoVentas: Number(totales.costoVentas.toFixed(2)),
        utilidadBruta: Number(totales.utilidadBruta.toFixed(2)),
        margenPct:
          totales.ingresos > 0 ? Number(((totales.utilidadBruta / totales.ingresos) * 100).toFixed(2)) : 0,
        unidades: totales.unidades,
        transacciones: totales.transacciones,
      },
      filas: paginaFilas.map((f) => ({
        clave: f.claveStr,
        etiqueta: f.etiqueta,
        subtitulo: String(f.subtitulo),
        transacciones: f.transacciones,
        unidades: f.unidades,
        ingresos: f.ingresos,
        costoVentas: f.costo_ventas,
        utilidadBruta: f.utilidad_bruta,
        margenPct: f.margen_pct,
        ticketPromedio: f.ticket_promedio,
        participacionPct:
          totales.ingresos > 0 ? Number(((f.ingresos / totales.ingresos) * 100).toFixed(2)) : 0,
      })),
      tiempoConsultaMs: Number((performance.now() - inicio).toFixed(2)),
    };
  }

  exportarCsv(params: ConsultaExplorador): string {
    const res = this.consultar({ ...params, pagina: 1, limite: 100 });
    const encabezados = [
      'Dimension',
      'Detalle',
      'Transacciones',
      'Unidades',
      'Ingresos_USD',
      'Costo_Ventas_USD',
      'Utilidad_Bruta_USD',
      'Margen_Pct',
      'Ticket_Promedio_USD',
      'Participacion_Pct',
    ];
    const escapar = (v: string | number): string => `"${String(v).replace(/"/g, '""')}"`;
    const lineas = [
      encabezados.join(','),
      ...res.filas.map((f) =>
        [
          escapar(f.etiqueta),
          escapar(f.subtitulo),
          f.transacciones,
          f.unidades,
          f.ingresos,
          f.costoVentas,
          f.utilidadBruta,
          f.margenPct,
          f.ticketPromedio,
          f.participacionPct,
        ].join(',')
      ),
    ];
    return `\uFEFF${lineas.join('\n')}`;
  }
}
