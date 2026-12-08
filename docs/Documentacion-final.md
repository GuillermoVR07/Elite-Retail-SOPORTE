# Proyecto Integrador — Solución de Inteligencia de Negocios para la Toma de Decisiones (*Elite Retail*)

> **Universidad:** `[Completar nombre de la universidad]`  
> **Materia:** Soporte para la Toma de Decisiones (Proyecto Integrador)  
> **Integrantes:** `[Completar nombres de integrantes]`  
> **Docente:** `[Completar nombre del docente]`  
> **Fecha de actualización:** 2026-12-08  
> **Versión del documento:** `2.2.2` (Versión Final Consolidada — Lista para Entrega)

---

## Enfoque y Objetivo General

- **Enfoque:** **Plataforma Web Dual Integrada (E-commerce Operativo + Solución de Inteligencia de Negocios BI)** para la operación comercial y la toma de decisiones de la cadena minorista **Elite Retail**.
- **Objetivo general:** Desarrollar una solución web integral basada en datos reales (1,000,000 de transacciones históricas de 2025, 2,000 productos y 100,000 clientes) que combina una **Tienda E-commerce funcional con escritura real en SQLite** (catálogo, carrito, checkout, pedidos, gestión de inventario, clientes, tiendas y proveedores) con un **Centro de Soporte para la Toma de Decisiones** (Data Warehouse optimizado, limpieza previa, análisis estadístico, modelización de escenarios, gestión financiera, marketing RFM y optimización por Programación Lineal).
- **Arquitectura tecnológica:** Monorepo `pnpm` desarrollado 100% en español (código, comentarios, rutas, tablas, interfaz y documentación) compuesto por:
  - `paquetes/compartido` (`@elite-retail/compartido`): Esquemas de validación **Zod** (E-commerce y BI), tipos TypeScript, mapa de imágenes locales por categoría y catálogo oficial de KPIs.
  - `aplicaciones/api` (`@elite-retail/api`): Backend **NestJS 11** con `TuberiaValidacionZod`, motor **SQLite nativo** (`node:sqlite`, WAL + caché 64 MB + MMAP 256 MB + escritura transaccional atómica para pedidos y catálogo + índices compuestos + cubos OLAP sincronizados en vivo) y motores propios de Estadística, Modelización, Finanzas, Marketing RFM y Programación Lineal (Simplex).
  - `aplicaciones/web` (`@elite-retail/web`): Frontend **Next.js 15 (App Router + TypeScript + Tailwind CSS v3.4 + Recharts)** en modo claro editorial (**Terracota & Carbón Editorial**), 100% responsivo (Windows, Android e iOS), compuesto por **Tienda Online (`/`)**, **Pedidos (`/pedidos`)**, **Gestión Operativa (`/gestion`)** y **Panel Gerencial (`/bi`, `/reportes`, `/finanzas-marketing`, `/estadistica`, `/optimizacion`, `/explorador`, `/datos`)**.

---

## Matriz Transversal: Dificultades de *Elite Retail* y Correcciones Implementadas en el Sistema

Esta matriz resume qué problemas concretos afectaban a **Elite Retail** y qué soluciones exactas se construyeron dentro del sistema web para corregirlos y mejorar el desempeño de la organización:

| # | Dificultad / Problema detectado en *Elite Retail* | Evidencia real en los datos | Corrección y mejora implementada en el sistema | Fase |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **Datos transaccionales aislados en 7 CSV crudos sin capacidad analítica (81 MB / 1.1M filas)** | Consultas sin índice sobre `hechos_ventas` tardaban entre **1,631 ms y 4,883 ms** | Construcción de Data Warehouse SQLite en esquema estrella + índices compuestos + 4 cubos OLAP materializados (`cubo_mensual_olap`, `cubo_clientes_rfm`, `cubo_proveedores`, `cubo_estadistica_diaria`), acelerando búsquedas entre **16x y 47x** | Fase 2 |
| 2 | **Anomalías temporales y formatos sucios antes de ingresar a la base de datos** | `4,459` clientes con `registration_date` en 2026; `143,804` ventas previas a fecha de registro; `92,141` teléfonos con formatos heterogéneos; `82,029` ventas antes de `hire_date` | Pipeline ETL con validación y limpieza obligatoria previa a la carga (`limpieza-datos.util.ts`): imputación de `fecha_registro_efectiva`, normalización de teléfonos/correos, bóveda `cuarentena_etl` para basura estructural y tablero de auditoría en `/datos` (**93,934 registros saneados**) | Fase 2 |
| 3 | **Mezcla de catálogo activo con 212 productos descontinuados (`is_active = 0`)** | `106,026` ventas (**USD \$930.67M**, 10.79% de ingresos) corresponden a productos retirados | Etiquetado dimensional `estado_catalogo = 'Descontinuado'`, interruptor en todos los tableros para excluir SKU retirados y exclusión automática en el solver de optimización para no malgastar presupuesto 2026 | Fase 2, 4 y 5 |
| 4 | **Decisiones comerciales sin respaldo estadístico ni simulación de riesgo** | Incertidumbre sobre diferencias reales entre formatos/regiones y sensibilidad ante inflación de costos | Motor estadístico en `/estadistica` (EDA, correlaciones, ANOVA por formato/región, Chi-cuadrado pago vs lealtad, regresión lineal) + **Simulador What-If** interactivo que proyecta EBITDA en tiempo real | Fase 3 |
| 5 | **Brecha severa de productividad espacial (7.2x entre tiendas) y presión de liquidez en proveedores** | *East Elizabethmouth* produce **\$209,594/ft²** frente a *New Jenniferfort* con **\$28,925/ft²**; 35 proveedores exigen pago inmediato (*Due on Receipt*: **\$718.04M**, 33.03% del COGS) | Módulo Financiero (`/finanzas-marketing`) con P&L consolidado, ranking completo `$/ft²`, monitor de capital de trabajo por plazo de pago y matriz comparativa ROI/Payback de 3 alternativas estratégicas | Fase 4 |
| 6 | **100,000 clientes sin segmentación conductual ni estrategia de retención** | `21,875` clientes (*En Riesgo* + *No Se Pueden Perder*) ponen en riesgo **\$2.17B** en facturación | Motor de segmentación **RFM por quintiles** en `/finanzas-marketing`, cálculo de CLV anual (**\$64,476.45/cliente**) y cuantificación de oportunidades comerciales por **+\$474.13M** potenciales | Fase 4 |
| 7 | **Asignación empírica del presupuesto de inventario sin modelar restricciones reales** | Subinversión en categorías con ROI > 320% (*Electrónica*, *Electrodomésticos*) y sobreasignación en menor retorno (*Abarrotes*, *Belleza*) | Solver determinístico **Simplex de Programación Lineal** (`/optimizacion`) que maximiza utilidad respetando presupuesto, capacidad física (peso/ft²), crédito de proveedores y `reorder_level`, generando **+USD \$334.31M (+5.80%)** adicionales | Fase 5 |
| 8 | **Ausencia de canal digital E-commerce integrado con el tablero gerencial** | Las operaciones de catálogo, ventas, pedidos e inventario estaban desconectadas de la toma de decisiones | Construcción de **Tienda E-commerce (`/`)** con catálogo de 2,000 SKU, carrito y checkout que escribe en vivo en SQLite (`ordenes_ecommerce`, `hechos_ventas`, `cubo_mensual_olap` y `cubo_clientes_rfm`), módulos `/pedidos` y `/gestion`, y enlace directo al **Centro BI (`/bi`)** | Fase 6 |

