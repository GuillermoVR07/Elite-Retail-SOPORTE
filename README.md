# Elite Retail — Plataforma Web E-commerce y Panel Gerencial (Windows)

Plataforma web empresarial en **monorepo `pnpm`** (100% en español) que integra una **Tienda Online E-commerce** con escritura real en SQLite y un **Panel Gerencial de Inteligencia de Negocios** (KPIs, gráficos interactivos, Analítica y Escenarios *What-If*, Finanzas y Marketing RFM, Optimización de Stock por Programación Lineal Simplex y **Reportes descargables en PDF y Excel `.xlsx`**), alimentada por el dataset histórico de **Elite Retail** (`1,000,000` ventas, `100,000` clientes y `2,000` productos).

> **Ventaja de despliegue local en Windows:** No requiere Docker, ni PostgreSQL, ni MySQL, ni Python. La base de datos analítica y transaccional utiliza **SQLite nativo integrado en Node.js (`node:sqlite`)**, generada localmente desde los archivos CSV de `dataset\`.

---

## 1. Prerrequisitos Obligatorios (Solo Windows 10 / Windows 11 — 64 bits)

Antes de clonar o ejecutar el proyecto en una PC con Windows nueva, instala y verifica estas herramientas en **PowerShell**:

| Herramienta | Versión mínima | Para qué sirve |
| :--- | :--- | :--- |
| **Sistema Operativo** | Windows 10 u 11 (64 bits) | Entorno soportado para los scripts `.ps1` y `.bat` |
| **Git para Windows** | `>= 2.40` | Clonar el repositorio desde GitHub |
| **Node.js** | **`>= 22.0.0`** *(recomendado 22 LTS o 24/26)* | Motor de ejecución y soporte nativo de `node:sqlite` |
| **pnpm** | `>= 10.0` *(probado en `11.21.0`)* | Gestor de paquetes y espacios de trabajo del monorepo |
| **Espacio en disco** | `>= 1 GB` libre | Dependencias (`node_modules`) + Data Warehouse SQLite (`~201 MB`) |
| **Puertos libres** | `3000` y `4000` | Frontend Next.js (`3000`) y Backend NestJS (`4000`) |

### Cómo instalar los prerrequisitos en Windows (PowerShell)

Abre **Windows PowerShell** y ejecuta los comandos según lo que te falte:

```powershell
# 1. Instalar Git para Windows (si no lo tienes)
winget install --id Git.Git -e --source winget

# 2. Instalar Node.js LTS >= 22 (obligatorio para node:sqlite)
winget install --id OpenJS.NodeJS.LTS -e --source winget
```

> **Importante:** Después de instalar Git y Node.js, **cierra y vuelve a abrir PowerShell** para que Windows reconozca los comandos en el `PATH`.

Luego instala **pnpm** (elige cualquiera de las dos opciones):

```powershell
# Opción A (Recomendada): instalar pnpm de forma global con npm
npm install -g pnpm

