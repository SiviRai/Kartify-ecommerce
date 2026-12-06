@echo off
title Kartify Spring Boot Backend (Port 8080)
cd /d "%~dp0backend"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0backend\run-backend.ps1"
pause