---

## FASE 1. Identificación del problema empresarial
*Materia aportante: Proyecto Integrador I*

### 1.1 Identificación del problema u oportunidad

**Elite Retail** opera **20 tiendas** en **5 regiones** (*Norte, Sur, Este, Oeste, Centro*) bajo **3 formatos** (*Supermercado, Tienda Express y Bodega Online*), con **2,000 productos** en **10 categorías**, **100 proveedores**, **500 colaboradores** y **100,000 clientes registrados**. Durante el año fiscal **2025**, registró **1,000,000 de transacciones** equivalentes a **10,508,971 unidades vendidas** y **USD \$8,621,562,381.26** en ingresos brutos.

Sin embargo, la empresa enfrentaba cinco brechas clave: (1) fragmentación en 7 CSV OLTP sin modelo analítico, (2) ruido e inconsistencias temporales sin depuración previa, (3) mezcla de ventas de 212 SKU descontinuados en los reportes, (4) carencia de pruebas estadísticas, simuladores de escenarios, monitoreo de `$/ft²` y segmentación RFM, y (5) asignación no optimizada del presupuesto de inventario. El sistema web BI construido cierra integralmente estas cinco brechas.

### 1.2 Objetivo del proyecto

Diseñar, construir y verificar un sistema web MVP de Inteligencia de Negocios y Soporte para la Toma de Decisiones para **Elite Retail** que integre ETL con limpieza previa, Data Warehouse SQLite optimizado, análisis estadístico y modelización de escenarios, gestión financiera, segmentación de marketing RFM y optimización mediante Programación Lineal en una interfaz corporativa intuitiva y 100% responsiva.

### 1.3 Requerimientos de información

| Área decisoria | Requerimiento principal resuelto | Ruta en el sistema |
| :--- | :--- | :--- |
| **Canal Comercial / Clientes** | Explorar catálogo de 2,000 SKU, filtrar por categoría/precio, agregar al carrito y realizar compras reales en SQLite | `/` (Tienda Online) |
| **Operaciones de Pedidos** | Consultar órdenes nuevas del E-commerce, imprimir comprobantes y auditar últimas transacciones OLTP | `/pedidos` |
| **Administración Operativa** | Gestionar catálogo e inventario (crear/editar SKU, activar/desactivar), buscar 100,000 clientes y consultar 20 tiendas y 100 proveedores | `/gestion` |
| **Dirección General (BI)** | Dashboard Ejecutivo con KPIs en vivo, evolución mensual, Top 10 Categorías, Donut de medios de pago y recomendaciones | `/bi` |
| **Reportería Corporativa** | Descarga de informes explícitos en **PDF** corporativo y libros **Excel (.xlsx)** multi-hoja (Maestro + 4 áreas) | `/reportes` |
| **Gobierno / Ingeniería de Datos** | Calidad de datos, limpieza aplicada, esquema estrella y tiempos de consulta | `/datos` |
| **Ciencia de Datos / Planeación** | EDA, correlaciones, ANOVA, Chi-cuadrado, tendencia y simulador *What-If* | `/estadistica` |
| **Dirección Financiera** | Estado de resultados (P&L), ROI por categoría, `$/ft²`, proveedores y alternativas | `/finanzas-marketing` |
| **Dirección de Marketing** | Segmentación RFM (100k clientes), CLV, lealtad, demografía y oportunidades | `/finanzas-marketing` |
| **Operaciones / Compras** | Asignación óptima de presupuesto e inventario bajo restricciones (Simplex LP) | `/optimizacion` |
| **Análisis Ad-Hoc** | Cruce libre multidimensional con paginación, búsqueda y exportación CSV | `/explorador` |

### 1.4 Definición de indicadores clave (KPIs)

Codificados en `paquetes/compartido/src/catalogo/kpis.catalogo.ts` e integrados como ayudas contextuales `?` en la interfaz:

| Código | Indicador (KPI) | Fórmula | Valor real 2025 |
| :--- | :--- | :--- | :--- |
| **KPI-01** | Ingresos Brutos Totales | $\sum (\text{cantidad} \times \text{precio\_venta})$ | **USD \$8,621,562,381.26** |
| **KPI-02** | Utilidad Bruta | $\text{Ingresos Brutos} - \text{COGS}$ | **USD \$6,447,386,728.67** |
| **KPI-03** | Margen Bruto (%) | $(\text{Utilidad Bruta} / \text{Ingresos}) \times 100$ | **74.78%** |
| **KPI-04** | Ticket Promedio | $\text{Ingresos} / \text{Transacciones}$ | **USD \$8,621.56** |
| **KPI-05** | Productividad Espacial | $\text{Ingresos Tienda} / \text{Superficie (ft}^2\text{)}$ | Rango **\$28,925 – \$209,594 / ft²** |
| **KPI-06** | Valor de Vida del Cliente (CLV) | $\text{Utilidad Bruta Total} / \text{Clientes Activos}$ | **USD \$64,476.45 / cliente** |
| **KPI-07** | Índice de Calidad de Datos (DQI) | $(\text{Registros sin Anomalías} / \text{Total}) \times 100$ | **99.60%** (100% estructural limpio) |
| **KPI-08** | Utilidad Incremental LP | $\text{Utilidad Óptima} - \text{Utilidad Base Activa}$ | **+USD \$334,312,354.91 (+5.80%)** |

---

## FASE 2. Construcción y organización de los datos
*Materia aportante: Data Warehousing*

### 2.1 Identificación de fuentes de datos

El sistema consume los **7 archivos CSV** originales ubicados en `dataset/` (sin modificar las fuentes):

| Archivo fuente | Rol en el DW | Registros leídos | Tamaño |
| :--- | :--- | ---: | ---: |
| `sales_raw_oltp.csv` | Tabla de hechos (`hechos_ventas`) | 1,000,000 | 63.28 MB |
| `customers_master.csv` | Dimensión `dim_cliente` + `cubo_clientes_rfm` | 100,000 | 14.60 MB |
| `products_catalog.csv` | Dimensión `dim_producto` | 2,000 | 0.22 MB |
| `product_categories.csv` | Desnormalizado en `dim_producto` | 10 | < 0.01 MB |
| `staff_records.csv` | Dimensión `dim_personal` | 500 | 0.02 MB |
| `store_locations.csv` | Dimensión `dim_tienda` | 20 | < 0.01 MB |
| `supplier_directory.csv` | Dimensión `dim_proveedor` + `cubo_proveedores` | 100 | 0.01 MB |
| **Total procesado** | **Data Warehouse SQLite completo** | **1,102,630** | **200.75 MB (DW)** |

### 2.2 Integración y limpieza de datos previa a la carga

El pipeline ETL (`aplicaciones/api/src/etl/ejecutar-etl.ts` y `limpieza-datos.util.ts`) ejecuta un **proceso estricto de validación y saneamiento antes de insertar cualquier registro** en el Data Warehouse, aislando cualquier dato corrupto, nulo, duplicado o con llave foránea huérfana en `cuarentena_etl`:

| Código | Entidad | Anomalía detectada en CSV | Registros afectados | Acción correctiva aplicada antes de cargar | Mejora para Elite Retail |
| :--- | :--- | :--- | ---: | :--- | :--- |
| **CLN-01** | Clientes | Fechas de registro en **2026** posteriores al cierre fiscal 2025 | 4,459 | Imputación de `fecha_registro_efectiva` con la primera compra real en 2025 (conservando fecha original para auditoría) | Elimina clientes con antigüedad negativa en cohortes y reportes CRM |
| **CLN-02** | Clientes / Ventas | Compras registradas antes de la fecha de alta en lealtad | 143,804 | Ajuste cruzado previo a la inserción (`fecha_registro_efectiva = MIN(alta, primera_compra)`) | Garantiza consistencia cronológica 100% entre altas y ventas |
| **CLN-03** | Productos / Ventas | Ventas de 212 SKU marcados como `is_active = 0` | 106,026 | Clasificación `estado_catalogo = 'Descontinuado'` y bandera binaria en cubos OLAP | Evita asignar presupuesto futuro a productos retirados |
| **CLN-04** | Clientes y Proveedores | Teléfonos con formatos dispares, ruido visual y correos sin normalizar | 92,141 | Normalización sintáctica de teléfonos/extensiones y correos en minúsculas | Base de contacto estandarizada lista para campañas y compras |
| **CLN-05** | Personal / Ventas | Rotación inter-tienda (`staff.store_id != sale.store_id`) y fechas pre-contratación | 1,031,784 | Se adopta `store_id` de la venta como fuente contable y se etiquetan banderas de auditoría RRHH | Protege la exactitud contable por tienda y visibiliza brechas de RRHH |
| **CLN-06** | Integridad global | Validación de nulos, duplicados, `cantidad <= 0`, `precio <= 0` y FKs huérfanas | 0 en cuarentena | Regla activa de rechazo hacia `cuarentena_etl` verificada con pruebas unitarias | Cuadre financiero 100% exacto sin pérdida de registros válidos |

- **Resumen de ejecución real (`pnpm etl`):** Duración total **55.61 segundos**, **93,934 registros saneados** antes de carga, **0 registros corruptos en cuarentena**, **Índice de Calidad de Datos (DQI): 99.60%**.

### 2.3 Diseño del modelo de datos (Esquema Estrella)

