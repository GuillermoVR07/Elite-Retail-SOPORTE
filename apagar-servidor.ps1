<#
.SYNOPSIS
    Apaga de forma segura y ordenada el servidor local de Elite Retail BI (API NestJS + Web Next.js).

.DESCRIPTION
    Detecta si el servidor esta apagado (en cuyo caso no hace nada), detiene de forma limpia el arbol
    de procesos de la API (puerto 4000) y del Frontend Web (puerto 3000) protegiendo procesos ajenos,
    verifica la liberacion de puertos y limpia el archivo de estado.

.PARAMETER ForzarPuertos
    Si se especifica, detiene cualquier proceso Node.js que ocupe los puertos 3000 o 4000 aunque no
    haya sido iniciado con encender-servidor.ps1.

.EXAMPLE
    .\apagar-servidor.ps1
    .\apagar-servidor.ps1 -ForzarPuertos
#>
[CmdletBinding()]
param(
    [switch]$ForzarPuertos
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$RaizProyecto = Split-Path -Parent $MyInvocation.MyCommand.Path
$PuertoApi = 4000
$PuertoWeb = 3000
$DirLogs = Join-Path $RaizProyecto '.logs-servidor'
$ArchivoEstado = Join-Path $DirLogs 'estado-servidor.json'

function Escribir-Paso([string]$Mensaje) {
    Write-Host "[INFO] $Mensaje" -ForegroundColor Cyan
}

function Escribir-Ok([string]$Mensaje) {
    Write-Host "[OK]   $Mensaje" -ForegroundColor Green
}

function Escribir-Aviso([string]$Mensaje) {
    Write-Host "[AVISO] $Mensaje" -ForegroundColor Yellow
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

function Es-ProcesoDeEliteRetail($Proceso, [int]$Puerto, [int[]]$PidsRegistrados) {
    if (-not $Proceso) { return $false }
    if ($PidsRegistrados -contains $Proceso.Pid) { return $true }
    if ($Proceso.Nombre -notmatch '^node(\.exe)?$') { return $false }
    if ($ForzarPuertos) { return $true }
    if ($Proceso.LineaComando -match 'Elite-Retail-SOPORTE|aplicaciones\\api|aplicaciones\\web|next|dist\\main\.js') {
        return $true
    }
    # Comprobar por salud HTTP si responde como Elite Retail
    try {
        if ($Puerto -eq $PuertoApi) {
            $r = Invoke-RestMethod -Uri "http://127.0.0.1:$PuertoApi/api/v1/salud" -TimeoutSec 2 -ErrorAction Stop
            return ($r -and $r.estado -eq 'operativo')
        }
        if ($Puerto -eq $PuertoWeb) {
            $r = Invoke-WebRequest -Uri "http://127.0.0.1:$PuertoWeb/" -UseBasicParsing -TimeoutSec 2 -ErrorAction Stop
            return ($r.StatusCode -eq 200 -and $r.Content -match 'Elite Retail')
        }
    } catch {
        return $false
    }
    return $false
}

function Detener-ArbolProceso([int]$PidObjetivo, [string]$Etiqueta) {
    $existe = Get-Process -Id $PidObjetivo -ErrorAction SilentlyContinue
    if (-not $existe) { return $false }
    Escribir-Paso "Deteniendo $Etiqueta (PID $PidObjetivo)..."
    & taskkill /PID $PidObjetivo /T /F 2>&1 | Out-Null
    return $true
}

Write-Host ""
Write-Host "=== APAGADO DE SERVIDOR LOCAL - ELITE RETAIL BI ===" -ForegroundColor White

$pidsRegistrados = @()
if (Test-Path $ArchivoEstado) {
    try {
        $estado = Get-Content $ArchivoEstado -Raw | ConvertFrom-Json
        foreach ($campo in @('pidApi', 'pidWeb', 'pidLanzApi', 'pidLanzWeb')) {
            $val = $estado.$campo
            if ($val -and [int]$val -gt 0) {
                $pidsRegistrados += [int]$val
            }
        }
    } catch {
        Escribir-Aviso "El archivo de estado previo estaba corrupto; se limpiara automaticamente."
    }
}

$procApi = Obtener-ProcesoEnPuerto -Puerto $PuertoApi
$procWeb = Obtener-ProcesoEnPuerto -Puerto $PuertoWeb

$algunaAccion = $false

# 1. Evaluar y detener Web (puerto 3000)
if ($procWeb) {
    if (Es-ProcesoDeEliteRetail -Proceso $procWeb -Puerto $PuertoWeb -PidsRegistrados $pidsRegistrados) {
        if (Detener-ArbolProceso -PidObjetivo $procWeb.Pid -Etiqueta "Frontend Next.js (puerto $PuertoWeb)") {
            $algunaAccion = $true
        }
    } else {
        Escribir-Aviso "Puerto $PuertoWeb ocupado por proceso ajeno '$($procWeb.Nombre)' (PID $($procWeb.Pid)). No se detuvo por seguridad."
    }
}

# 2. Evaluar y detener API (puerto 4000)
if ($procApi) {
    if (Es-ProcesoDeEliteRetail -Proceso $procApi -Puerto $PuertoApi -PidsRegistrados $pidsRegistrados) {
        if (Detener-ArbolProceso -PidObjetivo $procApi.Pid -Etiqueta "API NestJS (puerto $PuertoApi)") {
            $algunaAccion = $true
        }
    } else {
        Escribir-Aviso "Puerto $PuertoApi ocupado por proceso ajeno '$($procApi.Nombre)' (PID $($procApi.Pid)). No se detuvo por seguridad."
    }
}

# 3. Detener cualquier PID lanzador residual registrado en estado-servidor.json
foreach ($pidRes in ($pidsRegistrados | Select-Object -Unique)) {
    if (Get-Process -Id $pidRes -ErrorAction SilentlyContinue) {
        if (Detener-ArbolProceso -PidObjetivo $pidRes -Etiqueta "proceso lanzador residual") {
            $algunaAccion = $true
        }
    }
}

# 4. Limpiar archivo de estado
if (Test-Path $ArchivoEstado) {
    Remove-Item -Path $ArchivoEstado -Force -ErrorAction SilentlyContinue
}

if (-not $algunaAccion) {
    Escribir-Ok "El servidor local de Elite Retail BI ya se encontraba apagado. No hubo procesos que detener."
    Write-Host ""
    exit 0
}

# 5. Confirmar liberacion real de los puertos 3000 y 4000
$limite = (Get-Date).AddSeconds(10)
while ((Get-Date) -lt $limite) {
    $a = Obtener-ProcesoEnPuerto -Puerto $PuertoApi
    $w = Obtener-ProcesoEnPuerto -Puerto $PuertoWeb
    if (-not $a -and -not $w) { break }
    Start-Sleep -Milliseconds 400
}

$aFinal = Obtener-ProcesoEnPuerto -Puerto $PuertoApi
$wFinal = Obtener-ProcesoEnPuerto -Puerto $PuertoWeb

if (-not $aFinal -and -not $wFinal) {
    Escribir-Ok "Servidor apagado correctamente. Puertos $PuertoApi (API) y $PuertoWeb (Web) liberados."
} else {
    if ($aFinal) { Escribir-Aviso "El puerto $PuertoApi sigue ocupado por '$($aFinal.Nombre)' (PID $($aFinal.Pid))." }
    if ($wFinal) { Escribir-Aviso "El puerto $PuertoWeb sigue ocupado por '$($wFinal.Nombre)' (PID $($wFinal.Pid))." }
}
Write-Host ""
exit 0