# Opción B: activar pnpm con Corepack (incluido en Node.js)
corepack enable
corepack prepare pnpm@11.21.0 --activate
```

### Verificar que todo quedó instalado correctamente

```powershell
git --version
node -v
pnpm -v
```

Debes ver `node` en versión **`v22.x.x` o superior** (ej. `v22.14.0` o `v26.13.1`) y `pnpm` en versión **`10.x` o `11.x`**.

### (Opcional) Permitir ejecución de scripts `.ps1` en PowerShell

Si deseas ejecutar los scripts `.ps1` directamente desde PowerShell (los `.bat` de doble clic funcionan sin este paso), habilita scripts locales para tu usuario:

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

---

## 2. Instalación del Proyecto Paso a Paso (Primera Vez en Windows)

Abre **Windows PowerShell** en la carpeta donde quieras guardar el proyecto y ejecuta estos pasos en orden:

### Paso 1 — Clonar el repositorio y entrar a la carpeta

```powershell
git clone <URL_DE_TU_REPOSITORIO_EN_GITHUB>
cd Elite-Retail-SOPORTE
```

Verifica que la carpeta `dataset\` contenga los 7 archivos CSV fuente:

```powershell
Get-ChildItem .\dataset\*.csv | Select-Object Name, Length
```

Deben aparecer: `customers_master.csv`, `product_categories.csv`, `products_catalog.csv`, `sales_raw_oltp.csv`, `staff_records.csv`, `store_locations.csv` y `supplier_directory.csv`.

### Paso 2 — Instalar todas las dependencias del monorepo

```powershell
pnpm install
```

*(Nota: `pnpm-workspace.yaml` ya incluye `allowBuilds: { esbuild: true }`, así que no requiere pasos manuales extra).*

### Paso 3 — Compilar el paquete compartido de contratos Zod

```powershell
pnpm --filter @elite-retail/compartido build
```

### Paso 4 — Ejecutar el ETL (Limpieza Previa + Construcción de la Base de Datos SQLite)

Este comando lee los 7 CSV, realiza la limpieza y saneamiento previo de datos anómalos, construye el Data Warehouse en `datos\dw_elite_retail.sqlite` (`~201 MB`), crea los índices compuestos y materializa los 4 cubos OLAP. Tarda aproximadamente **50–65 segundos** la primera vez:

```powershell
pnpm etl
```

Al finalizar verás: `=== ETL COMPLETADO CON ÉXITO ===`.

### Paso 5 — Compilar el Backend (NestJS) y el Frontend (Next.js) para Producción

```powershell
pnpm build
```

---

## 3. Cómo Encender y Apagar el Servidor Local en Windows

### Opción A — Scripts Inteligentes (Recomendada)

En la raíz del proyecto existen scripts listos para usar que verifican requisitos, puertos, dependencias, Data Warehouse, salud HTTP y te muestran la URL local + la IP Wi-Fi para celulares:

- **Encender en modo Producción (más rápido y estable — doble clic):**
  - Haz **doble clic** en `encender-servidor.bat`, o ejecuta en PowerShell:
    ```powershell
    .\encender-servidor.ps1
    ```
- **Encender en modo Desarrollo (con recarga automática *hot-reload* al editar código):**
  ```powershell
  .\encender-servidor.ps1 -Modo dev
  ```
  *(También funciona ejecutando `.\encender-servidor.bat dev` desde CMD/PowerShell).*
- **Recompilar todo y encender desde cero:**
  ```powershell
  .\encender-servidor.ps1 -Reconstruir
  ```
- **Apagar el servidor de forma segura (detiene API y Web y libera puertos `3000` y `4000`):**
  - Haz **doble clic** en `apagar-servidor.bat`, o ejecuta en PowerShell:
    ```powershell
    .\apagar-servidor.ps1
    ```

> **Qué controla `encender-servidor.ps1` automáticamente:** si el servidor ya está encendido no duplica procesos; si solo un servicio está activo levanta únicamente el que falta; si otro programa ajeno ocupa el puerto `3000` o `4000` te avisa con su `PID` sin matarlo; y si falta `node_modules`, el Data Warehouse o la compilación, los genera automáticamente.

### Opción B — Ejecución Manual desde PowerShell

- **Modo desarrollo (API + Web en la misma ventana con *hot-reload*):**
  ```powershell
  pnpm dev
  ```
  *(Para detenerlo presiona `Ctrl + C`).*
- **Modo desarrollo en 2 ventanas separadas de PowerShell:**
  ```powershell
  # Ventana 1 (Backend NestJS — puerto 4000)
  pnpm dev:api

  # Ventana 2 (Frontend Next.js — puerto 3000)
  pnpm dev:web
  ```
- **Modo producción manual en 2 ventanas separadas (requiere haber ejecutado `pnpm build`):**
  ```powershell
  # Ventana 1 (Backend NestJS — puerto 4000)
  pnpm --filter @elite-retail/api start

  # Ventana 2 (Frontend Next.js — puerto 3000)
  pnpm --filter @elite-retail/web start
  ```

---

## 4. URLs de Acceso (PC y Teléfonos Android / iOS)

Una vez encendido el servidor, abre cualquiera de estas direcciones en tu navegador (**Chrome, Edge o Firefox** en Windows; **Chrome** en Android; **Safari** en iOS):

- **Tienda Online (PC):** `http://localhost:3000`
- **Panel Gerencial / Dashboard Ejecutivo (PC):** `http://localhost:3000/bi`
- **Centro de Reportes PDF y Excel (PC):** `http://localhost:3000/reportes`
- **Estado de la API y Base de Datos:** `http://localhost:4000/api/v1/salud`