```mermaid
erDiagram
    hechos_ventas }o--|| dim_fecha : fecha_clave
    hechos_ventas }o--|| dim_tienda : tienda_id
    hechos_ventas }o--|| dim_producto : producto_id
    hechos_ventas }o--|| dim_cliente : cliente_id
    hechos_ventas }o--|| dim_personal : personal_id
    dim_producto }o--|| dim_proveedor : proveedor_id
    dim_personal }o--|| dim_tienda : tienda_base_id
```

### 2.4 Construcción y optimización del Data Warehouse SQLite

Para acelerar las búsquedas sobre más de 1,000,000 de filas en `datos/dw_elite_retail.sqlite`, se aplicaron cuatro técnicas de optimización de bases de datos analíticas:
1. **Parámetros de motor SQLite:** `PRAGMA journal_mode = WAL`, `synchronous = NORMAL`, `temp_store = MEMORY`, `cache_size = -64000` (64 MB RAM), `mmap_size = 268435456` (256 MB E/S mapeada) y `ANALYZE`.
2. **Índices compuestos estratégicos:** `idx_hechos_mes_tienda_cat`, `idx_hechos_cliente`, `idx_hechos_producto`, `idx_hechos_pago`, `idx_hechos_fecha`, `idx_dim_producto_cat_activo`, `idx_dim_tienda_region_formato`, `idx_dim_cliente_lealtad_edad`.
3. **Cubos OLAP materializados durante el ETL:** `cubo_mensual_olap`, `cubo_clientes_rfm`, `cubo_proveedores` y `cubo_estadistica_diaria`.
4. **Benchmarks reales medidos durante la construcción del DW:**

| Consulta analítica evaluada | Sin índices / Crudo | Con índices + Cubo OLAP | Aceleración real |
| :--- | ---: | ---: | :---: |
| Ingresos y utilidad por Región × Categoría (Semestre 1, 1M filas) | 1,631.21 ms | **103.18 ms** *(~15 ms en caché)* | **16x más rápido** |
| Cruce Nivel de Lealtad × Método de Pago (1M filas + 100k clientes) | 3,488.04 ms | **140.77 ms** | **25x más rápido** |
| Segmentación RFM consolidada (100,000 clientes) | 4,883.26 ms | **103.36 ms** | **47x más rápido** |

---

## FASE 3. Análisis estadístico y modelización
*Materias aportantes: Métodos y Programas Estadísticos para Ciencia de Datos IV & Modelización Empresarial I*

### 3.1 Análisis exploratorio de datos (EDA)

| Variable analizada | n | Media | Desv. Est. | P25 | Mediana | P75 | CV (%) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ingreso Diario por Tienda (USD) | 7,280 | 1,184,280.55 | 119,553.02 | 1,100,200.79 | 1,181,051.60 | 1,263,450.93 | 10.09% |
| Utilidad Bruta Diaria por Tienda (USD) | 7,280 | 885,630.05 | 92,714.67 | 821,958.98 | 883,554.58 | 946,645.23 | 10.47% |
| Precio de Venta del Catálogo (USD) | 2,000 | 820.38 | 216.08 | 635.49 | 815.93 | 1,010.34 | 26.34% |
| Margen Bruto de Productos (%) | 2,000 | 72.87% | 17.60% | 62.34% | 75.09% | 87.34% | 24.15% |
| Gasto Anual por Cliente (USD) | 99,996 | 86,219.07 | 32,125.09 | 63,280.92 | 83,715.85 | 106,660.56 | 37.26% |
| Frecuencia Anual por Cliente (Órdenes) | 99,996 | 10.00 | 3.16 | 8.00 | 10.00 | 12.00 | 31.56% |

### 3.2 Identificación de relaciones, patrones y métodos estadísticos aplicados

1. **Correlaciones de Pearson ($r$ y $R^2$):**
   - *Unidades Diarias vs Utilidad Bruta Diaria:* $r = 0.9287$ ($R^2 = 0.8625$) — correlación positiva muy fuerte; el volumen transaccional explica el 86.25% de la variación diaria de utilidad.
   - *Precio de Venta vs Margen Bruto (%):* $r = 0.4137$ ($R^2 = 0.1712$) — correlación positiva moderada; los artículos de mayor precio sostienen márgenes porcentuales superiores.
   - *Superficie de Tienda ($\text{ft}^2$) vs Ingresos Anuales:* $r = -0.1927$ ($R^2 = 0.0371$) — **hallazgo crítico de negocio**: tener locales más grandes no incrementa las ventas, lo que explica la enorme superioridad en rentabilidad por pie cuadrado de las tiendas compactas.
2. **Pruebas ANOVA de un factor (Ingreso Diario por Tienda):**
   - *Por Formato Comercial:* $F(2, 7277) = 0.1638$, $p = 0.8474 \ge 0.05$. No existe diferencia estadísticamente significativa en ventas diarias promedio entre *Supermercado* (\$1.183M/día), *Tienda Express* (\$1.185M/día) y *Bodega Online* (\$1.184M/día). **Implicación:** expandir en formatos compactos (*Express/Online*) genera el mismo volumen con mucho menor costo inmobiliario.
   - *Por Región Geográfica:* $F(4, 7275) = 1.0499$, $p = 0.3802 \ge 0.05$. Desempeño diario por tienda estadísticamente homogéneo entre regiones.
3. **Prueba Chi-Cuadrado (Método de Pago vs Nivel de Lealtad):**
   - $\chi^2(9) = 5.4324$, $p = 0.7963 \ge 0.05$. Independencia estadística confirmada: la preferencia por Tarjeta, Efectivo, Puntos o Billetera Digital es equivalente en todos los niveles de lealtad.
4. **Regresión Lineal Mensual (OLS):**
   - Pendiente: $+\$469,009.39/\text{mes}$, $R^2 = 0.006$, proyección Enero 2026: **USD \$721.51M**. La estabilidad de la serie confirma un negocio maduro donde las palancas principales son la optimización del mix, la eficiencia de costos y la retención RFM.

