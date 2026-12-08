# Registro de Cambios del Sistema y Documentación (CHANGELOG)

Este archivo registra de forma cronológica, detallada y ordenada **todos los cambios técnicos y documentales** realizados durante la construcción del sistema **Elite Retail — Soporte para la Toma de Decisiones**.

---

## [0.2.0] — 2026-12-08 — Fase 0 (Infraestructura Monorepo) y Fase 1 (Problema Empresarial y KPIs)

### Arquitectura y Monorepo
- Creado espacio de trabajo monorepo `pnpm` con convención 100% en español:
  - `pnpm-workspace.yaml` registrando `paquetes/*` y `aplicaciones/*`.
  - `package.json` raíz con scripts orquestados (`etl`, `dev`, `build`, `verificacion:tipos`, `lint`, `test`).
  - `tsconfig.base.json` con configuración estricta de TypeScript (`strict: true`).
  - `.gitignore` excluyendo artefactos de compilación, variables locales y archivos temporales WAL de SQLite.

### Paquete Compartido (`paquetes/compartido` — `@elite-retail/compartido`)
- Creado `paquetes/compartido/package.json`, `tsconfig.json` y `eslint.config.mjs`.
- Implementados contratos de validación **Zod** en español:
  - `src/esquemas/filtros.esquema.ts`: filtros globales BI, etiquetas traducidas al español para regiones/formatos/pagos/lealtad/categorías y esquema validado para el explorador OLAP paginado.
  - `src/esquemas/escenarios.esquema.ts`: validación de variables del simulador *What-If* (Fase 3).
  - `src/esquemas/optimizacion.esquema.ts`: validación de parámetros y restricciones del solver de Programación Lineal (Fase 5).
- Creado catálogo oficial de KPIs (`src/catalogo/kpis.catalogo.ts`) con 8 indicadores documentados (fórmula, unidad, fase académica, explicación en lenguaje claro y meta).
- Definidos tipos de respuesta tipados (`src/tipos/respuestas.tipos.ts`) para todos los módulos del backend y frontend.

### Aplicaciones Base (`aplicaciones/api` y `aplicaciones/web`)
- Configurados manifiestos, `tsconfig.json`, `eslint.config.mjs`, `nest-cli.json` (NestJS 11 + Zod + Vitest + tsx) y `next.config.ts` + `tailwind.config.ts` (Next.js 15 + React 19 + Tailwind CSS v3.4 con tokens de modo claro corporativo compatibles con navegadores de Windows, Android e iOS).

### Documentación Académica
- Inicializado `docs/Documentacion-final.md` estrictamente alineado a `docs/Proyecto Integrador.docx`.
- Completada la **Fase 1 (Identificación del problema empresarial)** y creada la **Matriz Transversal de Dificultades de Elite Retail y Correcciones Implementadas**.
- Inicializado este registro de cambios `docs/CHANGELOG.md`.

---

## [1.0.0] — 2026-12-08 — Fases 2, 3, 4, 5 y 6 (ETL + DW Optimizado + Backend NestJS + Frontend BI Next.js)

### Fase 2 — Data Warehousing, Limpieza Previa y Optimización SQLite (`aplicaciones/api`)
- Creado `src/base-datos/esquema-dw.sql.ts`: esquema estrella completo en español (`hechos_ventas`, `dim_fecha`, `dim_tienda`, `dim_producto`, `dim_proveedor`, `dim_cliente`, `dim_personal`), tablas de auditoría (`cuarentena_etl`, `bitacora_etl`), 8 índices compuestos y 4 cubos OLAP materializados (`cubo_mensual_olap`, `cubo_clientes_rfm`, `cubo_proveedores`, `cubo_estadistica_diaria`).
- Creado `src/etl/limpieza-datos.util.ts` y `src/etl/ejecutar-etl.ts`: pipeline streaming que validó 1,102,630 registros, saneó 93,934 registros antes de la carga (fechas 2026, compras previas a alta, teléfonos heterogéneos y etiquetado de 106,026 ventas de 212 SKU descontinuados) y construyó `datos/dw_elite_retail.sqlite` (200.75 MB) en 55.61 s con aceleraciones reales medidas de **16x a 47x**.
- Creado `src/base-datos/conexion-dw.servicio.ts` con SQLite nativo (`node:sqlite`, WAL, caché 64 MB, MMAP 256 MB).
- Implementado módulo `src/modulos/almacen-datos/` (`GET /api/v1/almacen-datos/resumen`).

