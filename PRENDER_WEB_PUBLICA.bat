@echo off
title Arte Creativo - Pagina Web Publica (Desde tu PC)
cd /d "%~dp0"
echo.
echo Iniciando Arte Creativo en modo PUBLICO (visible en internet)...
echo.
node "%~dp0scripts\publish-tunnel.js"
echo.
pause