### 3.3 Modelización Empresarial y Análisis de Escenarios (*What-If*)

Implementado en `POST /api/v1/escenarios/simular` y en la vista `/estadistica` considerando **elasticidad precio-demanda** ($\varepsilon = -0.8$), estructura de gastos operativos (70% fijos / 30% variables) y variaciones de precio, costo unitario y demanda:

| Escenario modelado | Ingresos (USD) | Utilidad Bruta (USD) | EBITDA Estimado (USD) | Margen Operativo | Variación EBITDA vs Base |
| :--- | ---: | ---: | ---: | ---: | ---: |
| **Escenario Base 2025** | \$8,621.56M | \$6,447.39M | \$4,033.35M | 46.78% | 0.00% |
| **Conservador** (+8% costo, -5% demanda) | \$8,190.48M | \$5,959.78M | \$3,581.95M | 43.73% | **-11.19%** |
| **Personalizado ejemplo** (+3% precio, -2% costo, +4% demanda) | \$9,022.29M | \$6,857.51M | \$4,431.88M | 49.12% | **+9.88%** |
| **Optimista** (+4% precio, -5% costo, +6% demanda) | \$9,217.48M | \$7,094.18M | \$4,659.87M | 50.55% | **+15.53%** |

---

## FASE 4. Análisis financiero y de marketing
*Materias aportantes: Dirección Financiera & Dirección de Marketing*

### 4.1 Dirección Financiera

1. **Estado de Resultados Consolidado (P&L 2025):**
   - Ingresos Brutos: **\$8,621.56M** (Catálogo Activo: **\$7,690.89M** | SKU Descontinuados: **\$930.67M**)
   - Costo de Ventas (COGS): **\$2,174.18M**
   - Utilidad Bruta: **\$6,447.39M** (Margen Bruto: **74.78%**)
   - Gastos Operativos Estimados (28% benchmark retail): **\$2,414.04M**
   - Utilidad Operativa Estimada (EBIT): **\$4,033.35M** (Margen Operativo: **46.78%**)
2. **Rentabilidad por Categoría y Productividad Espacial (`$/ft²`):**
   - Categorías más rentables por dólar invertido (ROI inventario): **Electrodomésticos** (`327.01%`, margen `76.58%`), **Electrónica** (`325.20%`, margen `76.48%`) y **Juguetes** (`316.45%`, margen `75.99%`).
   - Categorías de menor ROI relativo: **Abarrotes** (`280.71%`, margen `73.73%`) y **Calzado** (`286.22%`, margen `74.11%`).
   - Productividad espacial extrema: **East Elizabethmouth** (Tienda Express, 2,061 ft²) genera **\$209,594.02/ft²** (utilidad **\$156,715.18/ft²**), mientras **New Jenniferfort** (Supermercado, 14,887 ft²) genera **\$28,925.00/ft²** — una brecha de **7.2x**.
3. **Capital de Trabajo y Proveedores:**
   - *Crédito 60 Días (Net 60)*: 32 proveedores, **\$738.28M** en compras (33.96% del COGS, riesgo liquidez *Bajo*).
   - *Pago Inmediato (Due on Receipt)*: 35 proveedores, **\$718.04M** en compras (33.03% del COGS, riesgo liquidez *Alto* — principal foco de renegociación financiera).
   - *Crédito 30 Días (Net 30)*: 33 proveedores, **\$717.86M** en compras (33.02% del COGS, riesgo *Moderado*).
4. **Evaluación de Alternativas de Decisión Financiera:**
   - **ALT-01 (Recomendada):** Optimización de mix de inventario (LP) + depuración de SKU inactivos → Inversión \$18.50M, Beneficio Anual \$245.00M, **ROI 1,324.3%**, Payback **0.9 meses**, riesgo *Bajo*.
   - **ALT-02 (Complementaria):** Renegociación *Due on Receipt → Net 30/60* → Inversión \$6.20M, Beneficio \$32.31M, **ROI 521.2%**, Payback **2.3 meses**, riesgo *Bajo*.
   - **ALT-03 (Mediano plazo):** Expansión de 4 locales Express/Online → Inversión \$62.00M, Beneficio \$335.26M, **ROI 540.7%**, Payback **2.2 meses**, riesgo *Medio*.

### 4.2 Dirección de Marketing

- **Indicadores globales de clientes (2025):** **99,996 clientes activos** de 100,000 registrados (tasa de activación **100.0%**), frecuencia media **10.0 compras/año**, ticket promedio **USD \$8,621.56**, CLV bruto anual **USD \$64,476.45** y **22.20%** de clientes en segmentos de alto valor (*Campeones + Clientes Leales*).
- **Segmentación RFM real sobre los 100,000 clientes (quintiles exactos):**

| Segmento RFM | Clientes | % Base | Ingresos 2025 (USD) | % Ingresos | Estrategia comercial recomendada |
| :--- | ---: | ---: | ---: | ---: | :--- |
| **Campeones** | 13,645 | 13.65% | \$1,714.09M | 19.88% | Beneficios VIP, lanzamientos anticipados y programa de referidos |
| **En Riesgo** | 15,102 | 15.10% | \$1,336.26M | 15.50% | Campaña automatizada de rescate con cupones de 14 días |
| **Leales Potenciales** | 11,878 | 11.88% | \$1,120.96M | 13.00% | Ofertas de segunda compra y escalamiento en lealtad |
| **Hibernando / Perdidos** | 19,616 | 19.62% | \$1,060.07M | 12.30% | Contacto automatizado de bajo costo (evitar pauta paga) |
| **Necesitan Atención** | 13,565 | 13.57% | \$1,003.80M | 11.64% | Recordatorios de reposición en categoría habitual |
| **Clientes Leales** | 8,551 | 8.55% | \$938.17M | 10.88% | Venta cruzada en categorías de margen > 75% |
| **No Se Pueden Perder** | 6,773 | 6.77% | \$829.06M | 9.62% | Recuperación personalizada de máxima prioridad |
| **Clientes Recientes** | 10,866 | 10.87% | \$619.16M | 7.18% | Secuencia de bienvenida (*onboarding*) y paquetes iniciales |

