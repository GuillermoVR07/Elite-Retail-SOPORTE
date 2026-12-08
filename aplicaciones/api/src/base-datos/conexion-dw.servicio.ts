import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { DatabaseSync } from 'node:sqlite';
import { PRAGMAS_RENDIMIENTO_LECTURA } from './esquema-dw.sql';

const DDL_TABLAS_ECOMMERCE = `
CREATE TABLE IF NOT EXISTS ordenes_ecommerce (
  pedido_id TEXT PRIMARY KEY,
  fecha_iso TEXT NOT NULL,
  cliente_id INTEGER NOT NULL,
  tienda_id INTEGER NOT NULL,
  metodo_pago TEXT NOT NULL,
  total_unidades INTEGER NOT NULL,
  total_usd REAL NOT NULL,
  utilidad_estimada_usd REAL NOT NULL,
  notas_entrega TEXT NOT NULL DEFAULT '',
  estado TEXT NOT NULL DEFAULT 'Completado',
  FOREIGN KEY (cliente_id) REFERENCES dim_cliente(cliente_id),
  FOREIGN KEY (tienda_id) REFERENCES dim_tienda(tienda_id)
);

CREATE TABLE IF NOT EXISTS ordenes_ecommerce_lineas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pedido_id TEXT NOT NULL,
  transaccion_id INTEGER NOT NULL,
  producto_id INTEGER NOT NULL,
  cantidad INTEGER NOT NULL,
  precio_unitario REAL NOT NULL,
  costo_unitario REAL NOT NULL,
  subtotal REAL NOT NULL,
  FOREIGN KEY (pedido_id) REFERENCES ordenes_ecommerce(pedido_id),
  FOREIGN KEY (producto_id) REFERENCES dim_producto(producto_id)
);

CREATE INDEX IF NOT EXISTS idx_ordenes_fecha ON ordenes_ecommerce(fecha_iso DESC);
CREATE INDEX IF NOT EXISTS idx_ordenes_lineas_pedido ON ordenes_ecommerce_lineas(pedido_id);

CREATE TABLE IF NOT EXISTS cubo_productos_ventas (
  producto_id INTEGER PRIMARY KEY,
  unidades_vendidas INTEGER NOT NULL,
  ingresos_totales REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS cubo_distribucion_cantidad (
  cantidad INTEGER PRIMARY KEY,
  transacciones INTEGER NOT NULL
);
`;

/**
 * Servicio singleton de conexión optimizada al Data Warehouse SQLite de Elite Retail.
 * - En local usa `datos/dw_elite_retail.sqlite` (o la base compacta si no se ejecutó el ETL completo).
 * - En Vercel (entorno serverless de solo lectura) copia automáticamente `datos/dw_vercel.sqlite`
 *   a `/tmp/dw_elite_retail.sqlite` para permitir lecturas rápidas y escrituras vivas de demo.
 */
@Injectable()
export class ConexionDwServicio implements OnModuleDestroy {
  private readonly db: DatabaseSync;
  public readonly rutaArchivo: string;
  private versionDatos = 1;

  constructor() {
    this.rutaArchivo = this.prepararRutaEditable(this.resolverRutaSqlite());
    this.db = new DatabaseSync(this.rutaArchivo);
    if (process.env.VERCEL) {
      this.db.exec(`
        PRAGMA journal_mode = WAL;
        PRAGMA synchronous = NORMAL;
        PRAGMA temp_store = MEMORY;
        PRAGMA cache_size = -16000;
        PRAGMA mmap_size = 0;
        PRAGMA foreign_keys = ON;
      `);
    } else {
      this.db.exec(PRAGMAS_RENDIMIENTO_LECTURA);
    }
    this.inicializarTablasOperativas();
  }

