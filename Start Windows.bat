@echo off
chcp 65001 >nul
title Berichts-Helfer
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Zuerst bitte Node.js installieren: https://nodejs.org ^(Version LTS^)
  echo Danach diese Datei noch einmal starten.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Der Berichts-Helfer wird eingerichtet. Das passiert nur einmal.
  call npm install --omit=dev --no-audit --no-fund
  if errorlevel 1 ( pause & exit /b 1 )
)
if not exist modell call npm run --silent einrichten
node server.js --oeffnen
pause