### Fases 3, 4, 5 y 6 — Backend Analítico NestJS + Zod (`aplicaciones/api`)
- Creado `src/comun/tuberia-zod.pipe.ts` y `src/comun/constructor-filtros-sql.util.ts` (validación estricta Zod y consultas SQL 100% parametrizadas).
- Implementado `src/modulos/resumen-ejecutivo/` (`GET /api/v1/resumen-ejecutivo`): KPIs consolidados, serie mensual, rankings y motor de recomendaciones dinámicas.
- Implementado `src/modulos/estadistica/` (`GET /api/v1/estadistica/eda`) y `matematicas-estadisticas.util.ts`: EDA, distribución de cantidades, correlaciones Pearson, ANOVA por formato/región, Chi-cuadrado pago vs lealtad y regresión lineal mensual.
- Implementado `src/modulos/escenarios/` (`POST /api/v1/escenarios/simular`): simulador *What-If* con elasticidad precio-demanda y curva de sensibilidad.
- Implementado `src/modulos/finanzas/` (`GET /api/v1/finanzas/resumen`): P&L, ROI por categoría, productividad espacial `$/ft²`, exposición a proveedores por plazo y evaluación de alternativas estratégicas.
- Implementado `src/modulos/marketing/` (`GET /api/v1/marketing/resumen`): segmentación RFM sobre 100,000 clientes, lealtad, demografía, CLV y oportunidades comerciales.
- Implementado `src/modulos/optimizacion/` (`POST /api/v1/optimizacion/resolver`) y `solver-programacion-lineal.util.ts`: Solver Simplex Primal determinístico que logra +USD $334.31M (+5.80%) de utilidad incremental respetando presupuesto, capacidad física, crédito de proveedores y `reorder_level`.
- Implementado `src/modulos/explorador/` (`GET /api/v1/explorador/consultar` y `GET /api/v1/explorador/exportar` CSV) y `src/modulos/salud/` (`GET /api/v1/salud`).
- Creada suite `src/pruebas/motores-bi.spec.ts`: **12/12 pruebas aprobadas** verificando limpieza, matemáticas, Simplex, seguridad Zod e integración real con 1,000,000 ventas.

### Fase 6 — Frontend Corporativo BI Responsivo (`aplicaciones/web`)
- Configurado proxy `/api/v1/*` en `next.config.ts` para compatibilidad PC y móvil en red local sin errores de CORS.
- Configurados estilos corporativos claros y adaptaciones nativas móviles (Windows/Android/iOS) en `tailwind.config.ts`, `src/app/globals.css` y `src/app/layout.tsx` (`100dvh`, `safe-area-inset`, `hoverOnlyWhenSupported`, inputs >= 16px en pantallas táctiles, áreas táctiles >= 44px).
- Creados componentes transversales: `CascaronBi`, `BarraFiltrosBi`, `AyudaContextual`, `EsqueletoTablero`, `EstadoError`, `EstadoVacio` y `api-bi.servicio.ts`.
- Construidas las 6 páginas interactivas completas: `/` (Resumen Ejecutivo), `/datos` (Data Warehouse y ETL), `/estadistica` (Estadística y Escenarios *What-If*), `/finanzas-marketing` (Dirección Financiera y Marketing RFM), `/optimizacion` (Solver Simplex interactivo) y `/explorador` (Explorador OLAP con descarga CSV).

### Documentación
- Actualizado `docs/Documentacion-final.md` a la versión `1.0.0` completando íntegramente las Fases 1 a 6 con todas las cifras verificadas y la matriz de correcciones a dificultades de Elite Retail.

---

## [1.1.0] — 2026-12-08 — Fase 7 (Pruebas QA, Optimización de Caché y Cierre)

### Optimización de Rendimiento Detectada en QA (`aplicaciones/api`)
- Incorporada caché en memoria en `src/modulos/estadistica/estadistica.servicio.ts` y `src/modulos/marketing/marketing.servicio.ts`, reduciendo la latencia de `GET /api/v1/estadistica/eda` de `2,155 ms` a **`10.8 ms`** en respuestas subsecuentes.