### Acceso desde un celular (Android / iOS) en la misma red Wi-Fi

1. Revisa la dirección `Web (Movil Wi-Fi)` que imprime `.\encender-servidor.ps1` o consulta tu IPv4 en PowerShell:
   ```powershell
   ipconfig
   ```
2. Abre en el navegador de tu teléfono: `http://<TU_IP_LOCAL>:3000` (por ejemplo, `http://192.168.1.24:3000`).
3. Si el Firewall de Windows bloquea la conexión desde el teléfono, abre PowerShell **como Administrador** y habilita el puerto `3000` en red privada:
   ```powershell
   New-NetFirewallRule -DisplayName "Elite Retail Web 3000" -Direction Inbound -LocalPort 3000 -Protocol TCP -Action Allow -Profile Private
   ```

---

## 5. Comandos de Pruebas QA, Sintaxis y Mantenimiento (PowerShell)

```powershell
# Verificar tipos estrictos de TypeScript en los 3 paquetes (0 errores)
pnpm verificacion:tipos

# Auditar reglas de sintaxis y calidad con ESLint en todo el monorepo
pnpm lint

# Ejecutar las 14 pruebas automatizadas (ETL, estadística, Simplex, Zod, E-commerce, PDF y Excel)
pnpm test

# Compilar los 3 paquetes para producción
pnpm build

# Regenerar completamente el Data Warehouse SQLite desde los 7 CSV originales
pnpm etl
```

---

## 6. Arquitectura del Monorepo y Mapa de Rutas

```text
Elite-Retail-SOPORTE/
├── dataset/                    # 7 archivos CSV fuente (solo lectura)
├── datos/                      # Base de datos dw_elite_retail.sqlite generada por pnpm etl (ignorada en Git)
├── docs/                       # Documentación final (.md y .docx), guía oficial y registro de cambios
├── paquetes/
│   └── compartido/             # @elite-retail/compartido (esquemas Zod, tipos TS y catálogo de KPIs)
├── aplicaciones/
│   ├── api/                    # @elite-retail/api (NestJS 11 + Zod + SQLite + PDFKit + ExcelJS + Simplex)
│   └── web/                    # @elite-retail/web (Next.js 15 + TypeScript + Tailwind CSS + Recharts)
├── encender-servidor.ps1/.bat  # Encendido inteligente del servidor local
├── apagar-servidor.ps1/.bat    # Apagado seguro del servidor local
├── package.json                # Scripts raíz del monorepo
└── pnpm-workspace.yaml         # Espacios de trabajo pnpm
```

### Rutas del Sistema Web