- **Oportunidades comerciales cuantificadas:** (1) Rescate de *En Riesgo* y *No Se Pueden Perder* (21,875 clientes) con potencial de **+\$259.84M**, (2) Aceleración de segunda compra en *Clientes Recientes* (**+\$111.45M**) y (3) Monetización VIP en *Campeones* (**+\$102.85M**).

---

## FASE 5. Optimización y toma de decisiones
*Materia aportante: Optimización Empresarial I*

### 5.1 Definición del problema de decisión, variables y restricciones

El objetivo es determinar el volumen óptimo anual de compra/inventario $x_c$ (en unidades) para cada categoría de producto $c \in \{1, \dots, 10\}$ del catálogo activo de **Elite Retail** que maximice la utilidad bruta total:

$$\max Z = \sum_{c=1}^{10} m_c \cdot x_c$$

Sujeto a las restricciones reales extraídas del Data Warehouse:
1. **Presupuesto máximo de compras (COGS):** $\sum_{c=1}^{10} k_c \cdot x_c \le B_{\max}$ (base por defecto: **USD \$2,100M**).
2. **Capacidad física de exhibición y almacenamiento (20 tiendas):** $\sum_{c=1}^{10} w_c \cdot x_c \le W_{\max}$ (calibrada con el peso real `peso_kg` y la capacidad de superficie `superficie_ft2`: **242.82M kg/año**).
3. **Límite de crédito agregado de proveedores:** $\sum_{c=1}^{10} (k_c \cdot \alpha_c) \cdot x_c \le C_{\max}$ (calibrado por los plazos *Due on Receipt*, *Net 30* y *Net 60*: **USD \$1,317.08M**).
4. **Cotas de cobertura mínima (`reorder_level`) y techo de demanda:** $L_c \le x_c \le U_c$ (por defecto entre **65%** y **120%** del volumen histórico activo por categoría).

### 5.2 Aplicación del modelo (Solver Simplex Primal) y resultados

El solver propio implementado en `aplicaciones/api/src/modulos/optimizacion/solver-programacion-lineal.util.ts` (Método Simplex Primal con Regla de Bland) converge a la solución óptima global en **13 iteraciones** y menos de **5 ms**:

| Indicador de optimización (Catálogo Activo) | Mix Histórico Base | Mix Óptimo (Simplex LP) | Mejora obtenida |
| :--- | ---: | ---: | ---: |
| **Inversión en Compras (COGS)** | \$1,926.04M | \$2,022.22M | +\$96.18M (dentro de tope \$2,100M) |
| **Utilidad Bruta Generada** | \$5,764.85M | **\$6,099.16M** | **+USD \$334,312,354.91 (+5.80%)** |
| **ROI sobre Inventario** | 299.31% | **301.61%** | **+2.30 puntos porcentuales** |

**Análisis de restricciones y holguras (hallazgo estratégico clave):**
- **Presupuesto Máximo de Compras:** 96.30% utilizado (**holgura libre de USD \$77.78M**) → *No es el cuello de botella real*.
- **Capacidad Física de Almacenamiento/Exhibición:** **100.0% utilizada (holgura 0)** → *Restricción activa*.
- **Límite de Crédito Agregado de Proveedores:** **100.0% utilizado (holgura 0)** → *Restricción activa*.

### 5.3 Selección de la mejor alternativa

Se selecciona el **Plan Óptimo de Reasignación de Mix por Retorno Marginal (Simplex)** combinado con la exclusión de los 212 SKU descontinuados:
- **Expandir al techo de demanda (+20%):** *Electrónica* (\$3.29 de utilidad por \$1 invertido), *Electrodomésticos* (\$3.25/\$1) y *Juguetes* (\$3.22/\$1).
- **Ajustar al piso mínimo operativo (-35%, respetando `reorder_level`):** *Abarrotes* (\$2.80/\$1) y *Belleza* (\$2.80/\$1).
- **Acción complementaria revelada por las holguras:** renegociar crédito con proveedores y liberar espacio físico en tiendas subutilizadas desbloquea inmediatamente más utilidad incremental porque ambas restricciones están al 100%.

---

## FASE 6. Integración y solución de Business Intelligence
*Materia aportante: Todas las materias*

### 6.1 Integración de datos, E-commerce operativo y modelos BI

Todas las fases del Proyecto Integrador convergen en una **Plataforma Dual Integrada** sin fricción de inicio de sesión:
- **Zona E-commerce Operativo (`/`, `/pedidos`, `/gestion`):**
  - **Tienda Online (`/`):** catálogo real de los 2,000 productos con 10 ilustraciones de estudio locales por categoría (`/imagenes/categorias/*.svg`), búsqueda instantánea, filtros por categoría/precio/orden, ficha técnica lateral con productos relacionados, carrito persistente (`localStorage`) y **Checkout transaccional**.
  - **Escritura real sincronizada (`POST /api/v1/tienda/pedidos`):** al confirmar un pedido, una transacción atómica SQLite registra la orden (`ordenes_ecommerce` + `ordenes_ecommerce_lineas`), inserta las transacciones en `hechos_ventas`, actualiza en vivo `cubo_mensual_olap`, `cubo_productos_ventas` y `cubo_clientes_rfm`, e invalida automáticamente los cachés en memoria de Estadística y Marketing.
  - **Historial de Pedidos (`/pedidos`):** listado de órdenes generadas desde el carrito con comprobante imprimible y últimas 15 transacciones de `hechos_ventas`.
  - **Gestión Operativa (`/gestion`):** 3 pestañas — administración CRUD de catálogo/inventario (`POST/PATCH /api/v1/tienda/productos`), buscador paginado de los 100,000 clientes con segmento RFM, y directorio de 20 tiendas y 100 proveedores.