### Auditoría QA, Sintaxis y Documentación de Cierre
- Ejecutada validación integral del monorepo con resultado `0 errores`: `pnpm verificacion:tipos`, `pnpm lint`, `pnpm build` y `pnpm test` (**12/12 pruebas aprobadas**).
- Ejecutada auditoría HTTP End-to-End en vivo sobre los servidores de producción (`http://localhost:3000` + proxy `/api/v1/*`): **20/20 verificaciones aprobadas** (6 rutas SSR, 9 endpoints API, exportación CSV y bloqueos Zod `HTTP 400`).
- Creado `README.md` en la raíz del proyecto con guía de arquitectura, comandos y mapa de rutas.
- Actualizado `docs/Documentacion-final.md` a la versión `1.1.0` con la evidencia completa de QA y cierre del proyecto.

---

## [1.1.1] — 2026-12-08 — Migración de `tsconfig.json` a `NodeNext` (Compatibilidad TypeScript 6.0 / 7.0)

### Configuración TypeScript
- Migrado `"module"` y `"moduleResolution"` de `"CommonJS"` / `"Node"` (`node10` en desuso) a `"NodeNext"` en:
  - `tsconfig.base.json`
  - `paquetes/compartido/tsconfig.json`
  - `aplicaciones/api/tsconfig.json`
- Eliminada por completo la advertencia de deprecación `moduleResolution=node10` en editores con TypeScript 6.0 manteniendo salida CommonJS limpia y 100% compatible con NestJS y Next.js.

---

## [1.2.0] — 2026-12-08 — Scripts de Encendido y Apagado Inteligente del Servidor Local

### Automatización Operativa (Windows PowerShell + Accesos Directos `.bat`)
- Creados en la raíz del monorepo:
  - `encender-servidor.ps1` y `encender-servidor.bat`: encendido inteligente en modo producción por defecto (o `-Modo dev` / `-Reconstruir`) que valida requisitos (`node >= 22`, `pnpm`), detecta si el servidor ya está encendido sin duplicar procesos, protege puertos ocupados por programas ajenos, recupera encendidos parciales (solo API o solo Web), auto-prepara `node_modules` / Data Warehouse ETL / compilaciones faltantes, valida healthchecks HTTP y muestra URLs local y LAN Wi-Fi sin abrir el navegador.
  - `apagar-servidor.ps1` y `apagar-servidor.bat`: apagado ordenado que detecta si ya está apagado, detiene el árbol completo de procesos de Elite Retail en puertos `3000` y `4000` protegiendo procesos ajenos, limpia `.logs-servidor/estado-servidor.json` y confirma liberación de puertos.
- Agregado `.logs-servidor/` a `.gitignore`.
- Actualizados `README.md` y `docs/Documentacion-final.md` (`v1.2.0`) documentando los nuevos scripts y su verificación en 5 escenarios reales.

---

## [1.2.1] — 2026-12-08 — Corrección de compatibilidad de codificación en Windows PowerShell 5.1

### Scripts Operativos
- Reemplazados caracteres no-ASCII (`—` y `ñ`) por ASCII puro en `encender-servidor.ps1` y `apagar-servidor.ps1` para evitar errores de parseo en sesiones de Windows PowerShell 5.1 con página de códigos ANSI/Windows-1252.

---

## [2.0.0] — 2026-12-08 — Evolución a Plataforma Dual Integrada (E-commerce Transaccional + Centro BI)

### Paquete Compartido (`paquetes/compartido`)
- Creados `src/esquemas/ecommerce.esquema.ts` y `src/tipos/ecommerce.tipos.ts`: contratos Zod y tipos para catálogo paginado, creación/actualización de productos, registro de pedidos/checkout, búsqueda de 100,000 clientes, directorio operativo y mapa local de imágenes de las 10 categorías.

### Backend Transaccional NestJS + SQLite (`aplicaciones/api`)
- Actualizado `src/base-datos/conexion-dw.servicio.ts`: creadas tablas operativas `ordenes_ecommerce`, `ordenes_ecommerce_lineas` y `cubo_productos_ventas`, soporte `ejecutarEnTransaccion` atómico e invalidación reactiva de cachés de `EstadisticaServicio` y `MarketingServicio`.
- Creado módulo `src/modulos/ecommerce/` (`tienda.servicio.ts` y `tienda.controlador.ts`) exponiendo `/api/v1/tienda/*`:
  - `GET /catalogo`, `GET /productos/:id`, `POST /productos`, `PATCH /productos/:id`
  - `GET /pedidos`, `POST /pedidos` (escribe atómicamente en `ordenes_ecommerce`, `hechos_ventas`, `cubo_mensual_olap`, `cubo_productos_ventas` y `cubo_clientes_rfm`)
  - `GET /clientes` (búsqueda sobre 100,000 clientes) y `GET /directorio` (20 tiendas y 100 proveedores).
