#!/bin/bash
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null; then
  echo "Zuerst bitte Node.js installieren: https://nodejs.org (Version LTS). Danach noch einmal starten."
  read -r; exit 1
fi
if [ ! -d node_modules ]; then
  echo "Der Berichts-Helfer wird eingerichtet. Das passiert nur einmal."
  npm install --omit=dev --no-audit --no-fund || { read -r; exit 1; }
fi
[ -d modell ] || npm run --silent einrichten
node server.js --oeffnen
