@echo off
title Arte Creativo - Vista Local (Solo tu PC y Wi-Fi)
cd /d "%~dp0"
start "" http://localhost:8080
node "%~dp0src\app.js"
pause