- Habilitado método `PATCH` en CORS (`src/main.ts`) y añadida cobertura E-commerce en `src/pruebas/motores-bi.spec.ts`.

### Frontend E-commerce + Puente a Centro BI (`aplicaciones/web`)
- Generadas 10 ilustraciones de estudio locales por categoría en `public/imagenes/categorias/*.svg` (100% offline, carga instantánea).
- Creado contexto persistente `src/contextos/carrito.contexto.tsx` y `src/componentes/tienda/drawer-carrito.componente.tsx` (carrito + checkout de escritura real en SQLite + comprobante).
- Actualizado `src/componentes/cascaron/cascaron-bi.componente.tsx` a arquitectura dual responsiva (cabecera + barra inferior E-commerce y sidebar colapsable del Centro BI con intercambio en 1 clic).
- Construida portada Tienda Online (`src/app/page.tsx`), Pedidos y Comprobantes (`src/app/pedidos/page.tsx`), Gestión Operativa (`src/app/gestion/page.tsx`) y movido Resumen Ejecutivo BI a `src/app/bi/page.tsx`.

### Documentación
- Actualizado `docs/Documentacion-final.md` a la versión `2.0.0` integrando el E-commerce y sus módulos operativos en las 6 fases oficiales de `Proyecto Integrador.docx`.

---

## [2.1.0] — 2026-12-08 — Dashboard Ejecutivo Ampliado, Reportes PDF/Excel (.xlsx) y Pulido Empresarial de UI

### Reportería Corporativa Real en Backend (`aplicaciones/api`)
- Instalados `pdfkit`, `@types/pdfkit` y `exceljs` en `aplicaciones/api`.
- Creado módulo `src/modulos/reportes/` (`generador-pdf.util.ts`, `generador-excel.util.ts`, `reportes.servicio.ts`, `reportes.controlador.ts`) con endpoints:
  - `GET /api/v1/reportes/catalogo`
  - `GET /api/v1/reportes/descargar?tipo=maestro|finanzas|marketing|optimizacion|pedidos&formato=pdf|xlsx`
- Agregado `porMetodoPago` a `ResumenEjecutivoServicio` y `@elite-retail/compartido` (`esquemaSolicitudReporte`).
- Ampliada suite `src/pruebas/motores-bi.spec.ts` verificando cabeceras binarias reales `%PDF-` y `PK` (`.xlsx`) del Reporte Maestro.

### Dashboard Ampliado, Centro de Reportes y Pulido Empresarial (`aplicaciones/web`)
- Enriquecido Dashboard Ejecutivo (`src/app/bi/page.tsx`) con gráfico **Top 10 Categorías (Ingresos vs Utilidad Bruta)**, gráfico **Donut de Medios de Pago** y botones directos de descarga **Informe PDF** y **Excel (.xlsx)**.
- Creada página **Centro de Reportes** (`src/app/reportes/page.tsx`) con filtros dinámicos y descargas explícitas en PDF y `.xlsx` para el Reporte Maestro Integral y 4 reportes especializados.
- Eliminadas el 100% de las referencias académicas (`Fase 1..6`, `Proyecto Integrador`, `Modelización I`) en toda la interfaz web, renombrando el acceso desde la Tienda Online a **"Panel Gerencial"** y manteniendo intactos la Tienda Online (`/`) y el Carrito de compras para clientes.

### Documentación
- Actualizados `docs/Documentacion-final.md` (`v2.1.0`), `docs/CHANGELOG.md` y `README.md`.

---

## [2.2.0] — 2026-12-08 — Rediseño Visual Terracota & Carbón Editorial + Corrección de Pestañas en `/gestion`