- **Zona Panel Gerencial (`/bi`, `/reportes`, `/finanzas-marketing`, `/estadistica`, `/optimizacion`, `/explorador`, `/datos`):**
  - Interfaz 100% orientada a empresa real (*Elite Retail*) sin referencias académicas en pantalla, accesible desde la Tienda Online mediante el botón **"Panel Gerencial"**.
  - **Dashboard Ejecutivo (`/bi`):** KPIs en tiempo real, evolución mensual Ingresos vs Utilidad, Donut de métodos de pago, comparativo Top 10 Categorías (Ingresos vs Utilidad Bruta), regiones, formatos, productividad espacial (`$/ft²`), recomendaciones ejecutivas y descarga directa PDF/Excel.
  - **Centro de Reportes Corporativos (`/reportes`):** generación en vivo en el backend con `pdfkit` (PDF multi-página corporativo con encabezados, tarjetas KPI y tablas formateadas) y `exceljs` (`.xlsx` multi-hoja con formatos de moneda, porcentajes y paneles congelados) para 5 informes explícitos: *Reporte Maestro Integral*, *Finanzas y Rentabilidad*, *Clientes y Marketing RFM*, *Optimización de Stock* y *Pedidos E-commerce*.
  - Conectada mediante 11 controladores NestJS validados con **Zod** (`salud`, `tienda`, `reportes`, `resumen-ejecutivo`, `almacen-datos`, `estadistica`, `escenarios`, `finanzas`, `marketing`, `optimizacion`, `explorador`) y proxy transparente en Next.js (`/api/v1/*`).

### 6.2 Visualización de KPIs, experiencia UX/UI y compatibilidad responsiva

- **Identidad Visual Terracota & Carbón Editorial (Modo Claro):** fondo crema suave `#FAF8F5`, tarjetas blancas con sombras editoriales sutiles, tinta carbón `#1C1917`, acento principal terracota `#C2410C` y contraste verde jade `#0F766E` (contraste WCAG AA $\ge 4.5:1$), tipografía `Plus Jakarta Sans` + `IBM Plex Mono` con `tabular-nums`, controles de ayuda `?` explicando cada KPI y fórmula en español sencillo, y cero menciones académicas en la interfaz empresarial.
- **Responsividad y compatibilidad Windows / Android / iOS:**
  - Navegación superior limpia en la Tienda Online y barra lateral colapsable en el Panel Gerencial (`>= 1024px`), con barra inferior fija + menú deslizable y áreas táctiles $\ge 44\times44\text{px}$ en móvil/tablet.
  - Adaptaciones nativas móviles: `100dvh`, `viewport-fit=cover` + `env(safe-area-inset-*)`, `-webkit-tap-highlight-color: transparent`, `touch-action: manipulation`, `font-size: 16px` en inputs táctiles (evita zoom automático en Safari iOS), `future.hoverOnlyWhenSupported` en Tailwind v3.4, pestañas en una sola fila alineada (`whitespace-nowrap`), y separación de ejes de desplazamiento (`overscroll-behavior-x: contain; overscroll-behavior-y: auto; touch-action: pan-x pan-y`) para garantizar scroll vertical fluido sobre tablas y gráficos Recharts en PC y teléfonos.

### 6.3 Resultados de Pruebas QA, Sintaxis y Verificación