  private resolverRutaSqlite(): string {
    const desdeEnv = process.env.RUTA_DW_SQLITE;
    if (desdeEnv && fs.existsSync(desdeEnv)) {
      return desdeEnv;
    }

    // Referencia directa para que el trazador de archivos de Vercel incluya dw_vercel.sqlite
    const rutaCompactaLocal = path.resolve(__dirname, '..', '..', 'datos', 'dw_vercel.sqlite');

    const candidatos = [
      // Prioridad en Vercel: base compacta embebida del servicio api
      ...(process.env.VERCEL
        ? [
            rutaCompactaLocal,
            path.resolve(process.cwd(), 'aplicaciones', 'api', 'datos', 'dw_vercel.sqlite'),
            path.resolve(process.cwd(), 'datos', 'dw_vercel.sqlite'),
            path.resolve(__dirname, '..', 'datos', 'dw_vercel.sqlite'),
          ]
        : []),
      // Prioridad en local: DW completo generado por pnpm etl
      path.resolve(process.cwd(), 'datos', 'dw_elite_retail.sqlite'),
      path.resolve(process.cwd(), '..', 'datos', 'dw_elite_retail.sqlite'),
      path.resolve(process.cwd(), '../..', 'datos', 'dw_elite_retail.sqlite'),
      // Fallback: base compacta embebida (permite correr tras clonar sin esperar ETL)
      rutaCompactaLocal,
      path.resolve(process.cwd(), 'datos', 'dw_vercel.sqlite'),
      path.resolve(process.cwd(), 'aplicaciones', 'api', 'datos', 'dw_vercel.sqlite'),
    ];

    for (const ruta of candidatos) {
      if (fs.existsSync(ruta)) {
        return ruta;
      }
    }
    throw new Error(
      `No se encontró el archivo SQLite del Data Warehouse (cwd=${process.cwd()}, dir=${__dirname}). Ejecuta "pnpm etl" desde la raíz del proyecto.`
    );
  }

  private prepararRutaEditable(rutaOrigen: string): string {
    if (!process.env.VERCEL) {
      return rutaOrigen;
    }
    const rutaTmp = path.join(os.tmpdir(), 'dw_elite_retail.sqlite');
    const yaExisteValido = fs.existsSync(rutaTmp) && fs.statSync(rutaTmp).size > 0;
    if (!yaExisteValido) {
      const rutaParcial = `${rutaTmp}.${process.pid}.tmp`;
      fs.copyFileSync(rutaOrigen, rutaParcial);
      fs.renameSync(rutaParcial, rutaTmp);
    }
    return rutaTmp;
  }

  private inicializarTablasOperativas(): void {
    this.db.exec(DDL_TABLAS_ECOMMERCE);

    const conteoProd = this.consultarUno<{ n: number }>('SELECT COUNT(*) AS n FROM cubo_productos_ventas');
    if (!conteoProd || conteoProd.n === 0) {
      this.db.exec(`
        INSERT OR REPLACE INTO cubo_productos_ventas (producto_id, unidades_vendidas, ingresos_totales)
        SELECT producto_id, COALESCE(SUM(cantidad), 0), ROUND(COALESCE(SUM(ingresos_brutos), 0), 2)
        FROM hechos_ventas
        GROUP BY producto_id;
      `);
    }

    const conteoDist = this.consultarUno<{ n: number }>('SELECT COUNT(*) AS n FROM cubo_distribucion_cantidad');
    if (!conteoDist || conteoDist.n === 0) {
      this.db.exec(`
        INSERT OR REPLACE INTO cubo_distribucion_cantidad (cantidad, transacciones)
        SELECT cantidad, COUNT(*) AS transacciones
        FROM hechos_ventas
        GROUP BY cantidad;
      `);
    }
  }

  public obtenerVersionDatos(): number {
    return this.versionDatos;
  }

  public notificarCambioDatos(): void {
    this.versionDatos++;
  }

  public obtenerConexion(): DatabaseSync {
    return this.db;
  }

  public consultarTodos<T>(sql: string, ...parametros: Array<string | number | null>): T[] {
    return this.db.prepare(sql).all(...parametros) as unknown as T[];
  }

  public consultarUno<T>(sql: string, ...parametros: Array<string | number | null>): T | undefined {
    return this.db.prepare(sql).get(...parametros) as unknown as T | undefined;
  }

  public ejecutar(sql: string, ...parametros: Array<string | number | null>): void {
    this.db.prepare(sql).run(...parametros);
  }

  public ejecutarEnTransaccion<T>(operacion: () => T): T {
    this.db.exec('BEGIN IMMEDIATE TRANSACTION');
    try {
      const resultado = operacion();
      this.db.exec('COMMIT');
      this.notificarCambioDatos();
      return resultado;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  public obtenerTamanoMb(): number {
    const stats = fs.statSync(this.rutaArchivo);
    return Number((stats.size / (1024 * 1024)).toFixed(2));
  }

  onModuleDestroy(): void {
    this.db.close();
  }
}