### Sistema de Diseño y Paleta Visual (`aplicaciones/web` + `aplicaciones/api`)
- Reemplazada completamente la paleta azul empresarial por **Terracota & Carbón Editorial** (`#FAF8F5` crema cálido, `#C2410C` terracota vibrante, `#1C1917` carbón editorial, `#E7E5E4` piedra cálida y `#0F766E` jade profundo para contrastes de datos).
- Actualizados `tailwind.config.ts` (nuevos tokens `corporativo` terracota, `jade` y sombras `editorial`), `globals.css`, `layout.tsx`, todos los gráficos Recharts (`/bi`, `/finanzas-marketing`, `/estadistica`, `/optimizacion`, `/datos`), las ilustraciones locales por categoría y los encabezados corporativos de los reportes PDF y Excel (`.xlsx`).

### Corrección UX/UI de Pestañas Responsivas
- Corregida la barra de pestañas en `/gestion` (`src/app/gestion/page.tsx`) y `/finanzas-marketing` (`src/app/finanzas-marketing/page.tsx`): eliminada la envoltura rota (`flex-wrap`) que enviaba *"Tiendas y Proveedores"* a una segunda fila; ahora se muestra en una sola fila alineada con íconos, `whitespace-nowrap` y scroll horizontal suave solo en pantallas muy estrechas, preservando el 100% de la funcionalidad previa.

---

## [2.2.1] — 2026-12-08 — Corrección de Scroll Vertical sobre Tablas de Datos y Gráficos (PC y Móvil)

### Corrección UX/UI (`aplicaciones/web`)
- Corregida la regla `.panel-scroll` en `src/app/globals.css`: cambiada de `overscroll-behavior: contain` (que atrapaba el scroll vertical sobre tablas `overflow-x-auto` tanto en rueda del mouse como en gestos táctiles de Android/iOS) a `overscroll-behavior-x: contain; overscroll-behavior-y: auto; touch-action: pan-x pan-y;`.
- Cambiado `overscroll-behavior: none` de `html`/`body` a `overscroll-behavior-x: none` y añadido `touch-action: pan-y` en `.recharts-wrapper` / `.recharts-surface` para garantizar desplazamiento vertical libre sobre gráficos y tablas en PC y dispositivos móviles.

---

## [2.2.2] — 2026-12-08 — Endurecimiento de `.gitignore` para GitHub

### Repositorio y Control de Versiones
- Actualizado `.gitignore` en la raíz del monorepo añadiendo exclusión explícita de `datos/*.sqlite` (200.75 MB, que excedería el límite de 100 MB de GitHub y se regenera con `pnpm etl`), `next-env.d.ts`, cachés de build/pruebas (`.turbo/`, `.vitest/`, `coverage/`), secretos (`.env.*`, `*.pem`, `*.key`), archivos temporales de bloqueo de Office (`~$*.docx`, `~$*.xlsx`), archivos de SO (Windows/macOS) y configuraciones de IDEs.

---

## [2.2.3] — 2026-12-08 — Exportación de Documentación Final a Formato Word (`.docx`)

### Documentación
- Generado `docs/Documentacion-final.docx` a partir de `docs/Documentacion-final.md` (`v2.2.2`) con diseño corporativo **Terracota & Carbón Editorial**, carátula académica con campos editables, encabezados, pie de página con numeración dinámica (`Página X de Y`), 13 tablas formateadas, fórmulas matemáticas limpias en Unicode y cobertura completa de las 6 fases de `docs/Proyecto Integrador.docx`.

---

## [2.2.4] — 2026-12-08 — README.md Completo Exclusivo para Windows

### Documentación Operativa
- Reescrito completamente `README.md` como guía paso a paso 100% para **Windows (PowerShell y `.bat`)**: prerrequisitos (`Git`, `Node.js >= 22`, `pnpm`, `ExecutionPolicy`), comandos `winget` de instalación y verificación, instalación desde cero tras clonar de GitHub (`pnpm install`, build compartido, `pnpm etl`, `pnpm build`), encendido/apagado con scripts inteligentes y manuales, acceso Wi-Fi para móviles con regla de Firewall de Windows, comandos QA y sección de solución de problemas comunes.

---

## [2.3.0] — 2026-12-08 — Configuración Multi-Servicio para Despliegue en Vercel (`vercel.json`)