- **Verificación de tipos (`pnpm verificacion:tipos`):** `0` errores en `@elite-retail/compartido`, `@elite-retail/api` y `@elite-retail/web` (configuración `tsconfig.json` migrada a `NodeNext`, compatible con TypeScript 5.9, 6.0 y 7.0).
- **Auditoría de sintaxis (`pnpm lint`):** `0` errores y `0` advertencias en los 3 paquetes del monorepo.
- **Compilación de producción (`pnpm build`):** Exitosa para `compartido`, `api` (NestJS) y `web` (Next.js, **10/10 rutas de aplicación** generadas: `/`, `/pedidos`, `/gestion`, `/bi`, `/reportes`, `/finanzas-marketing`, `/estadistica`, `/optimizacion`, `/explorador` y `/datos`, con bundles ligeros de `110–244 kB`).
- **Pruebas unitarias e integración (`pnpm test` — Vitest):** **14/14 pruebas aprobadas** (limpieza previa de datos, matemáticas estadísticas, Simplex LP, rechazo Zod de entradas maliciosas, integración sobre las `1,000,000+` ventas del DW SQLite, catálogo/clientes/tiendas E-commerce y validación binaria real de archivos `%PDF-` y Excel `.xlsx`).
- **Verificación en vivo sobre servidores activos (`http://localhost:3000` + proxy `/api/v1/*`):**
  - Todas las rutas web, imágenes locales por categoría y endpoints GET/POST/PATCH respondieron `HTTP 200/201`.
  - Descarga en vivo verificada del **Reporte Maestro PDF** (`application/pdf`, `17.6 KB`) y **Excel `.xlsx`** (`application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, `20.8 KB`).
  - Escritura real desde Checkout verificada en SQLite (sincronización automática en `ordenes_ecommerce`, `hechos_ventas` y cubos OLAP).
  - **Optimización en QA:** caché reactivo en memoria con invalidación automática al registrar compras, reduciendo `/api/v1/estadistica/eda` a **`10.8 ms`**.
  - **Seguridad Zod:** intentos de inyección SQL en filtros y valores negativos en optimización bloqueados con **`HTTP 400`** en `< 10 ms`.
  - **Operación y repositorio:** scripts `encender-servidor.ps1/.bat` y `apagar-servidor.ps1/.bat` probados en 5 escenarios reales (`ExitCode = 0`) y `.gitignore` endurecido para GitHub excluyendo `datos/*.sqlite` (> 200 MB).

### 6.4 Recomendaciones ejecutivas finales para la toma de decisiones

1. **Ejecutar el Mix Óptimo Simplex en el presupuesto 2026** excluyendo los 212 SKU descontinuados para capturar hasta **+USD \$334.31M** adicionales en utilidad bruta.
2. **Desbloquear los dos cuellos de botella activos (crédito de proveedores y capacidad física):** migrar los 35 proveedores *Due on Receipt* (\$718M/año) hacia condiciones *Net 30/60* y redistribuir espacio de exhibición hacia las categorías con retorno > \$3.20 por dólar invertido.
3. **Priorizar expansión en formatos compactos (*Tienda Express* y *Bodega Online*):** ANOVA demostró igual venta diaria por tienda que los *Supermercados*, pero con hasta **7.2x mayor productividad por pie cuadrado**.
4. **Activar campañas RFM diferenciadas sobre los 100,000 clientes:** priorizar el rescate de los 21,875 clientes *En Riesgo* y *No Se Pueden Perder* (**+\$259.84M** potenciales) y proteger al segmento *Campeones* (19.88% de los ingresos).
5. **Mantener el pipeline ETL automatizado con auditoría de calidad previa:** impedir el reingreso de fechas inconsistentes, teléfonos sin normalizar y cruces erróneos de personal en futuros cierres mensuales.

---

## Control de Versiones del Documento

| Versión | Fecha | Fases actualizadas | Resumen de cambios |
| :--- | :--- | :--- | :--- |
| `0.1.0` | 2026-12-08 | Pre-Fase 0 | Diagnóstico de `Proyecto Integrador.docx` y perfilado inicial de los 7 archivos CSV (1,000,000 ventas). |
| `0.2.0` | 2026-12-08 | Fase 0 y Fase 1 | Estructura del monorepo `pnpm` en español, contratos Zod y catálogo de KPIs en `@elite-retail/compartido`, y redacción integral de la Fase 1. |
| `1.0.0` | 2026-12-08 | Fases 2, 3, 4, 5 y 6 | Documentación completa y verificada con cifras reales del ETL, limpieza previa, benchmarks DW, estadísticas, simulador *What-If*, Finanzas, Marketing RFM, Solver Simplex LP y Frontend BI responsivo. |
| `1.1.0` | 2026-12-08 | Fase 7 (QA y Optimización) | Registro de resultados QA End-to-End (20/20), verificación global de sintaxis/tipos/tests, optimización de caché en memoria (EDA a 10.8 ms) y creación de `README.md`. |
| `1.1.1` | 2026-12-08 | Mantenimiento TypeScript | Migración de `tsconfig.json` (`tsconfig.base.json`, `compartido`, `api`) a `module: "NodeNext"` y `moduleResolution: "NodeNext"` eliminando la advertencia de deprecación de `node10` en TS 6.0/7.0. |
| `1.2.0` | 2026-12-08 | Operación Local (Scripts) | Creación y verificación de `encender-servidor.ps1/.bat` y `apagar-servidor.ps1/.bat` en la raíz del proyecto con control de estado, protección de puertos ajenos, auto-preparación y salida de URLs PC + LAN móvil. |
| `2.0.0` | 2026-12-08 | Plataforma Dual E-commerce + BI | Evolución a Plataforma Dual Integrada: Tienda E-commerce (`/`), Carrito y Checkout con escritura real en SQLite sincronizada con cubos BI, Pedidos (`/pedidos`), Gestión Operativa (`/gestion`), 10 imágenes locales de categorías y Centro BI (`/bi` + Fases 1–6). |
| `2.1.0` | 2026-12-08 | Dashboard Ampliado + Reportes PDF/Excel + Pulido Corporativo | Incorporación del módulo Centro de Reportes (`/reportes`) con generación real PDF (`pdfkit`) y Excel `.xlsx` (`exceljs`) para Reporte Maestro y 4 informes por área, ampliación del Dashboard Ejecutivo (`/bi`) con Top 10 Categorías y Medios de Pago (Donut), y limpieza total de etiquetas de fases académicas en toda la interfaz web. |
| `2.2.0` | 2026-12-08 | Rediseño Terracota & Carbón + Fix `/gestion` | Nueva identidad visual Terracota & Carbón Editorial (`#FAF8F5`, `#C2410C`, `#1C1917`, `#0F766E`) en Tienda, Panel Gerencial, gráficos, ilustraciones y reportes PDF/Excel; corrección de barra de pestañas en `/gestion` y `/finanzas-marketing` para mantener una sola fila limpia sin saltos rotos. |
| `2.2.1` | 2026-12-08 | Fix Scroll Vertical PC y Móvil | Separación de ejes `overscroll-behavior-x: contain` / `overscroll-behavior-y: auto` y `touch-action: pan-x pan-y` en tablas y gráficos Recharts para desbloquear el scroll vertical sobre datos en PC, Android e iOS. |
| `2.2.2` | 2026-12-08 | Cierre Final y `.gitignore` | Endurecimiento de `.gitignore` para GitHub (exclusión de `datos/*.sqlite` y archivos temporales) y consolidación final de métricas QA (`10/10` rutas, `14/14` pruebas aprobadas, PDF/Excel verificados). |
