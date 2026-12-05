#!/bin/bash
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Installez d'abord Node.js : https://nodejs.org"; exit 1; }
npm install
if [ "$(uname)" = "Darwin" ]; then npm run dist:mac; else npm run dist:linux; fi
echo "Termine. Le programme d'installation se trouve dans le dossier dist."