### Infraestructura y Despliegue (Vercel Services — Beta)
- Creado `vercel.json` en la raíz del monorepo declarando los servicios `api` (`aplicaciones/api`, NestJS) y `web` (`aplicaciones/web`, Next.js) con comandos de compilación por servicio (compilando primero `@elite-retail/compartido`), enrutamiento público `/api/v1/(.*)` → `api` y `/(.*)` → `web`, y *service binding* `API_INTERNAL_URL` en `web` hacia `api`.
- Actualizado `aplicaciones/api/src/main.ts` para respetar `process.env.PORT` inyectado por Vercel y `vercel dev`.
- Actualizado `aplicaciones/web/next.config.ts` para desactivar el proxy local `127.0.0.1:4000` cuando se ejecuta en Vercel (`process.env.VERCEL`), delegando el enrutamiento `/api/v1/(.*)` a `vercel.json`.
- Actualizado `aplicaciones/web/src/servicios/api-bi.servicio.ts` con `resolverUrlApi()` usando el binding `process.env.API_INTERNAL_URL` en tiempo de ejecución del servidor y rutas relativas `/api/v1` en el navegador.

---

## [2.3.1] — 2026-12-08 — Base de Datos SQLite Compacta Embebida para Despliegue 100% en Vercel (Sin BD Externa)

### Despliegue Serverless en Vercel (`aplicaciones/api`)
- Creado generador `src/etl/generar-dw-vercel.ts` (`pnpm etl:vercel`) que produce `aplicaciones/api/datos/dw_vercel.sqlite` (**43.08 MB**, debajo del umbral de 50 MB de GitHub y muy por debajo del límite de 250 MB de Vercel Functions) conservando el 100% exacto de cifras, 100,000 clientes, 2,000 productos, 20 tiendas, 100 proveedores, todos los cubos OLAP y el cubo `cubo_distribucion_cantidad` (20 filas).
- Actualizado `src/base-datos/conexion-dw.servicio.ts`: en Vercel (`VERCEL=1`) copia automáticamente `dw_vercel.sqlite` a `/tmp/dw_elite_retail.sqlite` al inicio en frío para permitir escrituras vivas (Checkout y edición de productos) sin base de datos externa.
- Actualizados `salud.controlador.ts`, `almacen-datos.servicio.ts`, `estadistica.servicio.ts`, `vercel.json` (`includeFiles: "datos/dw_vercel.sqlite"`) y `.gitignore` (`!aplicaciones/api/datos/dw_vercel.sqlite`).
- Verificadas las **14/14 pruebas automatizadas** en modo `VERCEL=1` directamente contra `dw_vercel.sqlite`.

---

## [2.3.2] — 2026-12-08 — Corrección de Error HTTP 500 en Vercel Services (NestJS Monorepo pnpm + `includeFiles`)

### Corrección de Despliegue Serverless (`vercel.json` y `aplicaciones/api`)
- **Causa raíz identificada en `@vercel/backends`**: al ejecutar `pnpm --filter @elite-retail/api build` (`nest build`) dentro del `buildCommand` del servicio `api`, Vercel detectaba `dist/main.js` y lo elevaba a la raíz de la Lambda (`/var/task/main.js`), mientras las dependencias de `pnpm` permanecían en `/var/task/aplicaciones/api/node_modules/`, provocando `MODULE_NOT_FOUND` (HTTP 500 en todas las rutas `/api/v1/*`). Además, la clave `functions["**/*"]` con `includeFiles: "datos/dw_vercel.sqlite"` no coincidía con la búsqueda exacta `functions["src/main.ts"]` ni con la raíz del monorepo usada por `@vercel/backends`.
- Actualizado `vercel.json`: `services.api.buildCommand` ahora compila únicamente `@elite-retail/compartido` para que Vercel empaquete `src/main.ts` con Rolldown preservando la ruta `aplicaciones/api/src/main.cjs` y los shims de `node_modules` del workspace, y `functions["src/main.ts"].includeFiles` apunta explícitamente a `aplicaciones/api/datos/dw_vercel.sqlite`.
- Endurecido `aplicaciones/api/src/base-datos/conexion-dw.servicio.ts`: copia atómica hacia `/tmp/dw_elite_retail.sqlite` (archivo temporal + `renameSync`), pragmas de memoria ligeros para Vercel Lambda (`cache_size = -16000`, `mmap_size = 0`) y rutas candidatas explícitas para `aplicaciones/api/datos/dw_vercel.sqlite`.
- Agregado registro explícito de errores de arranque en `aplicaciones/api/src/main.ts` para trazabilidad clara en los Runtime Logs de Vercel.
