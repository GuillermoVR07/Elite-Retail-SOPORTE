@echo off
chcp 65001 >nul
setlocal
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0apagar-servidor.ps1" %*
set "CODIGO=%ERRORLEVEL%"
echo.
if %CODIGO% NEQ 0 (
    echo El apagado finalizo con advertencias (codigo %CODIGO%).
)
pause
exit /b %CODIGO%
