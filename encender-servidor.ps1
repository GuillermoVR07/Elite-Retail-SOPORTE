<#
.SYNOPSIS
    Enciende de forma inteligente el servidor local de Elite Retail BI (API NestJS + Web Next.js).

.DESCRIPTION
    Verifica requisitos, estado previo de puertos (4000 y 3000), conflictos con programas ajenos,
    dependencias, Data Warehouse SQLite y compilacion antes de arrancar en segundo plano.
    No abre el navegador automaticamente; muestra estado y URLs (PC y red LAN movil).

.PARAMETER Modo
    Modo de ejecucion: 'produccion' (por defecto, rapido y estable) o 'dev' (hot-reload).

.PARAMETER Reconstruir
    Si se especifica en modo produccion, fuerza recompilacion de compartido, API y Web.

.EXAMPLE
    .\encender-servidor.ps1
    .\encender-servidor.ps1 -Modo dev
    .\encender-servidor.ps1 -Reconstruir
#>
[CmdletBinding()]
param(
    [ValidateSet('produccion', 'dev')]
    [string]$Modo = 'produccion',
    [switch]$Reconstruir
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$RaizProyecto = Split-Path -Parent $MyInvocation.MyCommand.Path
$PuertoApi = 4000
$PuertoWeb = 3000
$DirLogs = Join-Path $RaizProyecto '.logs-servidor'
$ArchivoEstado = Join-Path $DirLogs 'estado-servidor.json'
$RutaDw = Join-Path $RaizProyecto 'datos\dw_elite_retail.sqlite'

function Escribir-Paso([string]$Mensaje) {
    Write-Host "[INFO] $Mensaje" -ForegroundColor Cyan
}

function Escribir-Ok([string]$Mensaje) {
    Write-Host "[OK]   $Mensaje" -ForegroundColor Green
}

function Escribir-Aviso([string]$Mensaje) {
    Write-Host "[AVISO] $Mensaje" -ForegroundColor Yellow
}

function Escribir-ErrorMsg([string]$Mensaje) {
    Write-Host "[ERROR] $Mensaje" -ForegroundColor Red
}

function Obtener-ProcesoEnPuerto([int]$Puerto) {
    try {
        $con = Get-NetTCPConnection -LocalPort $Puerto -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
        if (-not $con) { return $null }
        $proc = Get-CimInstance Win32_Process -Filter "ProcessId = $($con.OwningProcess)" -ErrorAction SilentlyContinue
        return [PSCustomObject]@{
            Pid          = [int]$con.OwningProcess
            Nombre       = if ($proc) { $proc.Name } else { 'Desconocido' }
            LineaComando = if ($proc) { [string]$proc.CommandLine } else { '' }
        }
    } catch {
        return $null
    }
}

function Probar-SaludApi {
    try {
        $resp = Invoke-RestMethod -Uri "http://127.0.0.1:$PuertoApi/api/v1/salud" -TimeoutSec 2 -ErrorAction Stop
        return ($resp -and $resp.estado -eq 'operativo')
    } catch {
        return $false
    }
}

function Probar-SaludWeb {
    try {
        $resp = Invoke-WebRequest -Uri "http://127.0.0.1:$PuertoWeb/" -UseBasicParsing -TimeoutSec 3 -ErrorAction Stop
        return ($resp.StatusCode -eq 200 -and $resp.Content -match 'Elite Retail')
    } catch {
        return $false
    }
}

function Obtener-IpLan {
    try {
        $ips = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
            Where-Object {
                $_.IPAddress -notlike '127.*' -and
                $_.IPAddress -notlike '169.254.*' -and
                $_.InterfaceAlias -notmatch 'vEthernet|Loopback|Virtual|WSL'
            } |
            Sort-Object -Property InterfaceMetric
        if ($ips) { return ($ips | Select-Object -First 1).IPAddress }
        return $null
    } catch {
        return $null
    }
}

function Mostrar-ResumenUrls([int]$PidApi, [int]$PidWeb, [string]$ModoActivo) {
    $ipLan = Obtener-IpLan
    Write-Host ""
    Write-Host "==============================================================" -ForegroundColor DarkGray
    Write-Host "  ELITE RETAIL BI - SERVIDOR LOCAL OPERATIVO ($($ModoActivo.ToUpper()))" -ForegroundColor Green
    Write-Host "==============================================================" -ForegroundColor DarkGray
    Write-Host "  Web (PC local):      http://localhost:$PuertoWeb"
    if ($ipLan) {
        Write-Host "  Web (Movil Wi-Fi):   http://${ipLan}:$PuertoWeb"
    }
    Write-Host "  API Salud (NestJS):  http://localhost:$PuertoApi/api/v1/salud"
    Write-Host "  PID API / Web:       $PidApi / $PidWeb"
    Write-Host "  Logs del servidor:   $DirLogs"
    Write-Host "  Para apagar:         .\apagar-servidor.bat  o  .\apagar-servidor.ps1"
    Write-Host "==============================================================" -ForegroundColor DarkGray
    Write-Host ""
}

function Ejecutar-ComandoCritico([string]$Comando, [string]$Descripcion) {
    Escribir-Paso $Descripcion
    Push-Location $RaizProyecto
    try {
        Invoke-Expression $Comando
        if ($LASTEXITCODE -ne 0) {
            throw "Fallo al ejecutar '$Comando' (codigo de salida: $LASTEXITCODE)."
        }
    } finally {
        Pop-Location
    }
}

Write-Host ""
Write-Host "=== ENCENDIDO DE SERVIDOR LOCAL - ELITE RETAIL BI ===" -ForegroundColor White

# 1. Validar estructura minima del proyecto y herramientas
if (-not (Test-Path (Join-Path $RaizProyecto 'package.json'))) {
    Escribir-ErrorMsg "No se encontro package.json en '$RaizProyecto'. Ejecuta este script desde la raiz del proyecto."
    exit 1
}

$cmdNode = Get-Command node -ErrorAction SilentlyContinue
if (-not $cmdNode) {
    Escribir-ErrorMsg "Node.js no esta instalado o no esta en el PATH. Se requiere Node.js >= 22."
    exit 1
}
$versionNodeRaw = (& node -v).Trim()
$versionMayor = [int]($versionNodeRaw.TrimStart('v').Split('.')[0])
if ($versionMayor -lt 22) {
    Escribir-ErrorMsg "Se detecto Node.js $versionNodeRaw. Este proyecto requiere Node.js >= 22 (para node:sqlite)."
    exit 1
}

$cmdPnpm = Get-Command pnpm -ErrorAction SilentlyContinue
if (-not $cmdPnpm) {
    Escribir-ErrorMsg "pnpm no esta instalado o no esta en el PATH. Instala pnpm antes de continuar."
    exit 1
}

# 2. Revisar estado actual de ambos puertos ANTES de ejecutar acciones
$procApi = Obtener-ProcesoEnPuerto -Puerto $PuertoApi
$procWeb = Obtener-ProcesoEnPuerto -Puerto $PuertoWeb
$apiSana = if ($procApi) { Probar-SaludApi } else { $false }
$webSana = if ($procWeb) { Probar-SaludWeb } else { $false }

# Caso A: Ambos servicios ya estan encendidos y sanos -> NO hacer nada
if ($apiSana -and $webSana) {
    Escribir-Ok "El servidor de Elite Retail BI (API y Web) ya esta encendido y operativo. No se realizo ninguna accion."
    $modoRegistrado = $Modo
    if (Test-Path $ArchivoEstado) {
        try {
            $estPrevio = Get-Content $ArchivoEstado -Raw | ConvertFrom-Json
            if ($estPrevio.modo) { $modoRegistrado = $estPrevio.modo }
        } catch { }
    }
    Mostrar-ResumenUrls -PidApi $procApi.Pid -PidWeb $procWeb.Pid -ModoActivo $modoRegistrado
    exit 0
}

# Caso B: Algun puerto esta ocupado por OTRO programa ajeno (no responde como Elite Retail)
if ($procApi -and -not $apiSana) {
    Escribir-ErrorMsg "El puerto $PuertoApi (API) esta ocupado por otro proceso: '$($procApi.Nombre)' (PID $($procApi.Pid)) y no responde a /api/v1/salud."
    Escribir-Aviso "No se detendra ese proceso automaticamente por seguridad. Si pertenece a una ejecucion colgada anterior, ejecuta primero .\apagar-servidor.ps1 o libera el puerto $PuertoApi."
    exit 1
}

if ($procWeb -and -not $webSana) {
    Escribir-ErrorMsg "El puerto $PuertoWeb (Web) esta ocupado por otro proceso: '$($procWeb.Nombre)' (PID $($procWeb.Pid)) y no corresponde a Elite Retail BI."
    Escribir-Aviso "No se detendra ese proceso automaticamente por seguridad. Si es una instancia colgada anterior, ejecuta .\apagar-servidor.ps1 o libera el puerto $PuertoWeb."
    exit 1
}

# 3. Verificaciones previas de dependencias, Data Warehouse y compilacion
if (-not (Test-Path (Join-Path $RaizProyecto 'node_modules'))) {
    Ejecutar-ComandoCritico 'pnpm install' 'No se encontro node_modules. Instalando dependencias del monorepo...'
}

$distCompartido = Join-Path $RaizProyecto 'paquetes\compartido\dist\index.js'
if ($Reconstruir -or -not (Test-Path $distCompartido)) {
    Ejecutar-ComandoCritico 'pnpm --filter @elite-retail/compartido build' 'Compilando paquete compartido (@elite-retail/compartido)...'
}

if (-not (Test-Path $RutaDw)) {
    $csvVentas = Join-Path $RaizProyecto 'dataset\sales_raw_oltp.csv'
    if (-not (Test-Path $csvVentas)) {
        Escribir-ErrorMsg "No existe el Data Warehouse ($RutaDw) ni los archivos CSV en dataset/."
        exit 1
    }
    Ejecutar-ComandoCritico 'pnpm etl' 'No se encontro el Data Warehouse SQLite. Ejecutando ETL de limpieza y carga (puede tardar ~1 minuto)...'
}

if ($Modo -eq 'produccion') {
    $distApi = Join-Path $RaizProyecto 'aplicaciones\api\dist\main.js'
    $buildWeb = Join-Path $RaizProyecto 'aplicaciones\web\.next\BUILD_ID'

    if ((-not $apiSana) -and ($Reconstruir -or -not (Test-Path $distApi))) {
        Ejecutar-ComandoCritico 'pnpm --filter @elite-retail/api build' 'Compilando backend NestJS para produccion...'
    }
    if ((-not $webSana) -and ($Reconstruir -or -not (Test-Path $buildWeb))) {
        Ejecutar-ComandoCritico 'pnpm --filter @elite-retail/web build' 'Compilando frontend Next.js para produccion...'
    }
}

# 4. Preparar directorio de logs
if (-not (Test-Path $DirLogs)) {
    New-Item -ItemType Directory -Path $DirLogs -Force | Out-Null
}

$logApiOut = Join-Path $DirLogs 'api.log'
$logApiErr = Join-Path $DirLogs 'api-error.log'
$logWebOut = Join-Path $DirLogs 'web.log'
$logWebErr = Join-Path $DirLogs 'web-error.log'

$pidApiFinal = if ($apiSana) { $procApi.Pid } else { 0 }
$pidWebFinal = if ($webSana) { $procWeb.Pid } else { 0 }
$procApiLanzado = $null
$procWebLanzado = $null

# 5. Iniciar API si aun no estaba encendida
if ($apiSana) {
    Escribir-Ok "API NestJS ya estaba encendida en puerto $PuertoApi (PID $pidApiFinal). Se mantiene activa."
} else {
    $cmdApi = if ($Modo -eq 'produccion') {
        'pnpm --filter @elite-retail/api start'
    } else {
        'pnpm --filter @elite-retail/api dev'
    }
    Escribir-Paso "Iniciando API NestJS en segundo plano (modo: $Modo, puerto: $PuertoApi)..."
    $procApiLanzado = Start-Process -FilePath 'cmd.exe' `
        -ArgumentList "/c $cmdApi" `
        -WorkingDirectory $RaizProyecto `
        -WindowStyle Hidden `
        -RedirectStandardOutput $logApiOut `
        -RedirectStandardError $logApiErr `
        -PassThru

    $limiteApi = (Get-Date).AddSeconds(45)
    $listaApi = $false
    while ((Get-Date) -lt $limiteApi) {
        Start-Sleep -Milliseconds 700
        if (Probar-SaludApi) {
            $listaApi = $true
            break
        }
        if ($procApiLanzado.HasExited) {
            break
        }
    }

    if (-not $listaApi) {
        Escribir-ErrorMsg "La API NestJS no logro responder en http://localhost:$PuertoApi/api/v1/salud."
        if (Test-Path $logApiErr) {
            Escribir-Aviso "Ultimas lineas de $logApiErr :"
            Get-Content $logApiErr -Tail 15
        }
        exit 1
    }
    $escuchaApi = Obtener-ProcesoEnPuerto -Puerto $PuertoApi
    $pidApiFinal = if ($escuchaApi) { $escuchaApi.Pid } else { $procApiLanzado.Id }
    Escribir-Ok "API NestJS operativa en puerto $PuertoApi (PID $pidApiFinal)."
}

# 6. Iniciar Frontend Web si aun no estaba encendido
if ($webSana) {
    Escribir-Ok "Frontend Next.js ya estaba encendido en puerto $PuertoWeb (PID $pidWebFinal). Se mantiene activo."
} else {
    $cmdWeb = if ($Modo -eq 'produccion') {
        'pnpm --filter @elite-retail/web start'
    } else {
        'pnpm --filter @elite-retail/web dev'
    }
    Escribir-Paso "Iniciando Frontend Next.js en segundo plano (modo: $Modo, puerto: $PuertoWeb)..."
    $procWebLanzado = Start-Process -FilePath 'cmd.exe' `
        -ArgumentList "/c $cmdWeb" `
        -WorkingDirectory $RaizProyecto `
        -WindowStyle Hidden `
        -RedirectStandardOutput $logWebOut `
        -RedirectStandardError $logWebErr `
        -PassThru

    $limiteWeb = (Get-Date).AddSeconds(45)
    $listaWeb = $false
    while ((Get-Date) -lt $limiteWeb) {
        Start-Sleep -Milliseconds 700
        if (Probar-SaludWeb) {
            $listaWeb = $true
            break
        }
        if ($procWebLanzado.HasExited) {
            break
        }
    }

    if (-not $listaWeb) {
        Escribir-ErrorMsg "El Frontend Next.js no logro responder en http://localhost:$PuertoWeb."
        if (Test-Path $logWebErr) {
            Escribir-Aviso "Ultimas lineas de $logWebErr :"
            Get-Content $logWebErr -Tail 15
        }
        exit 1
    }
    $escuchaWeb = Obtener-ProcesoEnPuerto -Puerto $PuertoWeb
    $pidWebFinal = if ($escuchaWeb) { $escuchaWeb.Pid } else { $procWebLanzado.Id }
    Escribir-Ok "Frontend Next.js operativo en puerto $PuertoWeb (PID $pidWebFinal)."
}

# 7. Persistir estado para apagado limpio posterior
$estadoObj = [ordered]@{
    proyecto     = 'elite-retail-soporte'
    modo         = $Modo
    iniciadoEn   = (Get-Date).ToString('o')
    puertoApi    = $PuertoApi
    puertoWeb    = $PuertoWeb
    pidApi       = $pidApiFinal
    pidWeb       = $pidWebFinal
    pidLanzApi   = if ($procApiLanzado) { $procApiLanzado.Id } else { $null }
    pidLanzWeb   = if ($procWebLanzado) { $procWebLanzado.Id } else { $null }
}
$estadoObj | ConvertTo-Json | Set-Content -Path $ArchivoEstado -Encoding UTF8

Mostrar-ResumenUrls -PidApi $pidApiFinal -PidWeb $pidWebFinal -ModoActivo $Modo
exit 0