| Ruta | Módulo | Área |
| :--- | :--- | :--- |
| `/` | **Tienda Online Elite Retail** (Catálogo 1,788+ SKU activos, 10 categorías, ficha, carrito y Checkout SQLite) | E-commerce |
| `/pedidos` | **Historial de Pedidos y Comprobantes** (órdenes online imprimibles + últimas ventas) | E-commerce |
| `/gestion` | **Gestión Operativa** (Inventario/SKU editable en SQLite, 100,000 Clientes, 20 Tiendas y 100 Proveedores) | E-commerce |
| `/bi` | **Dashboard Ejecutivo** (KPIs, Evolución Mensual, Medios de Pago, Top 10 Categorías y descargas rápidas) | Panel Gerencial |
| `/reportes` | **Centro de Reportes** (Descarga explícita en **PDF** y **Excel `.xlsx`**: Maestro + 4 reportes por área) | Panel Gerencial |
| `/finanzas-marketing` | **Finanzas y Clientes** (P&L, `$/ft²`, proveedores, segmentación RFM y oportunidades) | Panel Gerencial |
| `/estadistica` | **Analítica y Escenarios** (EDA, correlaciones, ANOVA, Chi², tendencia y simulador *What-If*) | Panel Gerencial |
| `/optimizacion` | **Optimización de Stock** (Solver Simplex de Programación Lineal y holguras) | Panel Gerencial |
| `/explorador` | **Explorador de Datos** (Cruce multidimensional OLAP y exportación CSV) | Panel Gerencial |
| `/datos` | **Gobierno de Datos** (Calidad ETL, reglas de limpieza, esquema estrella y benchmarks) | Panel Gerencial |

---

## 7. Solución de Problemas Comunes en Windows

- **`Cannot find module 'node:sqlite'`:** tu versión de Node.js es menor a `22`. Actualiza Node.js con `winget install --id OpenJS.NodeJS.LTS -e --source winget`, reinicia PowerShell y verifica `node -v`.
- **`No se encontró datos/dw_elite_retail.sqlite`:** es normal la primera vez tras clonar desde GitHub porque `.gitignore` excluye el archivo SQLite (`>200 MB`). Ejecuta `pnpm etl` y se regenerará automáticamente en ~1 minuto.
- **`No se puede cargar el archivo encender-servidor.ps1 porque la ejecución de scripts está deshabilitada`:** usa doble clic en `encender-servidor.bat` o habilita scripts en PowerShell con `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`.
- **Puerto `3000` o `4000` ocupado:** ejecuta `.\apagar-servidor.ps1` o revisa qué proceso ocupa el puerto en PowerShell:
  ```powershell
  Get-NetTCPConnection -LocalPort 3000,4000 -State Listen | Select-Object LocalPort, OwningProcess
  ```
- **Revisar logs de errores del servidor:** si los iniciaste con `encender-servidor.ps1`, los logs quedan en `.logs-servidor\api-error.log` y `.logs-servidor\web-error.log`.

---

## 8. Despliegue 100% en Vercel (Sin Base de Datos Externa)

El repositorio incluye [vercel.json](vercel.json) configurado con **Vercel Services** (`api` en `/api/v1/(.*)` y `web` en `/(.*)` con *binding* `API_INTERNAL_URL`) y la base SQLite compacta embebida `aplicaciones/api/datos/dw_vercel.sqlite` (`43.08 MB`), por lo que **no requiere ninguna base de datos externa**:

```powershell
# Probar ambos servicios juntos con Vercel CLI en local
vercel dev --local

# Regenerar la base compacta de Vercel si ejecutas un nuevo ETL
pnpm etl:vercel
```

> **Nota sobre escrituras en Vercel:** al no usar una BD externa, al arrancar en Vercel el backend copia automáticamente `dw_vercel.sqlite` a `/tmp/dw_elite_retail.sqlite` para que el Checkout y la edición de catálogo funcionen en vivo durante la sesión activa (reiniciándose al estado base en un *cold start* o nuevo despliegue).

---

## 9. Documentación del Proyecto

- [docs/Documentacion-final.md](docs/Documentacion-final.md) — Documentación académica completa en Markdown (Fases 1 a 6).
- [docs/Documentacion-final.docx](docs/Documentacion-final.docx) — Documentación académica lista en Microsoft Word.
- [docs/CHANGELOG.md](docs/CHANGELOG.md) — Registro cronológico detallado de todos los cambios en el sistema y la documentación.
- [docs/Proyecto Integrador.docx](docs/Proyecto%20Integrador.docx) — Guía académica oficial de referencia.
