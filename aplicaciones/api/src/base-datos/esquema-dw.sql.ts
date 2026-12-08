/**
 * Definición DDL del Data Warehouse de Elite Retail (Esquema Estrella + Cubos OLAP + Auditoría ETL).
 * Optimizado para consultas analíticas de sub-50ms sobre más de 1,000,000 de registros en SQLite.
 */

export const PRAGMAS_RENDIMIENTO_CARGA = `
PRAGMA journal_mode = OFF;
PRAGMA synchronous = OFF;
PRAGMA temp_store = MEMORY;
PRAGMA cache_size = -128000;
PRAGMA locking_mode = EXCLUSIVE;
`;

export const PRAGMAS_RENDIMIENTO_LECTURA = `
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA temp_store = MEMORY;
PRAGMA cache_size = -64000;
PRAGMA mmap_size = 268435456;
PRAGMA foreign_keys = ON;
`;

export const DDL_ESQUEMA_ESTRELLA = `
DROP TABLE IF EXISTS cubo_mensual_olap;
DROP TABLE IF EXISTS cubo_clientes_rfm;
DROP TABLE IF EXISTS cubo_proveedores;
DROP TABLE IF EXISTS cubo_estadistica_diaria;
DROP TABLE IF EXISTS hechos_ventas;
DROP TABLE IF EXISTS dim_fecha;
DROP TABLE IF EXISTS dim_producto;
DROP TABLE IF EXISTS dim_proveedor;
DROP TABLE IF EXISTS dim_tienda;
DROP TABLE IF EXISTS dim_cliente;
DROP TABLE IF EXISTS dim_personal;
DROP TABLE IF EXISTS cuarentena_etl;
DROP TABLE IF EXISTS bitacora_etl;

CREATE TABLE dim_fecha (
  fecha_clave INTEGER PRIMARY KEY,
  fecha_iso TEXT NOT NULL,
  anio INTEGER NOT NULL,
  trimestre INTEGER NOT NULL,
  mes INTEGER NOT NULL,
  nombre_mes TEXT NOT NULL,
  dia_mes INTEGER NOT NULL,
  dia_semana INTEGER NOT NULL,
  es_fin_semana INTEGER NOT NULL
);

CREATE TABLE dim_tienda (
  tienda_id INTEGER PRIMARY KEY,
  nombre_tienda TEXT NOT NULL,
  formato_tienda TEXT NOT NULL,
  region TEXT NOT NULL,
  gerente_id INTEGER NOT NULL,
  anio_apertura INTEGER NOT NULL,
  superficie_ft2 INTEGER NOT NULL
);

CREATE TABLE dim_proveedor (
  proveedor_id INTEGER PRIMARY KEY,
  nombre_empresa TEXT NOT NULL,
  persona_contacto TEXT NOT NULL,
  correo_contacto TEXT NOT NULL,
  telefono_normalizado TEXT NOT NULL,
  ciudad TEXT NOT NULL,
  pais TEXT NOT NULL,
  limite_credito REAL NOT NULL,
  plazo_pago TEXT NOT NULL
);

CREATE TABLE dim_producto (
  producto_id INTEGER PRIMARY KEY,
  nombre_producto TEXT NOT NULL,
  codigo_sku TEXT NOT NULL,
  categoria_id INTEGER NOT NULL,
  nombre_categoria TEXT NOT NULL,
  departamento TEXT NOT NULL,
  gerente_categoria TEXT NOT NULL,
  proveedor_id INTEGER NOT NULL,
  costo_unitario REAL NOT NULL,
  precio_venta REAL NOT NULL,
  margen_unitario REAL NOT NULL,
  margen_pct REAL NOT NULL,
  peso_kg REAL NOT NULL,
  esta_activo INTEGER NOT NULL,
  estado_catalogo TEXT NOT NULL,
  nivel_reposicion INTEGER NOT NULL,
  marca TEXT NOT NULL,
  color TEXT NOT NULL,
  material TEXT NOT NULL,
  FOREIGN KEY (proveedor_id) REFERENCES dim_proveedor(proveedor_id)
);

CREATE TABLE dim_cliente (
  cliente_id INTEGER PRIMARY KEY,
  nombre_completo TEXT NOT NULL,
  correo TEXT NOT NULL,
  telefono_normalizado TEXT NOT NULL,
  fecha_nacimiento TEXT NOT NULL,
  edad_2025 INTEGER NOT NULL,
  rango_edad TEXT NOT NULL,
  genero TEXT NOT NULL,
  ciudad TEXT NOT NULL,
  pais TEXT NOT NULL,
  nivel_lealtad TEXT NOT NULL,
  fecha_registro_original TEXT NOT NULL,
  fecha_registro_efectiva TEXT NOT NULL,
  registro_saneado INTEGER NOT NULL
);

CREATE TABLE dim_personal (
  personal_id INTEGER PRIMARY KEY,
  nombre_personal TEXT NOT NULL,
  puesto TEXT NOT NULL,
  tienda_base_id INTEGER NOT NULL,
  fecha_contratacion TEXT NOT NULL,
  es_tiempo_completo INTEGER NOT NULL,
  FOREIGN KEY (tienda_base_id) REFERENCES dim_tienda(tienda_id)
);

CREATE TABLE hechos_ventas (
  transaccion_id INTEGER PRIMARY KEY,
  fecha_clave INTEGER NOT NULL,
  mes INTEGER NOT NULL,
  cliente_id INTEGER NOT NULL,
  producto_id INTEGER NOT NULL,
  categoria_id INTEGER NOT NULL,
  tienda_id INTEGER NOT NULL,
  personal_id INTEGER NOT NULL,
  metodo_pago TEXT NOT NULL,
  cantidad INTEGER NOT NULL,
  costo_unitario REAL NOT NULL,
  precio_venta REAL NOT NULL,
  ingresos_brutos REAL NOT NULL,
  costo_total REAL NOT NULL,
  utilidad_bruta REAL NOT NULL,
  es_producto_descontinuado INTEGER NOT NULL,
  fue_previa_registro_original INTEGER NOT NULL,
  fue_rotacion_tienda INTEGER NOT NULL,
  fue_previa_contratacion INTEGER NOT NULL,
  FOREIGN KEY (fecha_clave) REFERENCES dim_fecha(fecha_clave),
  FOREIGN KEY (cliente_id) REFERENCES dim_cliente(cliente_id),
  FOREIGN KEY (producto_id) REFERENCES dim_producto(producto_id),
  FOREIGN KEY (tienda_id) REFERENCES dim_tienda(tienda_id),
  FOREIGN KEY (personal_id) REFERENCES dim_personal(personal_id)
);

CREATE TABLE cuarentena_etl (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entidad TEXT NOT NULL,
  registro_origen TEXT NOT NULL,
  motivo_rechazo TEXT NOT NULL,
  fecha_proceso TEXT NOT NULL
);

CREATE TABLE bitacora_etl (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fecha_ejecucion TEXT NOT NULL,
  duracion_segundos REAL NOT NULL,
  registros_fuente_totales INTEGER NOT NULL,
  registros_cargados INTEGER NOT NULL,
  registros_cuarentena INTEGER NOT NULL,
  registros_saneados INTEGER NOT NULL,
  indice_calidad_pct REAL NOT NULL,
  resumen_reglas_json TEXT NOT NULL,
  benchmarks_json TEXT NOT NULL
);
`;

