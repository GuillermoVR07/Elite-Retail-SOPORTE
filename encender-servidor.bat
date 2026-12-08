@echo off
chcp 65001 >nul
setlocal
set "MODO=produccion"
if /I "%~1"=="dev" set "MODO=dev"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0encender-servidor.ps1" -Modo %MODO%
set "CODIGO=%ERRORLEVEL%"
echo.
if %CODIGO% NEQ 0 (
    echo El encendido finalizo con errores (codigo %CODIGO%).
)
pause
exit /b %CODIGO%
