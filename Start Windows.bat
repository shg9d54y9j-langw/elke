@echo off
chcp 65001 >nul
title Berichts-Helfer
cd /d "%~dp0"
set "NODE=node"
if exist "laufzeit\node.exe" set "NODE=%~dp0laufzeit\node.exe"
if not exist server.js (
  echo Bitte zuerst den ganzen Ordner entpacken:
  echo Rechtsklick auf die ZIP-Datei, dann "Alle extrahieren".
  pause
  exit /b 1
)
if not exist node_modules (
  echo Es fehlen Dateien. Bitte das Paket noch einmal vollständig entpacken.
  pause
  exit /b 1
)
if not exist modell "%NODE%" --use-system-ca werkzeuge\modell-laden.js
"%NODE%" --use-system-ca server.js --oeffnen
pause