export const DDL_INDICES_Y_CUBOS = `
-- Índices compuestos estratégicos sobre tabla de hechos y dimensiones
CREATE INDEX idx_hechos_mes_tienda_cat ON hechos_ventas(mes, tienda_id, categoria_id);
CREATE INDEX idx_hechos_cliente ON hechos_ventas(cliente_id);
CREATE INDEX idx_hechos_producto ON hechos_ventas(producto_id);
CREATE INDEX idx_hechos_pago ON hechos_ventas(metodo_pago);
CREATE INDEX idx_hechos_fecha ON hechos_ventas(fecha_clave);
CREATE INDEX idx_dim_producto_cat_activo ON dim_producto(categoria_id, esta_activo);
CREATE INDEX idx_dim_tienda_region_formato ON dim_tienda(region, formato_tienda);
CREATE INDEX idx_dim_cliente_lealtad_edad ON dim_cliente(nivel_lealtad, rango_edad);

-- Cubo 1: Agregado multidimensional principal para el Dashboard, Finanzas y Explorador OLAP
CREATE TABLE cubo_mensual_olap AS
SELECT
  h.mes AS mes,
  h.tienda_id AS tienda_id,
  t.nombre_tienda AS nombre_tienda,
  t.region AS region,
  t.formato_tienda AS formato_tienda,
  t.superficie_ft2 AS superficie_ft2,
  h.categoria_id AS categoria_id,
  p.nombre_categoria AS nombre_categoria,
  p.departamento AS departamento,
  h.metodo_pago AS metodo_pago,
  c.nivel_lealtad AS nivel_lealtad,
  h.es_producto_descontinuado AS es_producto_descontinuado,
  COUNT(*) AS transacciones,
  SUM(h.cantidad) AS unidades,
  ROUND(SUM(h.ingresos_brutos), 2) AS ingresos,
  ROUND(SUM(h.costo_total), 2) AS costo_ventas,
  ROUND(SUM(h.utilidad_bruta), 2) AS utilidad_bruta
FROM hechos_ventas h
JOIN dim_tienda t ON t.tienda_id = h.tienda_id
JOIN dim_producto p ON p.producto_id = h.producto_id
JOIN dim_cliente c ON c.cliente_id = h.cliente_id
GROUP BY
  h.mes, h.tienda_id, h.categoria_id, h.metodo_pago, c.nivel_lealtad, h.es_producto_descontinuado;

CREATE INDEX idx_cubo_olap_filtros ON cubo_mensual_olap(mes, region, formato_tienda, categoria_id, metodo_pago, nivel_lealtad, es_producto_descontinuado);
CREATE INDEX idx_cubo_olap_tienda ON cubo_mensual_olap(tienda_id);

-- Cubo 2: Proveedores y capital de trabajo
CREATE TABLE cubo_proveedores AS
SELECT
  pr.proveedor_id AS proveedor_id,
  pr.nombre_empresa AS nombre_empresa,
  pr.plazo_pago AS plazo_pago,
  pr.limite_credito AS limite_credito,
  COUNT(DISTINCT p.producto_id) AS productos_catalogo,
  COALESCE(SUM(h.cantidad), 0) AS unidades_vendidas,
  ROUND(COALESCE(SUM(h.costo_total), 0), 2) AS costo_compras_total,
  ROUND(COALESCE(SUM(h.ingresos_brutos), 0), 2) AS ingresos_asociados
FROM dim_proveedor pr
LEFT JOIN dim_producto p ON p.proveedor_id = pr.proveedor_id
LEFT JOIN hechos_ventas h ON h.producto_id = p.producto_id
GROUP BY pr.proveedor_id;

CREATE INDEX idx_cubo_prov_plazo ON cubo_proveedores(plazo_pago);

-- Cubo 3: Serie diaria agregada por tienda/formato/región para análisis estadístico rápido (ANOVA, tendencia, correlaciones)
CREATE TABLE cubo_estadistica_diaria AS
SELECT
  h.fecha_clave AS fecha_clave,
  h.mes AS mes,
  h.tienda_id AS tienda_id,
  t.region AS region,
  t.formato_tienda AS formato_tienda,
  COUNT(*) AS transacciones,
  SUM(h.cantidad) AS unidades,
  ROUND(SUM(h.ingresos_brutos), 2) AS ingresos,
  ROUND(SUM(h.utilidad_bruta), 2) AS utilidad_bruta
FROM hechos_ventas h
JOIN dim_tienda t ON t.tienda_id = h.tienda_id
GROUP BY h.fecha_clave, h.tienda_id;

CREATE INDEX idx_cubo_diaria_formato_region ON cubo_estadistica_diaria(formato_tienda, region, mes);

-- Cubo 4: Segmentación RFM de los 100,000 clientes (se puebla desde el proceso ETL con quintiles exactos)
CREATE TABLE cubo_clientes_rfm (
  cliente_id INTEGER PRIMARY KEY,
  nivel_lealtad TEXT NOT NULL,
  rango_edad TEXT NOT NULL,
  genero TEXT NOT NULL,
  ultima_compra_fecha TEXT NOT NULL,
  recencia_dias INTEGER NOT NULL,
  frecuencia INTEGER NOT NULL,
  valor_monetario REAL NOT NULL,
  utilidad_generada REAL NOT NULL,
  puntaje_r INTEGER NOT NULL,
  puntaje_f INTEGER NOT NULL,
  puntaje_m INTEGER NOT NULL,
  segmento_rfm TEXT NOT NULL
);

CREATE INDEX idx_cubo_rfm_segmento ON cubo_clientes_rfm(segmento_rfm, nivel_lealtad);
CREATE INDEX idx_cubo_rfm_edad ON cubo_clientes_rfm(rango_edad);
`;
